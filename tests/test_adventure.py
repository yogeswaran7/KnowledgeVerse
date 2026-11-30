from io import BytesIO
from pathlib import Path
import tempfile
import unicodedata
from unittest import TestCase, mock
from uuid import uuid4

from fastapi import HTTPException
from pypdf import PdfReader, PdfWriter
from pydantic import ValidationError
from services.voice import main, learning, progress
from tests.fixtures.generate import fixture


class Paper(TestCase):
    def test_boundaries_and_physical_pages(self):
        for n in (1, 19, 20, 21, 40, 41, 100, 400):
            with self.subTest(n=n):
                doc = learning.ingest("fixture.pdf", fixture(n))
                self.assertEqual(len(doc["levels"]), (n + 19) // 20)
                self.assertEqual(doc["levels"][-1]["end"], n)
                self.assertEqual(
                    [m["page"] for m in doc["topics"]], list(range(1, n + 1))
                )
        doc = learning.ingest("boundary.pdf", fixture(21, blank=(5, 20)))
        self.assertEqual(doc["levels"][0]["blankPages"], [5, 20])
        self.assertEqual(doc["levels"][1]["start"], 21)
        current = doc["topics"][-1]
        hit, _ = learning.retrieve(doc, current, "page 1")
        self.assertEqual(hit["page"], 21)

    def test_encrypted_oversized_empty_scan(self):
        doc = PdfWriter()
        doc.add_blank_page(width=100, height=100)
        doc.encrypt("synthetic")
        streams = BytesIO()
        doc.write(streams)
        for data in [
            streams.getvalue(),
            fixture(401),
            fixture(1, (1,)),
            b"",
            b"%PDF-invalid",
            b"a" * (learning.MAX_BYTES + 1),
        ]:
            with self.assertRaises(ValueError):
                learning.ingest("sample.pdf", data)

    def test_original_citations(self):
        b = learning.samples()[0]
        pdf = PdfReader(learning.ROOT / "samples" / b["file"])
        for topic in b["topics"]:
            source = " ".join(
                unicodedata.normalize(
                    "NFKC", pdf.pages[topic["page"] - 1].extract_text()
                ).split()
            )
            self.assertIn(" ".join(topic["source"].split()), source)


class Evidence(TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        db = mock.patch.object(main, "DB", Path(self.temp.name) / "qa.sqlite")
        db.start()
        self.addCleanup(db.stop)
        self.book = learning.samples()[0]
        self.questions = self.book["topics"][0]["questions"]
        self.key = dict(lesson=self.book["id"], topic="energy")

    def submit(self, index, guided=False, answer=None):
        q = self.questions[index]
        data = main.Check(
            **self.key,
            question=q["id"],
            answer=answer or q["choices"][index],
            guided=guided,
            request_id=uuid4().hex,
        )
        return main.check(data)

    def test_assisted_work_and_application(self):
        for i in range(3):
            self.submit(i, True)
        self.assertEqual(main.state()["entitlements"], [])
        self.submit(0)
        self.assertEqual(main.state()["entitlements"], [])
        self.submit(2)
        self.assertEqual(len(main.state()["entitlements"]), 1)
        self.assertEqual(main.state()["englishAttempts"], [])

    def test_threshold_and_unattempted_questions(self):
        for i in [1, 2]:
            self.submit(i)
        self.assertEqual(main.state()["entitlements"], [])
        self.submit(0, answer="wrong")
        self.assertEqual(
            len(main.state()["entitlements"]), 1
        )  # Exactly 4/5, all questions attempted.
        main.reset()
        self.submit(0)
        self.submit(1)
        self.submit(2, answer="wrong")
        self.assertEqual(main.state()["entitlements"], [])

    def test_idempotence_and_placement(self):
        with self.assertRaises(HTTPException):
            main.claim(main.Claim(**self.key, reward="garden"))
        for i in range(3):
            self.submit(i)
        for _ in range(2):
            main.claim(main.Claim(**self.key, reward="garden"))
        with self.assertRaises(HTTPException):
            main.claim(main.Claim(**self.key, reward="tree"))
        main.place(main.Place(**self.key, slot=2))
        main.place(main.Place(**self.key, slot=4))
        self.assertEqual(
            main.state()["entitlements"], [{**self.key, "reward": "garden", "slot": 4}]
        )
        with self.assertRaises(ValidationError):
            main.Place(**self.key, slot=9)
        main.reset()
        self.assertFalse(main.state()["entitlements"])

    def test_english_evidence_suggestion_and_reset(self):
        for i in range(3):
            act = main.english_prompt(1, self.key["lesson"])
            event = main.EnglishTurn(
                **self.key,
                stage=1,
                activity=act["id"],
                answer=act["model"],
                guided=i == 1,
                request_id=uuid4().hex,
            )
            result = main.check_english(event)
            main.check_english(event)
            self.assertEqual(result["suggestNext"], i == 2)
        self.assertEqual(len(main.state()["englishAttempts"]), 3)
        self.assertFalse(main.state()["entitlements"])
        main.vocabulary(
            main.VocabularyVisit(**self.key, words=["sunlight", "unrelated"])
        )
        self.assertEqual(main.state()["introduced"], ["sunlight"])
        main.reset()
        self.assertEqual(main.state()["introduced"], [])

    def test_tamil_evidence_and_replay(self):
        for i, q in enumerate(self.questions):
            self.assertEqual(self.submit(i)["earned"], len(q["points"]))
        evt = main.Check(
            **self.key, question="sunlight", answer="sunlight", request_id="retry-key"
        )
        self.assertEqual(main.check(evt), main.check(evt))
        self.assertEqual(len(main.state()["attempts"]), 4)

    def test_original_models_do_not_set_scores(self):
        with self.assertRaises(ValidationError):
            main.EnglishTurn(
                **self.key,
                stage=6,
                activity="0-0",
                answer="sunlight",
                request_id="test-attempt",
            )
        self.assertFalse(
            progress.english_score("Plants never use sunlight to make food.", 5, 0)
        )
