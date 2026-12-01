// mobile/app/components/TranslatedText.jsx
import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { useLanguage } from '../LanguageContext';
import { getCachedTranslation, translateText } from '../../lib/liveTranslate';

export function TranslatedText({
  text,
  enabled = true,
  skipLanguages = [],
  sourceLang = null,
  style,
  numberOfLines,
  children,
  ...rest
}) {
  const { language } = useLanguage();
  const source = text !== undefined && text !== null ? String(text) : '';
  const shouldTranslate =
    enabled &&
    Boolean(source.trim()) &&
    !(sourceLang && language === sourceLang) &&
    !skipLanguages.includes(language);

  const initialValue = shouldTranslate
    ? getCachedTranslation(source, language) ?? source
    : source;

  const [displayText, setDisplayText] = useState(initialValue);

  useEffect(() => {
    if (!shouldTranslate) {
      setDisplayText(source);
      return;
    }

    const cached = getCachedTranslation(source, language);
    if (cached !== null) {
      setDisplayText(cached);
      return;
    }

    setDisplayText(source);
    let cancelled = false;
    translateText(source, language).then((translated) => {
      if (!cancelled && typeof translated === 'string' && translated.trim()) {
        setDisplayText(translated);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [source, language, shouldTranslate]);

  return (
    <Text style={style} numberOfLines={numberOfLines} {...rest}>
      {displayText || children}
    </Text>
  );
}

export default TranslatedText;
