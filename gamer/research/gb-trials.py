import hashlib,io,json,pathlib,tempfile,urllib.request
from pyboy import PyBoy
from PIL import Image
sources=[
('Escape Obliterizer Deluxe','jcnmsg/Escape-Obliterizer-GBC','e2463d5e51d9ad44d82f587fe80f8d776a3a63e1','build/escape_obliterizer.gb','7784d2e829ece4c6da154701051c1881f49c9c069667f7b6a65e666849750e81'),
('GBHack','statico/gbhack','e7848cd56edf51f7a6bf92d46542988ea004491c','site/gbhack.gbc','f93a27e8b6272771bbba96105a2754f27ffc3f8317d71c063bdbd60dd0d74527'),
('JP','gcoulby/JP','9c058be14f6eda6af3eef6493734d230104812eb','build/JP.gb','417fa2e7287fb26f27bc90f51e36c3edb7f5a6745654af870b2cb6fa587bdc8a'),
('PostBot','MasterIV/PostBot','5e9316ae37761171870fd6350b55725b83d59e6c','PostBot.gb','65824d3d7df8003f19923b38055a0660c20542cc363894091da661d9d49d13ad')]
out=pathlib.Path('gb-research-report');out.mkdir(exist_ok=True)
rows=[]
with tempfile.TemporaryDirectory() as tmp:
 for i,(name,repo,commit,path,expected) in enumerate(sources):
    row={'name':name,'repo':repo,'commit':commit,'approved':False}
    emu=None
    try:
        with urllib.request.urlopen('https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+path,timeout=30) as f:b=f.read(8*1024*1024+1)
        assert hashlib.sha256(b).hexdigest()==expected and len(b)>=0x150
        checksum=0
        for v in b[0x134:0x14d]:checksum=(checksum-v-1)&255
        row.update(sha256=expected,headerChecksum=(checksum==b[0x14d]),cgbFlag=hex(b[0x143]),bytes=len(b))
        p=pathlib.Path(tmp)/(str(i)+pathlib.Path(path).suffix);p.write_bytes(b)
        emu=PyBoy(str(p),window='null',sound_emulated=False);emu.set_emulation_speed(0)
        hashes=set();visible=0;maxcolors=0;frames=0;best=None;bestcolors=-1;besttick=None
        for tick in range(1200):
            if tick in (300,600):emu.button('start')
            if tick in (420,720,900):emu.button('a')
            if tick in (500,800):emu.button('right')
            if not emu.tick():raise RuntimeError('emulator stopped')
            frames+=1
            if tick%10==0:
                img=emu.screen.image.convert('RGB');colors=len(img.getcolors(160*144) or [])
                maxcolors=max(maxcolors,colors);visible+=int(colors>2);hashes.add(hashlib.sha256(img.tobytes()).hexdigest())
                if tick>=600 and colors>=bestcolors:best=img.copy();bestcolors=colors;besttick=tick
        if best is not None:
            png=name.lower().replace(' ','-')+'.png';best.save(out/png);row.update(png=png,captureFrame=besttick+1,captureColors=bestcolors)
        state=io.BytesIO();emu.save_state(state);state.seek(0);emu.load_state(state)
        row.update(frames=frames,visibleSamples=visible,distinctSamples=len(hashes),maxColors=maxcolors,stateRoundtrip=True,status='FRAME_SMOKE_PASS' if visible>2 and len(hashes)>2 else 'FRAME_REVIEW')
    except Exception as e:row.update(status='REVIEW',error=str(e))
    finally:
        if emu is not None:emu.stop(save=False)
    rows.append(row);print('RG_GB_GAME '+json.dumps(row),flush=True)
    (out/'results.json').write_text(json.dumps(rows,indent=2))
if any(r['status']!='FRAME_SMOKE_PASS' for r in rows):raise SystemExit(1)
