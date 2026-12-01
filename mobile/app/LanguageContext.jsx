// mobile/app/LanguageContext.jsx
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DICTIONARIES, AVAILABLE_LANGUAGES, DEFAULT_LANGUAGE } from '../locales';
import { translateBatch } from '../lib/liveTranslate';

const LANGUAGE_STORAGE_KEY = '@MyApp:language';
const DYNAMIC_LOCALE_PREFIX = '@MyApp:dynamicLocale:';
const LanguageContext = createContext();

function isSupportedLanguage(code) {
  return AVAILABLE_LANGUAGES.some((item) => item.code === code);
}

function flattenLeaves(obj, prefix = '') {
  const entries = [];
  for (const [k, v] of Object.entries(obj || {})) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      entries.push(...flattenLeaves(v, full));
    } else if (typeof v === 'string') {
      entries.push([full, v]);
    }
  }
  return entries;
}

function unflattenLeaves(pairs) {
  const root = {};
  for (const [path, val] of pairs) {
    const parts = path.split('.');
    let cur = root;
    for (let i = 0; i < parts.length - 1; i += 1) {
      if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') {
        cur[parts[i]] = {};
      }
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = val;
  }
  return root;
}

function lookupPath(dict, keys) {
  let current = dict;
  for (const k of keys) {
    if (current && typeof current === 'object' && k in current) {
      current = current[k];
    } else {
      return undefined;
    }
  }
  return current;
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(DEFAULT_LANGUAGE);
  const [dynamicDictionaries, setDynamicDictionaries] = useState({});
  const [isTranslatingUI, setIsTranslatingUI] = useState(false);
  const [isLanguageLoaded, setIsLanguageLoaded] = useState(false);

  const ensureDynamicDictionary = useCallback(async (langCode) => {
    if (DICTIONARIES[langCode]) return;

    const storageKey = `${DYNAMIC_LOCALE_PREFIX}${langCode}`;
    try {
      const cachedRaw = await AsyncStorage.getItem(storageKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed && typeof parsed === 'object') {
          setDynamicDictionaries((prev) => ({ ...prev, [langCode]: parsed }));
          return;
        }
      }
    } catch {
      // Continue to network batch translation
    }

    setIsTranslatingUI(true);
    try {
      const baseDict = DICTIONARIES.en || DICTIONARIES[DEFAULT_LANGUAGE];
      const leaves = flattenLeaves(baseDict);
      const sourceTexts = leaves.map(([, val]) => val);
      const translatedTexts = await translateBatch(sourceTexts, langCode);

      const translatedPairs = leaves.map(([key], idx) => [
        key,
        translatedTexts[idx] || leaves[idx][1],
      ]);
      const builtDict = unflattenLeaves(translatedPairs);
      setDynamicDictionaries((prev) => ({ ...prev, [langCode]: builtDict }));
      try {
        await AsyncStorage.setItem(storageKey, JSON.stringify(builtDict));
      } catch {
        // Ignore storage write errors
      }
    } finally {
      setIsTranslatingUI(false);
    }
  }, []);

  useEffect(() => {
    const loadStoredLanguage = async () => {
      try {
        const storedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (storedLanguage && isSupportedLanguage(storedLanguage)) {
          setLanguageState(storedLanguage);
          if (!DICTIONARIES[storedLanguage]) {
            ensureDynamicDictionary(storedLanguage);
          }
        }
      } catch (error) {
        console.warn('Error loading language preference:', error);
      } finally {
        setIsLanguageLoaded(true);
      }
    };
    loadStoredLanguage();
  }, [ensureDynamicDictionary]);

  const setLanguage = useCallback(
    async (langCode) => {
      if (!isSupportedLanguage(langCode)) return;
      setLanguageState(langCode);
      try {
        await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, langCode);
      } catch (error) {
        console.warn('Error saving language preference:', error);
      }
      if (!DICTIONARIES[langCode]) {
        ensureDynamicDictionary(langCode);
      }
    },
    [ensureDynamicDictionary]
  );

  /**
   * Translate a key with optional fallback and parameter interpolation.
   * Usage: t('common.cancel') or t('feed.votesCount', { count: 5 })
   */
  const t = useCallback(
    (path, params = {}) => {
      if (!path || typeof path !== 'string') return '';

      const keys = path.split('.');
      const activeDict = DICTIONARIES[language] || dynamicDictionaries[language];
      let current = activeDict ? lookupPath(activeDict, keys) : undefined;

      // Fallback to English first for non-ES dynamic languages, then default language
      if (current === undefined && language !== 'en' && DICTIONARIES.en) {
        current = lookupPath(DICTIONARIES.en, keys);
      }
      if (current === undefined && language !== DEFAULT_LANGUAGE) {
        current = lookupPath(DICTIONARIES[DEFAULT_LANGUAGE], keys);
      }

      if (current === undefined) {
        return path;
      }

      if (typeof current !== 'string') {
        return String(current);
      }

      if (params && Object.keys(params).length > 0) {
        return current.replace(/\{(\w+)\}/g, (_, match) => {
          return match in params ? String(params[match]) : `{${match}}`;
        });
      }

      return current;
    },
    [language, dynamicDictionaries]
  );

  const contextValue = {
    language,
    setLanguage,
    t,
    isLanguageLoaded,
    isTranslatingUI,
    availableLanguages: AVAILABLE_LANGUAGES,
  };

  if (!isLanguageLoaded) {
    return null;
  }

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
}

export default LanguageProvider;
