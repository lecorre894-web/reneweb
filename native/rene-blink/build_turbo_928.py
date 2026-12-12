#!/usr/bin/env python3
"""Offline-first incremental native build and packaging for the existing G: workspace."""
import argparse, datetime, hashlib, json, os, pathlib, shutil, subprocess, zipfile
import xml.etree.ElementTree as ET
from urllib.parse import unquote
from pathlib import Path, PurePosixPath

VERSION = "9.2.8"
SOURCE = None
MARKERS = (b"ReneStylePreDOM", b"ReneRendererFramePrepare")
MODULES = "main.js preload.js index.html webtv.html rw-engine.cjs rw-scheduler.cjs rw-media-policy.js rw-turbo-plus.cjs rw-turbo-plus-ui.js rw-live-plus.js rw-youtube-continuity.cjs rw-multi-engine.cjs rw-multi-engine-ui.js".split()
TESTS = "test-turbo-plus.cjs test-live-plus.cjs test-youtube-continuity.cjs test-youtube-ignorer.cjs test-engine.cjs test-scheduler.cjs test-multi-engine.cjs test-media-continuity.cjs".split()
IDENTITY = {"Name":"ReneLeCorre.RenWeb","Publisher":"CN=35405835-B143-478A-976E-570D9CAA4945","Version":VERSION+".0","ProcessorArchitecture":"x64"}

def require(ok, message):
    if not ok:
        raise RuntimeError(message)

def sha(p):
    with p.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def norm(p):
    return unquote(p).replace("\\", "/").casefold()

def read_json(p):
    return json.loads(p.read_text(encoding="utf-8-sig"))

def write_json(p, data):
    p.write_text(json.dumps(data, indent=2, ensure_ascii=True)+"\n", encoding="utf-8")

def check_markers(exe):
    data = exe.read_bytes()
    for marker in MARKERS:
        require(marker in data, "Native marker missing: "+marker.decode())
        print(marker.decode()+"=PASS", flush=True)

def validate_appx(appx, exe, asar):
    with zipfile.ZipFile(appx) as z:
        entries = {}
        for e in z.infolist():
            if e.is_dir():
                continue
            key = norm(e.filename)
            require(key not in entries, "Ambiguous APPX path")
            entries[key] = e.filename
        m = ET.fromstring(z.read(entries["appxmanifest.xml"]))
        i = m.find("{*}Identity")
        require(i is not None, "Missing identity")
        for key, value in IDENTITY.items():
            require(i.get(key)==value, key+" mismatch")
            print(key+"=PASS")
        apps = [a for a in m.findall(".//{*}Application") if a.get("Id")=="RenWeb"]
        require(len(apps)==1, "Application ID mismatch")
        caps = {e.get("Name") for e in m.iter() if e.tag.split("}")[-1] in ("Capability","DeviceCapability")}
        for cap in ("runFullTrust","webcam","microphone"):
            require(cap in caps, cap+" missing")
            print(cap+"=PASS")
        exepath = norm(apps[0].get("Executable",""))
        asarpath = str(PurePosixPath(exepath).parent / "resources/app.asar")
        for path, original in ((exepath,exe),(asarpath,asar)):
            require(path in entries, "APPX missing "+path)
            with z.open(entries[path]) as f:
                require(hashlib.file_digest(f,"sha256").hexdigest()==sha(original), "APPX payload changed: "+path)
            print(original.name+"=INTEGRITE PASS")
        require(z.testzip() is None, "APPX CRC failure")
    print("APPX=PASS", flush=True)

def checkpoint(root,base,sha_fn=sha,git_fn=None):
    state=read_json(root/"rene-demand-state.json")
    require(state.get("schema")==1,"Unknown checkpoint schema")
    built=state.get("built") or {}
    require(built.get("output")==base.name,"Checkpoint does not identify validated V1")
    require(sha_fn(base/"build-proof.json")==built.get("proof_sha256","").lower(),"Checkpoint proof hash mismatch")
    sources=state.get("sources") or {}
    heads=sources.get("heads") or {}
    require(sha_fn(root/"electron/.gclient")==sources.get("config","").lower(),"Checkpoint gclient configuration changed")
    if git_fn is None:
        def git_fn(p,*args):
            return subprocess.check_output(["git.exe","-C",str(p),*args],text=True).strip()
    src=root/"electron/src"
    for key,folder in (("electron",src/"electron"),("chromium",src),("v8",src/"v8")):
        actual=git_fn(folder,"rev-parse","HEAD")
        require(actual==heads.get(key),"Source checkpoint changed: "+key+" "+actual)
        print(key.upper()+" CHECKPOINT="+actual,flush=True)
    require(heads["electron"]=="5be310e6f2e0fe786f6496fb7cfbf113f99c8139","Electron pin mismatch")
    return heads["v8"]

def build(root,source_commit):
    src=root/"electron/src"; repo=root/"reneweb"; depot=root/"depot_tools"
    old=root/"multi-engine-6d98145f/app"
    base=root/"demand-candidate-105d4ab80af8"
    python=root/"diagnostic-venv/Scripts/python.exe"
    node=Path(os.environ["LOCALAPPDATA"])/"ReneChromium-tools/node-v22.24.0-win-x64/node.exe"
    vs=Path(r"C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools")
    sdk=Path(r"C:\Program Files (x86)\Windows Kits\10")
    for p in (src,repo,depot,old,python,node,vs,sdk):
        require(p.exists(), "Missing "+str(p))
    proof=read_json(base/"build-proof.json")
    for key in ("nativeProbe","nativeRendererTrace","nativeVideo","graphics"):
        require(proof.get(key)=="PASS", "Reference proof missing "+key)
    require(sha(base/"dist/win-unpacked/Rene Web Blink Lab.exe")==proof["labExeSha256"].lower(), "Reference binary changed")
    v8_head=checkpoint(root,base)
    print("REFERENCE TURBO=PASS", flush=True)
    env=os.environ.copy()
    env.update(PATH=";".join(map(str,(depot,node.parent,python.parent)))+";"+env["PATH"],
        DEPOT_TOOLS_UPDATE="0",DEPOT_TOOLS_WIN_TOOLCHAIN="0",vs2026_install=str(vs),
        GYP_MSVS_OVERRIDE_PATH=str(vs),WINDOWSSDKDIR=str(sdk)+"\\",PYTHONUTF8="1",
        PYTHONIOENCODING="utf-8:backslashreplace",RW_TRACE_PYTHON=str(python),
        ELECTRON_SKIP_BINARY_DOWNLOAD="1",CSC_IDENTITY_AUTO_DISCOVERY="false",
        GIT_TERMINAL_PROMPT="0")
    def run(args,cwd=None,**kw):
        subprocess.run(list(map(str,args)),cwd=cwd,env=env,check=True,**kw)
    out=root/("Turbo-Plus-"+VERSION)/datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    out.mkdir(parents=True)
    source=out/"source"; stage=out/"app"; engine=out/"engine"; dist=out/"dist"
    archive=out/"source.zip"
    run(["git.exe","-C",repo,"archive","--format=zip","-o",archive,source_commit])
    with zipfile.ZipFile(archive) as z:
        require(z.comment.decode().strip()==source_commit, "Git archive identity mismatch")
        z.extractall(source)
    native=source/"native/rene-blink"
    backup=root/"Turbo-Plus-Backups"; backup.mkdir(exist_ok=True)
    native_zip=src/"out/ReneBlink/dist.zip"; saved=backup/"electron-turbo-v1-dist.zip"
    require(native_zip.is_file(), "Native archive missing")
    if not saved.exists():
        require(sha(native_zip)==proof["nativeArchiveSha256"].lower(), "Unknown starting native archive")
        tmp=saved.with_suffix(".tmp"); shutil.copy2(native_zip,tmp); tmp.replace(saved)
    require(sha(saved)==proof["nativeArchiveSha256"].lower(), "Backup hash mismatch")
    print("SAUVEGARDE V1=PASS", flush=True)
    # Test the application before spending CPU on the incremental native build.
    shutil.copytree(old,stage)
    for name in MODULES+TESTS:
        shutil.copy2(source/name,stage/name)
    main=stage/"main.js"; s=main.read_text(encoding="utf-8")
    require(s.count("const RW_YTIGN=")==1,"YouTube patch missing or duplicated")
    guard="if(!app.isPackaged||global.RW_ZS)return;let U;"
    require(s.count(guard)==1,"Updater guard changed")
    main.write_text(s.replace(guard,"if(true)return;let U;"),encoding="utf-8")
    pkg=stage/"package.json"; p=read_json(pkg)
    require(p["devDependencies"]["electron"]=="45.6.1","Electron version mismatch")
    p["version"]=VERSION
    p["name"]="rene-web-turbo-plus"; p["productName"]="Rene Web Turbo Plus"
    cfg=p["build"]
    cfg.update(appId="org.reneweb.turbo.plus",productName=p["productName"],electronDist=str(engine),electronVersion="45.6.1",npmRebuild=False)
    cfg["directories"]={**cfg.get("directories",{}),"output":str(dist)}
    cfg["win"]["target"]=["dir"]
    cfg["files"].extend(["!"+n for n in TESTS])
    cfg["files"].append("!native/**")
    cfg.pop("publish",None);cfg.pop("nsis",None)
    write_json(pkg,p)
    lock=stage/"package-lock.json"
    if lock.is_file():
        l=read_json(lock);l["version"]=VERSION;l["name"]=p["name"]
        if "" in l.get("packages",{}):
            l["packages"][""].update(version=VERSION,name=p["name"])
        write_json(lock,l)
    for name in MODULES:
        if name.endswith((".js",".cjs")):
            run([node,"--check",name],cwd=stage)
    run([node,"--test",*TESTS],cwd=stage)
    print("TESTS LOGICIELS=PASS",flush=True)
    builder=stage/"node_modules/electron-builder/cli.js"
    require(builder.is_file(),"Existing electron-builder missing")
    # Apply exact source migration (idempotent and backed up). No gclient sync.
    run([python,native/"migrate_oilpan_plus.py",src/"v8",backup,"--expected-head",v8_head])
    run([python,native/"prepare_candidate.py",src,"--oilpan-minor-mib","16"])
    run([python,source/"native/rene-electron/apply_renderer.py",src/"electron"])
    print("OILPAN++ SOURCE=PASS",flush=True)
    ninja=shutil.which("ninja",path=env["PATH"])
    require(ninja is not None,"Ninja missing")
    args=[ninja,"-C","out/ReneBlink","electron:electron_dist_zip"]
    if Path(ninja).suffix.lower() in (".bat",".cmd"):
        run(["cmd.exe","/d","/c",subprocess.list2cmdline(args)],cwd=src)
    else:
        run(args,cwd=src)
    require(sha(native_zip)!=sha(saved),"Native build unchanged")
    with zipfile.ZipFile(native_zip) as z:
        z.extractall(engine)
    electron=engine/"electron.exe"
    require(electron.is_file(),"Native Electron missing")
    check_markers(electron)
    env.update(RW_VIDEO_MODE="native",RW_VIDEO_FIXTURE=str(src/"media/test/data/bear.webm"))
    for name, markers in (("native_probe.cjs",("RENE_NATIVE_BLINK=PASS","RENE_NATIVE_RENDERER=PASS")),("video_probe.cjs",("RENE_VIDEO_NATIVE=PASS",)),("graphics_probe.cjs",("RENE_GRAPHICS=PASS",))):
        log=out/(name+".log")
        with log.open("wb") as f:
            result=subprocess.run([str(electron),str(native/name)],cwd=engine,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=300)
        text=log.read_text(encoding="utf-8",errors="replace");print(text,flush=True)
        require(result.returncode==0 and all(m in text for m in markers),"Probe failed "+name)
    print("NATIVE BLINK/RENDERER/VIDEO/GPU=PASS",flush=True)
    run([node,builder,"--win","--x64","--dir","--publish","never"],cwd=stage)
    packed=dist/"win-unpacked";exe=packed/(p["productName"]+".exe");asar=packed/"resources/app.asar"
    require(exe.is_file() and asar.is_file(),"Packaged application missing")
    check_markers(exe)
    verify=out/"verify-asar.cjs"
    verify.write_text("""const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const {createRequire}=require('node:module'),{pathToFileURL}=require('node:url');
(async()=>{const [stage,archive,...files]=process.argv.slice(2);
const r=createRequire(path.join(stage,'package.json'));let x;
try{x=r.resolve('@electron/asar')}catch{x=createRequire(r.resolve('app-builder-lib')).resolve('@electron/asar')}
const m=await import(pathToFileURL(x).href),extract=m.extractFile||m.default.extractFile;
for(const n of files)a.deepEqual(Buffer.from(extract(archive,n)),fs.readFileSync(path.join(stage,n)),n);
const p=JSON.parse(extract(archive,'package.json').toString());a.equal(p.version,'9.2.8');
console.log('APPLICATION ASAR=INTEGRITE PASS');})().catch(e=>{console.error(e);process.exitCode=1});
""",encoding="utf-8")
    run([node,verify,stage,asar,*MODULES],cwd=stage)
    cfg["directories"]["output"]=str(out)
    cfg["artifactName"]="Rene-Web-Turbo-Setup-"+VERSION+".exe"
    cfg["win"]["target"]=["nsis"]
    cfg["nsis"]={"oneClick":False,"perMachine":False,"allowToChangeInstallationDirectory":True,"createDesktopShortcut":True,"createStartMenuShortcut":True,"shortcutName":"Rene Web Turbo Plus","runAfterFinish":False}
    c=out/"exe-config.json";write_json(c,cfg)
    run([node,builder,"--win","nsis","--x64","--prepackaged",packed,"--config",c,"--publish","never"],cwd=stage)
    installer=out/cfg["artifactName"]
    require(installer.is_file(),"Installer missing")
    with installer.open("rb") as f:require(f.read(2)==b"MZ","Invalid installer")
    cfg.pop("nsis",None);cfg["appId"]="org.reneweb.navigateur";cfg["win"]["target"]=["appx"]
    cfg["artifactName"]="Rene-Web-Turbo-"+VERSION+"-x64.appx"
    cfg["appx"]={"identityName":IDENTITY["Name"],"publisher":IDENTITY["Publisher"],"publisherDisplayName":"Rene Le Corre","applicationId":"RenWeb","displayName":"René Web","electronUpdaterAware":False,"capabilities":["runFullTrust","internetClient","internetClientServer","privateNetworkClientServer","webcam","microphone"]}
    c=out/"store-config.json";write_json(c,cfg)
    run([node,builder,"--win","appx","--x64","--prepackaged",packed,"--config",c,"--publish","never"],cwd=stage)
    appx=out/cfg["artifactName"];require(appx.is_file(),"APPX missing")
    validate_appx(appx,exe,asar)
    (out/"SHA256.txt").write_text("".join(sha(f)+"  "+f.name+"\n" for f in (installer,appx)),encoding="ascii")
    write_json(out/"build-proof.json",{"source":source_commit,"v8Head":v8_head,"oilpanMinorMiB":16,"nativeArchiveSha256":sha(native_zip),"exeSha256":sha(exe),"asarSha256":sha(asar),"installerSha256":sha(installer),"appxSha256":sha(appx),"nativeProbe":"PASS","nativeVideo":"PASS","graphics":"PASS","fullRegression":"NOT_RUN","publication":"disabled"})
    print("="*46+"\nRENE WEB TURBO++ 9.2.8=PASS\n"+"="*46)
    print("EXE:",installer,"\nAPPX:",appx,"\nTESTS REELS DE LONGUE DUREE=NON EFFECTUES\nPUBLICATION AUTOMATIQUE=NON",flush=True)
    subprocess.Popen(["explorer.exe",str(out)])

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--root",type=Path,default=Path(r"G:\ReneChromiumV1"))
    parser.add_argument("--self-test",action="store_true")
    parser.add_argument("--source", help="Exact revision containing this build script")
    args=parser.parse_args()
    if args.self_test:
        assert norm("app/Rene%20Web.exe")=="app/rene web.exe"
        assert IDENTITY["Version"]=="9.2.8.0"
        assert len(MODULES)==len(set(MODULES))
        print("BUILD SCRIPT SELF TEST=PASS")
        return
    require(args.source is not None and len(args.source)==40 and all(c in "0123456789abcdef" for c in args.source),"Specify exact --source commit")
    import msvcrt
    with (args.root/"rene-turbo-plus-build.lock").open("a+b") as lock:
        lock.seek(0)
        if not lock.read(1):lock.write(b"0");lock.flush()
        lock.seek(0)
        try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:raise RuntimeError("Turbo Plus build already running")
        try:build(args.root,args.source)
        finally:
            lock.seek(0);msvcrt.locking(lock.fileno(),msvcrt.LK_UNLCK,1)
if __name__=="__main__":
    main()
