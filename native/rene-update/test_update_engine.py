import json, tempfile, unittest
from pathlib import Path
import update_engine as U
def fake_feed(target="45.6.2",chrome="156.0.8078.130",prerelease=False):
    data={U.NPM:{"name":"electron","version":target},
          U.GITHUB+target:{"tag_name":"v"+target,"draft":False,"prerelease":prerelease,"published_at":"2026-12-01T00:00:00Z"},
          U.RELEASES:[{"version":target,"chrome":chrome,"node":"24.23.0","v8":"15.6.1"}]}
    return lambda url:data[url]
class UpdateTests(unittest.TestCase):
    def test_detect(self):
        p=U.discover(fetch=fake_feed(),resolve=lambda v:"a"*40)
        self.assertEqual(p["target"],"45.6.2");self.assertEqual(p["electronCommit"],"a"*40)
        self.assertEqual(p["install"],"DISABLED")
        self.assertFalse(p["majorChange"])
    def test_current(self):
        p=U.discover(fetch=fake_feed("45.6.1"),resolve=lambda v:self.fail("must not resolve tag"))
        self.assertEqual(p["status"],"CURRENT")
    def test_prerelease(self):
        for v in ("46.0.0-beta.1","v46.0.0","45.06.2","../45.6.2"):
            with self.assertRaises(RuntimeError):U.version(v)
        with self.assertRaises(RuntimeError):U.discover(fetch=fake_feed(prerelease=True),resolve=lambda v:"a"*40)
    def test_chromium_downgrade(self):
        with self.assertRaises(RuntimeError):U.discover(fetch=fake_feed(chrome="155.0.1.1"),resolve=lambda v:"a"*40)
    def test_unofficial_commit(self):
        with self.assertRaises(RuntimeError):U.discover(fetch=fake_feed(),resolve=lambda v:"bad")
    def test_explicit_version(self):
        for v in ("44.0.0","46.0.0"):
            with self.assertRaises(RuntimeError):U.discover(v,fetch=fake_feed(),resolve=lambda v:"a"*40)
    def test_atomic_save_and_workspace(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);p=root/"UpdateEngine/last-check.json";U.save(p,{"a":1});U.save(p,{"a":2})
            self.assertEqual(U.read(p),{"a":2})
            self.assertEqual(U.paths(root,{"target":"45.6.2"}),root/"UpdateEngine/electron-45.6.2")
            with self.assertRaises(RuntimeError):U.paths(root,{"target":"../../bad"})
    def test_security_mentions(self):
        f=fake_feed()
        def feed(url):
            x=f(url)
            if url.startswith(U.GITHUB):x["body"]="Security fixes: CVE-2026-12345"
            return x
        p=U.discover(fetch=feed,resolve=lambda v:"a"*40)
        self.assertEqual(p["securityReview"],"SECURITY_MENTIONED")
        self.assertEqual(p["cveMentions"],["CVE-2026-12345"])
    def test_old_feed(self):
        self.assertEqual(U.discover(fetch=fake_feed("45.6.0"))["status"],"FEED_OLDER")
    def test_major(self):
        p=U.discover(fetch=fake_feed("46.0.0","158.0.1.1"),resolve=lambda v:"b"*40)
        self.assertTrue(p["majorChange"])
    def test_ambiguous_metadata(self):
        f=fake_feed()
        def feed(url):return f(url)*2 if url==U.RELEASES else f(url)
        with self.assertRaises(RuntimeError):U.discover(fetch=feed,resolve=lambda v:"a"*40)
if __name__=="__main__":unittest.main()
