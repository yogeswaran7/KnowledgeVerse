from pathlib import Path
from unittest import TestCase
from unittest.mock import patch
from subprocess import CompletedProcess, TimeoutExpired
from services.voice import translation


class LocalTranslation(TestCase):
    def test_optional_install_and_size(self):
        with patch.object(translation, "translation_assets", return_value=None):
            self.assertIsNone(translation.translate_if_installed("sunlight"))
        with patch.object(
            translation, "translation_assets", return_value=("translator", Path("."))
        ):
            self.assertIsNone(translation.translate_if_installed("x" * 1001))

    def test_explicit_local_model_input_and_language_validation(self):
        command = CompletedProcess([], 0, stdout="பச்சையம் ஒளியை உறிஞ்சுகிறது.")
        with (
            patch.object(
                translation,
                "translation_assets",
                return_value=("translator", Path("/model")),
            ),
            patch.object(translation.subprocess, "run", return_value=command) as run,
        ):
            self.assertEqual(
                translation.translate_if_installed("Chlorophyll absorbs light."),
                command.stdout,
            )
            self.assertEqual(run.call_args.kwargs["env"]["HF_HUB_OFFLINE"], "1")
            self.assertIn("/model", run.call_args.args[0])
            command.stdout = "Wrong language"
            self.assertIsNone(translation.translate_if_installed("Light."))
            run.side_effect = TimeoutExpired("cli", 25)
            self.assertIsNone(translation.translate_if_installed("Light."))
