// Generate branded runtime, installer and Store logos from the same vector master.
const fs=require('node:fs'),path=require('node:path');
const {Resvg}=require('@resvg/resvg-js');
const root=__dirname,src=fs.readFileSync(path.join(root,'reneweb-logo.svg'),'utf8');
function render(file,size){
 const svg=src.replace('width="512" height="512"','width="'+size+'" height="'+size+'"');
 const png=new Resvg(svg,{background:'rgba(255,255,255,0)'}).render().asPng();
 const out=path.join(root,file);fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,png);
 if(png.readUInt32BE(16)!==size||png.readUInt32BE(20)!==size)throw Error('Incorrect icon dimensions '+file);
}
for(const [f,s] of [['reneweb-icon.png',512],['build/icon.png',512],['build/appx/StoreLogo.png',50],['build/appx/Square150x150Logo.png',150],['build/appx/Square44x44Logo.png',44],['build/appx/LargeTile.png',310],['build/appx/SmallTile.png',71]])render(f,s);
const wide=src.replace('width="512" height="512" viewBox="0 0 512 512"','width="310" height="150" viewBox="-273.0667 0 1058.1334 512"');
fs.writeFileSync(path.join(root,'build/appx/Wide310x150Logo.png'),new Resvg(wide).render().asPng());
console.log('PASS: René Web branded icons generated');
