import unittest, urllib.request
import apply_renderer as p
class Renderer(unittest.TestCase):
    def test_exact_pinned_source(self):
        url='https://raw.githubusercontent.com/electron/electron/'+p.PIN+'/'+p.FILE.as_posix()
        with urllib.request.urlopen(url,timeout=60) as r: old=r.read().decode()
        new=p.transform(old)
        self.assertEqual(len(p.STAGES),7)
        for anchor,name in p.STAGES.items():
            self.assertEqual(new.count('TRACE_EVENT("renderer", "'+name+'");'),1)
            new=new.replace('\n  TRACE_EVENT("renderer", "'+name+'");','',1)
        new=new.replace('\n#include "base/trace_event/trace_event.h"','',1)
        new=new.replace(p.NEW_PRELOAD,p.OLD_PRELOAD,1)
        self.assertEqual(new,old)
        with self.assertRaises(ValueError): p.transform(old.replace(next(iter(p.STAGES)),'',1))
if __name__=='__main__': unittest.main()
