"""Learner evidence and permanent rewards for the original Class 5 mission."""

import json
import re
from .learning import words

MASTERY_THRESHOLD = 0.8
REWARDS = ("tree", "garden", "greenhouse")
STAGE_SKILLS = ("recognition", "recall", "phrase", "supported", "independent")

# Three activities per stage make the offer of greater independence evidence-based.
# Each tuple is a prompt, choices when appropriate, accepted concept groups, example, and hint.
ENGLISH = [
    [
        (
            "சூரிய ஒளிக்கு இணையான ஆங்கிலச் சொல் எது?",
            ["water", "sunlight", "leaf"],
            [["sunlight"]],
            "sunlight",
            "Sun என்றால் சூரியன்.",
        ),
        (
            "தண்ணீருக்கு இணையான ஆங்கிலச் சொல் எது?",
            ["oxygen", "leaf", "water"],
            [["water"]],
            "water",
            "Water என்ற சொல்லை நினைவுகூருங்கள்.",
        ),
        (
            "இலை என்பதன் ஆங்கிலச் சொல் எது?",
            ["leaf", "soil", "sun"],
            [["leaf"]],
            "leaf",
            "Leaf என்றால் இலை.",
        ),
    ],
    [
        (
            "தண்ணீர் என்பதை ஆங்கிலத்தில் நினைவுகூர்ந்து சொல்லுங்கள்.",
            [],
            [["water"]],
            "water",
            "இந்தச் சொல் W என்ற எழுத்தில் தொடங்கும்.",
        ),
        (
            "இலை என்பதை ஆங்கிலத்தில் நினைவுகூர்ந்து சொல்லுங்கள்.",
            [],
            [["leaf", "leaves"]],
            "leaf",
            "இந்தச் சொல் L என்ற எழுத்தில் தொடங்கும்.",
        ),
        (
            "சூரிய ஒளி என்பதை ஆங்கிலத்தில் நினைவுகூர்ந்து சொல்லுங்கள்.",
            [],
            [["sunlight", "sunshine"]],
            "sunlight",
            "Sun + light.",
        ),
    ],
    [
        (
            "“Leaves absorb light” என்றால் என்ன?",
            [
                "இலைகள் ஒளியை உறிஞ்சுகின்றன",
                "வேர்கள் ஒளியை வெளியிடுகின்றன",
                "இலைகள் மண்ணை உருவாக்குகின்றன",
            ],
            [["உறிஞ்சுகின்றன", "absorb light"]],
            "Leaves absorb light.",
            "Absorb என்றால் உறிஞ்சுதல்.",
        ),
        (
            "“Roots take in water” என்றால் என்ன?",
            ["வேர்கள் நீரை உறிஞ்சுகின்றன", "இலைகள் உலர்கின்றன", "நீர் ஆவியாகிறது"],
            [["வேர்கள் நீரை உறிஞ்சுகின்றன", "roots take in water"]],
            "Roots take in water.",
            "Roots என்றால் வேர்கள்.",
        ),
        (
            "“Release oxygen” என்றால் என்ன?",
            ["நீரை உறிஞ்சுதல்", "ஆக்சிஜனை வெளியிடுதல்", "ஒளியைப் பெறுதல்"],
            [["ஆக்சிஜனை வெளியிடுதல்", "release oxygen"]],
            "Plants release oxygen.",
            "Release என்றால் வெளியிடுதல்.",
        ),
    ],
    [
        (
            "வாக்கியத்தை நிறைவு செய்யுங்கள்: Plants use ____ to make food.",
            [],
            [["sunlight", "light", "sunshine"]],
            "Plants use sunlight to make food.",
            "சூரிய ஒளிக்கு ஆங்கிலத்தில் sunlight என்று பெயர்.",
        ),
        (
            "வாக்கியத்தை நிறைவு செய்யுங்கள்: Roots take in ____.",
            [],
            [["water"]],
            "Roots take in water.",
            "செடிக்கு ஊற்றும் திரவம் எது?",
        ),
        (
            "வாக்கியத்தை நிறைவு செய்யுங்கள்: Leaves release ____.",
            [],
            [["oxygen"]],
            "Leaves release oxygen.",
            "நாம் சுவாசிக்கப் பயன்படுத்தும் வாயு.",
        ),
    ],
    [
        (
            "செடி உணவு தயாரிப்பதில் ஒளியின் பங்கை உங்கள் சொந்த ஆங்கில வாக்கியத்தில் விளக்குங்கள்.",
            [],
            [
                ["plant", "plants", "leaf", "leaves"],
                ["use", "uses", "need", "needs", "absorb", "absorbs"],
                ["sunlight", "light"],
                ["food", "sugar", "sugars"],
            ],
            "Plants use sunlight to make food.",
            "Plants use … to … என்ற வடிவத்தில் முயலுங்கள்.",
        ),
        (
            "செடிக்கு நீர் எப்படிக் கிடைக்கிறது? ஆங்கிலத்தில் ஒரு வாக்கியம் சொல்லுங்கள்.",
            [],
            [
                ["roots", "root"],
                ["absorb", "absorbs", "take", "takes", "get", "gets"],
                ["water"],
            ],
            "Roots absorb water.",
            "Roots … water.",
        ),
        (
            "நிழலில் உணவு தயாரிப்பு ஏன் குறைகிறது? ஆங்கிலத்தில் விளக்குங்கள்.",
            [],
            [
                ["less", "little", "reduced"],
                ["light", "sunlight"],
                ["food", "sugar", "photosynthesis"],
            ],
            "With less light the plant makes less food.",
            "With less … the plant makes less …",
        ),
    ],
]


def schema(conn):
    conn.execute(
        "CREATE TABLE IF NOT EXISTS english(id TEXT PRIMARY KEY, lesson TEXT NOT NULL, body TEXT NOT NULL)"
    )
    conn.execute("""CREATE TABLE IF NOT EXISTS rewards(
        lesson TEXT NOT NULL, topic TEXT NOT NULL, reward TEXT, slot INTEGER UNIQUE,
        PRIMARY KEY(lesson,topic), CHECK(slot IS NULL OR slot BETWEEN 0 AND 5))""")
    conn.execute(
        "CREATE TABLE IF NOT EXISTS vocab(lesson TEXT, term TEXT, PRIMARY KEY(lesson,term))"
    )
    conn.execute("PRAGMA user_version=1")


def entitlements(conn):
    return [
        dict(zip(("lesson", "topic", "reward", "slot"), r))
        for r in conn.execute(
            "SELECT lesson,topic,reward,slot FROM rewards ORDER BY rowid"
        )
    ]


def english_activity(stage, i):
    prompt, choices, _, example, hint = ENGLISH[stage - 1][i]
    return dict(
        id=f"{stage}-{i}",
        ta=prompt,
        choices=choices,
        model=example,
        hint=hint,
        skill=STAGE_SKILLS[stage - 1],
    )


def english_score(answer, stage, i):
    seq = " " + " ".join(words(answer)) + " "
    if re.search(r"\b(no|not|never|isn't|doesn't|cannot)\b", answer, re.I):
        return False
    groups = ENGLISH[stage - 1][i][2]
    return all(
        any(" " + " ".join(words(alias)) + " " in seq for alias in aliases)
        for aliases in groups
    )


def science_mastery(attempts, questions):
    best = {}
    independent_reasoning = False
    kinds = {q["id"]: q.get("kind") for q in questions}
    for a in attempts:
        key = a["question"]
        if key not in kinds:
            continue
        best[key] = max(best.get(key, 0), a["earned"])
        if (
            kinds[key] in ("understanding", "application")
            and not a["guided"]
            and a["earned"] == a["max"]
        ):
            independent_reasoning = True
    total = sum(len(q["points"]) for q in questions)
    return (
        len(best) == len(questions)
        and len(best) >= 2
        and total > 0
        and sum(best.values()) / total >= MASTERY_THRESHOLD
        and independent_reasoning
    )


def history(conn, table, lesson=None):
    if table not in ("attempts", "english"):
        raise ValueError("Unknown evidence type")
    query = "SELECT body FROM " + table
    args = ()
    if lesson is not None:
        query += " WHERE lesson=?"
        args = (lesson,)
    return [
        json.loads(row[0]) for row in conn.execute(query + " ORDER BY rowid DESC", args)
    ]
