// Original PS-X executable: MIPS R3000 instructions write to the GPU, no Sony BIOS.
import {mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const dir='gamer/diagnostics';await mkdir(dir,{recursive:true});
for(const [name,color] of [['green',0x0200ff00],['magenta',0x02ff00ff]]){
 const code=[],emit=x=>code.push(x>>>0);
 const lui=(r,v)=>emit(0x3c000000|(r<<16)|(v&65535));
 const ori=(r,s,v)=>emit(0x34000000|(s<<21)|(r<<16)|(v&65535));
 const sw=(r,s,off)=>emit(0xac000000|(s<<21)|(r<<16)|(off&65535));
 function li(r,v){lui(r,v>>>16);ori(r,r,v)}
 li(8,0x1f801810);
 function gp1(v){li(9,v);sw(9,8,4)}
 function gp0(v){li(9,v);sw(9,8,0)}
 gp1(0);gp1(0x05000000);gp1(0x06c60260);gp1(0x07042018);gp1(0x08000001);gp1(0x03000000);
 gp0(color);gp0(0);gp0(0x00f00140);
 const addr=0x80010000+code.length*4;emit(0x08000000|((addr>>>2)&0x03ffffff));emit(0);
 const exe=Buffer.alloc(4096);exe.write('PS-X EXE',0,'ascii');exe.writeUInt32LE(0x80010000,0x10);exe.writeUInt32LE(0x80010000,0x18);exe.writeUInt32LE(2048,0x1c);exe.writeUInt32LE(0x801fff00,0x30);code.forEach((v,i)=>exe.writeUInt32LE(v,2048+i*4));
 await writeFile(dir+'/rene-psx-'+name+'.exe',exe);
}
// Deliberately incomplete, synthetic archive: never masquerade as an actual cartridge.
// A valid Neo Geo BIOS and exact ROM set are absent; test failure reporting only.
await writeFile(dir+'/rg-invalid-neo.txt','René Gamer negative test: no BIOS, no commercial ROM, not a game.\n');
if(process.platform!=='win32')execFileSync('zip',['-j',dir+'/rg-invalid-neo.zip',dir+'/rg-invalid-neo.txt']);
console.log('RG_ADVANCED_FIXTURES '+JSON.stringify({psx:2,bytesPerExe:4096,neo:'synthetic invalid archive, no game or BIOS'}));
