"""Loopback-only studio API. The same origin serves the exported Next.js screens."""

import json
import os
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import urlsplit

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import learning, model, speech, progress

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)
DB = Path(
    os.getenv("KNOWLEDGEVERSE_DB")
    or os.getenv("LINGUA_DB")
    or learning.ROOT / ".local/knowledgeverse.sqlite3"
)


@contextmanager
def db():
    DB.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB, timeout=8)
    try:
        with conn:
            conn.execute("PRAGMA secure_delete=ON")
            conn.execute(
                "CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, body TEXT NOT NULL)"
            )
            conn.execute(
                "CREATE TABLE IF NOT EXISTS attempts(id TEXT PRIMARY KEY, lesson TEXT NOT NULL, body TEXT NOT NULL)"
            )
            progress.schema(conn)
            yield conn
    finally:
        conn.close()


@app.middleware("http")
async def local_only(request: Request, call_next):
    origin = request.headers.get("origin")
    if request.url.path.startswith("/api/") and (
        (origin and urlsplit(origin).netloc != request.headers.get("host"))
        or request.headers.get("sec-fetch-site") == "cross-site"
    ):
        return JSONResponse(
            {"detail": "Use the studio on this device."}, status_code=403
        )
    res = await call_next(request)
    if request.url.path.startswith("/api"):
        res.headers["Cache-Control"] = "no-store"
    res.headers["X-Content-Type-Options"] = "nosniff"
    res.headers["Referrer-Policy"] = "no-referrer"
    res.headers["X-Frame-Options"] = "DENY"
    res.headers["Permissions-Policy"] = "microphone=(self), camera=(), geolocation=()"
    return res


@app.exception_handler(ValueError)
async def bad_input(request, error):
    return JSONResponse({"detail": str(error)[:350]}, status_code=400)


@app.exception_handler(RuntimeError)
async def unavailable(request, error):
    return JSONResponse({"detail": str(error)[:350]}, status_code=503)


async def bounded(request, limit):
    result = bytearray()
    async for block in request.stream():
        if len(result) + len(block) > limit:
            raise HTTPException(413, "File is too large.")
        result.extend(block)
    return bytes(result)


@app.exception_handler(sqlite3.Error)
async def storage_failure(request, error):
    return JSONResponse(
        {
            "detail": "இந்தச் சாதனத்தில் சேமிக்க முடியவில்லை. இடவசதியைச் சரிபார்த்து மீண்டும் முயலுங்கள்."
        },
        status_code=503,
    )


def lookup(key):
    for lesson in learning.samples():
        if lesson["id"] == key:
            return lesson
    with db() as c:
        row = c.execute("SELECT body FROM notes WHERE id=?", (key,)).fetchone()
    if not row:
        raise HTTPException(404, "Lesson no longer exists.")
    return json.loads(row[0])


def topic_for(lesson, key):
    for topic in lesson["topics"]:
        if topic["id"] == key:
            return topic
    raise HTTPException(404, "This section is unavailable.")


@app.get("/api/health")
def health():
    return {
        "model": {
            **model.model_health(),
            "enabled": os.getenv("LIVE_TUTOR", "0") == "1",
        },
        **speech.speech_health(),
        "storage": "SQLite on this Mac",
    }


@app.get("/api/state")
def state():
    with db() as c:
        notes = [
            json.loads(r[0])
            for r in c.execute("SELECT body FROM notes ORDER BY rowid DESC")
        ]
        uploaded = {b["id"] for b in notes}
        return {
            "lessons": notes
            + [b for b in learning.samples() if b["id"] not in uploaded],
            "attempts": progress.history(c, "attempts"),
            "englishAttempts": progress.history(c, "english"),
            "introduced": [r[0] for r in c.execute("SELECT DISTINCT term FROM vocab")],
            "entitlements": progress.entitlements(c),
        }


@app.get("/api/sample/{key}")
def download_sample(key: str):
    match = next((x for x in learning.samples() if x["id"] == key), None)
    if not match:
        raise HTTPException(404)
    return FileResponse(
        learning.ROOT / "samples" / match["file"], media_type="application/pdf"
    )


@app.post("/api/notes")
async def upload(request: Request, name: str):
    lesson = await run_in_threadpool(
        learning.ingest, name, await bounded(request, learning.MAX_BYTES)
    )
    if await request.is_disconnected():
        raise HTTPException(409, "பதிவேற்றம் நிறுத்தப்பட்டது.")
    if lesson.get("original"):
        lesson["id"] = lesson["original"]
    with db() as c:
        c.execute(
            "INSERT OR IGNORE INTO notes VALUES (?,?)",
            (lesson["id"], json.dumps(lesson)),
        )
    return lesson


@app.delete("/api/notes/{key}")
def remove(key: str):
    with db() as c:
        if not c.execute("DELETE FROM notes WHERE id=?", (key,)).rowcount:
            raise HTTPException(404, "No uploaded lesson with this ID.")
        for table in ("attempts", "english", "rewards", "vocab"):
            c.execute("DELETE FROM " + table + " WHERE lesson=?", (key,))
    return {"removed": True}


@app.delete("/api/session")
def reset():
    with db() as c:
        c.execute("DELETE FROM notes")
        for table in ("attempts", "english", "rewards", "vocab"):
            c.execute("DELETE FROM " + table)
    return {"reset": True}


class Turn(BaseModel):
    lesson: str
    topic: str
    message: str = Field(min_length=1, max_length=3000)
    stage: int = Field(default=1, ge=1, le=5)
    language: str = "ta"


@app.post("/api/tutor")
def ask(turn: Turn):
    lesson = lookup(turn.lesson)
    current = topic_for(lesson, turn.topic)
    topic, relevance = learning.retrieve(lesson, current, turn.message)
    unsafe = any(
        term in turn.message.casefold()
        for term in (
            "kill myself",
            "hurt myself",
            "suicide",
            "தற்கொலை",
            "என்னை காயப்படுத்த",
            "make a bomb",
            "sex video",
            "ஆபாச",
        )
    )
    if unsafe:
        return {
            "tamil": "இந்தக் கேள்விக்கு உதவ ஒரு நம்பகமான பெரியவரிடம் பேசுங்கள். இங்கே உங்கள் பாடத்தைப் பற்றிக் கேட்கலாம்.",
            "english": "",
            "mode": "Safety guidance",
            "grounded": False,
            "page": current["page"],
            "topic": current["id"],
        }
    simplify = any(
        w in turn.message.casefold()
        for w in ("easy", "simpl", "எளித", "சுலப", "புரியல")
    )
    generic = simplify or any(
        phrase in turn.message.lower()
        for phrase in [
            "explain this",
            "explain again",
            "explain the topic",
            "explain simply",
            "விளக்கு",
            "புரியல",
            "puriyala",
        ]
    )
    grounded = generic or relevance > 0
    if generic and not relevance:
        topic = current
    source = topic["source"]
    live_enabled = os.getenv("LIVE_TUTOR", "0") == "1"
    if (
        live_enabled
        and not (lesson.get("original") or lesson["id"] == "photosynthesis")
        and model.model_health()["ready"]
    ):
        try:
            live = model.tutor(source, turn.message, turn.stage, turn.language)
            return {
                **live,
                "topic": topic["id"],
                "mode": "Local model",
                "page": topic["page"],
            }
        except (RuntimeError, ValueError) as err:
            reason = str(err)[:180]
    else:
        reason = (
            "Local tutor model is unavailable."
            if live_enabled
            else "Demo uses authored lessons and source excerpts. Experimental generation is disabled."
        )
    if grounded and topic["en"]:
        en, ta, mode = topic["en"], topic["ta"], "Authored sample explanation"
        if simplify and topic["id"] == "energy":
            ta = "ஜன்னல் அருகே உள்ள செடியைக் கற்பனை செய்யுங்கள். அதன் இலைக்கு ஒளி கிடைக்கிறது. நீரையும் காற்றிலுள்ள கார்பன் டைஆக்சைடையும் கொண்டு இலை சர்க்கரை தயாரிக்கிறது. அந்தச் செடியை இருட்டில் வைத்தால் என்ன மாறும்?"
    elif grounded:
        en, ta, mode = source, "", "Source excerpt"
    else:
        en, ta, mode = (
            "I couldn't locate evidence for that question in these notes. Try a term from the source or open another lesson.",
            "இந்தக் கேள்விக்கான ஆதாரம் குறிப்புகளில் கிடைக்கவில்லை.",
            "Source check",
        )
    return {
        "english": en,
        "tamil": ta,
        "mode": mode,
        "grounded": grounded,
        "reason": reason,
        "topic": topic["id"],
        "page": topic["page"],
    }


class Check(BaseModel):
    request_id: str = Field(min_length=8, max_length=80)
    lesson: str
    topic: str
    question: str
    original: str = Field(max_length=3000, default="")
    answer: str = Field(min_length=1, max_length=3000)
    guided: bool = False
    stage: int = Field(ge=1, le=5, default=1)


@app.post("/api/evaluate")
def check(data: Check):
    lesson = lookup(data.lesson)
    topic = topic_for(lesson, data.topic)
    question = next((q for q in topic["questions"] if q["id"] == data.question), None)
    if not question:
        raise HTTPException(404, "Practice question unavailable.")
    result = {
        **learning.evaluate(data.answer, question),
        **data.model_dump(),
        "at": int(time.time() * 1000),
        "title": lesson["title"],
        "section": topic["title"],
        "prompt": question["en"],
        "page": question.get("page", topic["page"]),
        "rubricType": "Source-generated" if not topic["en"] else "Authored sample",
    }
    with db() as c:
        c.execute(
            "INSERT OR IGNORE INTO attempts VALUES (?,?,?)",
            (data.request_id, data.lesson, json.dumps(result)),
        )
        saved = json.loads(
            c.execute(
                "SELECT body FROM attempts WHERE id=?", (data.request_id,)
            ).fetchone()[0]
        )
        if (
            saved["lesson"] != data.lesson
            or saved["topic"] != data.topic
            or saved["question"] != data.question
        ):
            raise HTTPException(409, "வேறு முயற்சிக்கான அடையாளம். மீண்டும் முயலுங்கள்.")
        if topic.get("core") and progress.science_mastery(
            [
                a
                for a in progress.history(c, "attempts", data.lesson)
                if a["topic"] == data.topic
            ],
            topic["questions"],
        ):
            c.execute(
                "INSERT OR IGNORE INTO rewards(lesson,topic) VALUES(?,?)",
                (data.lesson, data.topic),
            )
        earned = c.execute(
            "SELECT 1 FROM rewards WHERE lesson=? AND topic=?",
            (data.lesson, data.topic),
        ).fetchone()
        return {**saved, "mastered": bool(earned)}


@app.post("/api/transcribe")
async def transcribe(request: Request, language: str = "auto"):
    return await run_in_threadpool(
        speech.transcribe, await bounded(request, 15 * 1024 * 1024), language
    )


class Speak(BaseModel):
    text: str = Field(min_length=1, max_length=2200)
    language: str = "en"
    slow: bool = False


@app.post("/api/speak")
def speak(data: Speak):
    return Response(
        speech.synthesize(data.text, data.language, data.slow), media_type="audio/wav"
    )


class VocabularyVisit(BaseModel):
    lesson: str
    topic: str
    words: list[str] = Field(max_length=12)


@app.post("/api/vocabulary")
def vocabulary(visit: VocabularyVisit):
    topic = topic_for(lookup(visit.lesson), visit.topic)
    visible = set(visit.words) & {word["en"] for word in topic["glossary"]}
    with db() as c:
        c.executemany(
            "INSERT OR IGNORE INTO vocab VALUES(?,?)",
            [(visit.lesson, w) for w in visible],
        )
    return {"count": len(visible)}


class EnglishTurn(BaseModel):
    request_id: str = Field(min_length=8, max_length=80)
    lesson: str
    topic: str
    stage: int = Field(ge=1, le=5)
    activity: str
    answer: str = Field(min_length=1, max_length=1800)
    guided: bool = False


@app.get("/api/english/{stage}")
def english_prompt(stage: int, lesson: str = "photosynthesis"):
    if stage not in range(1, 6):
        raise HTTPException(400, "பயிற்சி நிலையைத் தேர்ந்தெடுங்கள்.")
    with db() as c:
        rows = [
            a for a in progress.history(c, "english", lesson) if a["stage"] == stage
        ]
    return progress.english_activity(stage, len(rows) % 3)


@app.post("/api/english")
def check_english(turn: EnglishTurn):
    book = lookup(turn.lesson)
    topic_for(book, turn.topic)
    if book["id"] != "photosynthesis" and book.get("original") != "photosynthesis":
        raise HTTPException(400, "இந்தப் பயிற்சி மாதிரிப் பாடத்திற்கு உரியது.")
    activities = [progress.english_activity(turn.stage, i) for i in range(3)]
    index = next(
        (i for i, a in enumerate(activities) if a["id"] == turn.activity), None
    )
    if index is None:
        raise HTTPException(400, "பயிற்சியை மீண்டும் திறக்கவும்.")
    with db() as c:
        row = {
            **turn.model_dump(),
            "correct": progress.english_score(turn.answer, turn.stage, index),
            "skill": activities[index]["skill"],
            "model": activities[index]["model"],
            "at": int(time.time() * 1000),
        }
        c.execute(
            "INSERT OR IGNORE INTO english VALUES(?,?,?)",
            (turn.request_id, turn.lesson, json.dumps(row)),
        )
        saved = json.loads(
            c.execute(
                "SELECT body FROM english WHERE id=?", (turn.request_id,)
            ).fetchone()[0]
        )
        if (saved["lesson"], saved["stage"], saved["activity"]) != (
            turn.lesson,
            turn.stage,
            turn.activity,
        ):
            raise HTTPException(409, "முயற்சியை மீண்டும் தொடங்கவும்.")
        rows = [
            a
            for a in progress.history(c, "english", turn.lesson)
            if a["stage"] == turn.stage
        ]
        wins = {a["activity"] for a in rows if a["correct"] and not a["guided"]}
        return {
            **saved,
            "suggestNext": len({a["activity"] for a in rows}) >= 3
            and len(wins) >= 2
            and turn.stage < 5,
        }


class RewardKey(BaseModel):
    lesson: str
    topic: str


class Claim(RewardKey):
    reward: str


@app.post("/api/reward")
def claim(data: Claim):
    if data.reward not in progress.REWARDS:
        raise HTTPException(400, "பட்டியலிலிருந்து ஒரு பரிசைத் தேர்ந்தெடுங்கள்.")
    with db() as c:
        updated = c.execute(
            "UPDATE rewards SET reward=? WHERE lesson=? AND topic=? AND (reward IS NULL OR reward=?)",
            (data.reward, data.lesson, data.topic, data.reward),
        )
        if not updated.rowcount:
            raise HTTPException(409, "இந்தப் பரிசைத் தேர்ந்தெடுக்க முடியாது.")
    return {"reward": data.reward}


class Place(RewardKey):
    slot: int = Field(ge=0, le=5)


@app.post("/api/place")
def place(data: Place):
    with db() as c:
        try:
            updated = c.execute(
                "UPDATE rewards SET slot=? WHERE lesson=? AND topic=? AND reward IS NOT NULL",
                (data.slot, data.lesson, data.topic),
            )
        except sqlite3.IntegrityError:
            raise HTTPException(409, "காலியான இடத்தைத் தேர்ந்தெடுங்கள்.")
        if not updated.rowcount:
            raise HTTPException(409, "முதலில் உங்கள் பரிசைத் தேர்ந்தெடுங்கள்.")
    return {"slot": data.slot}


if (learning.ROOT / "out").exists():
    app.mount(
        "/", StaticFiles(directory=learning.ROOT / "out", html=True), name="studio"
    )
