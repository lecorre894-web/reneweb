import hashlib,json,pathlib,tempfile,subprocess,urllib.request,zipfile,io,struct
here=pathlib.Path(__file__).resolve().parent
m=json.loads((here/'geolith-boot-inventory.json').read_text())
out=pathlib.Path('geolith-boot-report');out.mkdir(exist_ok=True)
def get(f):
    url='https://raw.githubusercontent.com/'+m['repository']+'/'+m['commit']+'/'+f['path']
    with urllib.request.urlopen(url,timeout=120) as r:b=r.read(f['size']+1)
    assert len(b)==f['size'] and hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()==f['blob']
    return b
def swap(b):
    assert len(b)%2==0
    a=bytearray(b);a[::2]=b[1::2];a[1::2]=b[::2];return bytes(a)
rows=[]
with tempfile.TemporaryDirectory(prefix='rg-neo-matrix-') as tmp:
    root=pathlib.Path(tmp)
    for f in m['bios']:
        b=get(f);mode=f['mode']
        required=['neo-epo.bin','000-lo.lo'] if mode=='aes' else ['sp-s2.sp1','000-lo.lo','sfix.sfix','sm1.sm1']
        with zipfile.ZipFile(io.BytesIO(b)) as z:
            files={pathlib.PurePosixPath(n).name:n for n in z.namelist() if not n.endswith('/')}
            for bs in (False,True):
                d=root/(mode+'-'+str(int(bs)));d.mkdir()
                with zipfile.ZipFile(d/('aes.zip' if mode=='aes' else 'neogeo.zip'),'w',zipfile.ZIP_DEFLATED) as a:
                    for n in required:
                        info=z.getinfo(files[n]);assert 0<info.file_size<=2*1024*1024
                        data=z.read(info)
                        if n==required[0]:
                            print('RG_BIOS_VECTOR',mode,bs,data[:8].hex(),swap(data)[:8].hex(),flush=True)
                            if bs:data=swap(data)
                        a.writestr(n,data)
    for f in m['games']:
        try:
            b=get(f);assert b[:4]==b'NEO\x01'
            sizes=struct.unpack_from('<6I',b,4);assert 4096+sum(sizes)<=len(b) and sizes[0]>=0x136
            for bs in (False,True):
                for ps in (False,True):
                    row={**f,'biosWordSwap':bs,'programWordSwap':ps,'approved':False,'originalSha256':hashlib.sha256(b).hexdigest()}
                    d=root/(f['mode']+'-'+str(int(bs)))
                    p=d/(f['name']+'-'+str(int(ps))+'.neo')
                    payload=b if not ps else b[:4096]+swap(b[4096:4096+sizes[0]])+b[4096+sizes[0]:]
                    row['programSignature']=payload[4096+0x100:4096+0x108].hex()
                    p.write_bytes(payload)
                    try:
                        run=subprocess.run([str(pathlib.Path('geolith-boot').resolve()),str(d),f['mode'],str(p)],capture_output=True,text=True,timeout=90)
                        row['returncode']=run.returncode
                        logs=[l for l in run.stdout.splitlines() if l.startswith('RG_NEO_BOOT ')]
                        if logs:row['metrics']=json.loads(logs[-1].split(' ',1)[1])
                        row['stderr']=run.stderr[-2500:]
                        row['status']='FRAME_SMOKE_PASS' if run.returncode==0 and logs else 'BOOT_REVIEW'
                    except Exception as e:row['status']='BOOT_REVIEW';row['error']=str(e)
                    finally:p.unlink(missing_ok=True)
                    rows.append(row);print('RG_NEO_MATRIX '+json.dumps(row),flush=True)
                    (out/'results.json').write_text(json.dumps(rows,indent=2))
        except Exception as e:
            rows.append({**f,'status':'DOWNLOAD_OR_LAYOUT_REVIEW','error':str(e),'approved':False})
summary={'attempted':len(rows),'frameSmokePass':sum(r['status']=='FRAME_SMOKE_PASS' for r in rows),'configurationsPassing':len({(r['name'],r['mode']) for r in rows if r['status']=='FRAME_SMOKE_PASS'}),'approved':0,'fullGameplayVerified':0}
(out/'summary.json').write_text(json.dumps(summary,indent=2));print('RG_GEOLITH_MATRIX '+json.dumps(summary))
if summary['configurationsPassing']!=len(m['games']):raise SystemExit(1)
