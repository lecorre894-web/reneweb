// Original minimal hardware tests. MIT. No third-party game content.
import {mkdir,writeFile} from 'node:fs/promises';
const out='gamer/diagnostics';await mkdir(out,{recursive:true});
const sn=Buffer.alloc(32768,0xea);
// 65C816: 8-bit accumulator, display blank, backdrop red, display on.
const snCode=[0x78,0x18,0xfb,0xe2,0x30,0xa9,0x80,0x8d,0x00,0x21,0x9c,0x21,0x21,0xa9,0x1f,0x8d,0x22,0x21,0xa9,0x00,0x8d,0x22,0x21,0xa9,0x0f,0x8d,0x00,0x21,0x80,0xfe];
sn.set(snCode);sn.write('RENE SNES DIAG       ',0x7fc0,'ascii');sn[0x7fd5]=0x20;sn[0x7fd6]=0;sn[0x7fd7]=5;sn[0x7fd8]=0;sn[0x7fd9]=1;sn[0x7fda]=0x33;sn[0x7fdb]=0;sn.writeUInt16LE(0x8000,0x7ffc);sn.writeUInt16LE(0xffff,0x7fdc);sn.writeUInt16LE(0,0x7fde);let sum=0;for(const b of sn)sum=(sum+b)&65535;sn.writeUInt16LE(sum^65535,0x7fdc);sn.writeUInt16LE(sum,0x7fde);await writeFile(out+'/rene-snes.sfc',sn);
// 68000: original Genesis ROM, VDP CRAM blue backdrop.
const md=Buffer.alloc(65536,0);md.writeUInt32BE(0x00ffff00,0);md.writeUInt32BE(0x200,4);for(let i=8;i<0x100;i+=4)md.writeUInt32BE(0x200,i);
md.write('SEGA MEGA DRIVE ',0x100,'ascii');md.write('RENE MD DIAG',0x120,'ascii');md.write('RENE MD DIAG',0x150,'ascii');md.write('GM 00000000-00',0x180,'ascii');md.write('J',0x190,'ascii');md.writeUInt32BE(0,0x1a0);md.writeUInt32BE(md.length-1,0x1a4);md.writeUInt32BE(0xff0000,0x1a8);md.writeUInt32BE(0xffffff,0x1ac);md.write('JUE',0x1f0,'ascii');
let at=0x200;const w=v=>{md.writeUInt16BE(v,at);at+=2},l=v=>{md.writeUInt32BE(v>>>0,at);at+=4};const mw=(v,a)=>{w(0x33fc);w(v);l(a)},ml=(v,a)=>{w(0x23fc);l(v);l(a)};
w(0x46fc);w(0x2700);ml(0x53454741,0xa14000);for(const v of [0x8004,0x8104,0x8230,0x833c,0x8407,0x8578,0x8700,0x8b00,0x8c81,0x8f02])mw(v,0xc00004);ml(0xc0000000,0xc00004);mw(0x0e00,0xc00000);mw(0x8144,0xc00004);w(0x60fe);sum=0;for(let i=0x200;i<md.length;i+=2)sum=(sum+md.readUInt16BE(i))&65535;md.writeUInt16BE(sum,0x18e);await writeFile(out+'/rene-megadrive.md',md);
// ARM7TDMI: bitmap mode 3, green framebuffer, emulator HLE skip-boot.
const gba=Buffer.alloc(32768);gba.writeUInt32LE(0xea00002e,0);gba.write('RENE GBA    ',0xa0,'ascii');gba.write('RGDE',0xac,'ascii');gba.write('00',0xb0,'ascii');gba[0xb2]=0x96;
let chk=0;for(let i=0xa0;i<=0xbc;i++)chk=(chk-gba[i])&255;gba[0xbd]=(chk-0x19)&255;
const arm=[0xe59f0020,0xe59f1020,0xe1c010b0,0xe59f001c,0xe59f101c,0xe59f201c,0xe0c010b2,0xe2522001,0x1afffffc,0xeafffffe,0x04000000,0x00000403,0x06000000,0x000003e0,38400];
arm.forEach((v,i)=>gba.writeUInt32LE(v>>>0,0xc0+i*4));await writeFile(out+'/rene-gba.gba',gba);
console.log('RG_16_32_ROM '+JSON.stringify({snes:sn.length,megadrive:md.length,gba:gba.length,original:true}));
