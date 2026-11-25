// mobile/locales/index.js
import es from './es.json';
import en from './en.json';

export const DICTIONARIES = {
  es,
  en,
};

export const AVAILABLE_LANGUAGES = [
  { code: 'es', label: 'Español', flag: '🇪🇸' },
  { code: 'en', label: 'English', flag: '🇺🇸' },
];

export const DEFAULT_LANGUAGE = 'es';

export default DICTIONARIES;
