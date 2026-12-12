import importlib.util
import pathlib
import tempfile
import unittest
import json
from unittest.mock import patch
HERE=pathlib.Path(__file__).resolve().parent
def load(name):
    spec=importlib.util.spec_from_file_location(name,HERE/(name+".py"))
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);return mod
B=load("build_turbo_928");M=load("migrate_oilpan_plus")
class Tests(unittest.TestCase):
    def test_checkpoint_exact(self):
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d);base=root/"candidate";base.mkdir()
            (base/"build-proof.json").write_text("{}")
            (root/"electron").mkdir()
            (root/"electron/.gclient").write_text("config")
            heads={"electron":"5be310e6f2e0fe786f6496fb7cfbf113f99c8139","chromium":"c"*40,"v8":"a"*40}
            state={"schema":1,"built":{"output":base.name,"proof_sha256":B.sha(base/"build-proof.json")},"sources":{"config":B.sha(root/"electron/.gclient"),"heads":heads}}
            (root/"rene-demand-state.json").write_text(json.dumps(state))
            def git(p,*a):return heads[{"src":"chromium","electron":"electron","v8":"v8"}[p.name]]
            self.assertEqual(B.checkpoint(root,base,git_fn=git),"a"*40)
            with self.assertRaises(RuntimeError):B.checkpoint(root,base,git_fn=lambda *a:"b"*40)
    def test_migration_known_descendant(self):
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d);p=root/M.REL;p.parent.mkdir(parents=True)
            original="class MinorGCHeapGrowing { "+M.OLD+" };\n"
            p.write_text(original.replace("= 1","= 8"))
            def fake_git(args):
                return ("a"*40+"\n").encode() if args[-2:]==["rev-parse","HEAD"] else original.encode()
            with patch.object(M.subprocess,"check_output",side_effect=fake_git),patch.object(M.subprocess,"run") as run:
                M.migrate(root,root/"backup",expected_head="a"*40)
                self.assertIn("= 16",p.read_text())
                run.assert_called_once()
                M.migrate(root,root/"backup",restore=True,expected_head="a"*40)
                self.assertIn("= 8",p.read_text())
                with self.assertRaises(RuntimeError):M.migrate(root,root/"backup",expected_head="b"*40)
if __name__=="__main__":unittest.main()
