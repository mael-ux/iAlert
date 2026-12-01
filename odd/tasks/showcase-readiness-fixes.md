# Feature: Showcase Readiness Fixes (Expo Web & i18n)

- **Branch**: `feat/full-app-translation`
- **Status**: `done`
- **Created**: 2026-12-01
- **TDD Mode**: `false` (source: `sdd-init/iAlert` Engram observation #405; functional & unit checks required per task)
- **Test Runners**: `npm test`, `python3 AI/test_translation.py`, `node mobile/test_i18n.mjs`, `cd mobile && npx tsc --noEmit`
- **Delivery Strategy**: `ask-on-risk` (default; branch `feat/full-app-translation` already exceeds 400 authored changed lines vs `origin/main` — do not push/PR without user decision)

## Objective & Why

Eliminate Expo Web (`react-native-web` / Playwright `390x844`) compatibility blockers, remaining i18n bugs/hardcoded strings, and the `ENV.NASA_API_KEY` config bug before recording the automated 100% showcase video so the recording succeeds cleanly in a single pass.

## Authorized Scope & Constraints

- Strictly fix showcase-blocking web compatibility, i18n consistency, and verified backend/AI config bugs discovered during the pre-showcase audit.
- Preserve native Android/iOS behavior; do not alter unrelated architecture or push/open PRs without user authorization.
- Keep `mobile/locales/es.json` and `mobile/locales/en.json` in exact 1:1 key & placeholder parity.

## Acceptance Criteria

1. `backend/src/config/env.js` exports `NASA_API_KEY` inside `ENV`, and `AI/translation.py` cleanly reports fallback provider status when keys/clients are unavailable.
2. `LanguageContext.jsx`, `liveTranslate.js`, `TranslatedText.jsx`, and `disasterTaxonomy.js` handle camelCase disaster categories, protect `{placeholder}` tokens, avoid caching untranslated fallbacks, and skip redundant English translation calls.
3. Expo Web (`390x844` Playwright) supports `__E2E_BYPASS_AUTH__` across tabs/screens, handles geolocation gracefully without aborting weather/feed, replaces silent `Alert.alert` calls with a cross-platform helper, keeps tab navigation intact on Globe, and loads edit-profile/event-details without native crashes.
4. Remaining hardcoded Spanish/English strings and stale chatbot welcome state are localized via `t(...)` with 1:1 `es.json`/`en.json` parity.
5. All unit, typecheck, and Playwright E2E checks pass cleanly.

## Forecast

- Estimated authored lines: ~450-650 across 4 cohesive work units (small/medium per task; ~400-line per-task advisory heuristic).

## Tasks

- [x] **T1**: Fix `ENV.NASA_API_KEY` placement in `backend/src/config/env.js` and `AI/translation.py` client/provider fallback handling + unit test in `AI/test_translation.py` — Route: `delegated` (3 files, Writer trigger) — Checks: `python3 AI/test_translation.py && npm run test:backend && npm run test:ai` (Commit `01f5c4c`)
- [x] **T2**: Fix i18n core (`LanguageContext.jsx` fallback cache poisoning & placeholder protection, `liveTranslate.js` storage race, `TranslatedText.jsx` English skip, `disasterTaxonomy.js` camelCase & fallback normalization) + unit tests in `mobile/test_i18n.mjs` — Route: `delegated` (5 files, Writer trigger) — Checks: `node mobile/test_i18n.mjs && cd mobile && npx tsc --noEmit` (Commit `4dbf82f`)
- [x] **T3**: Fix Expo Web & `__E2E_BYPASS_AUTH__` compatibility (`(tabs)/_layout.jsx`, `weather.jsx`, `feed.jsx`, `user.jsx`, `report.jsx`, `zones.jsx`, `alert-settings.jsx`, `incident/[id].jsx`, `editusuario.jsx`, `event-details.jsx`, `globeMap.jsx`, new `mobile/lib/platformAlert.js`) — Route: `delegated` (12 files, Writer trigger) — Checks: `cd mobile && npx tsc --noEmit && node mobile/test_i18n.mjs` (Commit `5282f1c`)
- [x] **T4**: Localize remaining hardcoded UI strings & stale `chatbot.jsx` welcome message across `incidentMeta.js`, `chatbot.jsx`, `weather.jsx`, `feed.jsx`, `globeMap.jsx`, `report.jsx`, `zones.jsx`, `alert-settings.jsx`, `incident/[id].jsx`, `es.json`, `en.json` + verify live Expo Web Playwright E2E — Route: `delegated` (11 files, Writer trigger) — Checks: `node mobile/test_i18n.mjs && cd mobile && npx tsc --noEmit` + Playwright E2E (Commit `68bca3d`)

## Progress & Evidence

- Initialized feature document before source edits.
- **T1 (`01f5c4c`)**: Fixed `ENV.NASA_API_KEY` inside `ENV` (`backend/src/config/env.js`), moved `GeminiTranslator._get_client()` inside `try/except` and reported `"fallback"` provider without caching fallback results (`AI/translation.py`), added 3 unit tests (`AI/test_translation.py`). Verified: `python3 AI/test_translation.py` (6/6 OK), `npm run test:backend` (exit 0), `npm run test:ai` (9/9 + 9/9 OK); parent spot check passed; `gentle-ai review assess` -> `medium` (4 paths, 82 lines).
- **T2 (`4dbf82f`)**: Fixed `liveTranslate.js` storage race & `translateBatchDetailed`, added `mobile/lib/translationPlaceholders.js`, prevented fallback cache poisoning & overlapping switch races in `LanguageContext.jsx`, added `sourceLang` skip to `TranslatedText.jsx` callers, normalized camelCase + `.en` fallback in `disasterTaxonomy.js`, added unit tests in `mobile/test_i18n.mjs`. Verified: `node mobile/test_i18n.mjs` (4/4 pass), `cd mobile && npx tsc --noEmit` (exit 0); parent spot check passed; `gentle-ai review assess` -> `medium` (12 paths, 436 lines).
- **T3 (`5282f1c`)**: Added `mobile/lib/e2eAuth.js` and `mobile/lib/platformAlert.js`, wired `__E2E_BYPASS_AUTH__` across `(tabs)/_layout.jsx`, `user.jsx`, `feed.jsx`, `weather.jsx`, `report.jsx`, `incident/[id].jsx`, `editusuario.jsx`, `zones.jsx`, `alert-settings.jsx`, and `index.jsx`, replaced `Alert.alert` with `showAlert`, wrapped `Location.reverseGeocodeAsync`/`getLastKnownPositionAsync` safely for web, added web avatar reader (`editusuario.jsx`) and web maps URL (`event-details.jsx`), preserved web tab bar on `globeMap.jsx`. Verified: `cd mobile && npx tsc --noEmit` (exit 0), `node mobile/test_i18n.mjs` (4/4 pass); parent spot check passed; `gentle-ai review assess` -> `medium` (19 paths, 476 lines).
- **T4 (`68bca3d`)**: Localized `incidentMeta.js`, `chatbot.jsx` (dynamic welcome sync & maintenance text), `weather.jsx`, `feed.jsx`, `globeMap.jsx`, `report.jsx`, `zones.jsx`, `alert-settings.jsx`, and `incident/[id].jsx` with symmetric `es.json`/`en.json` keys and added `incidentMeta` unit tests in `mobile/test_i18n.mjs`. Verified: `node mobile/test_i18n.mjs` (5/5 pass), `cd mobile && npx tsc --noEmit` (exit 0), `npm test` (all pass), `python3 e2e_test_ialert.py` against live Expo Web (`15/15` pass), Playwright 10-route smoke check (`0` uncaught `pageerror`s); `gentle-ai review assess` -> `medium` (13 paths, 912 lines).
