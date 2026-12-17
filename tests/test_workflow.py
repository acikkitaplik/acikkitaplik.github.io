import json
from io import BytesIO
from uuid import uuid4
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app import epub, extract, main, publication, storage
from app.model import Block, Book, Page, NoteVerification

PDF = (storage.ROOT / "studio/public/sample.pdf").read_bytes()
URL = "/api/editor/projects"
HEADERS = {"X-Acik": "editor"}


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(publication, "PUBLIC", tmp_path / "static/books")
    monkeypatch.setattr(publication, "PREVIEW", tmp_path / "dist/books")
    publication.PREVIEW.parent.mkdir()
    (publication.PREVIEW.parent / "index.html").touch()
    monkeypatch.setattr(storage, "DATA", tmp_path)
    monkeypatch.setattr(storage, "BUCKET", None)
    monkeypatch.setattr(main, "PASSWORD", None)
    with TestClient(main.app, headers=HEADERS) as c:
        yield c
    main.source_pdf.cache_clear()


def upload(c):
    r = c.post(
        URL,
        data={"title": "İskelede Bir Sabah", "author": "Açık Kitaplık"},
        files={"file": ("x.pdf", PDF)},
    )
    assert r.status_code == 202
    return URL + "/" + r.json()["id"]


def test_import_and_snapshot(client):
    c = client
    path = upload(c)
    key = path.split("/")[-1]
    catalog = publication.PUBLIC / "catalog.json"
    book = publication.PUBLIC / f"{key}-1.epub"
    page_path = book.with_suffix(".html")
    doc = c.get(path).json()["doc"]
    assert len(doc["pages"]) == 3
    assert c.get(path + "/pages/2").content.startswith(b"\xff\xd8")
    assert c.get(path + "/pages/4").status_code == 404
    rejection = c.post(path + "/publish", json={"rev": 0})
    assert rejection.status_code == 422 and "Özgün metin" in rejection.json()["detail"]
    assert not catalog.exists()
    body = [b["text"] for b in doc["pages"][1]["blocks"] if b["kind"] == "body"]
    assert len(body) == 5 and "döşemelerin" in body[1] and body[2].startswith("Bankta")
    for p in doc["pages"]:
        for block in p["blocks"]:
            block["omit"] = block["kind"] in ("running", "note", "preface")
        p["reviewed"] = True
    doc["rights"] = {
        "text": {"status": "created", "evidence": "Test metni"},
        "cover": {"status": "absent"},
        "translation": {"status": "absent"},
        "adaptation": {"status": "absent"},
        "preface": {"status": "excluded"},
        "note": {"status": "excluded"},
    }
    doc["source"] = "Deneme & kaynak"
    doc["layout"]["indent"] = 2.1
    saved = c.put(path + "?rev=0", json=doc).json()
    assert saved["rev"] == 1 and saved["rights"]["text"] == doc["rights"]["text"]
    assert c.put(path + "?rev=0", json=doc).status_code == 409
    assert c.get(path + "/history").json()[0]["rev"] == 0
    assert not c.get(path + "/history/0").json()["pages"][0]["reviewed"]
    assert c.post(path + "/publish", json={"rev": 1}).status_code == 200
    assert json.loads(catalog.read_text())[0]["id"] == key
    for file in (catalog, book, page_path):
        assert (publication.PREVIEW / file.name).read_bytes() == file.read_bytes()
    result = book.read_bytes()
    with ZipFile(BytesIO(result)) as archive:
        assert archive.namelist()[0] == "mimetype"
        assert archive.getinfo("mimetype").compress_type == 0
        for name in archive.namelist():
            if name.endswith(("xml", "xhtml", "opf")):
                ET.fromstring(archive.read(name))
        assert b"2.1em" in archive.read("EPUB/style.css")
        assert archive.read("EPUB/nav.xhtml").count(b"<li>") == 2
        page = archive.read("EPUB/text.xhtml").decode()
        assert "ÖNSÖZ" not in page and "[1]" not in page and "Yay. haz." not in page
        assert "Deneme &amp; kaynak" in page
    doc["title"] = "Yeni taslak"
    assert c.put(path + "?rev=1", json=doc).status_code == 200
    assert book.read_bytes() == result
    assert "Yeni taslak" not in page_path.read_text()
    assert "İskelede Bir Sabah" in page_path.read_text()
    assert c.delete(path + "/publish").status_code == 200
    for folder in (publication.PUBLIC, publication.PREVIEW):
        assert json.loads((folder / "catalog.json").read_text()) == []
        assert not (folder / book.name).exists()
        assert not (folder / page_path.name).exists()


def test_ocr():
    if not (extract.DATA / "ocr/tur.traineddata").exists():
        pytest.skip("Install OCR with scripts/ocr.py")
    image = Image.open(BytesIO(extract.preview(PDF, 2)))
    buf = BytesIO()
    image.save(buf, format="PDF", resolution=190)
    pages = extract.extract(buf.getvalue(), lambda *args: None)
    assert pages[0].ocr and pages[0].confidence > 50
    assert "sabah" in " ".join(b.text for b in pages[0].blocks).lower()


def test_editor_auth(client, monkeypatch):
    assert client.get(URL, headers={"Host": "bad.example"}).status_code == 400
    assert client.post(URL, headers={"X-Acik": ""}).status_code == 403
    monkeypatch.setattr(main, "PASSWORD", "test")
    assert client.get(URL).status_code == 401
    assert client.get(URL, auth=("editor", "test")).status_code == 200
    assert client.get("/api/books").status_code == 404


def test_escaping_and_footnotes():
    b = Book(
        title="<Kitap>",
        author="A & B",
        pages=[
            Page(
                blocks=[
                    Block(text="Yol[1] <img src=x>"),
                    Block(kind="note", text="[1] My & note"),
                ]
            ),
            Page(blocks=[Block(text="Son-")]),
            Page(blocks=[Block(kind="join", text="ra")]),
        ],
    )
    note = b.pages[0].blocks[1]
    assert "[1]" not in epub.proof(b)
    note.note_origin = "author"
    note.note_evidence = "Özgün baskı s. 12"
    note.note_verification = NoteVerification(
        text=note.text, title=b.title, author=b.author, source=b.source, evidence=note.note_evidence
    )
    proof = epub.proof(b)
    assert note.note_evidence not in proof
    assert "<img" not in proof and "My &amp; note" in proof and "Sonra" in proof
    assert 'href="#n0-1"' in proof and 'id="n0-1"' in proof
    assert "My &amp; note" in epub.reading_copy(epub.make(b, str(uuid4())))
    note.text += " değişti"
    assert "[1]" not in epub.proof(b)


def test_only_verified_author_notes_survive(client):
    path = upload(client)
    doc = client.get(path).json()["doc"]
    doc["rights"] = {"note": {"status": "author", "evidence": "Genel karar"}}
    blocks = [{"text": "Metin[1][2][3][4][5][6][7][8]"}]
    doc["pages"][0]["blocks"] = blocks
    doc["pages"] = [doc["pages"][0]] + [{"blocks": []} for _ in doc["pages"][1:]]
    for i, origin in enumerate(("unknown", "editor", "translator", "library", "author",
                                "author", "author", "author"), 1):
        text = f"[{i}] Açıklama {i}"
        evidence = " " if i == 5 else "Özgün baskı s. 12"
        check = {k: doc[k] for k in ("title", "author", "source")}
        check.update(text=text, evidence=evidence)
        blocks.append(dict(kind="note", text=text, note_origin=origin, note_evidence=evidence,
                           note_verification=None if i == 6 else check, omit=i == 7))
    assert client.put(path + "?rev=0", json=doc).status_code == 200
    saved = client.get(path).json()["doc"]
    proof = client.post("/api/editor/preview", json=saved).text
    copy = epub.reading_copy(epub.make(Book.model_validate(saved), str(uuid4())))
    for html in (proof, copy):
        assert html.count("Açıklama") == 1 and "Açıklama 8" in html
        assert all(f"[{i}]" not in html for i in range(1, 8))
        assert "Özgün baskı" not in html
    saved["source"] = "Farklı baskı"
    assert "Açıklama" not in epub.proof(Book.model_validate(saved))


def test_s3_adapter(monkeypatch):
    calls = {}

    class S3:
        def put_object(self, **kw):
            calls.update(kw)

        def get_object(self, Bucket, Key):
            assert Bucket == calls["Bucket"] and Key == calls["Key"]
            return {"Body": BytesIO(calls["Body"])}

    monkeypatch.setattr(storage, "BUCKET", "test")
    monkeypatch.setattr(storage, "client", S3)
    storage.put("a.pdf", PDF, "application/pdf")
    assert storage.get("a.pdf") == PDF and "ACL" not in calls


def test_invalid_files(client):
    result = client.post(
        URL, data={"title": "X", "author": "Y"}, files={"file": ("x.pdf", b"not a pdf")}
    )
    assert result.status_code == 422
    path = upload(client)
    doc = client.get(path).json()["doc"]
    for pg in doc["pages"]:
        for b in pg["blocks"]:
            b["omit"] = True
    assert client.post("/api/editor/preview", json=doc).status_code == 422
    doc["layout"]["align"] = "unsafe"
    assert client.put(path + "?rev=0", json=doc).status_code == 422
