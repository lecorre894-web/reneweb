'use strict';
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const expression=String.raw`replace(/ (rene-web|Rene-Web-2|Electron|Ren\S*\s?Web)\/\S+/gi,'').replace(/[^\x20-\x7E]/g,'')`;
const source=fs.readFileSync(path.join(__dirname,'main.js'),'utf8');
const suffix="+' ReneWeb/'+app.getVersion()/*v9.2.0*/";
const version=require('./package.json').version;
const signature=' ReneWeb/'+version;
a.equal(source.split(expression+suffix).length-1,4,'Three sessions and fallback use the 9.2.0 signature');
a.ok(source.includes('app.userAgentFallback=app.userAgentFallback.'+expression+suffix));
const clean=s=>s.replace(/ (rene-web|Rene-Web-2|Electron|Ren\S*\s?Web)\/\S+/gi,'').replace(/[^\x20-\x7E]/g,'')+signature;
if(require.main===module){
 const {test}=require('node:test');
 test('9.2.0 UA: unique ASCII signature at the end, legacy tokens removed and Chromium version preserved',()=>{
 const p='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',q='Chrome/156.0.0.0 Safari/537.36';
 for(const x of ['RenÃ©Web/9.1.6','René Web/9.1.6','RenéWeb/9.1.6','Rene-Web-2/9.1.6','Electron/45.6.2','rene-web/9.1.6','RenÃ© Web/9.1.6','Electron/45.6.2 RenÃ©Web/9.1.6','ReneWeb/9.1.9','']){const u=p+' '+(x?x+' ':'')+q;const v=clean(u);a.equal(v,p+' '+q+signature);a.match(v,/^[\x20-\x7E]+$/);a.equal(v.split(' ReneWeb/').length-1,1);a.equal(clean(v),v)}
 });
}
module.exports={clean,signature};
