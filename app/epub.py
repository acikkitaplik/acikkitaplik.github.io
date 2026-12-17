"""One rendering path for the editor proof and the reflowable EPUB."""

import re
from datetime import UTC, datetime
from html import escape
from io import BytesIO
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

from .model import Book

XML = '<?xml version="1.0" encoding="utf-8"?>'
CONTAINER = (
    XML
    + """<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles><rootfile full-path="EPUB/book.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>"""
)
REF = re.compile(r"\[\d{1,3}\]|[¹²³⁴⁵⁶⁷⁸⁹⁰]+")


def reading_copy(data):
    """Read only the released text and stylesheet, never the editable draft."""
    with ZipFile(BytesIO(data)) as z:
        doc = z.read("EPUB/text.xhtml").decode()
        style = z.read("EPUB/style.css").decode()
    body = doc[doc.index("<html") :]
    return "<!DOCTYPE html>" + body.replace(
        '<link rel="stylesheet" type="text/css" href="style.css"/>',
        '<meta charset="utf-8"/><style>' + style + "</style>",
    )


def css(book):
    s = book.layout
    return f"""
body {{font-family:{s.font};font-size:{s.size}%;line-height:{s.leading};margin:5%;}}
h1,h2,h3 {{line-height:1.25;text-align:center;break-after:avoid;}}
h2 {{margin-top:2em;break-before:page;}}
p {{text-indent:{s.indent}em;text-align:{s.align};margin:{s.spacing}em 0;orphans:2;widows:2;}}
h2+p,h3+p,.by {{text-indent:0;}}
.by {{text-align:center;}}
aside,footer {{margin:1.5em 0;font-size:0.85em;border-top:1px solid;padding-top:.5em;}}
blockquote {{font-style:italic;}}
.verse {{white-space:pre-wrap;margin:1em;}}
"""


def content(book: Book):
    # Never link an excluded note or guess between duplicate markers.
    pieces = []
    for n, page in enumerate(book.pages):
        notes = {}
        for j, b in enumerate(page.blocks):
            if b.kind == "note" and (marker := REF.match(b.text.strip())):
                notes[marker[0]] = (
                    f"n{n}-{j}" if marker[0] not in notes and book.includes(b) else None
                )
        for j, b in enumerate(page.blocks):
            if not book.includes(b):
                continue
            t = b.text.strip()
            if b.kind != "note":

                def reference(m, notes=notes):
                    if m[0] not in notes:
                        return m[0]
                    link = notes[m[0]]
                    if link is None:
                        return ""
                    return f'<a epub:type="noteref" href="#{link}">{m[0]}</a>'

                t = REF.sub(reference, escape(t))
            else:
                t = escape(t)
            if b.kind == "join" and pieces and pieces[-1][0] == "body":
                prev = pieces[-1][1]
                pieces[-1][1] = (prev[:-1] if prev.endswith("-") else prev + " ") + t
            else:
                pieces.append(
                    [
                        "body" if b.kind == "join" else b.kind,
                        t,
                        f"n{n}-{j}",
                        b.text.strip(),
                    ]
                )
    if not pieces:
        raise ValueError("Kitapta yayımlanabilir metin bulunmuyor.")
    toc = []
    body = [
        f'<h1 id="title">{escape(book.title)}</h1>',
        f'<p class="by">{escape(book.author)}</p>',
    ]
    for i, (kind, t, note_id, plain) in enumerate(pieces):
        tag = {
            "chapter": "h2",
            "sub": "h3",
            "quote": "blockquote",
            "note": "aside",
            "verse": "div",
        }.get(kind, "p")
        if kind == "chapter":
            toc.append((f"b{i}", escape(plain)))
        text = t.replace("\n", "<br/>")
        attrs = (
            f'id="{note_id}" epub:type="footnote"' if kind == "note" else f'id="b{i}"'
        )
        body.append(f'<{tag} {attrs} class="{kind}">{text}</{tag}>')
    if book.source.strip():
        body.append(f"<footer>Kaynak: {escape(book.source)}</footer>")
    return "\n".join(body), toc or [("title", escape(book.title))]


def html(title, body, head):
    return f"""<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="tr" xml:lang="tr">
<head><title>{escape(title)}</title>{head}</head><body>{body}</body></html>"""


def proof(book):
    body, _ = content(book)
    return "<!DOCTYPE html>" + html(
        book.title, body, '<meta charset="utf-8"/><style>' + css(book) + "</style>"
    )


def make(book: Book, key: str):
    body, toc = content(book)
    links = "".join(
        f'<li><a href="text.xhtml#{i}">{label}</a></li>' for i, label in toc
    )
    nav = '<nav epub:type="toc"><h1>İçindekiler</h1><ol>' + links + "</ol></nav>"
    head = '<link rel="stylesheet" type="text/css" href="style.css"/>'
    stamp = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    opf = (
        XML
        + f"""<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="tr">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="id">urn:uuid:{key}</dc:identifier>
<dc:title>{escape(book.title)}</dc:title><dc:creator>{escape(book.author)}</dc:creator>
<dc:language>tr</dc:language><meta property="dcterms:modified">{stamp}</meta>
</metadata><manifest>
<item id="nav" properties="nav" href="nav.xhtml" media-type="application/xhtml+xml"/>
<item id="main" href="text.xhtml" media-type="application/xhtml+xml"/>
<item id="style" href="style.css" media-type="text/css"/>
</manifest><spine><itemref idref="main"/></spine></package>"""
    )
    buf = BytesIO()
    with ZipFile(buf, "w", compression=ZIP_DEFLATED) as z:
        z.writestr("mimetype", "application/epub+zip", compress_type=ZIP_STORED)
        z.writestr("META-INF/container.xml", CONTAINER)
        z.writestr("EPUB/book.opf", opf)
        z.writestr("EPUB/style.css", css(book))
        z.writestr("EPUB/nav.xhtml", XML + html("İçindekiler", nav, head))
        z.writestr("EPUB/text.xhtml", XML + html(book.title, body, head))
    return buf.getvalue()
