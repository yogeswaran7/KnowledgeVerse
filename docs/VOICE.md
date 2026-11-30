# Local speech and experimental tutoring

The app captures mono PCM after the learner presses the microphone. Press again to finish. A local Whisper process returns a transcript to the editable input. Press the send or check button to use it. The uncertainty flag is a heuristic; review every transcript. Tamil coaching starts with the original sample, whose answers are authored. Raw audio is temporary.

## Install optional speech on Apple Silicon

```sh
brew install whisper.cpp espeak-ng
mkdir -p .local/models
curl --fail --location --retry 2 \
  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.bin \
  -o .local/models/ggml-base.bin.part
echo '465707469ff3a37a2b9b8d8f89f2f99de7299dac  .local/models/ggml-base.bin.part' | shasum -c - && mv .local/models/ggml-base.bin.part .local/models/ggml-base.bin
```

Supply `WHISPER_BIN` if whisper-cli is outside PATH. `WHISPER_MODEL_PATH` selects a multilingual model. English-only weights cannot recognize Tamil. `TTS_PROVIDER=local` tries installed system voices and then eSpeak NG. `TTS_PROVIDER=espeak` selects eSpeak explicitly. The app probes for **non-silent PCM** in the requested language before offering system speech. The five bundled audio assets contain original, fixed Tamil narration synthesized with eSpeak NG. Only a matching caption can play one.

Under **என் விவரம்** inspect the device capabilities. On macOS, allow microphone access in browser settings and System Settings → Privacy & Security → Microphone. Install a Tamil system voice under Accessibility → Read & Speak if needed. For live playback, check that Chrome is unmuted and select the intended output device. Press the square to stop recording or playback, or switch to typed input. The source page and captions remain visible. The public source repository contains no system voices, models or learner recordings.

## Optional local model

Once Ollama is installed with `brew install ollama`, download `qwen3:4b` under an internet connection using `ollama pull qwen3:4b` while the service is running. It is approximately 2.5 GB. The app defaults to `LIVE_TUTOR=0`. A supervised demonstrator can test new readable English PDFs with the optional model in two terminals:

```sh
bash scripts/serve-model.sh
```

```sh
OLLAMA_BASE_URL=http://127.0.0.1:11436 LIVE_TUTOR=1 PORT=8016 npm run dev
```

The separate model runner reuses installed weights, disables cloud features and requests CPU execution. The separate app listens on port 8016. This avoids interrupting the demonstration on port 8015. The original textbook always uses its labeled, authored lesson. Upload a different original PDF, select a mission, ask about a term from that page and compare the answer with the passage. Loopback HTTP is the only allowed model origin.

Qwen receives a bounded passage, question and stage, under a dedicated school-age tutoring prompt. The app checks structured output, Tamil script, bounds and an exact quotation and retries invalid output once. When the optional **IndicTrans2** adapter is installed, it translates the verified English quotation into Tamil offline and the app shows that quotation alongside it. Otherwise Qwen supplies both languages. Bilingual educator review is needed. Quotation matching alone cannot establish accuracy.

On this prepared Mac, the optional translator uses a private `.local/translation-env` with bhashantar 0.1.1 and a converted int8 copy of AI4Bharat's English-to-Indic 200M model in `.local/models/indictrans2`. To use an existing installation, point `INDICTRANS_BIN` to the bhashantar executable and `INDICTRANS_MODEL` to the converted CTranslate2 directory. Inference always passes an explicit local model directory and sets offline mode. This dependency is optional.

## Device evidence

The Apple M4 machine produced non-silent Tamil and English WAVs. In the ordinary local OS context its Vani Tamil voice and Rishi English voice worked. The sandbox context used eSpeak NG. Whisper base returned “இந்த பாதம் எனக்கு புரியலை” for an original synthetic pronunciation of “இந்தப் பாடம் எனக்கு புரியல.” That materially changes a word. The eSpeak round trip made larger errors. The small quantized model also missed words on the tested synthetic phrase. A human microphone and speaker check remains part of recording rehearsal.

The CPU Qwen3 4B test took 27.87 seconds on one short question. It copied the right sentence but added inaccurate detail and produced poor direct Tamil. IndicTrans2 translated a separately tested source sentence accurately on inspection. These are individual development observations, without an accuracy benchmark. [whisper.cpp](https://github.com/ggml-org/whisper.cpp) · [Ollama structured outputs](https://docs.ollama.com/capabilities/structured-outputs) · [Qwen model card](https://huggingface.co/Qwen/Qwen3-4B) · [IndicTrans2](https://github.com/AI4Bharat/IndicTrans2)
