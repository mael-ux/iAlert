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
});
