import pathlib,tempfile,unittest,urllib.request
import apply_video as p
class NativeVideo(unittest.TestCase):
    def test_upstream(self):
        import json
        pin=json.loads(pathlib.Path(__file__).with_name('versions.json').read_text())['chromium']['commit']
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d)
            f=root/p.VIDEO
            f.parent.mkdir(parents=True)
            with urllib.request.urlopen('https://raw.githubusercontent.com/chromium/chromium/'+pin+'/'+str(p.VIDEO),timeout=60) as r:
                f.write_bytes(r.read())
            _,old,new=p.plan(root)
            self.assertIn('if (!is_eos) {\n    TRACE_EVENT_INSTANT("media", "ReneVideoFrameReady"',new)
            self.assertEqual(f.read_text(),old)
            f.write_text(new)
            with self.assertRaises(ValueError): p.plan(root)
if __name__=='__main__': unittest.main()
