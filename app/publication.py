"""Materialize only approved, versioned public files. Never expose the source tree."""
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from uuid import UUID

from . import epub, storage

PUBLIC = storage.ROOT / 'static/books'
PREVIEW = storage.ROOT / 'dist/books'


def atomic(path: Path, data: bytes):
    path.parent.mkdir(parents=True,exist_ok=True)
    with NamedTemporaryFile(dir=path.parent,delete=False) as tmp:
        tmp.write(data)
    temp=Path(tmp.name)
    temp.chmod(0o644)
    temp.replace(path)


def publish(key, item=None, data=None):
    """Update a single book while retaining existing static catalogue entries."""
    key=str(UUID(key))
    index=PUBLIC / 'catalog.json'
    catalog=json.loads(index.read_text('utf8')) if index.exists() else []
    previous=next((b for b in catalog if b['id']==key),None)
    catalog=[b for b in catalog if b['id']!=key]
    if item:
        catalog.insert(0,item)
        body=epub.reading_copy(data).encode()
    manifest=(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n').encode()
    # The publication transaction holds a SQLite write lock during this operation.
    roots=[PUBLIC]
    if (PREVIEW.parent / 'index.html').exists():
        roots.append(PREVIEW)
    for folder in roots:
        if item:
            base=folder / f"{key}-{item['rev']}"
            atomic(base.with_suffix('.epub'),data)
            atomic(base.with_suffix('.html'),body)
        atomic(folder/'catalog.json',manifest)
        if previous and (not item or previous['rev']!=item['rev']):
            base=folder / f"{key}-{int(previous['rev'])}"
            for ext in ('.html','.epub'):
                base.with_suffix(ext).unlink(missing_ok=True)

