#!/usr/bin/env python3
"""Combine verified Electron 45.7.0 with the V2 application. Local only."""
import argparse,datetime,hashlib,json,os,shutil,subprocess,zipfile
from pathlib import Path
ROOT=Path(r"G:\ReneChromiumV1")
HERE=Path(__file__).resolve().parent
REPO=HERE.parent.parent
STABLE="20261212-153622-354995"
NATIVE="20261213-182848-732978"
CHANGED="rw-multi-engine.cjs rw-multi-engine-ui.js rw-turbo-plus.cjs rw-turbo-plus-ui.js rw-media-policy.js webtv.html".split()
ADDED="rw-repair-network.cjs rw-repair-observer.cjs test-autorepair.cjs test-engine-suite.cjs".split()
TESTS="test-turbo-plus.cjs test-live-plus.cjs test-youtube-continuity.cjs test-youtube-ignorer.cjs test-engine.cjs test-scheduler.cjs test-multi-engine.cjs test-media-continuity.cjs test-autorepair.cjs test-engine-suite.cjs".split()
def require(ok,msg):
    if not ok:raise RuntimeError(msg)
def read(p):return json.loads(p.read_text(encoding="utf-8-sig"))
def sha(p):
    with p.open("rb") as f:return hashlib.file_digest(f,"sha256").hexdigest()
def run(cmd,cwd,env=None):
    cmd=list(map(str,cmd));print("RUN "+subprocess.list2cmdline(cmd),flush=True);subprocess.run(cmd,cwd=cwd,env=env,check=True)
def main():
    a=argparse.ArgumentParser();a.add_argument("--root",type=Path,default=ROOT);args=a.parse_args();root=args.root.resolve()
    old=root/"Turbo-Plus-9.2.8"/STABLE
    native=root/"UpdateEngine/electron-45.7.0/candidates"/NATIVE
    b=read(old/"build-proof.json");n=read(native/"candidate-proof.json")
    require(b["source"]=="a4b5aec2ef7888f0376b79265905ad21d8fc3fb7","Stable revision mismatch")
    require(n["runtimeVersions"]["electron"]=="45.7.0" and n["runtimeVersions"]["chrome"]=="156.0.8078.129","Native version mismatch")
    require(all(n[k]=="PASS" for k in ("native","video","graphics","unitTests")),"Native proof incomplete")
    for path,proof in ((old,b),(native,n)):
        dist=path/"dist/win-unpacked"
        require(sha(dist/"Rene Web Turbo Plus.exe")==proof["exeSha256"],"EXE mismatch")
        require(sha(dist/"resources/app.asar")==proof["asarSha256"],"ASAR mismatch")
    require(n["asarSha256"]==b["asarSha256"],"Different app baseline")
    archive=root/"UpdateEngine/electron-45.7.0/src/out/ReneUpdate/dist.zip"
    require(sha(archive)==n["nativeArchiveSha256"],"Native archive mismatch")
    node=Path(os.environ["LOCALAPPDATA"])/"ReneChromium-tools/node-v22.24.0-win-x64/node.exe"
    out=root/"EngineSuite-V2"/datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    out.mkdir(parents=True)
    engine=out/"engine"
    with zipfile.ZipFile(archive) as z:
        require(z.testzip() is None,"Corrupt verified native archive")
        for item in z.infolist():
            require((engine/item.filename).resolve().is_relative_to(engine.resolve()),"Unsafe archive member")
        z.extractall(engine)
    require((engine/"electron.exe").is_file(),"Native engine missing")
    stage=out/"app";shutil.copytree(old/"app",stage)
    # Compare ALL existing files we will alter to verified ASAR first.
    verify=out/"verify.cjs"
    verify.write_text("""const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict'),{createRequire}=require('node:module');
(async()=>{const [stage,archive,...files]=process.argv.slice(2);const r=createRequire(path.join(stage,'package.json'));let x;try{x=r.resolve('@electron/asar')}catch{x=createRequire(r.resolve('app-builder-lib')).resolve('@electron/asar')}const m=await import(require('node:url').pathToFileURL(x).href);const extract=m.extractFile||m.default.extractFile;for(const name of files)a.deepEqual(Buffer.from(extract(archive,name)),fs.readFileSync(path.join(stage,name)),name);console.log('ASAR_BYTES=PASS')})().catch(e=>{console.error(e);process.exitCode=1});
""",encoding="utf-8")
    asar=old/"dist/win-unpacked/resources/app.asar"
    # Remote files are checked after packaging byte-for-byte, not edited.
    run([node,verify,stage,asar,"main.js",*CHANGED],stage)
    # Preserve the packaged main.js (including updater guard) and add exact anchors only.
    mainfile=stage/"main.js";s=mainfile.read_text(encoding="utf-8")
    anchor="const {app,BrowserWindow,ipcMain,session,webContents}=require('electron');"
    changes=[
      (anchor,anchor+"{const p=require('path').join(app.getPath('appData'),'ReneWeb-EngineSuite-V2');require('fs').mkdirSync(p,{recursive:true});app.setPath('userData',p);app.setPath('sessionData',p);}"),
      ("require('./rw-multi-engine.cjs').install({ipcMain,getMain:()=>W,root:__dirname,isSensitive:()=>!!global.RW_ZS});",
       "require('./rw-multi-engine.cjs').install({ipcMain,getMain:()=>W,root:__dirname,isSensitive:()=>!!global.RW_ZS,openExternal:u=>require('electron').shell.openExternal(u)});"),
      ("RWTurboPlus.install({app,ipcMain,session,webContents,getMain:()=>W,root:__dirname,sensitive:()=>!!global.RW_ZS,scheduler:rwScheduler,engine:rwEngine,settings:rwPlusSettings,cacheMiB:()=>rwCacheMiB});",
       "RWTurboPlus.install({app,ipcMain,session,webContents,getMain:()=>W,root:__dirname,sensitive:()=>!!global.RW_ZS,scheduler:rwScheduler,engine:rwEngine,settings:rwPlusSettings,cacheMiB:()=>rwCacheMiB});\nrequire('./rw-repair-observer.cjs').install({app,session,webContents,engine:rwEngine,privateMode:()=>!!global.RW_ZS||rwScheduler.refresh()==='private'});")]
    for x,y in changes:
        require(s.count(x)==1,"Anchor mismatch: "+x[:60]);s=s.replace(x,y,1)
    mainfile.write_text(s,encoding="utf-8")
    for name in CHANGED+ADDED:shutil.copy2(REPO/name,stage/name)
    pkg=read(stage/"package.json");pkg["version"]="9.3.0";pkg["productName"]="Rene Web Engine Suite V2"
    cfg=pkg["build"];cfg.update(appId="org.reneweb.enginesuite.v2",productName=pkg["productName"],electronDist=str(engine),electronVersion="45.7.0",npmRebuild=False)
    cfg["directories"]={**cfg.get("directories",{}),"output":str(out/"dist")}
    cfg["win"]["target"]=["dir"];cfg.pop("publish",None);cfg.pop("nsis",None)
    cfg["files"].extend(["!"+x for x in TESTS])
    (stage/"package.json").write_text(json.dumps(pkg,indent=2,ensure_ascii=False),encoding="utf-8")
    for name in ["main.js",*CHANGED,*ADDED]:
        if name.endswith((".js",".cjs")):run([node,"--check",name],stage)
    run([node,"--test",*TESTS],stage)
    env=os.environ.copy();env.update(ELECTRON_SKIP_BINARY_DOWNLOAD="1",CSC_IDENTITY_AUTO_DISCOVERY="false")
    run([node,stage/"node_modules/electron-builder/cli.js","--win","--x64","--dir","--publish","never"],stage,env)
    packed=out/"dist/win-unpacked";exe=packed/"Rene Web Engine Suite V2.exe";newasar=packed/"resources/app.asar"
    require(exe.is_file() and newasar.is_file(),"Packaging failed")
    remote=[p.relative_to(stage).as_posix() for p in stage.glob("rw-remote*.cjs") if p.is_file()]
    # Verify known remote files shipped in both packages, including the HTML UI if present.
    for p in ("telecommande.html","remote.html"):
        if (stage/p).is_file():remote.append(p)
    for name in remote:require(sha(stage/name)==sha(old/"app"/name),"Remote bytes changed")
    run([node,verify,stage,newasar,"main.js",*CHANGED,*[x for x in ADDED if not x.startswith("test-")],*remote],stage)
    with exe.open("rb") as f:
        data=f.read()
    for marker in (b"ReneStylePreDOM",b"ReneRendererFramePrepare",b"ReneVideoFrameReady"):
        require(marker in data,"Native marker missing")
    require(sha(asar)==b["asarSha256"] and sha(archive)==n["nativeArchiveSha256"],"Stable archive modified")
    (out/"suite-proof.json").write_text(json.dumps({"engine":"45.7.0","app":"9.3.0","tests":"PASS","nativeMarkers":"PASS","remoteSourceUnchanged":remote,"exeSha256":sha(exe),"asarSha256":sha(newasar),"liveRegression":"NOT_RUN","install":"DISABLED"},indent=2),encoding="utf-8")
    print("ENGINE_SUITE_V2=PASS\nINSTALLATION=NON\nEXE="+str(exe),flush=True)
if __name__=="__main__":
    try:main()
    except Exception as e:raise SystemExit("STOP: "+str(e))
