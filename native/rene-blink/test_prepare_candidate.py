import pathlib,tempfile,unittest
import prepare_candidate as p
import apply_native as s
import apply_video as v
class ResumeTests(unittest.TestCase):
    def test_exact_legacy_and_resume(self):
        before={s.PARSER:'\n'.join([s.INCLUDE,s.SOURCE,s.CONDITION,s.TREE]),
                s.HEAP:'class MinorGCHeapGrowing {\n'+s.FLOOR+'\n};',
                v.VIDEO:'#include "base/trace_event/trace_event.h"\n'+v.ANCHOR+'\n'}
        with tempfile.TemporaryDirectory() as d:
            root=pathlib.Path(d)
            for path,value in before.items():
                dest=root/path
                dest.parent.mkdir(parents=True,exist_ok=True)
                dest.write_text(value,encoding='utf-8')
            reader=lambda root,path:before[path]
            self.assertEqual(p.prepare(root,8,reader),4)
            for path,_,new in s.plan(root,8):
                (root/path).write_text(new,encoding='utf-8')
            self.assertEqual(p.prepare(root,8,reader,apply=True),1)
            self.assertEqual(p.prepare(root,8,reader,apply=True),0)
            (root/s.HEADER).write_text(pathlib.Path(p.__file__).with_name('legacy_style_prepass.h').read_text(encoding='utf-8'),encoding='utf-8')
            self.assertEqual(p.prepare(root,8,reader,apply=True),1)
            self.assertEqual(p.prepare(root,8,reader,apply=True),0)
            parser=root/s.PARSER
            parser.write_text(parser.read_text(encoding='utf-8').replace(s.CURRENT_ACCESSOR,s.PREVIOUS_ACCESSOR,1),encoding='utf-8')
            (root/s.HEADER).write_text(pathlib.Path(p.__file__).with_name('previous_turbo_prepass.h').read_text(encoding='utf-8'),encoding='utf-8')
            self.assertEqual(p.prepare(root,8,reader,apply=True),2)
            self.assertEqual(p.prepare(root,8,reader,apply=True),0)
            (root/v.VIDEO).write_text('foreign edit',encoding='utf-8')
            with self.assertRaises(ValueError): p.prepare(root,8,reader,apply=True)
            self.assertEqual((root/v.VIDEO).read_text(),'foreign edit')
            self.assertTrue((root/s.HEADER).exists())
if __name__=='__main__': unittest.main()
