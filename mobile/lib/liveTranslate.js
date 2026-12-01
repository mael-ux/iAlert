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
let storageLoadPromise = null;
let saveScheduled = null;

// Coalesced queue per targetLang: Map<targetLang, { items: Map<text, Array<{resolve, reject}>>, timer }>
const pendingQueues = new Map();

async function ensureStorageLoaded() {
  if (storageLoaded) return;
  if (storageLoadPromise) return storageLoadPromise;

  storageLoadPromise = (async () => {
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
    } finally {
      storageLoaded = true;
      storageLoadPromise = null;
    }
  })();

  return storageLoadPromise;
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

async function postTranslateBatchDetailed(texts, targetLang) {
  if (!texts || texts.length === 0) {
    return { translations: [], chunkOkFlags: [], ok: false, provider: 'none' };
  }

  const headers = {
    'Content-Type': 'application/json',
  };
  if (process.env.EXPO_PUBLIC_AI_SERVICE_KEY) {
    headers['X-API-Key'] = process.env.EXPO_PUBLIC_AI_SERVICE_KEY;
  }

  const results = [];
  const chunkOkFlags = [];
  let allOk = true;
  let lastProvider = 'none';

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
        chunkOkFlags.push(...chunk.map(() => false));
        allOk = false;
        lastProvider = 'fallback';
        continue;
      }
      const data = await resp.json();
      const rawProvider = typeof data?.provider === 'string' ? data.provider.toLowerCase().trim() : '';
      const isFallbackProvider = rawProvider === 'fallback' || rawProvider === 'none';

      if (
        Array.isArray(data?.translations) &&
        data.translations.length === chunk.length &&
        !isFallbackProvider
      ) {
        results.push(...data.translations.map((t, idx) => (typeof t === 'string' && t.trim() ? t : chunk[idx])));
        chunkOkFlags.push(...chunk.map(() => true));
        lastProvider = rawProvider || 'remote';
      } else {
        results.push(...chunk);
        chunkOkFlags.push(...chunk.map(() => false));
        allOk = false;
        lastProvider = rawProvider || 'fallback';
      }
    } catch {
      // Graceful fallback to original texts when offline or service unavailable
      results.push(...chunk);
      chunkOkFlags.push(...chunk.map(() => false));
      allOk = false;
      lastProvider = 'fallback';
    }
  }

  return {
    translations: results,
    chunkOkFlags,
    ok: allOk,
    provider: lastProvider,
  };
}

export async function translateBatchDetailed(texts, targetLang = 'es') {
  if (!Array.isArray(texts) || texts.length === 0) {
    return { translations: [], ok: false, provider: 'none' };
  }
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

  if (missingTexts.length === 0) {
    const hasNonBlank = texts.some((item) => typeof item === 'string' && item.trim().length > 0);
    return {
      translations: output,
      ok: hasNonBlank,
      provider: hasNonBlank ? 'cache' : 'none',
    };
  }

  const batchResult = await postTranslateBatchDetailed(missingTexts, lang);
  for (let j = 0; j < missingTexts.length; j += 1) {
    const orig = missingTexts[j];
    const tr = batchResult.translations[j] ?? orig;
    if (batchResult.chunkOkFlags[j]) {
      setCachedTranslation(orig, lang, tr);
    }
    output[missingIndices[j]] = tr;
  }

  return {
    translations: output,
    ok: batchResult.ok,
    provider: batchResult.provider,
  };
}

export async function translateBatch(texts, targetLang = 'es') {
  const { translations } = await translateBatchDetailed(texts, targetLang);
  return translations;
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
  translateBatchDetailed,
  clearTranslationCache,
};
