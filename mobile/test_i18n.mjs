import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  translateDisasterCategory,
  translateEarthquakeTitle,
  translateWeatherDescription,
} from './lib/disasterTaxonomy.js';
import {
  protectPlaceholders,
  restorePlaceholders,
} from './lib/translationPlaceholders.js';
import {
  getTierMeta,
  timeAgo,
  translateSeverity,
  getLocaleTag,
} from './lib/incidentMeta.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const es = JSON.parse(fs.readFileSync(path.join(__dirname, 'locales/es.json'), 'utf8'));
const en = JSON.parse(fs.readFileSync(path.join(__dirname, 'locales/en.json'), 'utf8'));

function flatten(obj, prefix = '') {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flatten(v, key));
    } else {
      out[key] = String(v);
    }
  }
  return out;
}

test('locale catalogs es.json and en.json have 1:1 key parity and matching placeholders', () => {
  const esFlat = flatten(es);
  const enFlat = flatten(en);
  const esKeys = Object.keys(esFlat).sort();
  const enKeys = Object.keys(enFlat).sort();

  assert.deepEqual(esKeys, enKeys);
  assert.ok(esKeys.length >= 240, `Expected >=240 keys, got ${esKeys.length}`);

  for (const key of esKeys) {
    assert.ok(esFlat[key].trim().length > 0, `Empty es value for ${key}`);
    assert.ok(enFlat[key].trim().length > 0, `Empty en value for ${key}`);
    const pEs = (esFlat[key].match(/\{(\w+)\}/g) || []).sort();
    const pEn = (enFlat[key].match(/\{(\w+)\}/g) || []).sort();
    assert.deepEqual(pEs, pEn, `Placeholder mismatch on ${key}`);
  }
});

test('disasterTaxonomy translates categories, earthquakes, and weather deterministically', () => {
  assert.equal(translateDisasterCategory('Wildfires', 'es'), 'Incendio Forestal');
  assert.equal(translateDisasterCategory('wildfire', 'en'), 'Wildfire');
  assert.equal(translateDisasterCategory('severe-storms', 'es'), 'Tormenta Severa');
  assert.equal(translateDisasterCategory('custom_hazard', 'es'), 'custom_hazard');

  const quake = 'M 5.4 - 12 km SSE of Guánica, Puerto Rico';
  assert.equal(
    translateEarthquakeTitle(quake, 'es'),
    'Sismo M 5.4 a 12 km al SSE de Guánica, Puerto Rico'
  );
  assert.equal(translateEarthquakeTitle(quake, 'en'), quake);

  assert.equal(translateWeatherDescription('scattered clouds', 'es'), 'Nubes dispersas');
  assert.equal(translateWeatherDescription('clear sky', 'en'), 'Clear sky');
  assert.equal(translateWeatherDescription('scattered clouds', 'fr'), 'Scattered clouds');
  assert.equal(translateWeatherDescription('clear sky', 'pt'), 'Clear sky');
});

test('disasterTaxonomy handles camelCase, snake_case, extra hazards, and .en fallback for non-es/en languages', () => {
  assert.equal(translateDisasterCategory('severe_storms', 'es'), 'Tormenta Severa');
  assert.equal(translateDisasterCategory('severeStorms', 'es'), 'Tormenta Severa');
  assert.equal(translateDisasterCategory('severeStorms', 'en'), 'Severe Storm');

  assert.equal(translateDisasterCategory('sea_lake_ice', 'es'), 'Hielo Marino y Lacustre');
  assert.equal(translateDisasterCategory('seaLakeIce', 'es'), 'Hielo Marino y Lacustre');
  assert.equal(translateDisasterCategory('seaLakeIce', 'en'), 'Sea & Lake Ice');

  assert.equal(translateDisasterCategory('dust_haze', 'es'), 'Polvo y Calima');
  assert.equal(translateDisasterCategory('dustHaze', 'es'), 'Polvo y Calima');
  assert.equal(translateDisasterCategory('dustHaze', 'en'), 'Dust & Haze');

  assert.equal(translateDisasterCategory('temperature_extremes', 'es'), 'Temperaturas Extremas');
  assert.equal(translateDisasterCategory('tempExtremes', 'es'), 'Temperaturas Extremas');
  assert.equal(translateDisasterCategory('tempExtremes', 'en'), 'Temperature Extremes');

  assert.equal(translateDisasterCategory('cyclone', 'es'), 'Ciclón / Huracán');
  assert.equal(translateDisasterCategory('Cyclone / Hurricane', 'es'), 'Ciclón / Huracán');
  assert.equal(translateDisasterCategory('Cyclone / Hurricane', 'en'), 'Cyclone / Hurricane');

  assert.equal(translateDisasterCategory('tsunami', 'es'), 'Tsunami');
  assert.equal(translateDisasterCategory('tsunami', 'en'), 'Tsunami');

  assert.equal(translateDisasterCategory('waterColor', 'es'), 'Cambio de Color del Agua');
  assert.equal(translateDisasterCategory('waterColor', 'en'), 'Water Color Change');

  assert.equal(translateDisasterCategory('Other / Hazard', 'es'), 'Otro Peligro');
  assert.equal(translateDisasterCategory('Other / Hazard', 'en'), 'Other / Hazard');

  // Non-es/en languages must fall back to .en rather than .es
  assert.equal(translateDisasterCategory('severeStorms', 'fr'), 'Severe Storm');
  assert.equal(translateDisasterCategory('wildfires', 'pt'), 'Wildfire');
  assert.equal(translateDisasterCategory('cyclone', 'de'), 'Cyclone / Hurricane');
  assert.equal(translateDisasterCategory('Other / Hazard', 'ja'), 'Other / Hazard');
});

test('translationPlaceholders protects and restores interpolation tokens safely', () => {
  const countSource = 'Confirmed by {count} users';
  const protectedCount = protectPlaceholders(countSource);
  assert.equal(protectedCount.masked, 'Confirmed by __PH_0__ users');
  assert.deepEqual(protectedCount.tokens, ['{count}']);
  assert.equal(
    restorePlaceholders('Confirmé par __PH_0__ utilisateurs', protectedCount.tokens, countSource),
    'Confirmé par {count} utilisateurs'
  );

  // Multiple placeholders + whitespace/casing drift from MT
  const coordsSource = 'Coordinates: {lat}, {lon} ({email})';
  const protectedCoords = protectPlaceholders(coordsSource);
  assert.equal(protectedCoords.masked, 'Coordinates: __PH_0__, __PH_1__ (__PH_2__)');
  assert.deepEqual(protectedCoords.tokens, ['{lat}', '{lon}', '{email}']);
  assert.equal(
    restorePlaceholders('Coordenadas: __ ph_0 __, __PH-1__ (__ph_2__)', protectedCoords.tokens, coordsSource),
    'Coordenadas: {lat}, {lon} ({email})'
  );

  // Dropped or corrupted placeholder falls back to original string
  assert.equal(
    restorePlaceholders('Coordenadas: __PH_0__', protectedCoords.tokens, coordsSource),
    coordsSource
  );
  assert.equal(
    restorePlaceholders('   ', protectedCount.tokens, countSource),
    countSource
  );

  // Plain string without placeholders passes through unchanged
  const plain = protectPlaceholders('Emergency Alert');
  assert.equal(plain.masked, 'Emergency Alert');
  assert.deepEqual(plain.tokens, []);
  assert.equal(restorePlaceholders('Alerte d’urgence', plain.tokens, 'Emergency Alert'), 'Alerte d’urgence');
});

test('incidentMeta localizes tier metadata, relative time, severity, and locale tags', () => {
  const makeT = (dict) => (path, params = {}) => {
    const val = path.split('.').reduce((acc, k) => acc?.[k], dict);
    if (typeof val !== 'string') return path;
    return val.replace(/\{(\w+)\}/g, (_, k) => (k in params ? String(params[k]) : `{${k}}`));
  };
  const tEs = makeT(es);
  const tEn = makeT(en);

  assert.equal(getTierMeta(tEs).legit.label, 'Verificado');
  assert.equal(getTierMeta(tEn).legit.label, 'Verified');
  assert.equal(getTierMeta(tEn).likely.label, 'Likely');
  assert.equal(getTierMeta(tEn).unverified.label, 'Unverified');

  assert.equal(translateSeverity('high', tEs), 'Alta');
  assert.equal(translateSeverity('high', tEn), 'High');
  assert.equal(translateSeverity('critical', tEn), 'Critical');

  assert.equal(getLocaleTag('es'), 'es-ES');
  assert.equal(getLocaleTag('en'), 'en-US');
  assert.equal(getLocaleTag('fr'), 'fr-FR');

  const now = Date.now();
  assert.equal(timeAgo(new Date(now - 10 * 1000), tEn), 'just now');
  assert.equal(timeAgo(new Date(now - 5 * 60 * 1000), tEn), '5m ago');
  assert.equal(timeAgo(new Date(now - 5 * 60 * 1000), tEs), 'hace 5 min');
  assert.equal(timeAgo(new Date(now - 3 * 3600 * 1000), tEn), '3h ago');
  assert.equal(timeAgo(new Date(now - 72 * 3600 * 1000), tEn), '3d ago');
});
