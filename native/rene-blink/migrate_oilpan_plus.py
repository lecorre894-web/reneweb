#!/usr/bin/env python3
"""Exact migration of the already compiled Oilpan threshold; reversible."""
import argparse, pathlib, subprocess
PIN='1e0dfc8fd4d004631d09f93281e39a96b57aa9c3'
REL='src/heap/cppgc-js/cpp-heap.cc'
OLD='size_t initial_heap_size_ = 1 * cppgc::internal::kMB;'
def migrate(v8,backup,restore=False,expected_head=PIN):
 v8=pathlib.Path(v8); backup=pathlib.Path(backup)
 def git(*args):
  return subprocess.check_output(['git','-C',str(v8),*args]).decode('utf-8').replace('\r\n','\n')
 actual=git('rev-parse','HEAD').strip()
 if actual!=expected_head: raise RuntimeError('V8 checkpoint mismatch: '+actual+' != '+expected_head)
 subprocess.run(['git','-C',str(v8),'merge-base','--is-ancestor',PIN,actual],check=True)
 print('V8 VALIDATED HEAD='+actual,flush=True)
 original=git('show','HEAD:'+REL)
 if original.count(OLD)!=1 or 'class MinorGCHeapGrowing' not in original: raise RuntimeError('Unexpected V8 source')
 p=v8/REL; current=p.read_text(encoding='utf-8')
 a=original.replace(OLD,OLD.replace('= 1','= 8'),1)
 b=original.replace(OLD,OLD.replace('= 1','= 16'),1)
 if current not in (a,b): raise RuntimeError('Unrecognized local V8 changes; no write')
 backup.mkdir(parents=True,exist_ok=True)
 saved=backup/'cpp-heap.cc.oilpan8'
 if saved.exists() and saved.read_text(encoding='utf-8')!=a: raise RuntimeError('Backup mismatch')
 if not saved.exists(): saved.write_bytes(a.encode('utf-8'))
 target=a if restore else b
 if current!=target:
  tmp=p.with_suffix('.rene-tmp');tmp.write_bytes(target.encode('utf-8'));tmp.replace(p)
 print('OILPAN_MINOR_MIB='+('8' if restore else '16'))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('v8',type=pathlib.Path);p.add_argument('backup',type=pathlib.Path);p.add_argument('--restore',action='store_true');p.add_argument('--expected-head',default=PIN);a=p.parse_args();migrate(a.v8,a.backup,a.restore,a.expected_head)
