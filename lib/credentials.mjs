import {connection,mailProvider} from './connection-store.mjs';
import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync,chmodSync} from 'node:fs';
import {resolve} from 'node:path';
import {randomBytes,createCipheriv,createDecipheriv} from 'node:crypto';
const keys=['GRAPH_TENANT','GRAPH_CLIENT_ID','GRAPH_EXPECTED_MAILBOX','GRAPH_ACCESS_TOKEN','GRAPH_REFRESH_TOKEN','GRAPH_EXPIRES_AT','GHL_TOKEN','GHL_LOCATION_ID','GHL_PIPELINE_ID','CALENDLY_TOKEN','CALENDLY_EVENT_TYPE','N8N_URL','N8N_API_KEY','GRAPH_SEND_SCOPE','GRAPH_GRANTED_SCOPE','CALENDLY_SIGNING_KEY','N8N_WEBHOOK_URL','N8N_WEBHOOK_SECRET','OUTREACH_FOOTER','DIRECTORY_ALLOWED_ORIGINS','OLLAMA_MODEL','GATEWAY_URL','GATEWAY_SECRET','GATEWAY_MODE','OUTLOOK_TRANSPORT','OUTLOOK_RELAY_URL','OUTLOOK_RELAY_SECRET'];
const secret=new Set(['GRAPH_ACCESS_TOKEN','GRAPH_REFRESH_TOKEN','GHL_TOKEN','CALENDLY_TOKEN','N8N_API_KEY','CALENDLY_SIGNING_KEY','N8N_WEBHOOK_SECRET','GATEWAY_SECRET','OUTLOOK_RELAY_SECRET']);
const dir=()=>resolve(/*turbopackIgnore: true*/ process.env.FLOW_DATA_DIR||'data');
function key(){mkdirSync(dir(),{recursive:true,mode:0o700});const file=resolve(dir(),'provider.key');if(!existsSync(file)){try{writeFileSync(file,randomBytes(32),{mode:0o600,flag:'wx'})}catch(e){if(e.code!=='EEXIST')throw e}}chmodSync(file,0o600);return readFileSync(file)}
function savedConfig(){const p=resolve(dir(),'providers.enc');if(!existsSync(p))return {};const b=readFileSync(p);const d=createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));d.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString())}
function legacyConfig(){return {...Object.fromEntries(keys.filter(k=>process.env[k]).map(k=>[k,process.env[k]])),...savedConfig()}}
function persistLegacy(old){const nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),nonce);const b=Buffer.concat([cipher.update(JSON.stringify(old)),cipher.final()]);const p=resolve(dir(),'providers.enc'),tmp=p+'.'+randomBytes(8).toString('hex');writeFileSync(tmp,Buffer.concat([nonce,cipher.getAuthTag(),b]),{mode:0o600,flag:'wx'});renameSync(tmp,p);chmodSync(p,0o600)}
export function updateConfig(patch){const old=savedConfig();for(const [k,v] of Object.entries(patch)){if(!keys.includes(k)||typeof v!=='string'||v.length>16384)throw Error('Invalid configuration field');if(v.trim()||['OUTREACH_FOOTER','DIRECTORY_ALLOWED_ORIGINS'].includes(k))old[k]=v.trim()}persistLegacy(old)}
export function clearLegacyCredentials(id){const p=resolve(dir(),'providers.enc');if(!existsSync(p))return;const old=savedConfig(),fields={outlook:['GRAPH_ACCESS_TOKEN','GRAPH_REFRESH_TOKEN','GRAPH_GRANTED_SCOPE','GRAPH_EXPIRES_AT','GRAPH_EXPECTED_MAILBOX','OUTLOOK_RELAY_SECRET','OUTLOOK_RELAY_URL'],ghl:['GHL_TOKEN','GHL_LOCATION_ID','GHL_PIPELINE_ID'],calendly:['CALENDLY_TOKEN','CALENDLY_EVENT_TYPE','CALENDLY_SIGNING_KEY'],n8n:['N8N_API_KEY','N8N_URL','N8N_WEBHOOK_URL','N8N_WEBHOOK_SECRET']};for(const k of fields[id]||[])delete old[k];persistLegacy(old)}
export function publicConfig(){const c=config();return Object.fromEntries(keys.filter(k=>!secret.has(k)&&k!=='GRAPH_EXPIRES_AT'&&k!=='GRAPH_GRANTED_SCOPE').map(k=>[k,c[k]||'']))}

// Compatibility layer: existing operations consume the same config contract; native
// credentials are never written to the legacy config or included in publicConfig.
export function config(){
 const c=legacyConfig(),outlook=connection('outlook'),gmail=connection('gmail'),ghl=connection('ghl'),cal=connection('calendly'),n8n=connection('n8n');
 if(outlook){Object.assign(c,{OUTLOOK_TRANSPORT:'direct',GRAPH_EXPECTED_MAILBOX:'',GRAPH_ACCESS_TOKEN:'',GRAPH_REFRESH_TOKEN:'',GRAPH_SEND_SCOPE:'no',GRAPH_EXPIRES_AT:'0'});if(outlook.state==='connected'&&outlook.kind==='oauth')Object.assign(c,{GRAPH_EXPECTED_MAILBOX:outlook.account,GRAPH_ACCESS_TOKEN:outlook.accessToken,GRAPH_REFRESH_TOKEN:outlook.refreshToken,GRAPH_SEND_SCOPE:'yes',GRAPH_EXPIRES_AT:String(outlook.expiresAt),GRAPH_NATIVE:'yes'})}
 if(gmail?.state==='connected'&&gmail.kind==='oauth')Object.assign(c,{GMAIL_ACCOUNT:gmail.account,GMAIL_ACCESS_TOKEN:gmail.accessToken});
 if(ghl){Object.assign(c,{GHL_TOKEN:'',GHL_LOCATION_ID:'',GHL_PIPELINE_ID:''});if(ghl.state==='connected'&&ghl.kind==='oauth')Object.assign(c,{GHL_TOKEN:ghl.accessToken,GHL_LOCATION_ID:ghl.accountId,GHL_PIPELINE_ID:ghl.selection,GHL_NATIVE:'yes'})}
 if(cal){Object.assign(c,{CALENDLY_TOKEN:'',CALENDLY_EVENT_TYPE:''});if(cal.state==='connected'&&cal.kind==='oauth')Object.assign(c,{CALENDLY_TOKEN:cal.accessToken,CALENDLY_EVENT_TYPE:cal.selection})}
 if(n8n){Object.assign(c,{N8N_URL:'',N8N_API_KEY:''});if(n8n.state==='connected')Object.assign(c,{N8N_URL:n8n.url,N8N_API_KEY:n8n.apiKey})}
 c.MAIL_PROVIDER=mailProvider();
 return c
}
export function sendingMailbox(c){return c.MAIL_PROVIDER==='gmail'?c.GMAIL_ACCOUNT:c.GRAPH_EXPECTED_MAILBOX}
export async function runtimeConfig(...ids){const {accessToken}=await import('./oauth.mjs');const refreshed={};for(const id of ids){const r=connection(id);if(r?.kind==='oauth'&&r.state==='connected'){const token=await accessToken(id);refreshed[{outlook:'GRAPH_ACCESS_TOKEN',gmail:'GMAIL_ACCESS_TOKEN',ghl:'GHL_TOKEN',calendly:'CALENDLY_TOKEN'}[id]]=token}}return {...config(),...refreshed}}
