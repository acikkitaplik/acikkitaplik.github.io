import json
import logging
import os
import secrets
import sqlite3
import zlib
from contextlib import asynccontextmanager, contextmanager
from functools import lru_cache
from typing import Annotated
from urllib.parse import quote
from uuid import uuid4

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    FastAPI,
    Form,
    HTTPException,
    Request,
    UploadFile,
)
from fastapi.responses import HTMLResponse, Response
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import epub, extract, storage, publication, import_epub
from .model import Book, Model

MIME = "application/epub+zip"
LIMIT = 100 * 1024 * 1024
PASSWORD = os.getenv("ACIK_PASSWORD")
basic = HTTPBasic(auto_error=False)


@contextmanager
def db():
    con = sqlite3.connect(storage.DATA / "catalog.sqlite", timeout=12)
    con.row_factory = sqlite3.Row
    try:
        with con:
            yield con
    finally:
        con.close()


@asynccontextmanager
async def startup(app):
    storage.DATA.mkdir(parents=True, exist_ok=True)
    with db() as con:
        con.executescript("""
        CREATE TABLE IF NOT EXISTS projects (
            id TEXT PRIMARY KEY, title TEXT, author TEXT, status TEXT,
            done INTEGER DEFAULT 0, total INTEGER DEFAULT 0, error TEXT,
            doc TEXT, rev INTEGER DEFAULT 0, updated TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS releases (
            id TEXT PRIMARY KEY, rev INTEGER, title TEXT, author TEXT,
            genre TEXT, source TEXT, file TEXT, published TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS history (
            id TEXT, rev INTEGER, title TEXT, updated TEXT, snapshot BLOB, PRIMARY KEY(id,rev));
        CREATE TABLE IF NOT EXISTS approvals (
            id TEXT, rev INTEGER, source TEXT, approved TEXT DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY(id,rev));
        CREATE TABLE IF NOT EXISTS reviews (
            id TEXT, rev INTEGER, decisions TEXT NOT NULL, approved TEXT DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY(id,rev));
        CREATE TABLE IF NOT EXISTS epub_sources (id TEXT PRIMARY KEY, pages BLOB NOT NULL);
        UPDATE projects SET status='error',error='İşlem kesildi. Dosyayı tekrar yükleyin.'
            WHERE status='processing';
        """)
    yield


app = FastAPI(lifespan=startup, docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=os.getenv("ACIK_HOSTS", "localhost,127.0.0.1,testserver").split(","),
)


def authorize(
    request: Request,
    credentials: Annotated[HTTPBasicCredentials | None, Depends(basic)],
):
    if PASSWORD:
        if (
            not credentials
            or credentials.username != "editor"
            or not secrets.compare_digest(
                credentials.password.encode(), PASSWORD.encode()
            )
        ):
            raise HTTPException(
                401,
                "Editör girişi gerekli.",
                headers={"WWW-Authenticate": 'Basic realm="AcikKitap"'},
            )
    elif (
        request.client is None
        or request.client.host not in ("127.0.0.1", "::1", "testclient")
        or request.url.hostname not in ("localhost", "127.0.0.1", "testserver")
    ):
        raise HTTPException(403, "Editör yalnızca yerel bağlantılara açık.")
    if request.method != "GET" and request.headers.get("x-acik") != "editor":
        raise HTTPException(403, "Geçersiz istek.")


editor = APIRouter(prefix="/api/editor", dependencies=[Depends(authorize)])


def project(key):
    with db() as con:
        row = con.execute("SELECT * FROM projects WHERE id=?", (key,)).fetchone()
    if not row:
        raise HTTPException(404, "Proje bulunamadı.")
    return row


def current(key, rev):
    row = project(key)
    if row["rev"] != rev or not row["doc"]:
        raise HTTPException(409, "Proje değişti. Sayfayı yenileyin.")
    return Book.model_validate_json(row["doc"])


def read_source(key, content, title, author, force, is_epub):
    def progress(n, total):
        with db() as con:
            con.execute(
                "UPDATE projects SET done=?, total=? WHERE id=?", (n, total, key)
            )

    try:
        if is_epub:
            pages = import_epub.extract(content)
            progress(len(pages),len(pages))
        else:
            pages = extract.extract(content, progress, force)
        book = Book(title=title, author=author, pages=pages)
        with db() as con:
            if is_epub:
                con.execute("INSERT INTO epub_sources VALUES(?,?)",(key,zlib.compress(json.dumps(
                    [[b.text for b in pg.blocks] for pg in pages],ensure_ascii=False).encode())))
            con.execute(
                "UPDATE projects SET status='ready',doc=? WHERE id=?",
                (book.model_dump_json(), key),
            )
    except Exception as exc:
        logging.getLogger(__name__).exception("Source import %s", key)
        msg = (
            str(exc)
            if type(exc) is ValueError
            else "Dosya okunamadı. Biçimi, şifrelemeyi ve OCR kurulumunu kontrol edin."
        )
        with db() as con:
            con.execute(
                "UPDATE projects SET status='error',error=? WHERE id=?", (msg, key)
            )


@editor.post("/projects", status_code=202)
def upload(
    tasks: BackgroundTasks,
    file: UploadFile,
    title: str = Form(max_length=200),
    author: str = Form(max_length=160),
    force: bool = Form(False),
):
    content = file.file.read(LIMIT + 1)
    if len(content) > LIMIT:
        raise HTTPException(413, "En fazla 100 MB yükleyebilirsiniz.")
    is_epub = content.startswith(b"PK\x03\x04") and (file.filename or "").lower().endswith(".epub")
    if not (content.startswith(b"%PDF-") or is_epub) or not title.strip() or not author.strip():
        raise HTTPException(422, "PDF veya EPUB, kitap adı ve yazar alanlarını kontrol edin.")
    key = str(uuid4())
    if is_epub:
        storage.put(f"originals/{key}.epub",content,MIME)
    else:
        storage.put(f"originals/{key}.pdf", content, "application/pdf")
    with db() as con:
        con.execute(
            "INSERT INTO projects(id,title,author,status) VALUES(?,?,?,?)",
            (key, title.strip(), author.strip(), "processing"),
        )
    tasks.add_task(read_source, key, content, title.strip(), author.strip(), force,is_epub)
    return {"id": key}


@editor.get("/projects")
def projects():
    with db() as con:
        return [
            dict(r)
            for r in con.execute("""SELECT p.id,p.title,p.author,p.status,p.done,p.total,p.error,
            p.rev,r.rev AS live FROM projects p LEFT JOIN releases r ON p.id=r.id
            ORDER BY p.updated DESC,p.rowid DESC""")
        ]


@editor.get("/projects/{key}")
def open_project(key: str):
    row = dict(project(key))
    if row["doc"]:
        row["doc"] = Book.model_validate_json(row["doc"]).model_dump()
    with db() as con:
        original = con.execute("SELECT pages FROM epub_sources WHERE id=?",(key,)).fetchone()
        if original:
            row['original']=json.loads(zlib.decompress(original[0]))
        release = con.execute("SELECT rev FROM releases WHERE id=?", (key,)).fetchone()
        row["live"] = release[0] if release else None
    return row


@lru_cache(maxsize=1)
def source_pdf(key):
    return storage.get(f"originals/{key}.pdf")


@editor.get("/projects/{key}/pages/{n}")
def page(key: str, n: int):
    row = project(key)
    if not 1 <= n <= row["total"]:
        raise HTTPException(404)
    image = extract.preview(source_pdf(row["id"]), n)
    return Response(
        image,
        media_type="image/jpeg",
        headers={"Cache-Control": "private, max-age=3600"},
    )


@editor.put("/projects/{key}")
def save(key: str, rev: int, book: Book):
    old = current(key, rev)
    if (
        len(old.pages) != len(book.pages)
        or not book.title.strip()
        or not book.author.strip()
    ):
        raise HTTPException(
            422, "Kitap adını, yazarını ve sayfa sayısını kontrol edin."
        )
    # A decision about an earlier text cannot be carried unchanged to a new text.
    if book.rights and old.rights and old.rights==book.rights and (
        (old.author,old.title,old.source)!=(book.author,book.title,book.source) or
        any(a.blocks!=b.blocks for a,b in zip(old.pages,book.pages,strict=True))
    ):
        for decision in book.rights.values():
            decision.status="pending"
    snapshot = zlib.compress(old.model_dump_json().encode(), level=2)
    with db() as con:
        con.execute(
            """INSERT INTO history SELECT id,rev,title,updated,? FROM projects
                    WHERE id=? AND rev=?""",
            (snapshot, key, rev),
        )
        result = con.execute(
            """UPDATE projects SET doc=?,title=?,author=?,rev=rev+1,updated=CURRENT_TIMESTAMP
        WHERE id=? AND rev=?""",
            (book.model_dump_json(), book.title, book.author, key, rev),
        )
        if not result.rowcount:
            raise HTTPException(409, "Başka bir oturum kaydetti. Sayfayı yenileyin.")
        con.execute(
            """DELETE FROM history WHERE id=? AND rev>0 AND rev<=?
            AND rev NOT IN (SELECT rev FROM approvals WHERE id=?)""",
            (key, rev - 20, key),
        )
    return {"rev": rev + 1, "rights": book.rights}


@editor.get("/projects/{key}/history")
def history(key: str):
    with db() as con:
        return [
            dict(row)
            for row in con.execute(
                """SELECT rev,title,updated FROM history
            WHERE id=? ORDER BY rev DESC""",
                (key,),
            )
        ]


@editor.get("/projects/{key}/history/{rev}")
def snapshot(key: str, rev: int):
    with db() as con:
        row = con.execute(
            "SELECT snapshot FROM history WHERE id=? AND rev=?", (key, rev)
        ).fetchone()
    if not row:
        raise HTTPException(404, "Kayıt bulunamadı.")
    return Response(zlib.decompress(row[0]), media_type="application/json")


def download(data, title):
    return Response(
        data,
        media_type=MIME,
        headers={
            "Content-Disposition": "attachment; filename*=UTF-8''"
            + quote(title, safe="")
            + ".epub"
        },
    )


@editor.get("/projects/{key}/book.epub")
def export(key: str, rev: int):
    book = current(key, rev)
    return download(epub.make(book, key), book.title)


@editor.post("/preview")
def preview(book: Book):
    return HTMLResponse(epub.proof(book))


class Approval(Model):
    rev: int


@editor.post("/projects/{key}/publish")
def publish(key: str, approval: Approval):
    book = current(key, approval.rev)
    issues=book.rights_issues()
    if issues:
        raise HTTPException(422, " ".join(issues))
    if not book.source.strip() or not all(p.reviewed for p in book.pages):
        raise HTTPException(
            422, "Tüm sayfaları inceleyin, kaynak yazın ve hakları doğrulayın."
        )
    filename = f"editions/{key}/{approval.rev}.epub"
    data=epub.make(book,key)
    storage.put(filename,data,MIME)
    with db() as con:
        result = con.execute(
            """INSERT OR REPLACE INTO releases (id,rev,title,author,genre,source,file)
        SELECT id,rev,title,author,?,?,? FROM projects WHERE id=? AND rev=?""",
            (book.genre, book.source, filename, key, approval.rev),
        )
        if not result.rowcount:
            raise HTTPException(409, "Sürüm değişti.")
        con.execute(
            "INSERT OR REPLACE INTO approvals(id,rev,source) VALUES(?,?,?)",
            (key, approval.rev, book.source),
        )
        con.execute("INSERT OR REPLACE INTO reviews(id,rev,decisions) VALUES(?,?,?)",
            (key,approval.rev,json.dumps(book.model_dump()['rights'],ensure_ascii=False)))
        item=dict(con.execute("SELECT id,title,author,genre,source,rev FROM releases WHERE id=?",(key,)).fetchone())
        publication.publish(key,item,data)
    return {"live": approval.rev}


@editor.delete("/projects/{key}/publish")
def withdraw(key: str):
    with db() as con:
        if con.execute("DELETE FROM releases WHERE id=?", (key,)).rowcount:
            publication.publish(key)
    return {"live": None}


@app.exception_handler(ValueError)
async def invalid(request, exc):
    return Response(str(exc), status_code=422, media_type="text/plain")


app.include_router(editor)
app.mount("/", StaticFiles(directory=storage.ROOT / "studio/dist", html=True, check_dir=False))
