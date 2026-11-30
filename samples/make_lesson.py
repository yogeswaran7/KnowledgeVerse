"""Regenerate the original Class 5 lesson and textbook with PyMuPDF's HTML shaper."""

import json
from pathlib import Path
from html import escape

HERE = Path(__file__).resolve().parent


def point(label, *aliases):
    return {"label": label, "aliases": list(aliases)}


def question(key, en, ta, kind, hint, choices, model, *points):
    return dict(
        id=key,
        en=en,
        ta=ta,
        kind=kind,
        hint=hint,
        choices=choices,
        model=model,
        points=list(points),
        marks=len(points),
    )


light = point(
    "சூரிய ஒளி",
    "sunlight",
    "sun",
    "light",
    "solar energy",
    "சூரிய ஒளி",
    "சூரியன்",
    "ஒளி",
    "வெயில்",
    "veyil",
    "sooriya oli",
)
water = point(
    "தண்ணீர்", "water", "h2o", "நீர்", "தண்ணீர்", "தண்ணி", "thanni", "neer", "நீரும்", "தண்ணீரும்"
)
carbon = point(
    "கார்பன் டைஆக்சைடு",
    "carbon dioxide",
    "co2",
    "கார்பன் டைஆக்சைடு",
    "கார்பன் டை ஆக்சைடு",
    "கரியமில வாயு",
    "கார்பன் டைஆக்சைடும்",
    "கார்பன் டை ஆக்சைடும்",
)
less = point(
    "உணவு தயாரிப்பு குறைதல்",
    "less food",
    "less sugar",
    "little sugar",
    "less glucose",
    "slows",
    "slower",
    "குறையும்",
    "குறைகிறது",
    "குறைவாக",
    "குறையும்",
    "மெதுவாக",
    "குறைந்து",
)
questions = [
    question(
        "sunlight",
        "What provides energy for a plant to make food?",
        "செடி உணவு தயாரிக்க ஆற்றல் எதிலிருந்து கிடைக்கிறது?",
        "recall",
        "ஜன்னல் அருகே செடியின் இலைகளில் என்ன படுகிறது?",
        ["சூரிய ஒளி", "மண்ணில் உள்ள கற்கள்", "காற்றின் ஓசை"],
        "Plants use sunlight to make food.",
        light,
    ),
    question(
        "materials",
        "Which two materials does a leaf use to make sugar?",
        "இலை சர்க்கரை தயாரிக்கப் பயன்படுத்தும் இரண்டு பொருட்கள் எவை?",
        "understanding",
        "ஒன்று வேர் வழியாகவும் மற்றொன்று காற்றிலிருந்தும் வருகிறது.",
        ["ஆக்சிஜனும் மணலும்", "நீரும் கார்பன் டைஆக்சைடும்", "உப்பும் மண்ணும்"],
        "Leaves use water and carbon dioxide to make sugar.",
        water,
        carbon,
    ),
    question(
        "shade",
        "A screen blocks most light from one plant. What changes and why?",
        "ஒரு செடிக்கு நிழல் அதிகமாகிறது. அதன் உணவு தயாரிப்பில் என்ன மாற்றம் வரும்? ஏன்?",
        "application",
        "பச்சையம் எந்த ஆற்றலைப் பெறுகிறது என்று யோசியுங்கள்.",
        [
            "வேர் மண்ணை உணவாக மாற்றும்",
            "நிழலால் அதிக உணவு கிடைக்கும்",
            "உணவு தயாரிப்பு குறையும்; ஒளி குறைவாகக் கிடைக்கும்",
        ],
        "It makes less food because it gets less light.",
        less,
        light,
    ),
]
for i, q in enumerate(questions, 1):
    q["page"] = i

pages = [
    (
        "A leaf in the sunlight",
        "ஒளியில் ஓர் இலை",
        "Place a bean plant near a bright window. Its green leaves capture energy from sunlight. A green pigment called chlorophyll absorbs light. The leaf uses this energy to make sugar. Making food with light is called photosynthesis.",
        "ஒளிச்சேர்க்கையில் செடியின் இலைகள் சூரிய ஒளியைப் பயன்படுத்தி உணவு தயாரிக்கின்றன. இலையில் உள்ள பச்சையம் ஒளியைப் பெறுகிறது.",
        "What might change if a screen blocked most of the light?",
    ),
    (
        "Water from roots, gas from air",
        "நீரும் காற்றும்",
        "Roots take in water. It travels through the stem to the leaves. Carbon dioxide enters a leaf through tiny openings. During photosynthesis the plant uses water and carbon dioxide to build sugar. Oxygen goes back into the air. Trace a carbon atom from the air to the sugar in a leaf.",
        "வேர்கள் எடுத்துக்கொள்ளும் நீர் தண்டு வழியாக இலையை அடைகிறது. காற்றில் உள்ள கார்பன் டைஆக்சைடும் இலைக்குள் செல்கிறது. இவற்றிலிருந்து செடி சர்க்கரை தயாரித்து ஆக்சிஜனை வெளியிடுகிறது.",
        "Which material enters the leaf from the air?",
    ),
    (
        "Two plants by a window",
        "இரண்டு செடிகள்",
        "Two similar plants receive the same water and air. One grows in bright light. A screen shades the other. With less light available, the shaded plant can make less sugar. Predict a difference before moving either plant. Explain your prediction using evidence from the first two pages.",
        "இரண்டு செடிகளுக்கும் ஒரே அளவு நீரும் காற்றும் கிடைக்கின்றன. நிழலில் உள்ள செடிக்கு ஒளி குறைவாகக் கிடைப்பதால் அது தயாரிக்கும் உணவின் அளவு குறையும்.",
        "Recall the energy source. Name two materials. Explain why shade matters.",
    ),
]
if __name__ == "__main__":
    import fitz

    doc = fitz.open()
    for i, (title, ta, body, summary, review) in enumerate(pages, 1):
        p = doc.new_page(width=595, height=760)

        def rect(x, y, w, h, fill):
            p.draw_rect(
                fitz.Rect(x, y, x + w, y + h),
                color=None,
                fill=fitz.utils.getColor(fill),
            )

        def write(x, y, w, h, html, css=""):
            result = p.insert_htmlbox(
                fitz.Rect(x, y, x + w, y + h),
                html,
                css="* {font-family:sans-serif;color:#20243a;}" + css,
            )
            assert result[0] >= 0, (title, html)

        rect(0, 0, 595, 760, "ivory")
        rect(0, 0, 595, 12, "mediumpurple")
        write(
            36,
            36,
            523,
            30,
            "KNOWLEDGEVERSE &nbsp; / &nbsp; CLASS 5 SCIENCE",
            "*{font-size:12pt;color:#6441ab;}",
        )
        write(
            36,
            82,
            523,
            35,
            "How Plants Make Food",
            "*{font-size:25pt;font-weight:bold;}",
        )
        write(36, 147, 523, 78, f"<b>{title}</b><br/>{ta}", "*{font-size:19pt;}")
        write(36, 240, 523, 125, escape(body), "*{font-size:16pt;line-height:1.35;}")
        rect(36, 385, 523, 100, "honeydew")
        diagrams = [
            ("SUNLIGHT", "LEAF", "SUGAR", "சூரிய ஒளி", "இலை", "சர்க்கரை"),
            (
                "ROOT WATER + AIR CO₂",
                "LEAF",
                "SUGAR + O₂",
                "நீர் + காற்று",
                "இலை",
                "சர்க்கரை + ஆக்சிஜன்",
            ),
            (
                "LESS LIGHT",
                "LESS ENERGY",
                "LESS SUGAR",
                "குறைந்த ஒளி",
                "குறைந்த ஆற்றல்",
                "குறைந்த சர்க்கரை",
            ),
        ]
        d = diagrams[i - 1]
        write(
            55,
            405,
            488,
            65,
            '<table width="100%"><tr>'
            + "".join(
                f'<td align="center"><b>{d[j]}</b><br/>{d[3 + j]}</td>'
                + ("<td>→</td>" if j < 2 else "")
                for j in range(3)
            )
            + "</tr></table>",
            "*{font-size:12pt;color:#185740;}",
        )
        write(36, 505, 523, 120, summary, "*{font-size:16pt;line-height:1.4;}")
        write(
            36,
            646,
            523,
            75,
            "<b>Think about it</b><br/>" + review,
            "*{font-size:14pt;color:#51388f;}",
        )
        write(
            36,
            724,
            523,
            23,
            f"Original learning material &nbsp; / &nbsp; {i} of 3",
            "*{font-size:10pt;}",
        )
    name = "Class 5 Science — How Plants Make Food.pdf"
    doc.set_metadata(
        {"title": "Class 5 Science — How Plants Make Food", "author": "KnowledgeVerse"}
    )
    doc.subset_fonts()
    doc.save(HERE / name, deflate=True, garbage=4)
    tr = ["ஒளிச்சேர்க்கை", "நீரும் காற்றும்", "நிழலில் வளரும் செடி"]
    glossary = [
        ("sunlight", "சூரிய ஒளி"),
        ("water", "தண்ணீர்"),
        ("leaf", "இலை"),
        ("oxygen", "ஆக்சிஜன்"),
        ("carbon dioxide", "கார்பன் டைஆக்சைடு"),
        ("chlorophyll", "பச்சையம்"),
    ]
    topics = []
    for i, (title, ta, body, summary, review) in enumerate(pages):
        topics.append(
            dict(
                id=["energy", "materials", "shade"][i],
                title=tr[i],
                page=i + 1,
                source=body,
                en=body,
                ta=summary,
                glossary=[dict(en=e, ta=t) for e, t in glossary],
                questions=questions if i == 0 else [questions[i]],
                core=i == 0,
            )
        )
    lesson = dict(
        id="photosynthesis",
        title="செடிகள் உணவு தயாரிப்பது எப்படி?",
        file=name,
        subject="அறிவியல்",
        description="ஐந்தாம் வகுப்பு · ஒளிச்சேர்க்கை",
        pageCount=3,
        topics=topics,
        uploaded=False,
        skipped=[],
    )
    (HERE / "plants.json").write_text(
        json.dumps(lesson, ensure_ascii=False, indent=2) + "\n"
    )
