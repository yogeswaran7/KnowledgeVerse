"""On-device speech adapters. Each utterance has a private, short-lived directory."""

from __future__ import annotations

import array
import functools
import io
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import wave

ROOT = Path(__file__).resolve().parents[2]
_SPEECH_LOCK = threading.Lock()
_PROBES = {"ta": "சூரிய ஒளி", "en": "Light from the sun."}


def _exe(name, variable=None):
    setting = os.getenv(variable) if variable else None
    if setting:
        return shutil.which(setting)
    bundled = ROOT / ".local" / "bin" / name
    return (
        str(bundled)
        if bundled.is_file() and os.access(bundled, os.X_OK)
        else shutil.which(name)
    )


def _weights():
    path = os.getenv("WHISPER_MODEL_PATH")
    return (
        Path(path).expanduser()
        if path
        else ROOT / ".local" / "models" / "ggml-base.bin"
    )


def _run(args, input_text=None, timeout=15):
    try:
        return subprocess.run(
            args,
            input=None if input_text is None else input_text.encode("utf-8"),
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            timeout=timeout,
            check=True,
        ).stdout
    except (OSError, subprocess.SubprocessError) as error:
        raise RuntimeError(
            "The local speech engine could not complete this turn."
        ) from error


def _valid_wave(data):
    try:
        with wave.open(io.BytesIO(data)) as source:
            if source.getsampwidth() != 2 or source.getnframes() < 400:
                return False
            samples = array.array("h", source.readframes(source.getnframes()))
            return max(map(abs, samples), default=0) > 20
    except (EOFError, ValueError, wave.Error):
        return False


def _render(kind, voice, text, language, slow):
    with tempfile.TemporaryDirectory(prefix="lingualearn-tts-") as folder:
        output = Path(folder) / "output.wav"
        if kind == "macOS":
            program = _exe("say")
            # Brackets introduce Apple embedded speech commands. Speak the words only.
            text = text.replace("[", " ").replace("]", " ")
            args = [
                program,
                "-v",
                voice,
                "-r",
                "130" if slow else "165",
                "-o",
                str(output),
                "--file-format=WAVE",
                "--data-format=LEI16@22050",
                "-f",
                "-",
            ]
        else:
            program = _exe("espeak-ng", "ESPEAK_BIN")
            args = [
                program,
                "-v",
                language,
                "-s",
                "125" if slow else "155",
                "-b",
                "1",
                "-w",
                str(output),
                "--stdin",
            ]
        if not program:
            raise RuntimeError("The configured speech engine is unavailable.")
        _run(args, text, timeout=25)
        if output.is_file():
            data = output.read_bytes()
            if _valid_wave(data):
                return data
        raise RuntimeError("This local voice produced empty or silent audio.")


@functools.lru_cache(maxsize=12)
def _voice(language, provider, refresh_bucket):
    del refresh_bucket  # Re-probe periodically after a voice is installed.
    candidates = []
    if provider in ("local", "macos") and _exe("say"):
        try:
            listing = _run([_exe("say"), "-v", "?"]).decode(errors="replace")
            matches = re.findall(
                r"^(.+?)\s+(" + language + r"_[A-Z]{2})\s+#", listing, flags=re.M
            )
            preferred = (
                ["Vani"] if language == "ta" else ["Rishi", "Samantha", "Daniel"]
            )
            matches.sort(
                key=lambda item: (
                    preferred.index(item[0].strip())
                    if item[0].strip() in preferred
                    else 50
                )
            )
            candidates.extend(("macOS", name.strip()) for name, _ in matches[:3])
        except RuntimeError:
            pass
    if provider in ("local", "espeak") and _exe("espeak-ng", "ESPEAK_BIN"):
        candidates.append(("eSpeak NG", language))
    for kind, voice in candidates:
        try:
            _render(kind, voice, _PROBES[language], language, False)
            return kind, voice
        except RuntimeError:
            continue
    return None


def _selected_voice(language):
    return _voice(
        language,
        os.getenv("TTS_PROVIDER", "local").lower(),
        int(time.monotonic() // 120),
    )


def synthesize(text, language="en", slow=False):
    if language not in _PROBES:
        raise ValueError("Choose Tamil or English for playback.")
    if not isinstance(text, str) or not text.strip() or len(text) > 2000:
        raise ValueError("Choose a caption of 1 to 2,000 characters.")
    selected = _selected_voice(language)
    if not selected:
        raise RuntimeError(
            "No working local voice for this language. Download a macOS voice or install eSpeak NG and retry."
        )
    return _render(*selected, text, language, slow)


def speech_health():
    cli = _exe("whisper-cli", "WHISPER_BIN")
    model = _weights()
    stt_ready = bool(cli and model.is_file() and ".en." not in model.name)
    voices = {lang: _selected_voice(lang) for lang in _PROBES}
    languages = [lang for lang, selected in voices.items() if selected]
    labels = [
        f"{lang}: {voice[0]} ({voice[1]})" for lang, voice in voices.items() if voice
    ]
    return {
        "stt": {
            "ready": stt_ready,
            "detail": f"whisper.cpp · {model.name}"
            if stt_ready
            else "Install whisper.cpp and a multilingual ggml-base.bin. See docs/VOICE.md.",
        },
        "tts": {
            "ready": bool(languages),
            "languages": languages,
            "detail": ", ".join(labels)
            if labels
            else "No working local Tamil or English voice. See docs/VOICE.md.",
        },
    }


def _prepare_audio(audio, output):
    if not audio or len(audio) > 24 * 1024 * 1024:
        raise ValueError("Record a short answer of up to two minutes.")
    try:
        with wave.open(io.BytesIO(audio)) as source:
            rate = source.getframerate()
            count = source.getnframes()
            if (
                source.getnchannels() != 1
                or source.getsampwidth() != 2
                or not 8000 <= rate <= 96000
            ):
                raise ValueError("Use mono 16-bit PCM WAV audio from the microphone.")
            if not rate // 5 <= count <= 120 * rate:
                raise ValueError(
                    "Record between 0.2 seconds and two minutes, or type your answer."
                )
            samples = array.array("h", source.readframes(count))
            if len(samples) != count:
                raise ValueError(
                    "The recording ended early. Please record that phrase again."
                )
    except (EOFError, wave.Error) as error:
        raise ValueError(
            "The recording is unreadable. Use the microphone or select a PCM WAV."
        ) from error
    if sys.byteorder == "big":
        samples.byteswap()
    if max(map(abs, samples)) < 120:
        raise ValueError(
            "The recording is very quiet. Move closer and repeat just the unclear phrase."
        )
    if rate != 16000:
        # Average each source interval when downsampling, interpolate when upsampling.
        ratio = rate / 16000
        converted = array.array("h")
        for i in range(int(count / ratio)):
            position = i * ratio
            start = int(position)
            end = min(count, int((i + 1) * ratio))
            if end > start:
                converted.append(round(sum(samples[start:end]) / (end - start)))
            else:
                fraction = position - start
                converted.append(
                    round(
                        samples[start] * (1 - fraction)
                        + samples[min(start + 1, count - 1)] * fraction
                    )
                )
        samples = converted
    if sys.byteorder == "big":
        samples.byteswap()
    with wave.open(str(output), "wb") as wav:
        wav.setparams((1, 2, 16000, 0, "NONE", ""))
        wav.writeframes(samples.tobytes())


def transcribe(audio, language_hint="auto"):
    if language_hint not in ("auto", "ta", "en"):
        raise ValueError("Choose automatic detection, Tamil, or English.")
    with tempfile.TemporaryDirectory(prefix="lingualearn-stt-") as folder:
        recording = Path(folder) / "answer.wav"
        _prepare_audio(audio, recording)
        cli = _exe("whisper-cli", "WHISPER_BIN")
        weights = _weights()
        if not cli or not weights.is_file() or ".en." in weights.name:
            raise RuntimeError(
                "Multilingual Whisper is unavailable. Type your response or install the local voice components."
            )
        prefix = str(Path(folder) / "transcript")
        with _SPEECH_LOCK:
            _run(
                [
                    cli,
                    "-m",
                    str(weights),
                    "-f",
                    str(recording),
                    "-l",
                    language_hint,
                    "-ojf",
                    "-of",
                    prefix,
                    "-t",
                    "4",
                    "-np",
                ],
                timeout=120,
            )
        try:
            result = json.loads(
                Path(prefix + ".json").read_text(encoding="utf-8", errors="replace")
            )
            segments = result["transcription"]
            language = result["result"]["language"]
            original = " ".join(seg["text"].strip() for seg in segments).strip()
            doubtful = []
            for segment in segments:
                probabilities = [
                    t["p"]
                    for t in segment.get("tokens", [])
                    if not t["text"].startswith("[_")
                ]
                if probabilities and sum(probabilities) / len(probabilities) < 0.68:
                    doubtful.append(segment["text"].strip())
        except (KeyError, TypeError, OSError, ValueError) as error:
            raise RuntimeError(
                "Whisper returned an unreadable transcript. Please try the phrase again."
            ) from error
        if not original or re.fullmatch(
            r"[\s\[\]\(\).]*(?:BLANK_AUDIO|silence|music|inaudible)[\s\[\]\(\).]*",
            original,
            re.I,
        ):
            raise ValueError(
                "No clear words were detected. Repeat the unclear phrase or use typing."
            )
        if language_hint == "auto" and language not in _PROBES:
            doubtful = [original]
        return {
            "text": original,
            "language": language,
            "uncertain": bool(doubtful),
            "uncertain_phrase": " ".join(doubtful),
        }
