import os
from functools import cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = Path(os.getenv("ACIK_DATA", ROOT / "data"))
BUCKET = os.getenv("ACIK_BUCKET")


@cache
def client():
    import boto3

    return boto3.client("s3", endpoint_url=os.getenv("ACIK_ENDPOINT"))


def put(key: str, content: bytes, mime: str):
    if BUCKET:
        client().put_object(Bucket=BUCKET, Key=key, Body=content, ContentType=mime)
    else:
        path = DATA / key
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)


def get(key: str) -> bytes:
    if BUCKET:
        stream = client().get_object(Bucket=BUCKET, Key=key)["Body"]
        try:
            return stream.read()
        finally:
            stream.close()
    return (DATA / key).read_bytes()
