import pathlib
import tempfile
import unittest
from verify_packaged import verify

class PackagedTests(unittest.TestCase):
    def test_requires_both_markers(self):
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / "engine.exe"
            p.write_bytes(b"ReneStylePreDOM")
            with self.assertRaises(ValueError):
                verify(p)
            p.write_bytes(b"ReneStylePreDOM\0ReneRendererFramePrepare")
            verify(p)

if __name__ == "__main__":
    unittest.main()
