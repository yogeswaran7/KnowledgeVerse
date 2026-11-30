# Verification report

Tested on 30 November 2026 on an Apple M4 MacBook Air with 16 GB RAM. The product uses a single local profile. Tests used disposable databases and original textbook material.

| Check | Observed result |
| --- | --- |
| Production build | Next.js exported the app successfully, including the four destinations, classroom and assessment routes. |
| Static checks | ESLint completed without warnings or errors. TypeScript completed without errors. |
| Python tests | 16 tests passed. Coverage includes actual extraction at 1, 19, 20, 21, 40, 41, 100 and 400 pages; page spans; blank pages; encrypted, malformed, oversized and scan-only inputs; Unicode-normalized citation checks; Tamil variants; multi-question mastery; hinted work; 80% boundary; adaptive English; deduplication; slot validation; reset; and optional local translation behavior. |
| Browser acceptance | Chrome 158 completed the keyless journey using the actual API. Uploaded the original PDF, opened a mission, submitted a Tamil question, completed one English exercise, missed and retried a science answer, completed three science questions, chose one greenhouse and placed and moved it. A reload retained the object and the report. Confirmed reset cleared uploads, evidence, vocabulary and rewards. |
| Fallback acceptance | Simulated only the capability flags and an explicit denied microphone permission. Chrome loaded the real matching bundled narration, showed explanatory Tamil messages, accepted a typed question, rejected a real scan-only PDF, then processed the original 21-page test fixture. Its final level cited physical page 21. |
| Responsive and accessibility | Six screens checked at 390 and 1440 CSS pixels without horizontal overflow. Confirmed keyboard skip link, reduced-motion styling, captions and choice input. Inspected mobile and desktop screenshots. Comprehensive screen-reader and assistive-device testing remains open. |
| Voice pipeline | Normal macOS produced non-silent Tamil Vani and English Rishi output. Local eSpeak NG also produced non-silent PCM. Both multilingual Whisper base and small processed a synthetic Tamil phrase with errors. The recorded demonstration fed synthetic Tamil into a browser test microphone, exercised Web Audio and the real recognition endpoint, visibly corrected the returned words, and played a locally synthesized authored reply. No human microphone or speaker listening test was performed. |
| Optional model | Separate disposable server with LIVE_TUTOR=1, local CPU Ollama and IndicTrans2. Uploaded an original one-page PDF about chlorophyll. The actual API returned mode “Local model,” source page 1, the exact supporting English sentence and its Tamil translation. Measured one turn at 45.6 seconds. Earlier direct Qwen Tamil was poor despite a valid quotation. |
| Artifacts | Reopened and rendered all eight pitch slides and all three textbook pages. Inspected the rendered text, illustrations and screenshots. The local screencast runs 2:16.60 with H.264 video and AAC audio. Captions identify synthesized Tamil microphone input. |
| Public links | Owner publication and organizer submission pending. No public or unlisted link has been verified. |

The backend uses pypdf; the supplied original book renders shaped Tamil correctly. pypdf produces font mapping warnings for some shaped text; its English source claims were verified against the corresponding physical page. Confidence scores do not establish Tamil ASR accuracy. A fresh human demonstration should check local mic permission, accent handling, speaker output and recording capture before publication.

Repeat the commands in the [README](../README.md). Browser acceptance checks verify the disposable server's identity before changing data. Running the application normally opens a separate learning database.

**Clean public-source check.** Extracted the curated source archive into a new directory, installed both sets of locked dependencies, built the production export and reran all 16 unit tests. The complete Chrome acceptance suite also passed in that checkout without the project's private Whisper or translation model files and without API keys.
