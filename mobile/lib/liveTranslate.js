// mobile/lib/liveTranslate.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AI_API_URL } from '../constants/api';

const STORAGE_KEY = '@MyApp:liveTranslations';
const MAX_CACHE_ENTRIES = 500;
const BATCH_CHUNK_SIZE = 40;
const COALESCE_DELAY_MS = 50;

// In-memory LRU-like Map: key = `${targetLang}::${text}` -> translated string
const memoryCache = new Map();
let storageLoaded = false;
let saveScheduled = null;

// Coalesced queue per targetLang: Map<targetLang, { items: Map<text, Array<{resolve, reject}>>, timer }>
const pendingQueues = new Map();

async function ensureStorageLoaded() {
  if (storageLoaded) return;
  storageLoaded = true;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string' && !memoryCache.has(k)) {
          memoryCache.set(k, v);
        }
      }
    }
  } catch {
    // Storage unavailable: keep memory-only cache
  }
}

function schedulePersist() {
  if (saveScheduled) return;
  saveScheduled = setTimeout(async () => {
    saveScheduled = null;
    try {
      // Keep bounded to MAX_CACHE_ENTRIES (most recent entries)
      if (memoryCache.size > MAX_CACHE_ENTRIES) {
        const excess = memoryCache.size - MAX_CACHE_ENTRIES;
        let removed = 0;
        for (const key of memoryCache.keys()) {
          memoryCache.delete(key);
          removed += 1;
          if (removed >= excess) break;
        }
      }
      const obj = {};
      for (const [k, v] of memoryCache.entries()) {
        obj[k] = v;
      }
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    } catch {
      // Ignore storage write errors
    }
  }, 300);
}

function cacheKey(text, targetLang) {
  return `${String(targetLang || 'es').toLowerCase()}::${String(text).trim()}`;
}

export function getCachedTranslation(text, targetLang) {
  if (!text || typeof text !== 'string' || !text.trim()) return text;
  const key = cacheKey(text, targetLang);
  return memoryCache.get(key) ?? null;
}

function setCachedTranslation(text, targetLang, translated) {
  if (!text || typeof translated !== 'string') return;
  const key = cacheKey(text, targetLang);
  memoryCache.delete(key);
  memoryCache.set(key, translated);
  schedulePersist();
}

async function postTranslateBatch(texts, targetLang) {
  if (!texts || texts.length === 0) return [];

  const headers = {
    'Content-Type': 'application/json',
  };
  if (process.env.EXPO_PUBLIC_AI_SERVICE_KEY) {
    headers['X-API-Key'] = process.env.EXPO_PUBLIC_AI_SERVICE_KEY;
  }

  const results = [];
  for (let i = 0; i < texts.length; i += BATCH_CHUNK_SIZE) {
    const chunk = texts.slice(i, i + BATCH_CHUNK_SIZE);
    try {
      const resp = await fetch(`${AI_API_URL}/api/translate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          texts: chunk,
          target_lang: targetLang,
        }),
      });
      if (!resp.ok) {
        results.push(...chunk);
        continue;
      }
      const data = await resp.json();
      if (Array.isArray(data?.translations) && data.translations.length === chunk.length) {
        results.push(...data.translations.map((t, idx) => (typeof t === 'string' && t.trim() ? t : chunk[idx])));
      } else {
        results.push(...chunk);
      }
    } catch {
      // Graceful fallback to original texts when offline or service unavailable
      results.push(...chunk);
    }
  }
  return results;
}

export async function translateBatch(texts, targetLang = 'es') {
  if (!Array.isArray(texts) || texts.length === 0) return [];
  await ensureStorageLoaded();

  const lang = String(targetLang || 'es').toLowerCase().trim();
  const output = new Array(texts.length);
  const missingIndices = [];
  const missingTexts = [];

  for (let i = 0; i < texts.length; i += 1) {
    const raw = texts[i];
    if (!raw || typeof raw !== 'string' || !raw.trim()) {
      output[i] = raw;
      continue;
    }
    const cached = getCachedTranslation(raw, lang);
    if (cached !== null) {
      output[i] = cached;
    } else {
      missingIndices.push(i);
      missingTexts.push(raw);
    }
  }

  if (missingTexts.length > 0) {
    const translated = await postTranslateBatch(missingTexts, lang);
    for (let j = 0; j < missingTexts.length; j += 1) {
      const orig = missingTexts[j];
      const tr = translated[j] ?? orig;
      if (tr !== orig) {
        setCachedTranslation(orig, lang, tr);
      }
      output[missingIndices[j]] = tr;
    }
  }

  return output;
}

async function flushQueue(targetLang) {
  const queue = pendingQueues.get(targetLang);
  if (!queue) return;
  pendingQueues.delete(targetLang);

  const uniqueTexts = Array.from(queue.items.keys());
  if (uniqueTexts.length === 0) return;

  const translated = await translateBatch(uniqueTexts, targetLang);
  uniqueTexts.forEach((orig, idx) => {
    const result = translated[idx] ?? orig;
    const waiters = queue.items.get(orig) || [];
    waiters.forEach(({ resolve }) => resolve(result));
  });
}

export async function translateText(text, targetLang = 'es') {
  if (!text || typeof text !== 'string' || !text.trim()) return text;
  await ensureStorageLoaded();

  const lang = String(targetLang || 'es').toLowerCase().trim();
  const cached = getCachedTranslation(text, lang);
  if (cached !== null) return cached;

  return new Promise((resolve) => {
    let queue = pendingQueues.get(lang);
    if (!queue) {
      queue = { items: new Map(), timer: null };
      pendingQueues.set(lang, queue);
    }

    const waiters = queue.items.get(text) || [];
    waiters.push({ resolve });
    queue.items.set(text, waiters);

    if (!queue.timer) {
      queue.timer = setTimeout(() => {
        flushQueue(lang);
      }, COALESCE_DELAY_MS);
    }
  });
}

export async function clearTranslationCache() {
  memoryCache.clear();
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export default {
  getCachedTranslation,
  translateText,
  translateBatch,
  clearTranslationCache,
};
