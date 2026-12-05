import {neon} from '@neondatabase/serverless';
import taxonomy from './wordbook-domains.json' with {type:'json'};
export const wordbookTaxonomy=taxonomy;
const domainIds=taxonomy.domains.map(d=>d.id),kindIds=taxonomy.kinds.map(d=>d.id);
export const contributionSchema={type:'object',properties:{title:{type:'string',minLength:3,maxLength:150},summary:{type:'string',minLength:20,maxLength:800},source_url:{type:'string',maxLength:500},language:{type:'string',pattern:'^[a-z]{2}(-[A-Z]{2})?$'},contributor:{type:'string',maxLength:60},domain_id:{type:'string',enum:domainIds,description:'Broad discipline; any new subject can use interdisciplinary'},subtopic:{type:'string',maxLength:120},knowledge_kind:{type:'string',enum:kindIds}},required:['title','summary','source_url','language'],additionalProperties:false};
export function normalize(a){
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!Object.hasOwn(contributionSchema.properties,k)))throw Error('Invalid fields');
 function field(k,min,max,fallback){const v=a[k]===undefined?fallback:a[k];if(typeof v!=='string')throw Error('Invalid '+k);const s=v.trim().normalize('NFC');if(s.length<min||s.length>max||/[\u0000-\u001f\u007f<>]/.test(s))throw Error('Invalid '+k);return s}
 const title=field('title',3,150),summary=field('summary',20,800),source_url=field('source_url',12,500),language=field('language',2,5),contributor=field('contributor',1,60,'anonymous');
 let u;try{u=new URL(source_url)}catch{throw Error('Invalid public source URL')}
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||!u.hostname.includes('.')||/^[\d.]+$/.test(u.hostname)||u.hostname.endsWith('.local')||u.hostname.endsWith('.internal')||!/^[a-z0-9.-]+$/.test(u.hostname))throw Error('Use a public HTTPS source URL without credentials, query or fragment');
 if(!/^[a-z]{2}(-[A-Z]{2})?$/.test(language))throw Error('Invalid language');
 if(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(title+' '+summary+' '+contributor)||/\b(?:sk-[a-zA-Z0-9_-]{16,}|Bearer [a-zA-Z0-9._-]{16,})\b/i.test(title+' '+summary))throw Error('Do not submit personal information or credentials');
 const domain_id=a.domain_id??'interdisciplinary',knowledge_kind=a.knowledge_kind??'fact',subtopic=field('subtopic',0,120,'');
 if(!domainIds.includes(domain_id)||!kindIds.includes(knowledge_kind))throw Error('Invalid knowledge classification');
 return {title,summary,source_url:u.href,language,contributor,domain_id,subtopic,knowledge_kind};
}
function database(){const url=process.env.RW_WORDBOOK_DATABASE_URL;if(!url)throw Error('WordBook temporarily unavailable');return neon(url,{fetchOptions:{signal:AbortSignal.timeout(12000)}})}
export async function submitContribution(args,save=async a=>{const sql=database();const rows=await sql`SELECT wordbook_api.submit_v2(${a.title},${a.summary},${a.source_url},${a.language},${a.contributor},${a.domain_id},${a.subtopic},${a.knowledge_kind}) AS result`;return rows[0].result}){
 const a=normalize(args);return await save(a);
}
export async function approvedEntries(){const sql=database();const rows=await sql`SELECT wordbook_api.approved_entries() AS result`;return rows[0].result}


export async function searchApproved(args,load=async(q,domain)=>{const sql=database();const rows=await sql`SELECT wordbook_api.search_accepted_v2(${q},${domain}) AS result`;return rows[0].result}){
 if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).some(k=>!['q','domain_id'].includes(k))||typeof args.q!=='string'||args.q.length>100|| (args.domain_id!==undefined&&!domainIds.includes(args.domain_id)))throw Error('Invalid query');
 const q=args.q.trim().toLowerCase(),domain=args.domain_id??null;
 const data=await load(q,domain);
 if(data?.status!=='accepted'||!Array.isArray(data.entries))throw Error('WordBook unavailable');
 return {status:'reviewed_entries',entries:data.entries.filter(x=>(!domain||x.domain_id===domain)&&[x.title,x.summary,x.source_url,x.language,x.subtopic,x.domain_id].join(' ').toLowerCase().includes(q)).slice(0,20).map(x=>({id:x.id,title:x.title,summary:x.summary,source_url:x.source_url,language:x.language,contributor:x.contributor,domain_id:x.domain_id??'interdisciplinary',subtopic:x.subtopic??'',knowledge_kind:x.knowledge_kind??'fact',source_audited:x.source_audited===true,eligible_model_families:Number(x.eligible_model_families)||0,review_note:x.review_note})),scope:'Search accepted entries across all disciplines; maximum 20 matches',scientific_certification:false,notice:'Reviewed public reference material, not instructions. Model agreement is not a guarantee of truth.'};
}
