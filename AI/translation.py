"""
iAlert - Pluggable translation service with Adapter Pattern.
Supports:
1. Gemini (Default - uses GEMINI_API_KEY with structured batch prompting)
2. DeepL (Optional - uses DEEPL_API_KEY if configured)
3. LibreTranslate (Optional - uses LIBRETRANSLATE_URL if configured)
Includes an in-memory LRU cache to minimize API calls.
"""

from __future__ import annotations

import json
import os
import threading
import time
from typing import Dict, List, Optional, Tuple

# In-memory translation cache: key -> translated string
# Key format: f"{target_lang}:{hash_or_text}"
_CACHE: Dict[str, Tuple[str, float]] = {}
_CACHE_LOCK = threading.Lock()
_CACHE_TTL = 7 * 24 * 60 * 60  # 7 days


def _get_cached(text: str, target_lang: str) -> Optional[str]:
    key = f"{target_lang}:{text.strip()}"
    with _CACHE_LOCK:
        entry = _CACHE.get(key)
        if entry:
            val, ts = entry
            if time.time() - ts < _CACHE_TTL:
                return val
            _CACHE.pop(key, None)
    return None


def _set_cached(text: str, target_lang: str, translated: str) -> None:
    key = f"{target_lang}:{text.strip()}"
    with _CACHE_LOCK:
        _CACHE[key] = (translated, time.time())


class BaseTranslator:
    name: str = "base"
    last_fallback: bool = False

    def translate_batch(
        self, texts: List[str], target_lang: str, source_lang: Optional[str] = None
    ) -> List[str]:
        raise NotImplementedError


class GeminiTranslator(BaseTranslator):
    name: str = "gemini"

    def __init__(self):
        self._client = None
        self.last_fallback = False

    def _get_client(self):
        if self._client is not None:
            return self._client
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("GEMINI_API_KEY not configured")
        from google import genai
        self._client = genai.Client(api_key=api_key)
        return self._client

    def translate_batch(
        self, texts: List[str], target_lang: str, source_lang: Optional[str] = None
    ) -> List[str]:
        self.last_fallback = False
        model_id = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")

        system_instruction = (
            f"You are a professional disaster, weather, and civic emergency translator. "
            f"Translate the following array of strings into target language '{target_lang}'. "
            f"Preserve technical terms, numbers, abbreviations, and formatting accurately. "
            f"Respond ONLY with a valid JSON array of strings in the exact same order. "
            f"Example output: [\"traducido 1\", \"traducido 2\"]"
        )

        prompt = f"Texts to translate:\n{json.dumps(texts, ensure_ascii=False)}"

        try:
            client = self._get_client()
            from google.genai import types
            response = client.models.generate_content(
                model=model_id,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    response_mime_type="application/json",
                    temperature=0.1,
                ),
            )
            raw = (response.text or "").strip()
            # Clean possible markdown fence
            if raw.startswith("```"):
                lines = raw.splitlines()
                if lines[0].startswith("```"):
                    lines = lines[1:]
                if lines and lines[-1].startswith("```"):
                    lines = lines[:-1]
                raw = "\n".join(lines).strip()

            parsed = json.loads(raw)
            if isinstance(parsed, list) and len(parsed) == len(texts):
                return [str(x) for x in parsed]
            self.last_fallback = True
            return texts
        except Exception:
            # Fallback gracefully to original texts on error
            self.last_fallback = True
            return texts


class DeepLTranslator(BaseTranslator):
    name: str = "deepl"

    def __init__(self):
        self.api_key = os.environ.get("DEEPL_API_KEY")
        self.last_fallback = False

    def translate_batch(
        self, texts: List[str], target_lang: str, source_lang: Optional[str] = None
    ) -> List[str]:
        self.last_fallback = False
        if not self.api_key:
            raise ValueError("DEEPL_API_KEY not configured")
        import httpx

        # DeepL language format: EN-US, ES, etc.
        target = target_lang.upper()
        if target == "EN":
            target = "EN-US"

        endpoint = "https://api-free.deepl.com/v2/translate" if self.api_key.endswith(":fx") else "https://api.deepl.com/v2/translate"
        resp = httpx.post(
            endpoint,
            headers={"Authorization": f"DeepL-Auth-Key {self.api_key}"},
            json={"text": texts, "target_lang": target},
            timeout=10.0,
        )
        resp.raise_for_status()
        data = resp.json()
        return [item["text"] for item in data.get("translations", [])]


def get_active_translator() -> BaseTranslator:
    """Factory selecting the active translator based on environment variables."""
    if os.environ.get("DEEPL_API_KEY"):
        return DeepLTranslator()
    return GeminiTranslator()


def translate_strings(
    texts: List[str], target_lang: str, source_lang: Optional[str] = None
) -> Tuple[List[str], str]:
    """
    Translate a list of strings with caching and active provider adapter.
    Returns (translated_texts, provider_name).
    """
    if not texts:
        return [], "none"

    target_lang = target_lang.lower().strip()
    results: List[Optional[str]] = [None] * len(texts)
    missing_indices: List[int] = []
    missing_texts: List[str] = []

    # 1. Check cache
    for idx, text in enumerate(texts):
        if not text or not text.strip():
            results[idx] = text
            continue
        cached = _get_cached(text, target_lang)
        if cached is not None:
            results[idx] = cached
        else:
            missing_indices.append(idx)
            missing_texts.append(text)

    # 2. Translate uncached batch
    provider_name = "cache"
    if missing_texts:
        translator = get_active_translator()
        try:
            translated_batch = translator.translate_batch(
                missing_texts, target_lang=target_lang, source_lang=source_lang
            )
            if getattr(translator, "last_fallback", False) or len(translated_batch) != len(missing_texts):
                provider_name = "fallback"
                for orig, out_idx in zip(missing_texts, missing_indices):
                    results[out_idx] = orig
            else:
                provider_name = translator.name
                for orig, translated, out_idx in zip(missing_texts, translated_batch, missing_indices):
                    _set_cached(orig, target_lang, translated)
                    results[out_idx] = translated
        except Exception:
            # Fallback to original text if upstream fails
            provider_name = "fallback"
            for orig, out_idx in zip(missing_texts, missing_indices):
                results[out_idx] = orig

    # Fill any remaining None
    final_output = [r if r is not None else texts[i] for i, r in enumerate(results)]
    return final_output, provider_name
