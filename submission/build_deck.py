"""Rebuild the eight-slide PDF with the shipped source page and real screenshots.

Requires Python 3.11+, reportlab, pypdf and Pillow.
Run: python submission/build_deck.py
"""

from __future__ import annotations

from io import BytesIO
from pathlib import Path

from PIL import Image
from pypdf import PdfReader, PdfWriter, Transformation
from reportlab.lib.colors import HexColor
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen.canvas import Canvas


ROOT = Path(__file__).resolve().parent
SAMPLE = ROOT.parent / "samples" / "Class 5 Science — How Plants Make Food.pdf"
OUTPUT = ROOT / "KnowledgeVerse_Pitch_Deck.pdf"
SCREENSHOTS = ROOT / "screenshots"
W, H = 960, 540
INK = "#20243A"
CREAM = "#FFF9F0"
PURPLE = "#5439A8"
PLUM = "#37266B"
MINT = "#A4E9C9"
PALE = "#E2F6EB"
GOLD = "#FEC95F"
WHITE = "#FFFFFF"
GRAY = "#52566A"
SOFT = "#DDD4F3"
REG = "Helvetica"
BOLD = "Helvetica-Bold"
SERIF = "Times-Roman"
ITALIC = "Times-Italic"


def color(value):
    return HexColor(value)


def measure(text, font, size):
    return stringWidth(text, font, size)


class Deck:
    """Top-left coordinates keep layout alongside the associated prose."""

    def __init__(self, stream):
        self.c = Canvas(stream, pagesize=(W, H), pageCompression=1, invariant=1)

    def rect(self, x, y, width, height, fill):
        self.c.setFillColor(color(fill))
        self.c.rect(x, H - y - height, width, height, fill=1, stroke=0)

    def page(self, background):
        self.rect(0, 0, W, H, background)

    def rule(self, x, y, x2, y2, tint=SOFT, weight=1):
        self.c.setStrokeColor(color(tint))
        self.c.setLineWidth(weight)
        self.c.line(x, H - y, x2, H - y2)

    def text(self, x, baseline, value, size, font=REG, fill=INK, width=None):
        if width is not None and measure(value, font, size) > width + 0.5:
            raise ValueError(f"Text exceeds {width} points: {value!r}")
        self.c.setFont(font, size)
        self.c.setFillColor(color(fill))
        self.c.drawString(x, H - baseline, value)

    def flow(self, x, baseline, value, width, size=18, leading=25, font=REG, fill=INK):
        line = ""
        for word in value.split():
            candidate = f"{line} {word}".strip()
            if line and measure(candidate, font, size) > width:
                self.text(x, baseline, line, size, font, fill, width)
                baseline += leading
                line = word
            else:
                line = candidate
        if line:
            self.text(x, baseline, line, size, font, fill, width)
        if baseline > H - 10:
            raise ValueError(f"Text below page: {value!r}")
        return baseline

    def picture(self, path, x, y, width, height, align="center"):
        with Image.open(path) as im:
            original_width, original_height = im.size
        scale = min(width / original_width, height / original_height)
        w, h = scale * original_width, scale * original_height
        dx = x + (width - w) / 2
        dy = y if align == "top" else y + (height - h) / 2
        self.c.drawImage(str(path), dx, H - dy - h, w, h, mask="auto")

    def citation(self, x, baseline, label, url):
        self.text(x, baseline, label, 13, REG, PURPLE)
        self.c.linkURL(
            url,
            (x, H - baseline - 3, x + measure(label, REG, 13), H - baseline + 12),
            relative=0,
            thickness=0,
        )

    def end(self):
        self.c.showPage()


def cover(d):
    d.page(PLUM)
    d.picture(ROOT / "assets/book-garden.jpg", 420, 0, 540, 540)
    d.text(42, 74, "C L A S S   5   S C I E N C E", 11, BOLD, MINT)
    d.text(40, 207, "KnowledgeVerse", 44, BOLD, WHITE, 370)
    d.text(44, 268, "Learn in Tamil.", 35, SERIF, CREAM)
    d.text(44, 309, "Grow in English.", 35, SERIF, CREAM)
    d.text(44, 350, "Build your own world.", 35, ITALIC, MINT)
    d.text(44, 481, "Supervised learning prototype  /  Tamil Nadu", 13, REG, CREAM)
    d.end()


def problem(d):
    d.page(CREAM)
    d.rect(539, 0, 421, H, PALE)
    d.text(44, 72, "The language gap", 39, BOLD, INK)
    d.flow(
        45,
        127,
        "Consider a Class 5 learner who can explain in Tamil why a plant needs sunlight.",
        435,
        22,
        30,
    )
    d.text(45, 258, "Photosynthesis", 49, ITALIC, PURPLE, 448)
    d.flow(
        45,
        312,
        "The English term on the page is unfamiliar. An English-only answer can make a vocabulary gap look like a gap in science.",
        422,
        20,
        27,
    )
    d.rule(45, 435, 455, 435, "#C8BCE5")
    d.flow(
        45,
        465,
        "The lesson needs two checks. What does the learner understand? Which words can they use?",
        442,
        17,
        23,
        REG,
        GRAY,
    )
    # The first page of the original sample is imported as vector PDF after authoring.
    d.text(581, 504, "Page 1 of the original Class 5 sample textbook", 13, REG, GRAY)
    d.end()


def users(d):
    d.page(CREAM)
    d.text(44, 69, "Who it serves", 40, BOLD)
    d.text(43, 179, "Ages 8–14", 54, SERIF, PURPLE)
    d.flow(
        45,
        228,
        "Tamil-speaking learners in Tamil Nadu who study from English-medium textbooks.",
        318,
        21,
        28,
    )
    d.rule(45, 334, 345, 334, "#C8BCE5")
    d.flow(
        45,
        369,
        "At home or school, a supervising adult can help with microphone access. The learner chooses the pace and can answer science questions in Tamil.",
        325,
        16,
        23,
    )
    d.rect(405, 113, 555, 339, "#EAE4F8")
    d.picture(SCREENSHOTS / "home-desktop.png", 420, 124, 525, 315)
    d.text(
        422, 480, "Home on desktop, captured from the running prototype.", 13, REG, GRAY
    )
    d.end()


def solution(d):
    d.page(PLUM)
    d.text(44, 79, "How a science mission works", 39, BOLD, WHITE)
    d.flow(
        45,
        124,
        "One small concept at a time, using the learner’s own book.",
        860,
        22,
        27,
        SERIF,
        CREAM,
    )
    stages = [
        (
            "01",
            "Open a book",
            "Upload a readable PDF. Levels group physical pages in sets of 20. Pick a mission with a source page.",
            "3 sample pages = 1 level",
        ),
        (
            "02",
            "Work through the idea",
            "Ask in Tamil, check the transcript and revisit the diagram. Practise an English word or sentence when ready.",
            "“Plants use sunlight to make food.”",
        ),
        (
            "03",
            "Show understanding",
            "Answer several science questions. Mastery unlocks a choice of object. Place it on the island and review the evidence in Profile.",
            "Tree, garden or greenhouse",
        ),
    ]
    for i, (num, title, body, example) in enumerate(stages):
        x = 44 + i * 301
        d.text(x, 207, num, 39, SERIF, MINT)
        d.rule(x, 224, x + 268, 224, "#8D7BB7")
        d.text(x, 259, title, 22, BOLD, WHITE, 278)
        d.flow(x, 302, body, 261, 18, 25, REG, CREAM)
        d.flow(x, 456, example, 267, 16, 21, ITALIC, MINT)
    d.end()


def demo(d):
    d.page(INK)
    d.text(35, 53, "One completed sample mission", 34, BOLD, WHITE)
    d.text(
        36,
        80,
        "Actual app screens from a test learner’s session in curated mode.",
        16,
        REG,
        MINT,
    )
    items = [
        ("learn-mobile.png", "Book and levels"),
        ("lesson-mobile.png", "Tamil classroom"),
        ("world-mobile.png", "Earned collectible"),
        ("profile-mobile.png", "Learning evidence"),
    ]
    for i, (filename, caption) in enumerate(items):
        x = 34 + i * 226
        d.picture(SCREENSHOTS / filename, x, 101, 214, 385, align="top")
        d.text(x + 9, 518, caption, 17, BOLD, WHITE, 211)
    d.end()


def architecture(d):
    d.page(CREAM)
    d.text(44, 69, "What runs on the Mac", 39, BOLD)
    d.rule(45, 99, 915, 99, "#C8BCE5")
    d.text(45, 145, "Keyless sample", 28, BOLD, PURPLE)
    d.flow(
        45,
        188,
        "Next.js and React serve the Tamil interface. A loopback FastAPI service uses pypdf to extract numbered pages and SQLite to store learning evidence.",
        394,
        18,
        25,
    )
    d.flow(
        45,
        330,
        "The Class 5 lesson has authored Tamil explanations and deterministic scoring. Ordinary text PDFs retain their own source passages.",
        394,
        18,
        25,
    )
    d.text(505, 145, "Optional voice and AI", 28, BOLD, PURPLE)
    d.flow(
        505,
        188,
        "Whisper.cpp transcribes a short recording locally. The learner confirms the words. A Tamil system voice or eSpeak NG reads the reply.",
        397,
        18,
        25,
    )
    d.flow(
        505,
        330,
        "With Ollama and Qwen3 4B installed, experimental tutoring can use a selected passage. Tamil quality varies. Microphone and audio depend on the device.",
        397,
        18,
        25,
    )
    d.rect(0, 465, W, 75, PALE)
    d.flow(
        45,
        496,
        "The browser talks to the local service. A static web host alone cannot run these engines. Raw microphone audio is temporary.",
        871,
        16,
        22,
        REG,
        INK,
    )
    d.end()


def research(d):
    d.page(PALE)
    d.text(44, 71, "Why the lesson is designed this way", 37, BOLD)
    topics = [
        (
            "Recall the idea",
            "A fresh application question asks the learner to use what happened in the lesson. Retrieval research informed this design.",
        ),
        (
            "Name it in English",
            "A familiar science idea gives an English term a context. The IES practice guide recommends teaching academic vocabulary alongside subject content.",
        ),
        (
            "Choose what to keep",
            "A child chooses a lasting reminder of the concept and can stop decorating. Research on learner choice informed this option.",
        ),
    ]
    for i, (heading, body) in enumerate(topics):
        y = 132 + i * 90
        d.text(45, y, heading, 23, BOLD, PLUM, 315)
        d.flow(347, y, body, 559, 17, 23)
        d.rule(45, y + 53, 913, y + 53, "#A9C9B8")
    d.text(
        45,
        391,
        "The prototype’s learning impact still needs evaluation.",
        20,
        ITALIC,
        PLUM,
    )
    d.citation(
        45,
        433,
        "Roediger & Karpicke (2006). Test-enhanced learning. Psychological Science, 17, 249–255.",
        "https://doi.org/10.1111/j.1467-9280.2006.01693.x",
    )
    d.citation(
        45,
        460,
        "What Works Clearinghouse (2014). Teaching Academic Content and Literacy to English Learners in Elementary and Middle School.",
        "https://ies.ed.gov/ncee/wwc/PracticeGuide/19",
    )
    d.citation(
        45,
        487,
        "Patall, Cooper & Robinson (2008). The effects of choice on intrinsic motivation and related outcomes. Psychological Bulletin, 134, 270–300.",
        "https://doi.org/10.1037/0033-2909.134.2.270",
    )
    d.end()


def launch(d):
    d.page(CREAM)
    d.text(44, 68, "A supervised path to a school pilot", 38, BOLD)
    d.text(45, 126, "Before a pilot", 23, BOLD, PURPLE)
    d.flow(
        45,
        162,
        "Review Tamil explanations with teachers. Test speech with consenting adults across accents and devices. Review accessibility, safety and privacy before inviting children.",
        397,
        18,
        25,
    )
    d.text(45, 335, "In a small school pilot", 23, BOLD, PURPLE)
    d.flow(
        45,
        369,
        "With guardian consent and child assent, compare feedback alone, a mastery badge, and a world object. Keep content and study time comparable.",
        395,
        17,
        24,
    )
    d.rect(486, 100, 474, 440, PLUM)
    d.text(518, 154, "What we would measure", 24, BOLD, WHITE)
    metrics = [
        "Comprehension and independent application",
        "Seven-day concept and vocabulary recall",
        "Enjoyment and comfort stopping a session",
    ]
    for i, metric in enumerate(metrics):
        y = 211 + i * 63
        d.rule(518, y - 16, 900, y - 16, "#8270B0")
        d.text(519, y + 8, metric, 17, REG, CREAM, 392)
    d.flow(
        519,
        426,
        "Use the results to revise the curriculum and speech system before adding languages or packaging a mobile app.",
        375,
        18,
        25,
        SERIF,
        MINT,
    )
    d.end()


def main():
    raw = BytesIO()
    deck = Deck(raw)
    for slide in (
        cover,
        problem,
        users,
        solution,
        demo,
        architecture,
        research,
        launch,
    ):
        slide(deck)
    deck.c.save()
    result = PdfWriter()
    result.append(PdfReader(raw))
    first_page = PdfReader(SAMPLE).pages[0]
    width, height = float(first_page.mediabox.width), float(first_page.mediabox.height)
    scale = min(346 / width, 423 / height)
    dx = 750 - width * scale / 2 - float(first_page.mediabox.left) * scale
    dy = H - 40 - height * scale - float(first_page.mediabox.bottom) * scale
    result.pages[1].merge_transformed_page(
        first_page, Transformation().scale(scale).translate(dx, dy)
    )
    result.add_metadata(
        {
            "/Title": "KnowledgeVerse | Learn in Tamil. Grow in English. Build your own world.",
            "/Author": "KnowledgeVerse",
            "/Subject": "Local Class 5 science learning prototype",
        }
    )
    with OUTPUT.open("wb") as handle:
        result.write(handle)
    print(f"Wrote {len(result.pages)} slides to {OUTPUT}")


if __name__ == "__main__":
    main()
