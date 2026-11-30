import io
import unittest
from pypdf import PdfReader, PdfWriter
from services.voice.learning import ROOT, ingest, samples, retrieve, evaluate
from services.voice.model import _validate


class Learning(unittest.TestCase):
    def test_reencoded_pdf_and_reference(self):
        w = PdfWriter()
        for p in PdfReader(ROOT / "samples" / samples()[0]["file"]).pages:
            w.add_page(p)
        b = io.BytesIO()
        w.write(b)
        l = ingest("fresh.pdf", b.getvalue())
        self.assertFalse(l.get("original"))
        topic, score = retrieve(l, l["topics"][0], "carbon atom")
        self.assertEqual(topic["page"], 2)
        self.assertGreater(score, 0)

    def test_rejections(self):
        for n, d in [
            ("a.pdf", b"bad"),
            ("a.txt", b""),
            ("a.png", b"x"),
            ("a.txt", b"x\0"),
        ]:
            with self.assertRaises(ValueError):
                ingest(n, d)
        for pages in (1, 51):
            w = PdfWriter()
            for _ in range(pages):
                w.add_blank_page(width=40, height=40)
            b = io.BytesIO()
            w.write(b)
            with self.assertRaises(ValueError):
                ingest("scan.pdf", b.getvalue())

    def test_rubric(self):
        q = samples()[0]["topics"][0]["questions"][0]
        for s in ("Sunlight", "சூரிய ஒளி", "veyil"):
            self.assertEqual(evaluate(s, q)["earned"], 1)
        for s in ("water", "not sunlight", "lightning"):
            self.assertEqual(evaluate(s, q)["earned"], 0)

    def test_model_validation(self):
        with self.assertRaises(ValueError):
            _validate('{"grounded":true}', "notes")

    def test_arbitrary_text(self):
        l = ingest("water.txt", (ROOT / "samples/rainwater.txt").read_bytes())
        q = l["topics"][0]["questions"][0]
        self.assertEqual(evaluate(q["model"], q)["earned"], 1)
