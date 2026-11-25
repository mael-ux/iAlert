// mobile/app/LanguageContext.jsx
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DICTIONARIES, AVAILABLE_LANGUAGES, DEFAULT_LANGUAGE } from '../locales';

const LANGUAGE_STORAGE_KEY = '@MyApp:language';
const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(DEFAULT_LANGUAGE);
  const [isLanguageLoaded, setIsLanguageLoaded] = useState(false);

  useEffect(() => {
    const loadStoredLanguage = async () => {
      try {
        const storedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (storedLanguage && DICTIONARIES[storedLanguage]) {
          setLanguageState(storedLanguage);
        }
      } catch (error) {
        console.warn('Error loading language preference:', error);
      } finally {
        setIsLanguageLoaded(true);
      }
    };
    loadStoredLanguage();
  }, []);

  const setLanguage = useCallback(async (langCode) => {
    if (DICTIONARIES[langCode]) {
      setLanguageState(langCode);
      try {
        await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, langCode);
      } catch (error) {
        console.warn('Error saving language preference:', error);
      }
    }
  }, []);

  /**
   * Translate a key with optional fallback and parameter interpolation.
   * Usage: t('common.cancel') or t('feed.votesCount', { count: 5 })
   */
  const t = useCallback(
    (path, params = {}) => {
      if (!path || typeof path !== 'string') return '';

      const keys = path.split('.');
      let current = DICTIONARIES[language];

      for (const k of keys) {
        if (current && typeof current === 'object' && k in current) {
          current = current[k];
        } else {
          current = undefined;
          break;
        }
      }

      // Fallback to default language if missing in active language
      if (current === undefined && language !== DEFAULT_LANGUAGE) {
        let fallback = DICTIONARIES[DEFAULT_LANGUAGE];
        for (const k of keys) {
          if (fallback && typeof fallback === 'object' && k in fallback) {
            fallback = fallback[k];
          } else {
            fallback = undefined;
            break;
          }
        }
        current = fallback;
      }

      // Final fallback to the raw key path
      if (current === undefined) {
        return path;
      }

      if (typeof current !== 'string') {
        return String(current);
      }

      // Interpolate parameters {paramName}
      if (params && Object.keys(params).length > 0) {
        return current.replace(/\{(\w+)\}/g, (_, match) => {
          return match in params ? String(params[match]) : `{${match}}`;
        });
      }

      return current;
    },
    [language]
  );

  const contextValue = {
    language,
    setLanguage,
    t,
    isLanguageLoaded,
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
