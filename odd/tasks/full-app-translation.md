# Feature: Full App Translation Architecture and Real-Time Support
Branch: feat/full-app-translation
Status: done

## Specs
- S1: "Consolidar la traduccion completa de iAlert a todos los idiomas."
- S2: "soporte de traduccion en tiempo real a TODA la informacion de la app en todos los idiomas"
- S3: "La capa local puede cubrir facilmente lo que tenemos en al app, como dices, la informacion que viene sobre los desastres hace falta. Entonces, por que no usar una api para esa capa de informacion variable?"
- S4: "Hacer funcionar el modelo ai en produccion"

## Tasks
- [x] T1: Setup feature tracking and specifications (S1-S4) -> inline -> [current]
- [x] T2: Build native LanguageContext with reactive useLanguage, t() translation function, fallback, and AsyncStorage persistence (S1) -> inline -> done
- [x] T3: Build structured modular translation catalogs in mobile/locales/ (es.json, en.json) covering all domains (S1) -> inline -> done
- [x] T4: Mount LanguageProvider in mobile/app/_layout.jsx and replace binary toggle in mobile/app/(tabs)/user.jsx with a multi-language modal selector (S1) -> inline -> done
- [x] T5: Build deterministic offline disaster taxonomy translator mobile/lib/disasterTaxonomy.js for NASA, USGS, GDACS, and weather types (S1, S2) -> inline -> done
- [x] T6: Implement POST /api/translate endpoint in AI service (AI/main.py) with adapter pattern for dynamic variable text translation (S2, S3, S4) -> inline -> done
- [x] T7: Migrate tab and core screens to use t() and disaster taxonomy ((tabs)/_layout.jsx, (tabs)/index.jsx, (tabs)/weather.jsx, (tabs)/feed.jsx, (tabs)/chatbot.jsx) (S1, S2) -> inline -> done
- [x] T8: Migrate secondary and interaction screens (incident/[id].jsx, report.jsx, alert-settings.jsx, alerts.jsx, zones.jsx) (S1, S2) -> inline -> done
- [x] T9: End-to-end verification of dynamic language switching, persistent storage, and live disaster translation (S1, S2, S3) -> inline -> done
- [x] T10: Wire mobile client to POST /api/translate via liveTranslate cache + TranslatedText component, expand LanguageContext for dynamic multi-language UI translation (es, en, fr, pt, de, it), and integrate into feed, incident detail, and globeMap (S1, S2, S3) -> inline -> done
- [x] T11: Migrate Auth screens ((auth)/sign-in, sign-up, forgot-password, verify-email) and Secondary screens (Nasa, dudas, soporte, personalizar, editusuario, event-details, index) to useLanguage() and complete es.json/en.json keys (S1) -> inline -> done
- [x] T12: Add durable unit tests (locales parity, disasterTaxonomy, liveTranslate), re-run Playwright E2E and TypeScript/Python suites, and verify everything cleanly (S1, S2, S3) -> inline -> done

## Log
- L1: "Desde la ultima vez que hicimos cambios locales para iAlert, mis companieros se han puesto las pilas y han hecho algunos cambios importantes, hazles pull para tenerlos en local y pasamos a lo que sigue."
- L2: "El chatbot unicamente funciona el local por ahora, es lo que quiero cambiar, no impormta que mi api key se use directamente, unicamente que no quede expuesta como tal."
- L3: "tenemos algunas tareas para el dia de hoy: 1. Hacer funcionar el modelo ai en produccion 2. Consolidar la traduccion completa de iAlert a todos los idiomas."
- L4: "antes de hacer cambios quiero que revises los que ya se han hecho en remote por parte de mis companieros en el repo"
- L5: "Primero vamos con la arquitectura de traduccion, mas especificamente con la planeacion para hacerlo."
- L6: "Entonces sera todo nativo o con api?"
- L7: "Si, pero debemos tener soporte de traduccion en tiempo real a TODA la informacion de la app en todos los idiomas"
- L8: "Me parece una buena opcion, pero, no te parece que seremos muy dependientes a la ai para la traduccion?"
- L9: "La capa local puede cubrir facilmente lo que tenemos en al app, como dices, la informacion que viene sobre los desastres hace falta. Entonces, por que no usar una api para esa capa de informacion variable?"
- L10: "He encontrado opciones como estas: Principales opciones gratuitas • API de DeepL (plan gratuito) ... • Google Cloud Translation ... • LibreTranslate ... • Microsoft Translator y Amazon Translate ..."
- L11: "Me parece bien."
- L12: "Ya lo levante yo, lo estoy probrando en la web, quiero que hagas un e2e con playwright completo, para revisar que todo funcione bien."
- L13: "Ahora necesitamos dos cosas: 1. Documentacion sobre los test realizados en general 2. Hacer una apk?"
- L14: "Entonces ya quedo todo lo relacionado con la traduccion? En casi la respuesta sea si, entonces podemos pasar al versionado de los cambios."
- L15: "Vamos directamente con lo que hace falta para terminar las cosas."
