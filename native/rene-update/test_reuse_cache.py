import tempfile, unittest
from pathlib import Path
import reuse_cache as R
class CacheTest(unittest.TestCase):
    def test_require_core_mirrors_and_pins(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);cache=root/"cache";cache.mkdir()
            self.assertFalse(R.usable(cache,root,lambda *a:True))
            for n in R.PINS:(cache/n).mkdir()
            self.assertTrue(R.usable(cache,root,lambda *a:True))
            self.assertFalse(R.usable(cache,root,lambda *a:False))
    def test_live_root_refused(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);cache=root/"electron/cache";cache.mkdir(parents=True)
            for n in R.PINS:(cache/n).mkdir()
            self.assertFalse(R.usable(cache,root,lambda *a:True))
if __name__=="__main__":unittest.main()
