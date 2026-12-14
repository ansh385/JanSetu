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

    def test_no_external_script_dependency(self):
        self.assertNotRegex(HTML, r"<script[^>]+src=['\"]https?://")

if __name__ == "__main__":
    unittest.main()
