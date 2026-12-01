# KnowledgeVerse

[Open the live KnowledgeVerse demo](https://knowledgeverse-tamil-island.minichime4.chatgpt.site/)

**Learn in Tamil. Grow in English. Build your own world.**

A Tamil-speaking child can understand what a leaf does before knowing the word *photosynthesis*. KnowledgeVerse turns a readable textbook into short, page-linked missions. A learner can ask in Tamil, practise academic English at their own pace and earn a permanent object by demonstrating science understanding.

![KnowledgeVerse on desktop, showing the Tamil welcome screen and illustrated science island](submission/screenshots/home-desktop.png)

## One-command Docker startup

From the repository root with Docker Compose installed, run `docker compose up --build`. Open [KnowledgeVerse on port 8080](http://localhost:8080). The container serves the browser edition with local PDF processing, Tamil sample narration, English practice, mastery checks and saved rewards. No keys or model downloads are required. For live Whisper microphone input, use the Mac setup below.

## Start on this Mac

From the repository root:

```bash
npm run dev
```

Open **[KnowledgeVerse on localhost](http://127.0.0.1:8015)**. The same process serves the built website and local API. Stop with Control-C. If needed, choose a different port with `PORT=8016 npm run dev`. The original workspace uses port 8000 for another application.

## Start from a clean checkout

Install Node.js 22+ and Python 3.11+ with venv support. An internet connection is needed once to download dependencies. On a Mac using Homebrew:

```bash
brew install node python@3.12
PYTHON="$(brew --prefix python@3.12)/bin/python3.12" bash scripts/setup-local.sh
npm run dev
```

On a machine where `python3` already points to 3.11+, run `bash scripts/setup-local.sh` and then `npm run dev`. Setup installs the locked Python and Node dependencies. The default sample starts without a model download, API key or account. Its fixed Tamil introduction is bundled with the app. For a Chromebook or phone-sized preview on the Mac, use the browser's responsive viewport. A separate device's loopback address points to that device.

## Try the judge journey

1. Choose a grade and English learning stage under the welcome screen's learning preferences. The default is Class 5. Click **PDF பதிவேற்றுக** and choose the [original three-page science textbook](<samples/Class 5 Science — How Plants Make Food.pdf>). The second entry point opens the bundled lesson directly.
2. In **கற்க** (Learn), inspect the book and Level 1, physical pages 1–3. Open **ஒளிச்சேர்க்கை**. Try “எனக்கு Photosynthesis புரியல” or use the short prompt underneath the microphone. Listen to the Tamil explanation and inspect its source page. Reopen the source when an answer needs checking.
3. Open **ஆங்கிலப் பயிற்சி**. At an introductory stage, identify an English word. At a sentence stage, try “Plants use sunlight to make food.” The science score is independent of English practice.
4. Choose **புரிதலைச் சரிபார்**. Answer the energy, materials and shade questions. A missed concept produces specific feedback. The initial mastery rule requires multiple scored opportunities and independent evidence on a conceptual or application question.
5. On mastery, choose a tree, garden or greenhouse. In **என் உலகம்**, touch an empty slot to place it, touch the object for its knowledge card, or move it to another empty slot. Refresh and visit **என் விவரம்** to see the evidence. A new session starts with zero earned objects.

![The personal knowledge island after a real assessment and placement in an isolated demonstration profile](submission/screenshots/world-mobile.png)

## What computes each answer?

| Path | Runtime behavior |
| --- | --- |
| Curated Class 5 sample (default) | Original, authored Tamil teaching turns, an educational diagram, reviewed transcript, deterministic science rubrics and English exercises. The UI identifies this mode. |
| Another readable PDF | The Mac extracts actual pages and headings. A lexical retriever searches within the selected 20-page level. The default tutor displays the relevant source or explains when it cannot answer. |
| Experimental local inference | Set `LIVE_TUTOR=1` with a running local Ollama model to request a bilingual answer using a bounded passage. A quotation must match that passage. Small models can still misinterpret it. |
| Voice input | Browser microphone capture, local multilingual whisper.cpp, editable transcript and explicit submission. Mixed Tamil/English and short words can be misheard. |
| Voice output | A tested installed Tamil system voice or eSpeak NG reads captions. On a fresh machine the curated sample also includes clearly identified, pre-rendered Tamil audio. |

The prepared Mac has an Apple M4 and 16 GB of unified memory. Consult the [voice and optional model setup](docs/VOICE.md) before recording. The classroom uses turn-based recognition, teaching and synthesis. It makes no real-time audio-to-audio claim.

## Architecture

The Next.js App Router exports a React/TypeScript interface. FastAPI serves the export and same-origin APIs on 127.0.0.1. pypdf retains physical page numbers. Levels hold pages 1–20, 21–40 and so on, even when a page has no selectable text. The upload cap is 10 MiB, 400 physical pages and 350,000 extracted characters. Image-only and encrypted PDFs need a readable copy. OCR is outside the prototype.

SQLite stores book excerpts, assessments and placements on this device. Browser storage remembers the selected book, activity and preferences. Recording ends on exit. The starter scenery illustrates the setting. Only the inventory and placed collectibles report earned rewards. Grade and exposure stages are in-app scaffolds. They do not certify proficiency.

| Directory | Contents |
| --- | --- |
| `app/`, `components/`, `lib/`, `public/` | Tamil app shell, interactive island, voice controls, local client and original art |
| `services/voice/` | Loopback HTTP API, PDF retrieval, local inference, speech and evidence storage |
| `samples/` | Original Class 5 textbook, learning content and generation source |
| `tests/` | PDF, language, learning-state and browser acceptance checks |
| `submission/` | Pitch deck, generator, screenshots, timed script, implementation status, test report and final checklist |

## Run the checks

```bash
npm run lint
npm run build
npm run typecheck
npm run test
bash scripts/test-local.sh
curl --fail http://127.0.0.1:8015/api/health
```

The last command requires the main application to be running. The browser test launches installed Chrome using Playwright and creates a disposable database. Set `BROWSER_BIN` to an alternative Chromium executable if needed. For a clean machine without Chrome, install a browser with `npx playwright install chromium` and set `BROWSER_BIN` to its executable. Real screenshots are written to `submission/screenshots/`. [Recorded test outcomes](submission/TEST_REPORT.md)

## Teaching design and pilot

The learner can use Tamil throughout science assessment. English recognition, recall, phrases and sentence formation have separate evidence. Specific feedback and a voluntary choice of collectible are hypotheses to evaluate. No student impact, retention improvement or pilot participation is claimed. [IES English learner practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/19) · [Using multilingual approaches](https://www.teachingenglish.org.uk/publications/resource-books/using-multilingual-approaches-moving-theory-practice) · [Retrieval practice](https://doi.org/10.1111/j.1467-9280.2006.01693.x) · [Research on learner choice](https://doi.org/10.1037/0033-2909.134.2.270)

Before a school pilot, test usability and accuracy with consenting adults and Tamil-speaking educators, and review safeguarding, accessibility and privacy. A proposed consented pilot compares feedback alone, a badge, and a permanent world object with the same lesson and comparable study time. Measure comprehension, independent application, seven-day recall, vocabulary, enjoyment and comfortable stopping. [Privacy and deletion](docs/PRIVACY.md)

## Submission

- [PDF pitch deck](submission/KnowledgeVerse_Pitch_Deck.pdf)
- [Three-minute demonstration script and recording guide](submission/DEMO_SCRIPT.md)
- [Implementation status and limitations](submission/IMPLEMENTATION_STATUS.md)
- [Publication and submission checklist](submission/SUBMISSION_CHECKLIST.md)

The project ships original lesson materials. Third-party software retains its own licenses. A public repository permits viewing, and the project's existing rights reservation applies to original work. [Project license](LICENSE) · [Dependency notices](docs/THIRD_PARTY.md)

**Verified on the prepared M4 Mac and from the clean source package.** The production build, lint, type-check, 16 unit tests and Chrome acceptance suite passed. The clean checkout ran the complete curated journey without private model files.

## Public browser edition

Run `bash scripts/build-hosted.sh` to generate the static browser edition in `out/`. Serve that directory at the root of an HTTPS site. PDF.js extracts text on the visitor’s device. IndexedDB keeps books, rubric results and world placements in that browser. The public classroom offers typed questions, curated answers and bundled Tamil narration. Live Whisper input and Ollama tutoring require the local Mac edition. Clear Profile data to reset the browser edition.
