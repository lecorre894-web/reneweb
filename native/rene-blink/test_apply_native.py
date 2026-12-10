import pathlib
import tempfile
import unittest
import apply_native as p

class PatchTests(unittest.TestCase):
    def test_patch_and_fail_closed(self):
        with tempfile.TemporaryDirectory() as d:
            root = pathlib.Path(d)
            parser = root / p.PARSER
            heap = root / p.HEAP
            parser.parent.mkdir(parents=True)
            heap.parent.mkdir(parents=True)
            before = "\n".join([p.INCLUDE, p.SOURCE, p.CONDITION, p.TREE])
            parser.write_text(before)
            heap.write_text("class MinorGCHeapGrowing {\n" + p.FLOOR + "\n};")
            changes = p.plan(root, 8)
            self.assertEqual(len(changes), 3)
            self.assertIn("rene_style_hints != 0", changes[0][2])
            self.assertIn("ReneStylePreDOM", changes[0][2])
            self.assertIn("8 * cppgc::internal::kMB", changes[2][2])
            self.assertEqual(parser.read_text(), before)
            parser.write_text(before + "\n" + p.TREE)
            with self.assertRaises(ValueError):
                p.plan(root, 8)
            self.assertFalse((root / p.HEADER).exists())
if __name__ == "__main__":
    unittest.main()
