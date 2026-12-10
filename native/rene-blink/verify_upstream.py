#!/usr/bin/env python3
"""Check the real pinned source files, without cloning or building Chromium."""
import hashlib
import json
from pathlib import Path
import tempfile
import urllib.request
from apply_native import plan, PARSER, HEAP, HEADER
HERE=Path(__file__).resolve().parent
pins=json.loads((HERE/'versions.json').read_text())
def fetch(repo, commit, file):
    url=f'https://raw.githubusercontent.com/{repo}/{commit}/{file}'
    with urllib.request.urlopen(url,timeout=60) as r:
        return r.read()
def main():
    e=fetch('electron/electron',pins['electron']['commit'],'DEPS').decode()
    c=fetch('chromium/chromium',pins['chromium']['commit'],'DEPS').decode()
    assert pins['chromium']['version'] in e
    assert pins['v8']['commit'] in c
    with tempfile.TemporaryDirectory() as d:
        root=Path(d)
        for repo,commit,remote,local in [
            ('chromium/chromium',pins['chromium']['commit'],str(PARSER),PARSER),
            ('v8/v8',pins['v8']['commit'],str(HEAP.relative_to('v8')),HEAP)
        ]:
            target=root/local
            target.parent.mkdir(parents=True,exist_ok=True)
            data=fetch(repo,commit,remote.replace('\\','/'))
            target.write_bytes(data)
            print(local,hashlib.sha256(data).hexdigest())
        changes=plan(root,8)
        assert len(changes)==3
        for path,old,new in changes:
            (root/path).write_text(new,encoding='utf-8')
        assert 'ReneStylePreDOM' in (root/PARSER).read_text(encoding='utf-8')
        assert '8 * cppgc::internal::kMB' in (root/HEAP).read_text(encoding='utf-8')
        assert (root/HEADER).exists()
        try:
            plan(root,8)
        except ValueError:
            pass
        else:
            raise AssertionError('Repeated patch must be refused')
    print('PASS: exact pinned upstream patch application (not native compilation)')
if __name__=='__main__':
    main()
