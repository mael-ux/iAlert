import json
import os
import sys
import unittest
from unittest.mock import MagicMock, patch

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from AI.translation import (
    BaseTranslator,
    GeminiTranslator,
    DeepLTranslator,
    get_active_translator,
    translate_strings,
    _CACHE,
    _CACHE_LOCK,
)

class TestTranslationService(unittest.TestCase):
    def setUp(self):
        with _CACHE_LOCK:
            _CACHE.clear()

    def test_gemini_translator_mock(self):
        translator = GeminiTranslator()
        mock_client = MagicMock()
        mock_response = MagicMock()
        mock_response.text = json.dumps(["Alerta de inundación"])
        mock_client.models.generate_content.return_value = mock_response

        with patch.object(translator, "_get_client", return_value=mock_client):
            res = translator.translate_batch(["Flood alert"], target_lang="es")
            self.assertEqual(res, ["Alerta de inundación"])

    def test_gemini_error_fallback(self):
        translator = GeminiTranslator()
        mock_client = MagicMock()
        mock_client.models.generate_content.side_effect = Exception("API rate limited")

        with patch.object(translator, "_get_client", return_value=mock_client):
            res = translator.translate_batch(["Flood alert"], target_lang="es")
            self.assertEqual(res, ["Flood alert"])

    def test_caching_and_empty_inputs(self):
        res, prov = translate_strings([], target_lang="es")
        self.assertEqual(res, [])
        self.assertEqual(prov, "none")

        res, prov = translate_strings(["   "], target_lang="es")
        self.assertEqual(res, ["   "])

if __name__ == "__main__":
    unittest.main()
