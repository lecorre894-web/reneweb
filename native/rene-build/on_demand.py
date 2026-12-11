#!/usr/bin/env python3
"""Windows build orchestration: pinned platform deps, checkpoint and incremental target."""
import argparse, ast, hashlib, json, os, pathlib, subprocess, time, uuid
from contextlib import contextmanager
HERE=pathlib.Path(__file__).resolve().parent
REPO=HERE.parent.parent
PINS=json.loads((HERE.parent/'rene-blink/versions.json').read_text(encoding='utf-8'))
PIN=PINS['electron']['commit']
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def load(path):
    return json.loads(path.read_text(encoding='utf-8-sig')) if path.exists() else None
def save(path,data):
    temp=path.with_suffix('.tmp')
    with temp.open('w',encoding='utf-8') as f:
        json.dump(data,f,indent=2);f.flush();os.fsync(f.fileno())
    os.replace(temp,path)
def run(argv,cwd=None):
    argv=[str(a) for a in argv]
    print('RUN',subprocess.list2cmdline(argv),flush=True)
    subprocess.run(argv,cwd=cwd,check=True)
def git(path,*args):
    return subprocess.check_output(['git','-C',str(path),*args],text=True).strip()
def identity(root):
    checkout=root/'electron';src=checkout/'src'
    heads={}
    for name,path in [('electron',src/'electron'),('chromium',src),('v8',src/'v8')]:
        if not (path/'.git').exists(): raise ValueError('Missing repository: '+str(path))
        heads[name]=git(path,'rev-parse','HEAD')
    if heads['electron']!=PIN: raise ValueError('Unexpected Electron revision')
    for name,path in [('chromium',src),('v8',src/'v8')]:
        git(path,'merge-base','--is-ancestor',PINS[name]['commit'],'HEAD')
    return {'heads':heads,'config':digest(checkout/'.gclient')}
def validate_config(path):
    assignments={}
    for node in ast.parse(path.read_text(encoding='utf-8-sig')).body:
        if not isinstance(node,ast.Assign) or len(node.targets)!=1 or not isinstance(node.targets[0],ast.Name):
            raise ValueError('Unexpected .gclient configuration; inspect manually')
        assignments[node.targets[0].id]=ast.literal_eval(node.value)
    s=assignments.get('solutions',[])
    if len(s)!=1 or s[0].get('name')!='src/electron' or s[0].get('url','').rstrip('/').removesuffix('.git')!='https://github.com/electron/electron':
        raise ValueError('Unexpected gclient solution')
    if s[0].get('managed') is not False or s[0].get('custom_deps') or s[0].get('custom_vars'):
        raise ValueError('Unexpected custom dependency settings')
    if assignments.get('target_os') or assignments.get('target_os_only') or assignments.get('target_cpu'):
        raise ValueError('Non-default platform configuration')
def online():
    return all(subprocess.run(['curl.exe','-fsS','--connect-timeout','8','--max-time','15','-o','NUL',url],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode==0
               for url in ('https://github.com','https://chromium.googlesource.com'))
def wait_net():
    while not online():
        print('INTERNET=OFF; retry in 300 seconds',flush=True);time.sleep(300)
def sync_command(gclient):
    return [gclient,'sync','--no-history','--jobs','1','--revision','src/electron@'+PIN,'--revision','src@'+PINS['chromium']['commit'],'--revision','src/third_party/electron_node@77ab945455a12bfcef0b1dc6c4a0b1dc6c76cee5']
def sync(root):
    checkout=root/'electron';checkout.mkdir(exist_ok=True)
    gclient=root/'depot_tools/gclient.bat'
    config=checkout/'.gclient'
    # Never re-sync a known locally patched candidate without a valid checkpoint.
    src=checkout/'src'
    for path,marker in [('third_party/blink/renderer/core/html/parser/html_document_parser.cc','ReneStylePreDOM'),('electron/shell/renderer/renderer_client_base.cc','ReneRendererFramePrepare'),('media/renderers/video_renderer_impl.cc','ReneVideoFrameReady')]:
        f=src/path
        if f.is_file() and marker in f.read_text(encoding='utf-8',errors='replace'):
            raise ValueError('Local native patch found without a sync checkpoint: '+str(f))
    if not config.exists():
        run([gclient,'config','--name','src/electron','--unmanaged','https://github.com/electron/electron'],checkout)
    validate_config(config)
    cmd=sync_command(gclient)
    # Keep required DEPS and hooks enabled; no forced resets, no pruning.
    while True:
        wait_net()
        try:
            run(cmd,checkout);return
        except subprocess.CalledProcessError:
            if online(): raise
            print('Network unavailable after failed sync; retaining workspace',flush=True)
def pipeline(root,app_commit,phase,identity_fn=identity,sync_fn=sync,build_fn=None):
    state_path=root/'rene-demand-state.json'
    state=load(state_path)
    if state is None:
        sync_fn(root)
        state={'schema':1,'sources':identity_fn(root),'built':None}
        save(state_path,state)
        print('SOURCES=OK; checkpoint saved',flush=True)
    else:
        if state.get('schema')!=1 or state.get('sources')!=identity_fn(root):
            raise ValueError('Source checkpoint differs; inspect, do not re-sync automatically')
        print('SOURCES=REUSED; no gclient sync',flush=True)
    if phase=='sync':return
    if build_fn is None: raise ValueError('Build function required')
    old=state.get('built')
    if old and old['app']==app_commit:
        proof=root/old['output']/'build-proof.json'
        exe=root/old['output']/'dist/win-unpacked/Rene Web Blink Lab.exe'
        if proof.is_file() and exe.is_file() and digest(proof)==old['proof_sha256']:
            # Check the final executable only when returning an already built candidate.
            with exe.open('rb') as f: sha=hashlib.file_digest(f,'sha256').hexdigest()
            if sha.upper()==load(proof)['labExeSha256'].upper():
                print('CANDIDATE_REUSED='+str(exe),flush=True);return
        raise ValueError('Existing build proof or executable changed; inspect manually')
    out=root/('demand-candidate-'+uuid.uuid4().hex[:12])
    build_fn(root,out)
    proof=out/'build-proof.json'
    data=load(proof)
    if not data or data.get('appCommit')!=app_commit or data.get('nativeProbe')!='PASS' or data.get('nativeRendererTrace')!='PASS' or data.get('nativeVideo')!='PASS':
        raise ValueError('Combined native proof missing or incomplete')
    state['built']={'app':app_commit,'output':out.name,'proof_sha256':digest(proof)}
    save(state_path,state)
    print('CANDIDATE_LOCAL='+str(out),flush=True)
@contextmanager
def lock(root):
    import msvcrt
    with (root/'rene-resume.lock').open('a+b') as f:
        f.seek(0,2)
        if f.tell()==0:f.write(b'0');f.flush()
        f.seek(0);msvcrt.locking(f.fileno(),msvcrt.LK_NBLCK,1)
        try:yield
        finally:f.seek(0);msvcrt.locking(f.fileno(),msvcrt.LK_UNLCK,1)
def build(root,out):
    run(['powershell.exe','-NoProfile','-ExecutionPolicy','Bypass','-File',HERE.parent/'rene-blink/build_windows.ps1','-ChromiumSrc',root/'electron/src','-OutputRoot',out])
    run([out/'engine/electron.exe',HERE.parent/'rene-blink/graphics_probe.cjs'])
def main():
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument('--root',type=pathlib.Path,required=True)
    a.add_argument('--phase',choices=['sync','all'],default='all')
    args=a.parse_args()
    if os.name!='nt':a.exit(2,'Use Windows Python from WSL/PowerShell for Windows build\n')
    try:
        root=args.root.resolve(strict=True)
        for f in [root/'depot_tools/gclient.bat',root/'diagnostic-venv/Scripts/python.exe']:
            if not f.is_file():raise ValueError('Missing prerequisite: '+str(f))
        commit=git(REPO,'rev-parse','HEAD')
        git(REPO,'diff','--quiet','HEAD','--')
        with lock(root):
            pipeline(root,commit,args.phase,build_fn=build)
    except (OSError,ValueError,subprocess.CalledProcessError) as e:
        a.exit(2,'STOP: '+str(e)+'\n')
if __name__=='__main__':main()
