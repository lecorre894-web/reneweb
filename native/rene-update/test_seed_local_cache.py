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

    def test_same_origin_two_shallow_detached_revisions(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);origin=root/"origin";origin.mkdir();cache=root/"cache";cache.mkdir()
            S.git("init",origin)
            commits=[]
            for n in ("one","two"):
                (origin/"hello").write_text(n)
                S.git("-C",origin,"add","hello")
                S.git("-C",origin,"-c","user.name=Test","-c","user.email=test@example.com","-c","commit.gpgsign=false","commit","-m",n)
                commits.append(S.git("-C",origin,"rev-parse","HEAD").stdout.strip())
                S.git("-C",origin,"branch",n)
            one=root/"one";two=root/"two"
            for name,dest in (("one",one),("two",two)):
                S.git("clone","--depth","1","--branch",name,origin.as_uri(),dest)
                S.git("-C",dest,"checkout","--detach","HEAD")
            url="https://chromium.googlesource.com/external/github.com/WebKit/JetStream.git"
            self.assertEqual(S.seed_one(one,cache,url),"SEEDED")
            mirror=cache/S.cache_name(url)
            self.assertFalse(S.has_commit(mirror,commits[1]))
            self.assertEqual(S.seed_one(two,cache,url),"MERGED")
            self.assertTrue(all(S.has_commit(mirror,c) for c in commits))
            self.assertEqual(S.seed_one(one,cache,url),"REUSED")
            self.assertEqual(S.seed_one(two,cache,url),"REUSED")
            for dest,commit in zip((one,two),commits):
                self.assertEqual(S.git("-C",dest,"rev-parse","HEAD").stdout.strip(),commit)
                self.assertEqual(S.git("-C",dest,"status","--porcelain").stdout.strip(),"")
            self.assertEqual(S.git("--git-dir",mirror,"config","remote.origin.url").stdout.strip(),url)

    def test_interrupted_mirror_preserved(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);src=root/"src";src.mkdir();cache=root/"cache";cache.mkdir()
            S.git("init",src)
            (src/"hello").write_text("test")
            S.git("-C",src,"add","hello")
            S.git("-C",src,"-c","user.name=Test","-c","user.email=test@example.com","-c","commit.gpgsign=false","commit","-m","fixture")
            head=S.git("-C",src,"rev-parse","HEAD").stdout.strip()
            url="https://github.com/electron/test.git";mirror=cache/S.cache_name(url)
            mirror.mkdir();(mirror/"partial-pack").write_bytes(b"keep")
            self.assertEqual(S.seed_one(src,cache,url,head),"SEEDED")
            saved=list(cache.glob(mirror.name+".interrupted-*"))
            self.assertEqual(len(saved),1)
            self.assertEqual((saved[0]/"partial-pack").read_bytes(),b"keep")
            self.assertTrue(S.has_commit(mirror,head))
            self.assertEqual(S.git("--git-dir",mirror,"rev-parse","HEAD").stdout.strip(),head)
            self.assertEqual(S.git("-C",src,"rev-parse","HEAD").stdout.strip(),head)

    def test_sync_pins_and_no_bootstrap(self):
        p={"electronCommit":S.U.FAST_TARGET,"chromium":S.U.BASE_CHROME,"node":"24.23.0"}
        a=S.U.sync_args("gclient",p)
        self.assertIn("--no-bootstrap",a)
        self.assertIn("src@"+S.U.FAST_CHROMIUM,a)
        self.assertIn("src/third_party/electron_node@"+S.U.FAST_NODE,a)

if __name__=="__main__":unittest.main()
