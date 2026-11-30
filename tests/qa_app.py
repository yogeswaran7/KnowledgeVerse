"""Disposable browser-test entry point. Never imported by the product server."""

import os
from pathlib import Path

from fastapi import FastAPI
from services.voice.main import app as product

nonce = os.environ["KV_BROWSER_QA"]
db_path = Path(os.environ["LINGUA_DB"])
if db_path.name != "qa.sqlite" or not nonce:
    raise RuntimeError("Browser tests need a disposable QA database.")

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.get("/qa/identity")
def identity():
    return {"session": nonce}


app.mount("/", product)
