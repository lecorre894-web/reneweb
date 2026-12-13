import tempfile,unittest
from pathlib import Path
import seed_local_cache as S
class Seed(unittest.TestCase):
    def test_names(self):
        self.assertEqual(S.cache_name("https://chromium.googlesource.com/v8/v8.git"),"chromium.googlesource.com-v8-v8")
        self.assertEqual(S.cache_name("https://github.com/electron/my-repo.git"),"github.com-electron-my--repo")
        for u in ("file:///tmp/x","https://evil.org/a","https://github.com/a/../b"):
            with self.assertRaises(RuntimeError):S.cache_name(u)
    def test_local_copy_independent(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);src=root/"src";src.mkdir();cache=root/"cache";cache.mkdir()
            S.git("init",src)
            (src/"hello").write_text("test")
            S.git("-C",src,"add","hello")
            S.git("-C",src,"-c","user.name=Test","-c","user.email=test@example.com","-c","commit.gpgsign=false","commit","-m","fixture")
            head=S.git("-C",src,"rev-parse","HEAD").stdout.strip()
            url="https://github.com/electron/test.git"
            self.assertEqual(S.seed_one(src,cache,url,head),"SEEDED")
            self.assertEqual(S.seed_one(src,cache,url,head),"REUSED")
            self.assertEqual(S.git("-C",src,"rev-parse","HEAD").stdout.strip(),head)
            mirror=cache/S.cache_name(url)
            self.assertTrue(S.has_commit(mirror,head))
            self.assertFalse((mirror/"objects/info/alternates").exists())
            self.assertEqual(S.git("--git-dir",mirror,"config","remote.origin.url").stdout.strip(),url)
if __name__=="__main__":unittest.main()
