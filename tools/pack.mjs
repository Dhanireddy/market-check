// Locks Claude's data into data.enc. Usage: MC_KEY=<key> node tools/pack.mjs data.enc holdings=<file> ideas=<file> ...
// Each file is a saved list of documents, one JSON object per line: {"id","data","updatedAt"}.
import fs from 'node:fs';import{webcrypto as c}from'node:crypto';
const[out,...parts]=process.argv.slice(2),key=Buffer.from(process.env.MC_KEY||'','base64url');
if(key.length!==32||!out||!parts.length){console.error('Need MC_KEY (32 bytes), an output file and collection=file pairs');process.exit(1)}
const docs={};for(const p of parts){const i=p.indexOf('='),col=p.slice(0,i);let n=0;
 for(const line of fs.readFileSync(p.slice(i+1),'utf8').split('\n')){const l=line.trim();if(!l.startsWith('{'))continue;let o;try{o=JSON.parse(l)}catch{continue}if(o.id&&o.data){docs[col+'/'+o.id]={d:o.data,t:Date.parse(o.updatedAt)||Date.now()};n++}}
 console.log(col,n)}
if(!Object.keys(docs).some(k=>k.startsWith('holdings/'))){console.error('No holdings found. Nothing written.');process.exit(1)}
const iv=c.getRandomValues(new Uint8Array(12)),k=await c.subtle.importKey('raw',key,'AES-GCM',false,['encrypt']);
const ct=await c.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify({at:Date.now(),docs})));
fs.writeFileSync(out,JSON.stringify({v:1,iv:Buffer.from(iv).toString('base64url'),ct:Buffer.from(ct).toString('base64url')}));console.log('written',out);
