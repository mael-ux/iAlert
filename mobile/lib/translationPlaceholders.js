// mobile/lib/translationPlaceholders.js

const PLACEHOLDER_REGEX = /\{(\w+)\}/g;

/**
 * Replace `{key}` interpolation tokens with sentinel tokens (`__PH_0__`)
 * before sending strings to machine translation.
 */
export function protectPlaceholders(text) {
  if (typeof text !== 'string' || !text) {
    return { masked: text, tokens: [] };
  }
  const tokens = [];
  const masked = text.replace(PLACEHOLDER_REGEX, (fullMatch) => {
    const idx = tokens.length;
    tokens.push(fullMatch);
    return `__PH_${idx}__`;
  });
  return { masked, tokens };
}

/**
 * Restore `{key}` tokens after machine translation and verify every original
 * token is preserved. Falls back to `fallbackText` if any token was dropped
 * or corrupted.
 */
export function restorePlaceholders(translatedText, tokens, fallbackText) {
  if (!Array.isArray(tokens) || tokens.length === 0) {
    return typeof translatedText === 'string' && translatedText.trim()
      ? translatedText
      : fallbackText;
  }

  if (typeof translatedText !== 'string' || !translatedText.trim()) {
    return fallbackText;
  }

  let restored = translatedText;
  for (let i = 0; i < tokens.length; i += 1) {
    const originalToken = tokens[i];
    const sentinelPattern = new RegExp(`_{1,2}\\s*PH[_\\s-]*${i}\\s*_{1,2}`, 'gi');
    if (sentinelPattern.test(restored)) {
      restored = restored.replace(sentinelPattern, originalToken);
    }
  }

  const allPresent = tokens.every((token) => restored.includes(token));
  const hasStraySentinel = /_{1,2}\s*PH[_\s-]*\d+\s*_{1,2}/i.test(restored);
  if (!allPresent || hasStraySentinel) {
    return fallbackText;
  }

  return restored;
}
