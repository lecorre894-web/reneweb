import hashlib, json, pathlib, tempfile, unittest
import on_demand as p
class Pipeline(unittest.TestCase):
    def test_exact_chromium_sha_override(self):
        cmd=p.sync_command('gclient.bat')
        self.assertIn('src@'+p.PINS['chromium']['commit'],cmd)
        self.assertIn('src/electron@'+p.PIN,cmd)
        self.assertIn('--no-history',cmd)
        self.assertIn('src/third_party/electron_node@77ab945455a12bfcef0b1dc6c4a0b1dc6c76cee5',cmd)
        self.assertEqual(cmd.count('--revision'),3)
        self.assertEqual(cmd[cmd.index('--jobs')+1],'1')
    def test_interruption_then_incremental_build(self):
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d);events=[]
            identity=lambda r:{'heads':{'electron':p.PIN},'config':'test'}
            def sync(r):events.append('sync')
            def fail(r,out):events.append('build interrupted');raise OSError('simulated restart')
            def build(r,out):
                events.append('build');out.mkdir()
                exe=out/'dist/win-unpacked/Rene Web Blink Lab.exe'
                exe.parent.mkdir(parents=True)
                exe.write_bytes(b'fake fixture, not Electron')
                proof={'appCommit':'abc','nativeProbe':'PASS','nativeRendererTrace':'PASS','nativeVideo':'PASS','labExeSha256':hashlib.sha256(exe.read_bytes()).hexdigest().upper()}
                (out/'build-proof.json').write_text(json.dumps(proof),encoding='utf-8-sig')
            with self.assertRaises(OSError):p.pipeline(root,'abc','all',identity,sync,fail)
            self.assertTrue((root/'rene-demand-state.json').exists())
            p.pipeline(root,'abc','all',identity,sync,build)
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
