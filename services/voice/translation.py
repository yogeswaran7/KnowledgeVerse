"""Optional English-to-Tamil translation using installed, offline IndicTrans2 weights."""

import os
from pathlib import Path
import re
import shutil
import subprocess
import threading

ROOT = Path(__file__).resolve().parents[2]
_worker = threading.BoundedSemaphore(1)


def translation_assets():
    executable = (
        os.environ.get("INDICTRANS_BIN")
        or ROOT / ".local/translation-env/bin/bhashantar"
    )
    weights = Path(
        os.environ.get("INDICTRANS_MODEL", ROOT / ".local/models/indictrans2")
    )
    executable = shutil.which(str(executable))
    if executable and all(
        (weights / f).is_file() for f in ("model.bin", "model.SRC", "model.TGT")
    ):
        return executable, weights
    return None


def translate_if_installed(english):
    assets = translation_assets()
    if (
        not assets
        or not isinstance(english, str)
        or not 0 < len(english.strip()) <= 1000
    ):
        return None
    executable, weights = assets
    if not _worker.acquire(timeout=2):
        return None
    try:
        result = subprocess.run(
            [executable, "translate", "--model", str(weights), "--tgt", "tam_Taml"],
            input=" ".join(english.split()),
            capture_output=True,
            text=True,
            timeout=25,
            check=True,
            env={**os.environ, "HF_HUB_OFFLINE": "1"},
        ).stdout.strip()
        return result if len(result) <= 1600 and re.search("[஀-௿]", result) else None
    except (OSError, subprocess.SubprocessError, UnicodeError):
        return None
    finally:
        _worker.release()
