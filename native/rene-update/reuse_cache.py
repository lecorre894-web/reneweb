#!/usr/bin/env python3
"""Locate an existing local depot_tools cache before authorizing an isolated build."""
import argparse, ast, json, os, subprocess
from pathlib import Path
import update_engine as U

PINS={
 "chromium.googlesource.com-chromium-src":"1a2e4e6fe632976b81792a677a258fff32de7c05",
 "chromium.googlesource.com-v8-v8":"1e0dfc8fd4d004631d09f93281e39a96b57aa9c3"
}
TARGET="45.7.0"
COMMIT="e3346b5878e1ca426eb1b5d3ea235584d8eb694c"

def candidates(root):
    paths=[]
    def add(raw):
        if raw:
            p=Path(os.path.expandvars(str(raw))).expanduser()
            if p.is_absolute() and p not in paths: paths.append(p)
    add(os.environ.get("GIT_CACHE_PATH"))
    for scope in ([],["--global"]):
        r=subprocess.run(["git","config",*scope,"--get","cache.cachepath"],capture_output=True,text=True,cwd=root/"electron")
        if r.returncode==0:add(r.stdout.strip())
    f=root/"electron/.gclient"
    if f.is_file():
        for s in ast.parse(f.read_text(encoding="utf-8-sig")).body:
            if isinstance(s,ast.Assign) and len(s.targets)==1 and isinstance(s.targets[0],ast.Name) and s.targets[0].id=="cache_dir":
                try:add(ast.literal_eval(s.value))
                except (ValueError,TypeError):pass
    for repo in (root/"electron/src",root/"electron/src/v8",root/"electron/src/electron"):
        r=subprocess.run(["git","-C",str(repo),"rev-parse","--path-format=absolute","--git-path","objects/info/alternates"],capture_output=True,text=True)
        if r.returncode==0:
            f=Path(r.stdout.strip())
            if f.is_file():
                for line in f.read_text(encoding="utf-8").splitlines():
                    p=Path(line)
                    if not p.is_absolute():p=f.parent.parent/p
                    p=p.resolve()
                    if p.name=="objects":
                        add(p.parent.parent)
    for p in (root/"git-cache",root/"git_cache",root/".git_cache",root/"UpdateEngine/git-cache",Path.home()/".git_cache"):
        add(p)
    return paths

def usable(cache,root,probe=None):
    p=cache.resolve()
    if not p.is_dir() or any(p.is_relative_to((root/n).resolve()) for n in ("electron","reneweb","Turbo-Plus-9.2.8")):return False
    if probe is None:
        def probe(mirror,commit):
            return subprocess.run(["git","--git-dir",str(mirror),"cat-file","-e",commit+"^{commit}"],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode==0
    return all((p/name).is_dir() and probe(p/name,commit) for name,commit in PINS.items())

def main():
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("--root",type=Path,default=Path(r"G:\ReneChromiumV1"))
    a.add_argument("--build",action="store_true",help="Explicitly start candidate build if cache passes")
    args=a.parse_args();root=args.root.resolve()
    U.baseline(root)
    plan=U.discover(TARGET)
    U.require(plan["status"]=="UPDATE_AVAILABLE" and plan["electronCommit"]==COMMIT,"Official target changed")
    print("TARGET="+TARGET+"\nREFERENCE_928=PASS",flush=True)
    found=[]
    for p in candidates(root):
        ok=usable(p,root)
        print("CACHE "+str(p)+"="+("PASS" if ok else "NOT_REUSABLE"),flush=True)
        if ok:found.append(p.resolve())
    if not found:
        print("CACHE_REUTILISABLE=NON\nAUCUN TELECHARGEMENT DES SOURCES; AUCUNE COMPILATION; VERSION STABLE INTACTE",flush=True)
        return
    chosen=found[0];print("CACHE_REUTILISABLE="+str(chosen),flush=True)
    if not args.build:return
    os.environ["GIT_CACHE_PATH"]=str(chosen)
    with U.lock(root):U.build(root,plan,True)
if __name__=="__main__":
    try:main()
    except Exception as e:
        print("STOP: "+str(e),flush=True);raise SystemExit(1)
