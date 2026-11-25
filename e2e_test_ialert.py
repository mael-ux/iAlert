"""
iAlert - Complete End-to-End (E2E) Verification Suite with Playwright
Validates:
1. Initial Spanish UI (tabs, user settings, labels)
2. Interactive multi-language modal opening and language selection
3. Dynamic hot-switching to English (tabs, user profile, weather, feed, alerts, zones)
4. Navigation across localized screens (weather, feed, alert-settings, zones)
5. Switching back to Spanish and hot-updating
6. AsyncStorage persistence across page reloads
"""

import sys
import time
from playwright.sync_api import sync_playwright

BASE_URL = "http://localhost:8081"
SCREENSHOT_DIR = "/tmp"

def run_e2e():
    print("=" * 70)
    print("Starting iAlert Comprehensive E2E Playwright Test Suite")
    print(f"Target: {BASE_URL}")
    print("=" * 70)

    results = []

    def record(name, passed, detail=""):
        status = "PASS" if passed else "FAIL"
        results.append((name, status, detail))
        print(f"[{status}] {name}: {detail}")
        if not passed:
            print(f"FAILED STEP: {name} - {detail}")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 390, "height": 844}) # iPhone 12/13/14 size
        page = context.new_page()

        # Inject E2E testing flag so auth guard allows viewing tabs
        page.add_init_script("window.__E2E_BYPASS_AUTH__ = true;")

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
                "Language row shows 'Idioma: 🇪🇸 Español'"
            )
            record(
                "Spanish Settings Titles",
                "CONFIGURACIÓN DE LA APP" in body_text and "Zonas de Interés" in body_text and "Configurar Alertas" in body_text,
                "Found 'Zonas de Interés' and 'Configurar Alertas'"
            )
            record(
                "Spanish Bottom Tabs",
                "Clima" in body_text and "Inicio" in body_text and "Comunidad" in body_text and "Perfil" in body_text,
                "Tabs show Clima, Inicio, Comunidad, Perfil"
            )

            # -----------------------------------------------------------
            # Step 2: Open Language Modal & Switch to English
            # -----------------------------------------------------------
            print("\n[Step 2] Opening Language Modal...")
            lang_row = page.get_by_text("Idioma: 🇪🇸 Español")
            lang_row.click()
            page.wait_for_timeout(1000)

            modal_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_2_lang_modal.png")

            record(
                "Language Modal Opened",
                "Seleccionar Idioma" in modal_text and "English" in modal_text,
                "Modal displayed with 'Seleccionar Idioma' and language options"
            )

            print("Switching language to English...")
            english_option = page.get_by_text("English")
            english_option.click()
            page.wait_for_timeout(1500)

            updated_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_3_user_en.png")

            record(
                "Updated Language Row",
                "Language: 🇺🇸 English" in updated_text,
                "Language row dynamically updated to 'Language: 🇺🇸 English'"
            )
            record(
                "English Settings Titles",
                "APP SETTINGS" in updated_text and "Manage Zones" in updated_text and "Alert Settings" in updated_text,
                "Settings headings changed to 'Manage Zones' and 'Alert Settings'"
            )
            record(
                "English Bottom Tabs",
                "Weather" in updated_text and "Home" in updated_text and "Feed" in updated_text and "Profile" in updated_text,
                "Tabs dynamically updated to Weather, Home, Feed, Profile"
            )

            # -----------------------------------------------------------
            # Step 3: Verify Feed Screen in English
            # -----------------------------------------------------------
            print("\n[Step 3] Navigating to Feed (/feed)...")
            page.goto(f"{BASE_URL}/feed")
            page.wait_for_timeout(3000)

            feed_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_4_feed_en.png")

            record(
                "Feed English Tabs",
                "Nearby" in feed_text and "My Zones" in feed_text and "All" in feed_text,
                "Feed tabs show 'Nearby', 'My Zones', 'All'"
            )
            search_input = page.get_by_placeholder("Search by place or disaster type...")
            record(
                "Feed Search Placeholder in English",
                search_input.count() > 0,
                "Search input has placeholder 'Search by place or disaster type...'"
            )

            # -----------------------------------------------------------
            # Step 4: Verify Alert Settings Screen in English
            # -----------------------------------------------------------
            print("\n[Step 4] Navigating to Alert Settings (/alert-settings)...")
            page.goto(f"{BASE_URL}/alert-settings")
            page.wait_for_timeout(3000)

            alerts_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_5_alerts_en.png")

            record(
                "Alert Settings Title in English",
                "Alert Settings" in alerts_text,
                "Header shows 'Alert Settings'"
            )
            record(
                "Alert Settings Categories in English",
                "Wildfires" in alerts_text or "Disaster Types" in alerts_text,
                "Categories localized into English"
            )

            # -----------------------------------------------------------
            # Step 5: Verify Zones Screen in English
            # -----------------------------------------------------------
            print("\n[Step 5] Navigating to Zones (/zones)...")
            page.goto(f"{BASE_URL}/zones")
            page.wait_for_timeout(2500)

            zones_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_6_zones_en.png")

            record(
                "Zones Title in English",
                "Manage Zones" in zones_text or "Interest Zones" in zones_text,
                "Zones screen localized"
            )

            # -----------------------------------------------------------
            # Step 6: Switch back to Spanish & Verify Hot-Update
            # -----------------------------------------------------------
            print("\n[Step 6] Navigating back to Profile (/user) and switching back to Spanish...")
            page.goto(f"{BASE_URL}/user")
            page.wait_for_timeout(2500)

            lang_row_en = page.get_by_text("Language: 🇺🇸 English")
            lang_row_en.click()
            page.wait_for_timeout(1000)

            page.get_by_text("Español").click()
            page.wait_for_timeout(1500)

            reverted_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_7_user_reverted_es.png")

            record(
                "Reverted to Spanish Language Row",
                "Idioma: 🇪🇸 Español" in reverted_text,
                "Row changed back to 'Idioma: 🇪🇸 Español'"
            )
            record(
                "Reverted Bottom Tabs to Spanish",
                "Clima" in reverted_text and "Inicio" in reverted_text and "Comunidad" in reverted_text and "Perfil" in reverted_text,
                "Tabs dynamically restored to Clima, Inicio, Comunidad, Perfil"
            )

            # -----------------------------------------------------------
            # Step 7: Verify AsyncStorage Persistence on Reload
            # -----------------------------------------------------------
            print("\n[Step 7] Testing persistence across page reload...")
            # Switch to English once more, reload page, check it stays English
            page.get_by_text("Idioma: 🇪🇸 Español").click()
            page.wait_for_timeout(1000)
            page.get_by_text("English").click()
            page.wait_for_timeout(1500)

            print("Reloading page...")
            page.reload()
            page.wait_for_timeout(3500)

            persisted_text = page.inner_text("body")
            page.screenshot(path=f"{SCREENSHOT_DIR}/e2e_8_persisted_en.png")

            record(
                "Persistence across Reload",
                "Language: 🇺🇸 English" in persisted_text and "Weather" in persisted_text,
                "English language selection persisted across browser reload via AsyncStorage"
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
        print(f"%-38s %-6s %s" % (name, st, detail))

    print("-" * 70)
    print(f"Total: {passed_count} passed, {failed_count} failed out of {len(results)} checks.")
    print("Screenshots saved to /tmp/e2e_*.png")
    print("=" * 70)

    return 0 if failed_count == 0 else 1

if __name__ == "__main__":
    sys.exit(run_e2e())
