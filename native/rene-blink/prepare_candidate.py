#!/usr/bin/env python3
"""Resume only exact known René patches; reject foreign edits before any write."""
import argparse, pathlib, subprocess, tempfile
import apply_native as style
import apply_video as video
FILES=(style.PARSER,style.HEAP,video.VIDEO)
def original(root,path):
    repo,relative=(root/'v8',path.relative_to('v8')) if path==style.HEAP else (root,path)
    return subprocess.check_output(['git','-C',str(repo),'show','HEAD:'+relative.as_posix()]).decode('utf-8').replace('\r\n','\n')
def prepare(root,mib,read_original=original,apply=False):
    root=pathlib.Path(root)
    with tempfile.TemporaryDirectory() as d:
        tmp=pathlib.Path(d)
        for path in FILES:
            dest=tmp/path
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_text(read_original(root,path),encoding='utf-8')
        edits=style.plan(tmp,mib)
        _,old,new=video.plan(tmp)
        edits.append((video.VIDEO,old,new))
    todo=[]
    for path,before,after in edits:
        dest=root/path
        current=dest.read_text(encoding='utf-8') if dest.exists() else None
        if current==after:
            continue
        # Exact previous header is a recognized upgrade, never arbitrary local edits.
        previous_header = path == style.HEADER and any(
            current == pathlib.Path(__file__).with_name(name).read_text(encoding='utf-8')
            for name in ('legacy_style_prepass.h', 'previous_turbo_prepass.h'))
        previous_parser = (path == style.PARSER and
                           after.count(style.CURRENT_ACCESSOR) == 1 and
                           current == after.replace(style.CURRENT_ACCESSOR, style.PREVIOUS_ACCESSOR, 1))
        if current!=before and not previous_header and not previous_parser:
            raise ValueError(f'Foreign or incompatible edit: {path}; no changes made')
        todo.append((dest,dest.read_bytes() if dest.exists() else None,after))
    if apply:
        attempted=[]
        try:
            for dest,old,new in todo:
                attempted.append((dest,old))
                dest.write_text(new,encoding='utf-8')
        except OSError:
            for dest,old in reversed(attempted):
                if old is None: dest.unlink(missing_ok=True)
                else: dest.write_bytes(old)
            raise
    print(f'RENE_PATCHES: {len(edits)-len(todo)} already exact, {len(todo)} '+('applied' if apply else 'pending'))
    return len(todo)
def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('src',type=pathlib.Path)
    cli.add_argument('--oilpan-minor-mib',type=int,choices=range(1,17),default=8)
    cli.add_argument('--apply',action='store_true')
    a=cli.parse_args()
    try: prepare(a.src,a.oilpan_minor_mib,apply=a.apply)
    except (OSError,ValueError,subprocess.CalledProcessError) as e:
        cli.exit(2,'REFUSED: '+str(e)+'\n')
if __name__=='__main__': main()
