# KnowledgeVerse implementation status

## Working on the demonstration Mac

| Brief area | Implemented behavior |
| --- | --- |
| Welcome and app navigation | Tamil interface, original animated Thulir mascot, Home, Learn, My World and Profile. The learner can choose grade and English comfort without entering a name. Captions, keyboard navigation, reduced motion and alternate inputs are available. |
| Textbook and learning path | Real local pypdf extraction, source filenames, numbered pages, blank-page markers and levels of 20 physical pages. Readable uploads get their own headings or page-range titles. The original three-page Class 5 sample has a core lesson plus two source explorations. |
| Classroom | The child starts and stops recording. Local Whisper supplies an editable transcript, which the learner submits explicitly. Authored Tamil explanations branch on requests for simplification. A selected passage is always inspectable. Installed Tamil voices and fixed sample narration are identified separately. |
| Adaptive English | Five selectable stages with three activities per stage, covering recognition, recall, phrase comprehension, supported sentences and independent explanation. The stage changes the vocabulary shown and the prompt. After three different assessed activities and two independently correct activities, the app offers the next stage. The learner can decline or select more Tamil support. |
| Science mastery | Three original questions test energy, materials and application to a shaded plant. The rubric accepts Tamil, English and selected Tanglish variants. All questions must be attempted, the best evidence must cover at least 80% of the five points and at least one full conceptual or application answer must be independent. Mistakes and hints remain in the evidence. |
| World building | Mastery creates a pending entitlement in SQLite. The learner chooses one of three science objects, places it on a six-slot island, opens its knowledge card and can move it later. Repeated submissions and refreshes retain a single entitlement. |
| Report | Counts of books studied, completed core levels, mastered concepts and earned objects; dated science evidence, revision suggestions and separate English skill and vocabulary counts. Preferences, assessed work and world persist locally. Profile includes confirmed deletion. |
| Optional live tutor | A separate loopback Ollama runner uses Qwen3 4B on a bounded passage from an unfamiliar uploaded book. Exact source quotation and bilingual output are validated. Installed offline IndicTrans2 can translate the accepted quotation. The standard sample uses authored teaching. |
| Submission | Original textbook, screenshot-based pitch PDF and reproducible source, timed adult recording script, actual synthetic-input screencast, privacy notes, test report and owner checklist. |

## Scope and remaining work

- The complete reviewed mastery-and-reward experience covers Class 5 photosynthesis. Other readable books support extraction, level navigation, cited excerpts and term-recall exercises. Arbitrary books have no teacher-validated mastery rubric or collectible. Future subject/level themes include bridges for mathematics, robots for computing and cultural landmarks for history.
- Source grounding is lexical, with known weaknesses across languages. Formative scoring uses accepted terms and can miss paraphrases or accept an incomplete explanation. English sentence checks are approximate. Direct Qwen Tamil output was unreliable. Turn labels and cited passages let a demonstrator inspect what each path did.
- The textbook is visually legible in both languages. PDF text extraction depends on the file’s font mappings. Some shaped Tamil glyphs can extract inconsistently from a re-encoded PDF. The exact bundled book uses its verified authored passages. Scans need OCR before upload.
- Browser capture and synthesized speech have been tested with synthetic input. In-person adult microphone, speaker intelligibility across accents, screen-reader usability with Tamil speakers and child learning outcomes still need evaluation.
- Local storage supports one device profile, shared by browsers reaching this service. Browser preference storage and server-side deletion have different scopes. There is no hosted version, account system, multi-child isolation, offline PWA installation or human-subject pilot. Model availability and response time vary by installation. The site requires the local API process.
- The repository keeps the existing rights reservation for original content. Public GitHub and YouTube publication and the final one-time submission require the owner. The supplied brief is the source for the deadline and eligibility. The organizer's private submission form was not available here.

## Implementation log

1. Read all 15 specification pages, checked the M4 hardware, installed models and old studio project. Reused the local PDF, audio and loopback infrastructure.
2. Built the Tamil app shell and original island, sample textbook, page grouping, teaching modes, English activities, multi-question mastery and permanent inventory.
3. Tested normal OS voices, sandbox fallback, Whisper recognition and Qwen inference. Kept authored sample teaching separate from experimental inference and added an optional local quotation translator.
4. Ran the full browser journey on a disposable SQLite database. Fixed Tamil inflection matching and checked browser navigation, score evidence, persistence and mobile layouts.
5. Captured real desktop and mobile screens, generated the deck, rendered all eight slides and three textbook pages, and recorded a clearly disclosed synthetic microphone walkthrough.
