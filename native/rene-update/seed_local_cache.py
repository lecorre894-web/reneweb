#!/usr/bin/env python3
"""Seed independent bare repositories from local sources, with networking disabled."""
import argparse, ast, os, re, subprocess, uuid
from pathlib import Path
from urllib.parse import urlsplit
import update_engine as U
import reuse_cache as R

CORE={
 "src":("https://chromium.googlesource.com/chromium/src.git",R.PINS["chromium.googlesource.com-chromium-src"]),
 "src/v8":("https://chromium.googlesource.com/v8/v8.git",R.PINS["chromium.googlesource.com-v8-v8"]),
 "src/electron":(U.ORIGIN,"5be310e6f2e0fe786f6496fb7cfbf113f99c8139"),
 "src/third_party/electron_node":("https://github.com/nodejs/node.git",U.FAST_NODE),
}

def local_env():
    env=os.environ.copy()
    for k in ("GIT_DIR","GIT_WORK_TREE","GIT_COMMON_DIR","GIT_OBJECT_DIRECTORY","GIT_ALTERNATE_OBJECT_DIRECTORIES"):
        env.pop(k,None)
    env.update(GIT_ALLOW_PROTOCOL="file",GIT_NO_LAZY_FETCH="1",GIT_TERMINAL_PROMPT="0",GIT_CONFIG_COUNT="1",GIT_CONFIG_KEY_0="core.longpaths",GIT_CONFIG_VALUE_0="true")
    return env

def git(*a,cwd=None,check=True):
    return subprocess.run(["git",*map(str,a)],cwd=cwd,env=local_env(),check=check,capture_output=True,text=True,encoding="utf-8",errors="replace")

def cache_name(url):
    u=urlsplit(url)
    U.require(u.scheme=="https" and not u.username and not u.password and not u.query and not u.fragment and u.hostname and (u.hostname=="github.com" or u.hostname.endswith(".googlesource.com")),"Unsupported Git origin")
    path=u.path.removesuffix(".git")
    U.require(path.startswith("/") and not any(x in (".","..","") for x in path[1:].split("/")) and re.fullmatch(r"[a-zA-Z0-9._/-]+",path),"Unsafe Git origin")
    return (u.netloc+path).replace("googlesource.com/a/","googlesource.com/").replace("-","--").replace("/","-").lower()

def entries(root):
    paths=set(CORE)
    f=root/".gclient_entries"
    if f.is_file():
        for node in ast.parse(f.read_text(encoding="utf-8-sig")).body:
            if isinstance(node,ast.Assign) and len(node.targets)==1 and isinstance(node.targets[0],ast.Name) and node.targets[0].id=="entries":
                d=ast.literal_eval(node.value)
                U.require(isinstance(d,dict),"Invalid gclient entries")
                paths.update(str(k).replace("\\","/") for k in d)
    # Fallback for incomplete gclient entries; never traverse reparse points or build outputs.
    if len(paths)<=len(CORE):
        for folder,dirs,files in os.walk(root/"src",followlinks=False):
            p=Path(folder)
            if ".git" in dirs or ".git" in files:paths.add(p.relative_to(root).as_posix())
            dirs[:]=[d for d in dirs if d not in (".git","out","node_modules",".cipd",".cache") and not (p/d).is_symlink() and (p/d).resolve()==p.resolve()/d]
    return sorted(paths,key=lambda p:(p not in CORE,p))

def has_commit(repo,commit):
    return git("--git-dir",repo,"cat-file","-e",commit+"^{commit}",check=False).returncode==0

def seed_one(src,cache,url,pin=None):
    target=cache/cache_name(url)
    U.require(target.resolve()==cache.resolve()/target.name,"Redirected mirror")
    head=git("-C",src,"rev-parse","HEAD").stdout.strip()
    wanted=pin or head
    U.require(re.fullmatch("[0-9a-f]{40}",wanted) and re.fullmatch("[0-9a-f]{40}",head),"Invalid local commit")
    if target.exists():
        r=git("--git-dir",target,"rev-parse","--is-bare-repository",check=False)
        if r.returncode or r.stdout.strip()!="true":
            # Never delete a partially downloaded mirror. Keep it alongside
            # the repaired one, after confirming the original pin is local.
            U.require(git("-C",src,"cat-file","-e",wanted+"^{commit}",check=False).returncode==0,"Original source missing required commit")
            saved=cache/(target.name+".interrupted-"+uuid.uuid4().hex)
            target.rename(saved)
            print("CACHE_QUARANTINE "+str(saved),flush=True)
    if target.exists():
        U.require(not (target/"objects/info/alternates").exists(),"Existing cache uses external objects")
        origin=git("--git-dir",target,"config","--get","remote.origin.url").stdout.strip()
        U.require(cache_name(origin)==target.name,"Existing cache origin mismatch")
        added=False
        for commit in dict.fromkeys((wanted,head)):
            ref="refs/rene-seed/commits/"+commit
            if not has_commit(target,commit):
                # Multiple gclient paths may share an origin but use different,
                # shallow, detached revisions. Import the missing revision only.
                print("LOCAL_MERGE "+str(src)+" -> "+target.name+" "+commit,flush=True)
                r=git("--git-dir",target,"fetch","--no-tags","--no-auto-gc",
                      "--no-write-fetch-head","--update-shallow","--refmap=",
                      src.resolve().as_uri(),"+"+commit+":"+ref,check=False)
                U.require(r.returncode==0,"Local revision import failed: "+r.stderr[-2000:])
                U.require(has_commit(target,commit),"Local revision still missing: "+commit)
                added=True
            git("--git-dir",target,"update-ref",ref,commit)
        return "MERGED" if added else "REUSED"
    # Local clone copies object files without hardlinks; no fetch, checkout or write to original.
    temp=cache/(target.name+".partial-"+uuid.uuid4().hex)
    print("LOCAL_COPY "+str(src)+" -> "+target.name,flush=True)
    r=git("-c","core.longpaths=true","clone","--mirror","--local","--no-hardlinks",src,temp,check=False)
    U.require(r.returncode==0,"Local clone failed: "+r.stderr[-2000:]+"; partial retained "+str(temp))
    U.require(not (temp/"objects/info/alternates").exists(),"Mirror refers to external objects; refused "+str(temp))
    U.require(has_commit(temp,wanted),"Local mirror missing pinned commit "+wanted)
    git("--git-dir",temp,"update-ref","refs/rene-seed/base",wanted)
    git("--git-dir",temp,"update-ref","refs/rene-seed/local-head",head)
    # Ensure HEAD cannot be a dangling symbolic ref inherited from a shallow checkout.
    git("--git-dir",temp,"update-ref","--no-deref","HEAD",wanted)
    git("--git-dir",temp,"config","remote.origin.url",url)
    git("--git-dir",temp,"config","--replace-all","remote.origin.fetch","+refs/heads/*:refs/heads/*")
    git("--git-dir",temp,"config","--unset-all","remote.origin.mirror",check=False)
    temp.rename(target)
    return "SEEDED"

def seed(root):
    old=root/"electron";cache=root/"UpdateEngine/local-seed-cache"
    U.require((root/"UpdateEngine").resolve()==root.resolve()/"UpdateEngine","Redirected update directory")
    U.require(cache.resolve()==root.resolve()/"UpdateEngine/local-seed-cache","Redirected cache directory")
    U.baseline(root)
    state=U.read(root/"rene-demand-state.json")
    expected=state["sources"]["heads"]
    for k,p in (("chromium",old/"src"),("v8",old/"src/v8"),("electron",old/"src/electron")):
        U.require(git("-C",p,"rev-parse","HEAD").stdout.strip()==expected[k],"Stable source checkpoint changed: "+k)
    cache.mkdir(parents=True,exist_ok=True)
    count=0;skips=[]
    for rel in entries(old):
        p=old/rel
        if not rel.startswith("src") or not p.resolve().is_relative_to((old/"src").resolve()) or not (p/".git").exists():continue
        if p.resolve()!=old.resolve()/Path(rel):continue
        if rel in CORE:url,pin=CORE[rel]
        else:
            r=git("-C",p,"remote","get-url","origin",check=False)
            if r.returncode:continue
            url=r.stdout.strip();pin=None
            try:cache_name(url)
            except RuntimeError:skips.append(rel);continue
        result=seed_one(p,cache,url,pin);count+=1
        print(result+" "+rel,flush=True)
    U.require(R.usable(cache,root),"Required Chromium/V8 pins not present in seeded cache")
    U.require(has_commit(cache/cache_name(CORE["src/third_party/electron_node"][0]),U.FAST_NODE),"Node pin absent")
    U.save(cache.parent/"seed-proof.json",{"cache":str(cache),"mirrors":count,"skipped":skips,"network":"DISABLED_DURING_SEED","stable":"UNCHANGED"})
    print("CACHE_LOCAL=PASS\nDEPOTS="+str(count)+"\nCACHE="+str(cache),flush=True)
    return cache

def main():
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("--root",type=Path,default=Path(r"G:\ReneChromiumV1"))
    a.add_argument("--build",action="store_true")
    args=a.parse_args();root=args.root.resolve()
    with U.lock(root):
        cache=seed(root)
        if args.build:
            os.environ["GIT_CACHE_PATH"]=str(cache)
            plan=U.discover(R.TARGET)
            U.require(plan["status"]=="UPDATE_AVAILABLE" and plan["electronCommit"]==R.COMMIT,"Target changed")
            U.build(root,plan,True)
        else:print("COMPILATION=NON DEMARREE",flush=True)
if __name__=="__main__":
    try:main()
    except Exception as e:
        print("STOP: "+str(e),flush=True);raise SystemExit(1)
