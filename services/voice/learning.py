"""Document-grounded study and transparent formative checks, all on the device."""

import hashlib
import io
import json
import re
import unicodedata
import uuid
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[2]
MAX_BYTES = 10 * 1024 * 1024
STOP = set(
    "about again an and are as at can do does english explain for from how in is it me my of on or please simple so tell that the their this to what which why with na enna ah sollunga la எனக்கு என்ன எப்படி ஒரு".split()
)


def levels_for(page_count, topics, skipped=()):
    return [
        {
            "number": (start - 1) // 20 + 1,
            "start": start,
            "end": min(start + 19, page_count),
            "topics": [t["id"] for t in topics if start <= t["page"] < start + 20],
            "blankPages": [n for n in skipped if start <= n < start + 20],
        }
        for start in range(1, page_count + 1, 20)
    ]


def samples():
    book = json.loads((ROOT / "samples/plants.json").read_text())
    book["levels"] = levels_for(book["pageCount"], book["topics"])
    return [book]


def words(text):
    return re.findall(
        r"[a-z0-9]+|[\u0b80-\u0bff]+", unicodedata.normalize("NFKC", text).lower()
    )


def chunks(text, size=1150):
    remaining = " ".join(text.split())
    while remaining:
        cut = (
            len(remaining) if len(remaining) <= size else remaining.rfind(" ", 0, size)
        )
        cut = cut if cut > 0 else size
        yield remaining[:cut]
        remaining = remaining[cut:].lstrip()


def upload_question(source, index):
    sentences = re.split(r"(?<=[.!?।])\s+", source)
    sentence = next((s for s in sentences if len(words(s)) >= 4), sentences[0])
    terms = [w for w in words(sentence) if len(w) >= 3 and w not in STOP]
    term = max(terms, key=len) if terms else words(sentence)[0]
    gap = re.sub(re.escape(term), "____", sentence, flags=re.I, count=1)
    return {
        "id": f"recall-{index}",
        "en": f"Which term completes the source sentence? {gap}",
        "ta": f"கோடிட்ட இடத்தில் எந்தச் சொல் வரும்? {gap}",
        "marks": 1,
        "model": sentence,
        "points": [{"label": f"Recall the source term “{term}”", "aliases": [term]}],
    }


def ingest(name, data):
    if not data or len(data) > MAX_BYTES:
        raise ValueError("10 MB வரை உள்ள காலியாக இல்லாத கோப்பைத் தேர்ந்தெடுங்கள்.")
    name = Path(name.replace("\\", "/")).name[:160]
    suffix = Path(name).suffix.lower()
    if suffix == ".pdf":
        if not data[:1024].lstrip().startswith(b"%PDF-"):
            raise ValueError("இந்தக் கோப்பு செல்லுபடியாகும் PDF அல்ல.")
        try:
            reader = PdfReader(io.BytesIO(data))
            if reader.is_encrypted:
                raise ValueError("கடவுச்சொல் பாதுகாப்பை நீக்கி PDF நகலைப் பதிவேற்றுங்கள்.")
            if len(reader.pages) > 400:
                raise ValueError("400 பக்கங்கள் வரை உள்ள PDF கோப்பைத் தேர்ந்தெடுங்கள்.")
            pages = [p.extract_text() or "" for p in reader.pages]
        except ValueError:
            raise
        except Exception as error:
            raise ValueError(
                "PDF-ஐப் படிக்க முடியவில்லை. உரை உள்ள புதிய நகலைப் பதிவேற்றுங்கள்."
            ) from error
    elif suffix == ".txt":
        try:
            pages = [data.decode("utf-8-sig")]
        except UnicodeDecodeError as error:
            raise ValueError("Save your TXT notes as UTF-8.") from error
        if any(ord(c) < 32 and c not in "\n\r\t\f" for c in pages[0]):
            raise ValueError("This file contains binary data. Choose UTF-8 text.")
    else:
        raise ValueError("உரை உள்ள PDF அல்லது UTF-8 TXT கோப்பைத் தேர்ந்தெடுங்கள்.")
    if sum(map(len, pages)) > 350_000:
        raise ValueError("கோப்பை 3,50,000 எழுத்துகளுக்குக் குறைவான பகுதிகளாகப் பிரியுங்கள்.")
    key = "note-" + hashlib.sha256(data).hexdigest()[:20]
    for lesson in samples():
        if (
            suffix == ".pdf"
            and data == (ROOT / "samples" / lesson["file"]).read_bytes()
        ):
            return {
                **lesson,
                "id": key,
                "file": name,
                "original": lesson["id"],
                "uploaded": True,
            }
    topics = []
    for page, raw in enumerate(pages, 1):
        for index, source in enumerate(chunks(raw), 1):
            if not words(source):
                continue
            heading = next(
                (line.strip() for line in raw.splitlines() if line.strip()), ""
            )
            title = (
                heading
                if index == 1 and 2 <= len(heading) <= 65
                else f"பக்கம் {page} · பகுதி {index}"
            )
            topics.append(
                {
                    "id": f"p{page}-{index}",
                    "page": page,
                    "title": title,
                    "source": source,
                    "en": "",
                    "ta": "",
                    "glossary": [],
                    "questions": [upload_question(source, len(topics))],
                }
            )
    if not topics:
        raise ValueError(
            "தேர்ந்தெடுக்கக்கூடிய தமிழ் அல்லது ஆங்கில உரை கிடைக்கவில்லை. படமாக ஸ்கேன் செய்யப்பட்ட PDF-ஐப் படிக்க இயலாது. உரை உள்ள PDF-ஐத் தேர்ந்தெடுங்கள்."
        )
    skipped = [i for i, p in enumerate(pages, 1) if not words(p)]
    return {
        "id": key,
        "title": Path(name).stem,
        "file": name,
        "subject": "Your notes",
        "description": f"{len(topics)} source sections",
        "topics": topics,
        "uploaded": True,
        "skipped": skipped,
        "pageCount": len(pages),
        "levels": levels_for(len(pages), topics, skipped),
    }


def retrieve(lesson, current, query):
    terms = set(words(query)) - STOP

    def score(topic):
        weighted = set(words(topic["title"])) | {
            w
            for pair in topic["glossary"]
            for value in pair.values()
            for w in words(value)
        }
        common = terms & set(words(topic["source"] + " " + topic["ta"]))
        return 3 * len(terms & weighted) + len(common)

    level = (current["page"] - 1) // 20
    ranked = sorted(
        (t for t in lesson["topics"] if (t["page"] - 1) // 20 == level),
        key=lambda t: (score(t), t["id"] == current["id"]),
        reverse=True,
    )
    return ranked[0], score(ranked[0])


def evaluate(answer, question):
    tokens = words(answer)
    if not tokens:
        raise ValueError("Enter a Tamil, Tanglish or English answer first.")
    negations = {"not", "never", "no", "isnt", "doesnt", "இல்லை", "illa", "illai"}
    negative = bool(negations & set(tokens)) or bool(
        re.search(r"n['’]t\b", answer.lower())
    )
    evidence = []
    for point in question["points"]:
        found = None
        for alias in point["aliases"]:
            target = words(alias)
            for i in range(len(tokens) - len(target) + 1):
                span = tokens[i : i + len(target)]
                match = span == target or (
                    len(target) == 1
                    and len(target[0]) >= 3
                    and "\u0b80" <= target[0][0] <= "\u0bff"
                    and span[0].startswith(target[0])
                )
                if match and not negative:
                    found = " ".join(span)
                    break
            if found:
                break
        evidence.append({"point": point["label"], "evidence": found})
    english_words = [w for w in tokens if re.fullmatch("[a-z]+", w)]
    verbs = set(
        "is are was were use uses used absorb absorbs capture captures get gets make makes provides provide powers can will has have ensures requires stays prevents prevents stores remains releases enters takes helps must do does".split()
    )
    english = None
    tip = "Try the model sentence aloud when you're ready. Your concept points are recorded separately."
    if len(english_words) >= 3 and len(english_words) == len(tokens):
        indicators = [
            len(english_words) >= 4,
            bool(verbs & set(english_words)),
            any(w in words(question["model"]) and w not in STOP for w in english_words),
        ]
        english = sum(indicators)
        tip = (
            "Name the subject and add a verb, for example “Plants use …”."
            if not indicators[1]
            else "Add the key term from your notes to make the idea more precise."
            if not indicators[2]
            else "Try explaining the same idea in a fresh sentence."
        )
    return {
        "earned": sum(bool(x["evidence"]) for x in evidence),
        "max": len(evidence),
        "evidence": evidence,
        "english": english,
        "tip": tip,
        "model": question["model"],
        "caution": "A negative statement needs a human check." if negative else "",
        "id": uuid.uuid4().hex,
    }
