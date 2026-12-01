"""
iAlert - Complete End-to-End (E2E) Verification Suite with Playwright
Validates:
1. Initial Spanish UI (tabs, user settings, labels)
2. Interactive multi-language modal opening (8 languages) and switching to English
3. Dynamic hot-switching across tabs, feed, alert-settings, zones, and auth (/sign-in)
4. Live translation API integration (POST /api/translate) when selecting additional languages (French)
5. Switching back to Spanish and hot-updating
6. AsyncStorage persistence across page reloads
"""

import json
import sys
from playwright.sync_api import sync_playwright

BASE_URL = "http://localhost:8081"
SCREENSHOT_DIR = "/tmp"


def run_e2e():
    print("=" * 70)
    print("Starting iAlert Comprehensive E2E Playwright Test Suite")
    print(f"Target: {BASE_URL}")
    print("=" * 70)

    results = []
    translate_requests = []

    def record(name, passed, detail=""):
        status = "PASS" if passed else "FAIL"
        results.append((name, status, detail))
        print(f"[{status}] {name}: {detail}")
        if not passed:
            print(f"FAILED STEP: {name} - {detail}")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 390, "height": 844})
        page = context.new_page()

        # Inject E2E testing flag so auth guard allows viewing tabs
        page.add_init_script("window.__E2E_BYPASS_AUTH__ = true;")

        # Intercept POST /api/translate so we verify real client->API payload & French dynamic UI
        def handle_translate(route):
            req = route.request
            body = json.loads(req.post_data or "{}")
            translate_requests.append(body)
            texts = body.get("texts", [])
            target = body.get("target_lang", "en")
            # Return deterministic French translations for key UI markers
            overrides = {
                "Home": "Accueil",
                "Weather": "Météo",
                "Feed": "Fil",
                "Profile": "Profil",
                "Language": "Langue",
                "App Settings": "Paramètres",
                "Manage Zones": "Gérer les zones",
                "Alert Settings": "Paramètres d'alerte",
                "Close": "Fermer",
            }
            translated = [overrides.get(t, f"[{target}] {t}") for t in texts]
            route.fulfill(
                status=200,
                content_type="application/json",
                body=json.dumps({
                    "translations": translated,
                    "target_lang": target,
                    "provider": "mock-e2e",
                }),
            )

        page.route("**/api/translate", handle_translate)
        page.route(
            "**/api/alerts/config/**",
            lambda route: route.fulfill(
                status=200,
                content_type="application/json",
                body=json.dumps({
                    "selectedTypes": ["wildfires", "earthquakes"],
                    "vibrateEnabled": True,
                    "soundEnabled": True,
                    "flashEnabled": False,
                    "soundLevel": 80,
                    "alarmMode": True,
                    "notifyCurrentLocation": True,
                    "notifyOnlySelectedZones": False,
                }),
            ),
        )

        try:
            # -----------------------------------------------------------
            # Step 1: Load User Screen in default language (Spanish)
            # -----------------------------------------------------------
            print("\n[Step 1] Loading User Screen (/user)...")
            page.goto(f"{BASE_URL}/user")
            page.wait_for_timeout(3000)

            body_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_1_user_es.png")

            record(
                "Initial Language Display",
                "Idioma: 🇪🇸 Español" in body_text,
                "Language row shows 'Idioma: 🇪🇸 Español'",
            )
            record(
                "Spanish Settings Titles",
                "CONFIGURACIÓN DE LA APP" in body_text
                and "Zonas de Interés" in body_text
                and "Configurar Alertas" in body_text,
                "Found 'Zonas de Interés' and 'Configurar Alertas'",
            )
            record(
                "Spanish Bottom Tabs",
                "Clima" in body_text
                and "Inicio" in body_text
                and "Comunidad" in body_text
                and "Perfil" in body_text,
                "Tabs show Clima, Inicio, Comunidad, Perfil",
            )

            # -----------------------------------------------------------
            # Step 2: Open Language Modal (8 languages) & Switch to English
            # -----------------------------------------------------------
            print("\n[Step 2] Opening Language Modal...")
            page.get_by_text("Idioma: 🇪🇸 Español").click()
            page.wait_for_timeout(1000)

            modal_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_2_lang_modal.png")

            record(
                "Language Modal Opened (8 Languages)",
                "Seleccionar Idioma" in modal_text
                and "English" in modal_text
                and "Français" in modal_text
                and "Português" in modal_text
                and "日本語" in modal_text,
                "Modal displayed multi-language options including ES, EN, FR, PT, JA",
            )

            print("Switching language to English...")
            page.get_by_text("English").click()
            page.wait_for_timeout(1500)

            updated_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_3_user_en.png")

            record(
                "Updated Language Row",
                "Language: 🇺🇸 English" in updated_text,
                "Language row dynamically updated to 'Language: 🇺🇸 English'",
            )
            record(
                "English Bottom Tabs",
                "Weather" in updated_text
                and "Home" in updated_text
                and "Feed" in updated_text
                and "Profile" in updated_text,
                "Tabs dynamically updated to Weather, Home, Feed, Profile",
            )

            # -----------------------------------------------------------
            # Step 3: Verify Feed, Alert Settings, Zones, and Auth in English
            # -----------------------------------------------------------
            print("\n[Step 3] Navigating to Feed (/feed)...")
            page.goto(f"{BASE_URL}/feed")
            page.wait_for_timeout(2500)
            feed_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_4_feed_en.png")
            record(
                "Feed English Tabs & Search",
                "Nearby" in feed_text
                and "My Zones" in feed_text
                and "All" in feed_text
                and page.get_by_placeholder("Search by place or disaster type...").count() > 0,
                "Feed tabs and search placeholder localized in English",
            )

            print("\n[Step 4] Navigating to Alert Settings (/alert-settings)...")
            page.goto(f"{BASE_URL}/alert-settings")
            page.wait_for_timeout(2500)
            alerts_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_5_alerts_en.png")
            record(
                "Alert Settings Localized in English",
                "Alert Settings" in alerts_text
                and ("Wildfires" in alerts_text or "Disaster Types" in alerts_text),
                "Alert Settings header and categories localized in English",
            )

            print("\n[Step 5] Navigating to Zones (/zones) & Support (/soporte) & FAQ (/dudas)...")
            page.goto(f"{BASE_URL}/zones")
            page.wait_for_timeout(2000)
            zones_text = page.inner_text("body")
            record(
                "Zones Localized in English",
                "Manage Zones" in zones_text,
                "Zones screen localized in English",
            )

            page.goto(f"{BASE_URL}/dudas")
            page.wait_for_timeout(2000)
            faq_text = page.inner_text("body")
            record(
                "FAQ Screen Localized in English",
                "Frequently Asked Questions" in faq_text,
                "FAQ screen localized in English",
            )

            page.goto(f"{BASE_URL}/sign-in")
            page.wait_for_timeout(2000)
            signin_text = page.inner_text("body")
            record(
                "Auth Sign-In Localized in English",
                "Welcome Back" in signin_text and "Forgot your password?" in signin_text,
                "Sign-In screen uses i18n keys",
            )

            # -----------------------------------------------------------
            # Step 6: Test Dynamic Live Translation (French via /api/translate)
            # -----------------------------------------------------------
            print("\n[Step 6] Selecting French to verify live /api/translate integration...")
            page.goto(f"{BASE_URL}/user")
            page.wait_for_timeout(2500)
            page.get_by_text("Language: 🇺🇸 English").click()
            page.wait_for_timeout(1000)
            page.get_by_text("Français").click()
            page.wait_for_timeout(2500)

            fr_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_6_user_fr.png")
            record(
                "Live /api/translate Call Fired for French",
                len(translate_requests) > 0 and any(r.get("target_lang") == "fr" for r in translate_requests),
                f"Captured {len(translate_requests)} batch request(s) to POST /api/translate",
            )
            record(
                "Dynamic French UI Applied",
                "Langue: 🇫🇷 Français" in fr_text and "Paramètres" in fr_text and "Accueil" in fr_text,
                "Dynamic French dictionary rendered across UI and tabs",
            )

            # -----------------------------------------------------------
            # Step 7: Switch back to Spanish & Verify Persistence on Reload
            # -----------------------------------------------------------
            print("\n[Step 7] Switching back to Spanish & checking reload persistence...")
            page.get_by_text("Langue: 🇫🇷 Français").click()
            page.wait_for_timeout(1000)
            page.get_by_text("Español").click()
            page.wait_for_timeout(1500)

            reverted_text = page.inner_text("body")
            record(
                "Reverted to Spanish UI",
                "Idioma: 🇪🇸 Español" in reverted_text and "Clima" in reverted_text,
                "Reverted cleanly to Spanish",
            )

            # Set English and reload to verify AsyncStorage persistence
            page.get_by_text("Idioma: 🇪🇸 Español").click()
            page.wait_for_timeout(1000)
            page.get_by_text("English").click()
            page.wait_for_timeout(1500)

            page.reload()
            page.wait_for_timeout(3500)
            persisted_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_7_persisted_en.png")

            record(
                "Persistence across Reload",
                "Language: 🇺🇸 English" in persisted_text and "Weather" in persisted_text,
                "English language selection persisted across browser reload via AsyncStorage",
            )

        except Exception as e:
            record("Unexpected E2E Exception", False, str(e))
        finally:
            browser.close()

    print("\n" + "=" * 70)
    print("E2E Test Results Summary:")
    print("=" * 70)
    passed_count = sum(1 for _, st, _ in results if st == "PASS")
    failed_count = sum(1 for _, st, _ in results if st == "FAIL")

    for name, st, detail in results:
        print("%-42s %-6s %s" % (name, st, detail))

    print("-" * 70)
    print(f"Total: {passed_count} passed, {failed_count} failed out of {len(results)} checks.")
    print("=" * 70)

    return 0 if failed_count == 0 else 1


if __name__ == "__main__":
    sys.exit(run_e2e())
