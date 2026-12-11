import json, pathlib, tempfile, unittest
import on_demand as p
class Pipeline(unittest.TestCase):
    def test_interruption_then_incremental_build(self):
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d);events=[]
            identity=lambda r:{'heads':{'electron':p.PIN},'config':'test'}
            def sync(r):events.append('sync')
            def fail(r,out):events.append('build interrupted');raise OSError('simulated restart')
            def build(r,out):
                events.append('build');out.mkdir()
                p.save(out/'build-proof.json',{'appCommit':'abc','nativeProbe':'PASS','nativeRendererTrace':'PASS','nativeVideo':'PASS'})
            with self.assertRaises(OSError):p.pipeline(root,'abc','all',identity,sync,fail)
            self.assertTrue((root/'rene-demand-state.json').exists())
            p.pipeline(root,'abc','all',identity,sync,build)
            self.assertEqual(events,['sync','build interrupted','build'])
            self.assertEqual(p.load(root/'rene-demand-state.json')['built']['app'],'abc')
            with self.assertRaises(ValueError):p.pipeline(root,'abc','sync',lambda r:{},sync)
    def test_failed_sync_never_builds(self):
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d)
            def sync(r):raise OSError('connection error')
            with self.assertRaises(OSError):p.pipeline(root,'abc','all',lambda r:{},sync,lambda r,o:self.fail('unexpected build'))
            self.assertFalse((root/'rene-demand-state.json').exists())
    def test_config(self):
        with tempfile.TemporaryDirectory() as d:
            path=pathlib.Path(d)/'.gclient'
            path.write_text("solutions = [{'name':'src/electron','url':'https://github.com/electron/electron','managed':False,'custom_deps':{}}]")
            p.validate_config(path)
            path.write_text(path.read_text()+"\ntarget_os=['android']")
            with self.assertRaises(ValueError):p.validate_config(path)
if __name__=='__main__':unittest.main()
