#!/usr/bin/env python3
"""René Update Engine V1. Detection is cheap; candidate build is explicit, never in-place."""
import argparse, contextlib, datetime, hashlib, importlib, json, os, re, shutil
import subprocess, sys, tempfile, urllib.request, zipfile
from pathlib import Path

HERE=Path(__file__).resolve().parent
BASE_VERSION="45.6.1"
BASE_CHROME="156.0.8078.129"
BASE_BUILD="20261212-153622-354995"
BASE_SOURCE="a4b5aec2ef7888f0376b79265905ad21d8fc3fb7"
# Exact upstream pins for Electron 45.7.0 (DEPS identical to 45.6.1).
FAST_TARGET="e3346b5878e1ca426eb1b5d3ea235584d8eb694c"
FAST_CHROMIUM="1a2e4e6fe632976b81792a677a258fff32de7c05"
FAST_NODE="77ab945455a12bfcef0b1dc6c4a0b1dc6c76cee5"
NPM="https://registry.npmjs.org/electron/latest"
RELEASES="https://releases.electronjs.org/releases.json"
GITHUB="https://api.github.com/repos/electron/electron/releases/tags/v"
ORIGIN="https://github.com/electron/electron.git"
TESTS="test-turbo-plus.cjs test-engine.cjs test-scheduler.cjs test-multi-engine.cjs test-youtube-ignorer.cjs test-media-continuity.cjs test-live-plus.cjs test-youtube-continuity.cjs test-remote-preview.cjs".split()

def require(ok,msg):
    if not ok: raise RuntimeError(msg)

def version(v,n=3):
    require(isinstance(v,str) and re.fullmatch(r"(?:0|[1-9][0-9]{0,8})(?:\.(?:0|[1-9][0-9]{0,8})){"+str(n-1)+"}",v), "Invalid stable version: "+str(v))
    return tuple(map(int,v.split(".")))

def sha(p):
    with p.open("rb") as f:return hashlib.file_digest(f,"sha256").hexdigest()

def read(p):return json.loads(p.read_text(encoding="utf-8-sig"))

def save(p,obj):
    p.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(prefix=p.name+".",dir=p.parent)
    try:
        with os.fdopen(fd,"w",encoding="utf-8") as f:
            json.dump(obj,f,indent=2,ensure_ascii=True);f.flush();os.fsync(f.fileno())
        os.replace(tmp,p)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def get_json(url):
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*a,**kw):return None
    r=urllib.request.Request(url,headers={"User-Agent":"ReneUpdateEngine/1.0","Accept":"application/json"})
    with urllib.request.build_opener(NoRedirect).open(r,timeout=45) as f:
        data=f.read(16*1024*1024+1)
    require(len(data)<=16*1024*1024,"Metadata size limit exceeded")
    return json.loads(data)

def tag_sha(v):
    ref="refs/tags/v"+v
    s=subprocess.check_output(["git","ls-remote",ORIGIN,ref,ref+"^{}"],text=True,timeout=120)
    refs={}
    for line in s.splitlines():
        h,k=line.split()
        require(re.fullmatch("[0-9a-f]{40}",h) and k in (ref,ref+"^{}"),"Unexpected tag reference")
        refs[k]=h
    require(ref in refs,"Official tag missing")
    return refs.get(ref+"^{}",refs[ref])

def discover(requested=None,fetch=get_json,resolve=tag_sha):
    latest=fetch(NPM)
    require(latest.get("name")=="electron","Unexpected npm package")
    newest=latest.get("version")
    version(newest)
    target=requested or newest
    if version(target)<=version(BASE_VERSION):
        require(requested is None or target==BASE_VERSION,"Downgrade refused")
        return {"status":"CURRENT" if target==BASE_VERSION else "FEED_OLDER","current":BASE_VERSION,"latest":newest}
    require(version(target)<=version(newest),"Version is newer than official stable dist-tag")
    release=fetch(GITHUB+target)
    require(release.get("tag_name")=="v"+target and release.get("draft") is False and release.get("prerelease") is False,"Not an official stable release")
    require(release.get("published_at"),"Unpublished release")
    records=fetch(RELEASES)
    require(isinstance(records,list),"Unexpected release index")
    matches=[x for x in records if isinstance(x,dict) and x.get("version")==target]
    require(len(matches)==1,"Electron dependency versions unavailable or ambiguous")
    row=matches[0]
    chrome=row.get("chrome");version(chrome,4)
    require(version(chrome,4)>=version(BASE_CHROME,4),"Chromium downgrade refused")
    for k in ("node","v8"):
        require(isinstance(row.get(k),str) and 0<len(row[k])<80,"Missing "+k+" version")
    commit=resolve(target)
    require(isinstance(commit,str) and re.fullmatch("[0-9a-f]{40}",commit),"Invalid official commit")
    notes=release.get("body") or ""
    cves=sorted(set(re.findall(r"\bCVE-\d{4}-\d{4,}\b",notes,re.I)))
    security=bool(cves or re.search(r"\bsecurity (?:fix(?:es)?|update(?:s)?|patch(?:es)?|vulnerabilit(?:y|ies))\b",notes,re.I))
    return {"status":"UPDATE_AVAILABLE","current":BASE_VERSION,"latest":newest,"target":target,
            "chromium":chrome,"node":row["node"],"v8":row["v8"],"electronCommit":commit,
            "published":release["published_at"],"releaseNotes":"https://github.com/electron/electron/releases/tag/v"+target,
            "majorChange":version(target)[0]!=version(BASE_VERSION)[0],"securityReview":"SECURITY_MENTIONED" if security else "NOT_CLASSIFIED","cveMentions":cves,
            "install":"DISABLED"}

def run(args,cwd=None,env=None,timeout=None):
    a=list(map(str,args));print("RUN "+subprocess.list2cmdline(a),flush=True)
    if os.name=="nt" and Path(a[0]).suffix.lower() in (".cmd",".bat"):
        a=["cmd.exe","/d","/c",subprocess.list2cmdline(a)]
    subprocess.run(a,cwd=cwd,env=env,timeout=timeout,check=True)

def git(p,*args):
    return subprocess.check_output(["git","-C",str(p),*args],text=True).strip()

def baseline(root):
    prior=root/"Turbo-Plus-9.2.8"/BASE_BUILD
    proof=read(prior/"build-proof.json")
    require(proof.get("source")==BASE_SOURCE and proof.get("oilpanMinorMiB")==16,"Wrong 9.2.8 baseline")
    for k in ("nativeProbe","nativeVideo","graphics"):
        require(proof.get(k)=="PASS","Reference validation missing: "+k)
    packed=prior/"dist/win-unpacked"
    require(sha(packed/"Rene Web Turbo Plus.exe")==proof["exeSha256"],"Stable EXE changed")
    require(sha(packed/"resources/app.asar")==proof["asarSha256"],"Stable ASAR changed")
    return prior,proof

def contained(path,parent):
    return path.resolve().is_relative_to(parent.resolve()) and path.resolve()!=parent.resolve()

def paths(root,plan):
    version(plan["target"])
    update=root/"UpdateEngine"
    require(update.resolve()==root.resolve()/"UpdateEngine","Update root redirected")
    work=update/("electron-"+plan["target"])
    require(work.resolve()==update.resolve()/work.name and contained(work,update),"Unsafe candidate path")
    require(not (work/"src").exists() or (work/"src").resolve()==work.resolve()/"src","Unsafe source path")
    return work

def environment(root,work):
    env=os.environ.copy()
    depot=root/"depot_tools";py=root/"diagnostic-venv/Scripts/python.exe"
    node=Path(env["LOCALAPPDATA"])/"ReneChromium-tools/node-v22.24.0-win-x64"
    vs=Path(r"C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools")
    sdk=Path(r"C:\Program Files (x86)\Windows Kits\10")
    for p in (depot/"gclient.bat",py,node/"node.exe",vs,sdk):
        require(p.exists(),"Missing prerequisite "+str(p))
    cache=Path(env.get("GIT_CACHE_PATH") or str(root/"UpdateEngine/git-cache")).resolve()
    # Do not place shared cache within the live checkout or candidate sources.
    require(not any(cache.is_relative_to((root/p).resolve()) for p in ("electron","reneweb","Turbo-Plus-9.2.8")) and not cache.is_relative_to(work.resolve()),"Unsafe Git cache")
    cache.mkdir(parents=True,exist_ok=True)
    env.update(PATH=";".join(map(str,(depot,node,py.parent)))+";"+env["PATH"],
        DEPOT_TOOLS_UPDATE="0",DEPOT_TOOLS_WIN_TOOLCHAIN="0",GIT_CACHE_PATH=str(cache),
        GIT_TERMINAL_PROMPT="0",GIT_CONFIG_COUNT="1",GIT_CONFIG_KEY_0="core.longpaths",GIT_CONFIG_VALUE_0="true",
        vs2026_install=str(vs),GYP_MSVS_OVERRIDE_PATH=str(vs),WINDOWSSDKDIR=str(sdk)+"\\",
        PYTHONUTF8="1",PYTHONIOENCODING="utf-8:backslashreplace",RW_TRACE_PYTHON=str(py),
        ELECTRON_SKIP_BINARY_DOWNLOAD="1",CSC_IDENTITY_AUTO_DISCOVERY="false")
    return env,py,node/"node.exe",depot

def source_heads(src):
    out={}
    for k,p in (("electron",src/"electron"),("chromium",src),("v8",src/"v8")):
        require(contained(p/" .placeholder",src.parent),"Source outside candidate")
        require(git(p,"rev-parse","--show-toplevel").replace("\\","/").casefold()==str(p.resolve()).replace("\\","/").casefold(),"Wrong git root "+k)
        common=Path(git(p,"rev-parse","--path-format=absolute","--git-common-dir"))
        require(contained(common,src.parent),"Shared live Git metadata refused")
        out[k]=git(p,"rev-parse","HEAD")
    return out

def patch_sources(src,heads,tools):
    sys.path.insert(0,str(tools/"rene-blink"))
    import prepare_candidate
    renderer_path=tools/"rene-electron"
    sys.path.insert(0,str(renderer_path))
    renderer=importlib.import_module("apply_renderer")
    p=src/"electron"/renderer.FILE
    original=subprocess.check_output(["git","-C",str(src/"electron"),"show",heads["electron"]+":"+renderer.FILE.as_posix()]).decode("utf-8").replace("\r\n","\n")
    desired=renderer.transform(original)
    current=p.read_text(encoding="utf-8")
    require(current in (original,desired),"Unknown renderer edits; manual port required")
    # Dry-run every native anchor before writing.
    prepare_candidate.prepare(src,16,apply=False)
    prepare_candidate.prepare(src,16,apply=True)
    if current!=desired:
        temp=p.with_suffix(".rene-update-tmp");temp.write_text(desired,encoding="utf-8");temp.replace(p)
    print("BLINK / OILPAN 16 / VIDEO / RENDERER=PATCHED",flush=True)

def command(name,env):
    p=shutil.which(name,path=env["PATH"])
    require(p is not None,"Tool missing: "+name)
    return p

def probe(exe,script,out,env,markers):
    log=out/(script.stem+".log")
    with log.open("wb") as f:
        r=subprocess.run([str(exe),str(script)],env=env,cwd=exe.parent,stdout=f,stderr=subprocess.STDOUT,timeout=300)
    content=log.read_text(encoding="utf-8",errors="replace");print(content,flush=True)
    require(r.returncode==0 and all(m in content for m in markers),"Probe failed "+script.name)

def sync_args(gclient,plan):
    args=[gclient,"sync","--no-bootstrap","--no-history","--jobs","1","--revision","src/electron@"+plan["electronCommit"]]
    if plan["electronCommit"]==FAST_TARGET:
        require(plan["chromium"]==BASE_CHROME and plan["node"].lstrip("v")=="24.23.0","Fast path version mismatch")
        args += ["--revision","src@"+FAST_CHROMIUM,"--revision","src/third_party/electron_node@"+FAST_NODE]
    return args

def build(root,plan,allow_download):
    require(os.name=="nt","Use Windows Python from WSL")
    require(plan["status"]=="UPDATE_AVAILABLE" and allow_download,"Explicit --allow-download required")
    prior,proof=baseline(root)
    work=paths(root,plan)
    owner=work/"owner.json"; identity={"electronCommit":plan["electronCommit"],"target":plan["target"]}
    if work.exists():
        require(owner.is_file() and read(owner)==identity,"Unknown or different candidate directory")
    else:
        work.mkdir(parents=True);save(owner,identity)
    src=work/"src"; checkpoint=work/"sync.json"
    for p in (src,src/"electron",src/"v8",work/".gclient",checkpoint,owner):
        require(not p.exists() or p.resolve()==work.resolve()/p.relative_to(work),"Redirected candidate path: "+str(p))
    env,py,node,depot=environment(root,work)
    # Resume only the identical version and commit. Never reset live sources.
    if checkpoint.exists():
        state=read(checkpoint)
        require(state["electronCommit"]==plan["electronCommit"] and state["heads"]==source_heads(src),"Source checkpoint changed")
        require(state["configHash"]==sha(work/".gclient"),"Candidate config changed")
    else:
        gclient=depot/"gclient.bat"
        if not (work/".gclient").exists():
            run([gclient,"config","--name","src/electron","--unmanaged","--cache-dir",env["GIT_CACHE_PATH"],ORIGIN],work,env)
        # Existing config must contain only the expected solution.
        import ast
        parsed=ast.parse((work/".gclient").read_text(encoding="utf-8"))
        values={}
        for stmt in parsed.body:
            require(isinstance(stmt,ast.Assign) and len(stmt.targets)==1 and isinstance(stmt.targets[0],ast.Name),"Unexpected .gclient")
            values[stmt.targets[0].id]=ast.literal_eval(stmt.value)
        solutions=values.get("solutions",[])
        require(len(solutions)==1 and solutions[0].get("name")=="src/electron" and solutions[0].get("url","").rstrip("/").removesuffix(".git")==ORIGIN.removesuffix(".git") and solutions[0].get("managed") is False and not solutions[0].get("custom_deps") and not solutions[0].get("custom_vars"),"Unexpected gclient solution")
        require(not values.get("target_os") and not values.get("target_cpu") and not values.get("target_os_only"),"Unexpected platform override")
        require(Path(values.get("cache_dir") or "").resolve()==Path(env["GIT_CACHE_PATH"]).resolve(),"Candidate cache configuration mismatch")
        # No Chromium or V8 override: Electron's official DEPS chooses the tuple.
        require("--no-bootstrap" in (depot/"gclient.py").read_text(encoding="utf-8"),"Installed gclient missing --no-bootstrap")
        run(sync_args(gclient,plan),work,env)
        heads=source_heads(src)
        require(heads["electron"]==plan["electronCommit"],"Electron tag mismatch")
        state={"electronCommit":plan["electronCommit"],"heads":heads,"configHash":sha(work/".gclient")}
        save(checkpoint,state)
    require(state["heads"]["electron"]==plan["electronCommit"],"Wrong candidate Electron revision")
    # Patch tools are provided by the pinned René Update Engine bundle, not downloaded executable code.
    tools=HERE.parent
    patch_sources(src,state["heads"],tools)
    outdir=src/"out/ReneUpdate"
    outdir.mkdir(parents=True,exist_ok=True)
    args='import("//electron/build/args/release.gn")\ntarget_cpu="x64"\n'
    f=outdir/"args.gn"
    if not f.exists() or f.read_text(encoding="ascii")!=args:f.write_text(args,encoding="ascii")
    env["CHROMIUM_BUILDTOOLS_PATH"]=str(src/"buildtools")
    run([command("gn",env),"gen","out/ReneUpdate"],src,env)
    run([command("ninja",env),"-C","out/ReneUpdate","electron:electron_dist_zip"],src,env)
    archive=outdir/"dist.zip";require(archive.is_file(),"No native distribution")
    result=work/"candidates"/datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    result.mkdir(parents=True)
    engine=result/"engine"
    with zipfile.ZipFile(archive) as z:
        require(z.testzip() is None,"Engine archive corrupt")
        z.extractall(engine)
    exe=engine/"electron.exe"
    # Isolate probe metadata. Preserve original test fixture and test scripts.
    probes=result/"probes";shutil.copytree(tools/"rene-blink",probes)
    save(probes/"versions.json",{"electron":{"version":plan["target"],"commit":plan["electronCommit"]},"chromium":{"version":plan["chromium"],"commit":state["heads"]["chromium"]},"v8":{"commit":state["heads"]["v8"]}})
    env.update(RW_VIDEO_MODE="native",RW_VIDEO_FIXTURE=str(root/"electron/src/media/test/data/bear.webm"))
    probe(exe,probes/"native_probe.cjs",result,env,["RENE_NATIVE_RENDERER=PASS","RENE_NATIVE_BLINK=PASS "+plan["target"]+" "+plan["chromium"]])
    probe(exe,probes/"video_probe.cjs",result,env,["RENE_VIDEO_NATIVE=PASS"])
    probe(exe,probes/"graphics_probe.cjs",result,env,["RENE_GRAPHICS=PASS"])
    runtime=probes/"runtime.cjs"
    runtime.write_text("const {app}=require('electron');console.log('RUNTIME_VERSIONS='+JSON.stringify(process.versions));app.exit(0);",encoding="utf-8")
    probe(exe,runtime,result,env,["RUNTIME_VERSIONS="])
    runtime_line=next(l for l in (result/"runtime.log").read_text(encoding="utf-8",errors="replace").splitlines() if l.startswith("RUNTIME_VERSIONS="))
    actual=json.loads(runtime_line.split("=",1)[1])
    for key,expected in (("electron",plan["target"]),("chrome",plan["chromium"]),("node",plan["node"])):
        require(actual.get(key)==expected.lstrip("v"),"Runtime version mismatch: "+key)
    require(actual.get("v8","").split("-",1)[0]==plan["v8"].split("-",1)[0],"Runtime V8 mismatch")
    # The existing application is the exact reference, not the 9.2.9 remote.
    stage=result/"app";shutil.copytree(prior/"app",stage)
    pkg=read(stage/"package.json")
    require(pkg["version"]=="9.2.8","Wrong application baseline")
    run([node,"--test",*TESTS],stage,env)
    # Build directory only, no updater/publication/installer. Application files unchanged.
    cfg=pkg["build"];cfg.update(electronDist=str(engine),electronVersion=plan["target"],npmRebuild=False)
    cfg["directories"]={**cfg.get("directories",{}),"output":str(result/"dist")}
    cfg["win"]["target"]=["dir"];cfg.pop("publish",None);cfg.pop("nsis",None)
    config=result/"candidate-config.json";save(config,cfg)
    run([node,stage/"node_modules/electron-builder/cli.js","--win","--x64","--dir","--config",config,"--publish","never"],stage,env)
    packed=result/"dist/win-unpacked";packexe=packed/"Rene Web Turbo Plus.exe";asar=packed/"resources/app.asar"
    require(packexe.is_file() and asar.is_file(),"Candidate missing")
    # Require exact ASAR bytes; if builder changes metadata, fail closed for manual audit.
    require(sha(asar)==proof["asarSha256"],"Application ASAR differs from stable 9.2.8; audit required")
    data=packexe.read_bytes()
    for marker in (b"ReneStylePreDOM",b"ReneRendererFramePrepare",b"ReneVideoFrameReady"):
        require(marker in data,"Native marker missing in packaged engine")
    save(result/"candidate-proof.json",{"plan":plan,"heads":state["heads"],"nativeArchiveSha256":sha(archive),
        "exeSha256":sha(packexe),"asarSha256":sha(asar),"baselineAsarSha256":proof["asarSha256"],
        "runtimeVersions":actual,"native":"PASS","video":"PASS","graphics":"PASS","unitTests":"PASS","fullRegression":"NOT_RUN","install":"DISABLED"})
    print("CANDIDATE_NATIVE=PASS\nAPPLICATION_IDENTICAL=PASS\nFULL_REGRESSION=NOT_RUN\nINSTALLATION=DISABLED\nCANDIDATE="+str(result),flush=True)

@contextlib.contextmanager
def lock(root):
    import msvcrt
    p=root/"UpdateEngine";p.mkdir(exist_ok=True)
    with (p/"engine.lock").open("a+b") as f:
        if f.seek(0,2)==0:f.write(b"0");f.flush()
        f.seek(0);msvcrt.locking(f.fileno(),msvcrt.LK_NBLCK,1)
        try:yield
        finally:f.seek(0);msvcrt.locking(f.fileno(),msvcrt.LK_UNLCK,1)

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("mode",choices=("check","build"),default="check",nargs="?")
    cli.add_argument("--root",type=Path,default=Path(r"G:\ReneChromiumV1"))
    cli.add_argument("--version")
    cli.add_argument("--allow-download",action="store_true")
    args=cli.parse_args()
    require(args.root.is_dir(),"Workspace missing")
    args.root=args.root.resolve()
    require((args.root/"UpdateEngine").resolve()==args.root/"UpdateEngine","Update root redirected")
    plan=discover(args.version)
    print(json.dumps(plan,indent=2),flush=True)
    save(args.root/"UpdateEngine/last-check.json",plan)
    if args.mode=="build":
        require(args.version is not None,"Explicit --version required for reproducible build")
        with lock(args.root):build(args.root,plan,args.allow_download)
    else:print("VERIFICATION SEULEMENT; AUCUNE INSTALLATION",flush=True)
if __name__=="__main__":
    try:main()
    except Exception as e:
        print("STOP: "+str(e),file=sys.stderr,flush=True);sys.exit(1)
