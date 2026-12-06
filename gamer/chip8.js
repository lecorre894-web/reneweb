/* René Gamer — original CHIP-8 interpreter, classic profile. MIT. */
(function(root){
'use strict';
const font=[0xf0,0x90,0x90,0x90,0xf0,0x20,0x60,0x20,0x20,0x70,0xf0,0x10,0xf0,0x80,0xf0,0xf0,0x10,0xf0,0x10,0xf0,0x90,0x90,0xf0,0x10,0x10,0xf0,0x80,0xf0,0x10,0xf0,0xf0,0x80,0xf0,0x90,0xf0,0xf0,0x10,0x20,0x40,0x40,0xf0,0x90,0xf0,0x90,0xf0,0xf0,0x90,0xf0,0x10,0xf0,0xf0,0x90,0xf0,0x90,0x90,0xe0,0x90,0xe0,0x90,0xe0,0xf0,0x80,0x80,0x80,0xf0,0xe0,0x90,0x90,0x90,0xe0,0xf0,0x80,0xf0,0x80,0xf0,0xf0,0x80,0xf0,0x80,0x80];
class Chip8{
 constructor(rom){this.mem=new Uint8Array(4096);this.mem.set(font,0x50);this.v=new Uint8Array(16);this.pixels=new Uint8Array(2048);this.keys=new Uint8Array(16);this.stack=[];this.pc=512;this.i=0;this.delay=0;this.sound=0;this.wait=-1;this.dirty=true;if(rom)this.load(rom)}
 load(rom){if(!(rom instanceof Uint8Array)||!rom.length||rom.length>3584)throw Error('ROM CHIP-8 invalide');this.mem.set(rom,512)}
 tick(){if(this.delay)this.delay--;if(this.sound)this.sound--}
 key(k,on){if(!Number.isInteger(k)||k<0||k>15)return;this.keys[k]=on?1:0;if(on&&this.wait>=0){this.v[this.wait]=k;this.wait=-1}}
 check(addr,n=1){if(!Number.isInteger(addr)||addr<0||addr+n>4096)throw Error('Adresse CHIP-8 hors mémoire')}
 step(){if(this.wait>=0)return;this.check(this.pc,2);const o=this.mem[this.pc]*256+this.mem[this.pc+1];this.pc+=2;const x=o>>8&15,y=o>>4&15,n=o&15,b=o&255,a=o&4095,v=this.v;const bad=()=>{throw Error('Opcode non pris en charge: '+o.toString(16))};
 switch(o>>12){
 case 0:if(o===0xe0){this.pixels.fill(0);this.dirty=true}else if(o===0xee){if(!this.stack.length)throw Error('Pile vide');this.pc=this.stack.pop()}else bad();break;
 case 1:this.pc=a;break;case 2:if(this.stack.length>=16)throw Error('Pile pleine');this.stack.push(this.pc);this.pc=a;break;
 case 3:if(v[x]===b)this.pc+=2;break;case 4:if(v[x]!==b)this.pc+=2;break;case 5:if(n)bad();if(v[x]===v[y])this.pc+=2;break;
 case 6:v[x]=b;break;case 7:v[x]+=b;break;
 case 8:{const X=v[x],Y=v[y];switch(n){case 0:v[x]=Y;break;case 1:v[x]=X|Y;break;case 2:v[x]=X&Y;break;case 3:v[x]=X^Y;break;case 4:v[x]=X+Y;v[15]=X+Y>255?1:0;break;case 5:v[x]=X-Y;v[15]=X>=Y?1:0;break;case 6:v[x]=Y>>1;v[15]=Y&1;break;case 7:v[x]=Y-X;v[15]=Y>=X?1:0;break;case 14:v[x]=Y<<1;v[15]=Y>>7;break;default:bad()}break}
 case 9:if(n)bad();if(v[x]!==v[y])this.pc+=2;break;case 10:this.i=a;break;case 11:this.pc=a+v[0];break;case 12:v[x]=(Math.random()*256|0)&b;break;
 case 13:{if(!n)bad();this.check(this.i,n);const X=v[x]%64,Y=v[y]%32;v[15]=0;for(let j=0;j<n;j++)for(let k=0;k<8;k++){if(Y+j>=32||X+k>=64)continue;if(this.mem[this.i+j]&(128>>k)){const p=(Y+j)*64+X+k;if(this.pixels[p])v[15]=1;this.pixels[p]^=1}}this.dirty=true;break}
 case 14:if(b===0x9e){if(this.keys[v[x]])this.pc+=2}else if(b===0xa1){if(!this.keys[v[x]])this.pc+=2}else bad();break;
 case 15:switch(b){case 7:v[x]=this.delay;break;case 10:this.wait=x;break;case 0x15:this.delay=v[x];break;case 0x18:this.sound=v[x];break;case 0x1e:this.i=(this.i+v[x])&4095;break;case 0x29:this.i=0x50+(v[x]&15)*5;break;case 0x33:this.check(this.i,3);this.mem.set([Math.floor(v[x]/100),Math.floor(v[x]/10)%10,v[x]%10],this.i);break;case 0x55:this.check(this.i,x+1);this.mem.set(v.subarray(0,x+1),this.i);this.i=(this.i+x+1)&4095;break;case 0x65:this.check(this.i,x+1);v.set(this.mem.subarray(this.i,this.i+x+1));this.i=(this.i+x+1)&4095;break;default:bad()}break;
 default:bad()
 }}
}
// Original interactive ROM: move a pixel sprite with keys 2,4,6,8. No third-party ROM.
const demo=Uint8Array.from([0x00,0xe0,0x60,0x1c,0x61,0x0e,0xa2,0x32,0xd0,0x15,0x62,0x02,0xe2,0xa1,0x71,0xff,0x62,0x08,0xe2,0xa1,0x71,0x01,0x62,0x04,0xe2,0xa1,0x70,0xff,0x62,0x06,0xe2,0xa1,0x70,0x01,0x00,0xe0,0xd0,0x15,0x63,0x03,0xf3,0x15,0xf3,0x07,0x33,0x00,0x12,0x2a,0x12,0x0a,0x70,0xf8,0xa8,0xf8,0x70]);
const api={Chip8,demo};if(typeof module==='object'&&module.exports)module.exports=api;else root.RGChip8=api;
})(globalThis);
