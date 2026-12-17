"""Page-aware extraction. Suggestions are labels, never deletions."""

import re
import unicodedata
from collections import Counter
from io import BytesIO
from threading import Lock

import pypdfium2 as pdf

from .model import Block, Page
from .storage import DATA

# PDFium is not thread safe, even across separate documents.
pdf_lock = Lock()
ocr_lock = Lock()
EDGE = re.compile(r"[-–—•\s]*(?:\d{1,5}|[ivxlcdm]{1,8})[-–—•\s]*$", re.IGNORECASE)
PREFACE = re.compile(
    r"(?:.*?\s+)?(?:[öo]n\s*s[öo]z[üu]?|sunu[şs]|takdim|mukaddime|yayıncıdan|yayınevinden)[:.]?$",
    re.IGNORECASE,
)
NOTE = re.compile(
    r"^(?:\[\d{1,3}\]|\(\d{1,3}\)|\*{1,3}|[¹²³⁴⁵⁶⁷⁸⁹⁰]+|\d{1,3}[.)]?\s+)\s*\S"
)
CHAPTER = re.compile(
    r"(?:(?:\w+\s+)?(?:bölüm|fasıl|kısım)(?:\s+.*)?|[IVXLC]+[.])$", re.IGNORECASE
)


def render(page, width):
    w, h = page.get_size()
    if min(w, h) <= 0:
        raise ValueError("Geçersiz PDF sayfa boyutu.")
    bitmap = page.render(scale=min(width / w, 3200 / max(h, w)))
    try:
        return bitmap.to_pil().convert("RGB")
    finally:
        bitmap.close()


def preview(content, n):
    with pdf_lock, pdf.PdfDocument(content) as doc:
        if not 1 <= n <= len(doc):
            raise IndexError()
        page = doc[n - 1]
        image = render(page, 1250)
        page.close()
    out = BytesIO()
    image.save(out, format="JPEG", quality=85)
    return out.getvalue()


def ocr(image):
    from tesserocr import PyTessBaseAPI

    folder = DATA / "ocr"
    if not (folder / "tur.traineddata").exists():
        raise ValueError(
            "Türkçe OCR modeli eksik. scripts/ocr.py dosyasını çalıştırın."
        )
    with ocr_lock, PyTessBaseAPI(path=str(folder), lang="tur") as api:
        api.SetImage(image)
        return api.GetUTF8Text(), api.MeanTextConf()


def spaced_text(textpage):
    """PDFium omits empty lines. Recover vertical paragraph spacing when
    character positions map unambiguously to the extracted text."""
    raw = textpage.get_text_range()
    if not raw or len(raw) != textpage.count_chars():
        return textpage.get_text_bounded()
    result = []
    bottom = None
    for line in re.finditer(r"[^\r\n]+", raw):
        i = line.start()
        _, y, _, _ = textpage.get_charbox(i)
        if bottom is not None and bottom - y > 2.05 * pdf.raw.FPDFText_GetFontSize(
            textpage, i
        ):
            result.append("")
        result.append(line[0])
        # A discretionary hyphen can hide a whole line in PDFium's stream.
        bottom = textpage.get_charbox(line.end() - 1)[1]
    return "\n".join(result)


def extract(content, progress, force_ocr=False):
    with pdf_lock:
        doc = pdf.PdfDocument(content)
    raw = []
    try:
        if not 1 <= len(doc) <= 1000:
            raise ValueError("PDF 1–1000 sayfa arasında olmalı.")
        progress(0, len(doc))
        for i in range(len(doc)):
            with pdf_lock:
                page = doc[i]
                textpage = page.get_textpage()
                text = spaced_text(textpage)
                textpage.close()
                needs_ocr = force_ocr or not re.search(r"[^\W\d_]", text)
                image = render(page, 1850) if needs_ocr else None
                page.close()
            confidence = None
            if image:
                text, confidence = ocr(image)
            raw.append((text, confidence))
            progress(i + 1, len(doc))
    finally:
        with pdf_lock:
            doc.close()
    return classify(raw)


def lines(text):
    text = unicodedata.normalize("NFC", text)
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]", "", text)
    return [" ".join(line.split()) for line in text.strip().splitlines()]


def classify(raw):
    pages = [lines(t) for t, _ in raw]
    repeats = Counter(s for p in pages for s in set(p[:1] + p[-2:]) if 2 < len(s) < 90)
    result = []
    for rows, (_, confidence) in zip(pages, raw):
        blocks = []
        prefix = False
        continued = False
        longest = max(map(len, rows), default=0)
        for i, s in enumerate(rows):
            if not s:
                continued = False
                continue
            edge = i == 0 or i >= len(rows) - 2
            kind = "body"
            if len(s) < 70 and PREFACE.fullmatch(s):
                kind, prefix = "preface", True
            elif CHAPTER.fullmatch(s):
                kind, prefix = "chapter", False
            elif edge and (EDGE.fullmatch(s) or repeats[s] >= 2):
                kind = "running"
            elif NOTE.match(s) and (
                i >= (len(rows) - 1) * 0.6 or s.startswith(("[", "*", "¹"))
            ):
                kind = "note"
            elif s.isupper() and len(s) < 75 and len(s) > 2:
                kind, prefix = "chapter", False
            elif prefix:
                kind = "preface"
            if (
                continued
                and kind in ("body", "preface")
                and not s.startswith(("—", "–", "- "))
                and blocks[-1].kind in (kind, "note")
            ):
                prev = blocks[-1]
                if prev.text.endswith(("-", "\xad")) and s[0].islower():
                    prev.text = prev.text[:-1] + s
                else:
                    prev.text += " " + s
            else:
                blocks.append(Block(kind=kind, text=s))
            continued = (
                not s.endswith((".", "!", "?", "…", "”", ":", "»"))
                or len(s) >= longest * 0.94
            )
            if (len(s) < 70 and PREFACE.fullmatch(s)) or (
                len(s) < longest * 0.65 and s[-1] not in "-,\xad"
            ):
                continued = False
        result.append(
            Page(blocks=blocks, ocr=confidence is not None, confidence=confidence)
        )
    return result
