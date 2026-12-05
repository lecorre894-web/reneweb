import {neon} from '@neondatabase/serverless';
export const contributionSchema={type:'object',properties:{title:{type:'string',minLength:3,maxLength:150},summary:{type:'string',minLength:20,maxLength:800},source_url:{type:'string',maxLength:500},language:{type:'string',pattern:'^[a-z]{2}(-[A-Z]{2})?$'},contributor:{type:'string',maxLength:60}},required:['title','summary','source_url','language'],additionalProperties:false};
export function normalize(a){
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!Object.hasOwn(contributionSchema.properties,k)))throw Error('Invalid fields');
 function field(k,min,max,fallback){const v=a[k]===undefined?fallback:a[k];if(typeof v!=='string')throw Error('Invalid '+k);const s=v.trim().normalize('NFC');if(s.length<min||s.length>max||/[\u0000-\u001f\u007f<>]/.test(s))throw Error('Invalid '+k);return s}
 const title=field('title',3,150),summary=field('summary',20,800),source_url=field('source_url',12,500),language=field('language',2,5),contributor=field('contributor',1,60,'anonymous');
 let u;try{u=new URL(source_url)}catch{throw Error('Invalid public source URL')}
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||!u.hostname.includes('.')||/^[\d.]+$/.test(u.hostname)||u.hostname.endsWith('.local')||u.hostname.endsWith('.internal')||!/^[a-z0-9.-]+$/.test(u.hostname))throw Error('Use a public HTTPS source URL without credentials, query or fragment');
 if(!/^[a-z]{2}(-[A-Z]{2})?$/.test(language))throw Error('Invalid language');
 if(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(title+' '+summary+' '+contributor)||/\b(?:sk-[a-zA-Z0-9_-]{16,}|Bearer [a-zA-Z0-9._-]{16,})\b/i.test(title+' '+summary))throw Error('Do not submit personal information or credentials');
 return {title,summary,source_url:u.href,language,contributor};
}
function database(){const url=process.env.RW_WORDBOOK_DATABASE_URL;if(!url)throw Error('WordBook temporarily unavailable');return neon(url,{fetchOptions:{signal:AbortSignal.timeout(12000)}})}
export async function submitContribution(args,save=async a=>{const sql=database();const rows=await sql\`SELECT wordbook_api.submit(\${a.title},\${a.summary},\${a.source_url},\${a.language},\${a.contributor}) AS result\`;return rows[0].result}){
 const a=normalize(args);return await save(a);
}
export async function approvedEntries(){const sql=database();const rows=await sql\`SELECT wordbook_api.approved_entries() AS result\`;return rows[0].result}
