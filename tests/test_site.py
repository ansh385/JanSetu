from html.parser import HTMLParser
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / "index.html").read_text(encoding="utf-8")
JS = (ROOT / "app.js").read_text(encoding="utf-8")

class SiteParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.assets = []
        self.external_links = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag == "script" and attrs.get("src"):
            self.assets.append(attrs["src"])
        if tag == "link" and attrs.get("rel") == "stylesheet":
            self.assets.append(attrs.get("href", ""))
        if tag == "a" and attrs.get("target") == "_blank":
            self.external_links.append(attrs)

class StaticSiteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.parser = SiteParser()
        cls.parser.feed(HTML)

    def test_local_assets_exist(self):
        for asset in self.parser.assets:
            if asset.startswith(("https://", "http://")):
                continue
            self.assertTrue((ROOT / asset).is_file(), f"Missing asset: {asset}")

    def test_required_interaction_targets_exist(self):
        for element_id in ["languageToggle", "menuToggle", "issueList", "issueCount",
                           "reportForm", "issuePhoto", "locationButton", "trackInput",
                           "trackButton", "trackResult"]:
            self.assertIn(element_id, self.parser.ids)

    def test_javascript_selectors_have_matching_ids(self):
        referenced = set(re.findall(r"\$\('#([A-Za-z][A-Za-z0-9_-]*)'\)", JS))
        for element_id in referenced:
            self.assertIn(element_id, self.parser.ids, f"JS references missing #{element_id}")

    def test_csp_blocks_inline_scripts_and_objects(self):
        self.assertIn("script-src 'self'", HTML)
        self.assertIn("object-src 'none'", HTML)
        self.assertIn("base-uri 'self'", HTML)
        self.assertIn("form-action 'self'", HTML)

    def test_external_links_use_safe_target_rel(self):
        for link in self.parser.external_links:
            rel = set(link.get("rel", "").split())
            self.assertIn("noopener", rel)
            self.assertIn("noreferrer", rel)


    def test_supabase_backend_is_loaded_without_third_party_scripts(self):
        self.assertIn('supabase-config.js', HTML)
        self.assertIn('backend.js', HTML)
        self.assertIn('https://zuqzcldrrappdzprfemq.supabase.co', HTML)

    def test_browser_config_uses_only_publishable_key(self):
        config = (ROOT / "supabase-config.js").read_text(encoding="utf-8")
        self.assertIn("publishableKey", config)
        self.assertNotIn("service_role", config.lower())
        self.assertNotIn("sb_secret_", config)

    def test_backend_requires_auth_and_uses_rpc_submission(self):
        backend = (ROOT / "backend.js").read_text(encoding="utf-8")
        self.assertIn("Sign in or create an account", backend)
        self.assertIn("/rest/v1/rpc/submit_report", backend)
        self.assertIn("/storage/v1/object/report-photos/", backend)
        self.assertIn("sessionStorage", backend)
        self.assertNotIn("select=reference_code,title,category,locality,description", backend)


    def test_no_removed_demo_renderer_is_called(self):
        self.assertNotIn("renderIssues();", JS)

    def test_live_map_replaces_illustrative_demo(self):
        self.assertIn('id="liveMap"', HTML)
        self.assertIn('map.js', HTML)
        self.assertIn('OpenStreetMap', HTML)
        self.assertNotIn('map-illustration', HTML)
        self.assertNotIn('SAMPLE DATA', HTML)

    def test_demo_reports_are_removed(self):
        self.assertNotIn('JS-SAMPLE', JS)
        self.assertNotIn('sampleReports', JS)
        self.assertNotIn('localStorage', JS)

    def test_map_uses_only_approved_database_coordinates(self):
        backend = (ROOT / "backend.js").read_text(encoding="utf-8")
        map_js = (ROOT / "map.js").read_text(encoding="utf-8")
        self.assertIn('moderation_status=eq.approved', backend)
        self.assertIn('latitude,longitude', backend)
        self.assertIn("jansetu:reports", backend)
        self.assertIn("row.latitude", map_js)
        self.assertIn("row.longitude", map_js)
        self.assertIn("approved community report", map_js.lower())

    def test_external_map_library_is_pinned_with_integrity(self):
        self.assertIn('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', HTML)
        self.assertIn('integrity=', HTML)
        self.assertIn('https://unpkg.com', HTML.split('Content-Security-Policy')[1].split('>',1)[0])

if __name__ == "__main__":
    unittest.main()
