"""Install the pinned Turkish language data for offline OCR."""

import hashlib
import os
import urllib.request
from pathlib import Path

dest = Path(os.environ.get("ACIK_DATA", "data")) / "ocr/tur.traineddata"
digest = "7393381111e1152420fc4092cb44eef4237580d21b92bf30d7d221aad192c6b7"
if not dest.exists() or hashlib.sha256(dest.read_bytes()).hexdigest() != digest:
    with urllib.request.urlopen(
        "https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/tur.traineddata",
        timeout=60,
    ) as response:
        content = response.read()
    if hashlib.sha256(content).hexdigest() != digest:
        raise ValueError("Türkçe modelin sağlama toplamı uyuşmuyor.")
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(content)
print(dest)
