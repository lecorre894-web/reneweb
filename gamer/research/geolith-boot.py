import hashlib,json, pathlib, tempfile, subprocess, urllib.request, zipfile, io, re
here=pathlib.Path(__file__).resolve().parent
m=json.loads((here/'geolith-boot-inventory.json').read_text())
out=pathlib.Path('geolith-boot-report');out.mkdir(exist_ok=True)
def get(f):
    url='https://raw.githubusercontent.com/'+m['repository']+'/'+m['commit']+'/'+f['path']
    with urllib.request.urlopen(url,timeout=120) as r: b=r.read(f['size']+1)
    assert len(b)==f['size'] and hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()==f['blob']
    return b
rows=[]
with tempfile.TemporaryDirectory(prefix='rg-neo-boot-') as tmp:
    root=pathlib.Path(tmp)
    for f in m['bios']:
        b=get(f);mode=f['mode']
        required=['neo-epo.bin','000-lo.lo'] if mode=='aes' else ['sp-s2.sp1','000-lo.lo','sfix.sfix','sm1.sm1']
        with zipfile.ZipFile(io.BytesIO(b)) as z:
            files={pathlib.PurePosixPath(n).name:n for n in z.namelist() if not n.endswith('/')}
            print('RG_EAGLE_ZIP',mode,sorted(files),flush=True)
            with zipfile.ZipFile(root/('aes.zip' if mode=='aes' else 'neogeo.zip'),'w',zipfile.ZIP_DEFLATED) as a:
                for n in required:
                    info=z.getinfo(files[n]);assert 0<info.file_size<=2*1024*1024
                    a.writestr(n,z.read(info))
    for f in m['games']:
        row={**f,'approved':False}
        try:
            b=get(f);assert b[:4]==b'NEO\x01'
            p=root/(f['name']+'-'+f['mode']+'.neo');p.write_bytes(b);row['sha256']=hashlib.sha256(b).hexdigest()
            run=subprocess.run([str(pathlib.Path('geolith-boot').resolve()),str(root),f['mode'],str(p)],capture_output=True,text=True,timeout=90)
            row['returncode']=run.returncode
            logs=[l for l in run.stdout.splitlines() if l.startswith('RG_NEO_BOOT ')]
            if logs: row['metrics']=json.loads(logs[-1].split(' ',1)[1])
            row['stderr']=run.stderr[-2000:]
            row['status']='FRAME_SMOKE_PASS' if run.returncode==0 and logs else 'BOOT_REVIEW'
            p.unlink()
        except Exception as e:row['status']='BOOT_REVIEW';row['error']=str(e)
        rows.append(row);print('RG_NEO_GAME '+json.dumps(row),flush=True)
        (out/'results.json').write_text(json.dumps(rows,indent=2))
summary={'attempted':len(rows),'frameSmokePass':sum(r['status']=='FRAME_SMOKE_PASS' for r in rows),'approved':0,'fullGameplayVerified':0}
(out/'summary.json').write_text(json.dumps(summary,indent=2));print('RG_GEOLITH_GAMES '+json.dumps(summary))
if summary['frameSmokePass']!=summary['attempted']:raise SystemExit(1)
