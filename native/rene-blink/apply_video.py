#!/usr/bin/env python3
"""René Video V1: opt-in native tracing at the decoded frame boundary."""
import argparse, difflib, pathlib
VIDEO=pathlib.Path('media/renderers/video_renderer_impl.cc')
ANCHOR='  const auto natural_size = frame->natural_size();'
MARKER='ReneVideoFrameReady'
def plan(root):
    p=pathlib.Path(root)/VIDEO
    old=p.read_text(encoding='utf-8')
    if MARKER in old or old.count(ANCHOR)!=1 or '#include "base/trace_event/trace_event.h"' not in old:
        raise ValueError('Native video anchor missing, ambiguous or already patched')
    new=old.replace(ANCHOR,ANCHOR+'''
  // René Video V1: observe decoded frames without changing the decoder,
  // playback scheduling, protected content, buffering or GPU selection.
  if (!is_eos) {
    TRACE_EVENT_INSTANT("media", "ReneVideoFrameReady",
                        "width", natural_size.width(),
                        "height", natural_size.height());
  }
''',1)
    return p,old,new
def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('src',type=pathlib.Path)
    cli.add_argument('--apply',action='store_true')
    a=cli.parse_args()
    try:
        p,old,new=plan(a.src)
        print(''.join(difflib.unified_diff(old.splitlines(True),new.splitlines(True),fromfile='a/'+str(VIDEO),tofile='b/'+str(VIDEO))),end='')
        if a.apply:
            try: p.write_text(new,encoding='utf-8')
            except OSError:
                p.write_text(old,encoding='utf-8')
                raise
    except (OSError,ValueError) as e:
        cli.exit(2,'REFUSED: '+str(e)+'\n')
if __name__=='__main__': main()
