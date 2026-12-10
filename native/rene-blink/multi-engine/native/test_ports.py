import tempfile, pathlib, urllib.request, unittest
import apply_ports as p
class Ports(unittest.TestCase):
    def test_exact_upstream(self):
        for family,files in [('gecko',[p.GSTREAM,p.GTREE,p.GGC]),('webkit',[p.WPARSER,p.WGC])]:
            with self.subTest(family=family), tempfile.TemporaryDirectory() as d:
                root=pathlib.Path(d)
                pin=p.PINS[family]
                for f in files:
                    q=root/f
                    q.parent.mkdir(parents=True,exist_ok=True)
                    req=urllib.request.Request('https://raw.githubusercontent.com/'+pin['repo']+'/'+pin['commit']+'/'+f)
                    with urllib.request.urlopen(req,timeout=60) as r: q.write_bytes(r.read())
                changes=p.plan(root,family)
                self.assertEqual(len(changes),len(files)+1)
                self.assertIn('recordScan',changes[0][2])
                self.assertTrue(any('recordToken' in new for _,_,new in changes))
                self.assertTrue(any(('32 * 1024 * 1024' if family=='gecko' else 'smallHeapSize, 2 * 1024 * 1024') in new for _,_,new in changes))
                p.apply(root,changes)
                with self.assertRaises(ValueError): p.plan(root,family)
if __name__=='__main__': unittest.main()
