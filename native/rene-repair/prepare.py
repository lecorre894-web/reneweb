#!/usr/bin/env python3
"""Offline candidate from the exact validated local 9.2.8. No installer or native build."""
import argparse, hashlib, json, os, shutil, subprocess, datetime
from pathlib import Path
HERE=Path(__file__).resolve().parent
REPO=HERE.parent.parent
BASE_SOURCE="a4b5aec2ef7888f0376b79265905ad21d8fc3fb7"
CHANGED="main.js rw-multi-engine.cjs rw-multi-engine-ui.js rw-turbo-plus.cjs rw-turbo-plus-ui.js".split()
ADDED="rw-repair-network.cjs rw-repair-observer.cjs test-autorepair.cjs".split()
TESTS="test-turbo-plus.cjs test-live-plus.cjs test-youtube-continuity.cjs test-youtube-ignorer.cjs test-engine.cjs test-scheduler.cjs test-multi-engine.cjs test-media-continuity.cjs test-autorepair.cjs".split()
def require(ok,msg):
    if not ok:raise RuntimeError(msg)
def read(p):return json.loads(p.read_text(encoding="utf-8-sig"))
def sha(p):
    with p.open("rb") as f:return hashlib.file_digest(f,"sha256").hexdigest()
def run(cmd,cwd):
    print("RUN "+subprocess.list2cmdline(list(map(str,cmd))),flush=True)
    subprocess.run(list(map(str,cmd)),cwd=cwd,check=True)
def main():
    a=argparse.ArgumentParser(description=__doc__);a.add_argument("--root",type=Path,default=Path(r"G:\ReneChromiumV1"));args=a.parse_args()
    root=args.root.resolve()
    prior=root/"Turbo-Plus-9.2.8/20261212-153622-354995";proof=read(prior/"build-proof.json")
    require(proof["source"]==BASE_SOURCE and proof["oilpanMinorMiB"]==16,"Wrong stable reference")
    packed=prior/"dist/win-unpacked";exe=packed/"Rene Web Turbo Plus.exe";asar=packed/"resources/app.asar"
    require(sha(exe)==proof["exeSha256"] and sha(asar)==proof["asarSha256"],"Stable package integrity failure")
    stable=prior/"app"
    node=Path(os.environ["LOCALAPPDATA"])/"ReneChromium-tools/node-v22.24.0-win-x64/node.exe"
    require(node.is_file(),"Local Node absent")
    outroot=root/"AutoRepair";require(outroot.resolve()==root/"AutoRepair","Redirected workspace")
    out=outroot/"candidates"/datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f");out.mkdir(parents=True)
    # Verify actual installed baseline bytes, including telecommande.html,
    # against the staged files we intend to modify. The original archive is read-only.
    verify=out/"verify.cjs"
    verify.write_text("""const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
(async()=>{const [stage,archive,...files]=process.argv.slice(2);const r=createRequire(path.join(stage,'package.json'));let x;try{x=r.resolve('@electron/asar')}catch{x=createRequire(r.resolve('app-builder-lib')).resolve('@electron/asar')}const m=await import(require('node:url').pathToFileURL(x).href);const extract=m.extractFile||m.default.extractFile;for(const n of files)assert.deepEqual(Buffer.from(extract(archive,n)),fs.readFileSync(path.join(stage,n)),n);console.log('ASAR_REFERENCE=PASS')})().catch(e=>{console.error(e);process.exitCode=1});
""",encoding="utf-8")
    run([node,verify,stable,asar,*CHANGED,"telecommande.html"],stable)
    stage=out/"app"
    # Local source candidate only. Do not copy giant node_modules/build outputs.
    shutil.copytree(stable,stage,ignore=shutil.ignore_patterns("node_modules","dist","dist-store",".git"))
    # main.js has a packaging-specific updater guard; preserve it from the real stable stage.
    text=(stage/"main.js").read_text(encoding="utf-8")
    replacements=[
      ("require('./rw-multi-engine.cjs').install({ipcMain,getMain:()=>W,root:__dirname,isSensitive:()=>!!global.RW_ZS});",
       "require('./rw-multi-engine.cjs').install({ipcMain,getMain:()=>W,root:__dirname,isSensitive:()=>!!global.RW_ZS,openExternal:u=>require('electron').shell.openExternal(u)});"),
      ("RWTurboPlus.install({app,ipcMain,session,webContents,getMain:()=>W,root:__dirname,sensitive:()=>!!global.RW_ZS,scheduler:rwScheduler,engine:rwEngine,settings:rwPlusSettings,cacheMiB:()=>rwCacheMiB});",
       "RWTurboPlus.install({app,ipcMain,session,webContents,getMain:()=>W,root:__dirname,sensitive:()=>!!global.RW_ZS,scheduler:rwScheduler,engine:rwEngine,settings:rwPlusSettings,cacheMiB:()=>rwCacheMiB});\nrequire('./rw-repair-observer.cjs').install({app,session,webContents,engine:rwEngine,privateMode:()=>!!global.RW_ZS||rwScheduler.refresh()==='private'});")
    ]
    for before,after in replacements:
        require(text.count(before)==1,"Stable application anchor differs; refusing "+before[:60])
        text=text.replace(before,after,1)
    (stage/"main.js").write_text(text,encoding="utf-8")
    for n in CHANGED[1:]+ADDED:
        shutil.copy2(REPO/n,stage/n)
    require(sha(stage/"telecommande.html")==sha(stable/"telecommande.html"),"Remote modified")
    require(sha(stage/"webtv.html")==sha(stable/"webtv.html"),"TV modified")
    for n in CHANGED+ADDED:run([node,"--check",n],stage)
    # Baseline tests already present locally; no npm downloads.
    for n in TESTS:require((stage/n).is_file(),"Missing test "+n)
    run([node,"--test",*TESTS],stage)
    require(sha(exe)==proof["exeSha256"] and sha(asar)==proof["asarSha256"],"Stable package changed")
    result={"baseline":BASE_SOURCE,"baselineAsar":proof["asarSha256"],"changed":{n:sha(stage/n) for n in CHANGED+ADDED},
            "remote":"UNCHANGED","webtv":"UNCHANGED","nativeEngine":"UNCHANGED","tests":"PASS","windowsRuntime":"NOT_RUN","install":"DISABLED"}
    (out/"repair-proof.json").write_text(json.dumps(result,indent=2),encoding="utf-8")
    print("AUTOREPAIR_CANDIDATE=PASS\nTELECOMMANDE=INCHANGE\nINSTALLATION=NON\nCANDIDAT="+str(out),flush=True)
if __name__=="__main__":
    try:main()
    except Exception as e:raise SystemExit("STOP: "+str(e))
