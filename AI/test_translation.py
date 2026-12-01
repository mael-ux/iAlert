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

    def test_missing_gemini_key_returns_fallback_provider(self):
        with patch.dict(os.environ, {}, clear=True):
            translator = GeminiTranslator()
            batch_res = translator.translate_batch(["Flood alert"], target_lang="es")
            self.assertEqual(batch_res, ["Flood alert"])
            self.assertTrue(translator.last_fallback)

            res, prov = translate_strings(["Flood alert"], target_lang="es")
            self.assertEqual(res, ["Flood alert"])
            self.assertEqual(prov, "fallback")
            self.assertNotIn("es:Flood alert", _CACHE)

    def test_client_init_error_returns_fallback_provider(self):
        with patch.dict(os.environ, {}, clear=True):
            with patch.object(
                GeminiTranslator,
                "_get_client",
                side_effect=ValueError("GEMINI_API_KEY not configured"),
            ):
                res, prov = translate_strings(["Wildfire warning"], target_lang="es")
                self.assertEqual(res, ["Wildfire warning"])
                self.assertEqual(prov, "fallback")
                self.assertNotIn("es:Wildfire warning", _CACHE)

    def test_translate_strings_mocked_gemini_returns_gemini_provider(self):
        mock_client = MagicMock()
        mock_response = MagicMock()
        mock_response.text = json.dumps(["Alerta de inundación"])
        mock_client.models.generate_content.return_value = mock_response

        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}, clear=True):
            with patch.object(GeminiTranslator, "_get_client", return_value=mock_client):
                res, prov = translate_strings(["Flood alert"], target_lang="es")
                self.assertEqual(res, ["Alerta de inundación"])
                self.assertEqual(prov, "gemini")

                cached_res, cached_prov = translate_strings(["Flood alert"], target_lang="es")
                self.assertEqual(cached_res, ["Alerta de inundación"])
                self.assertEqual(cached_prov, "cache")

if __name__ == "__main__":
    unittest.main()
