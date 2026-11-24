// mobile/locales/index.js
const es = require('./es.json');
const en = require('./en.json');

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
