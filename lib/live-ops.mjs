import {gmailReader,sendGmail} from './gmail.mjs';
import {connection} from './connection-store.mjs';
import {config,runtimeConfig,sendingMailbox} from './credentials.mjs';
import {graphToken,request,ProviderError} from './providers.mjs';
import {outlookSendPayload} from './write-transport.mjs';
import {relayEnabled,relayProfile,relaySend} from './outlook-relay.mjs';
import {mutate,read} from './store.mjs';
import {claim,recheck,settle} from './live.mjs';
import {prepareSelfTest,resolveSelfTest,readiness} from './outreach.mjs';
const norm=v=>String(v||'').trim().toLowerCase();
export async function deliver(c,j,check,{fetcher=fetch,tokenProvider=graphToken}={}){
 let attempted=false;try{
 const mailbox=norm(sendingMailbox(c));let token;
 if(c.MAIL_PROVIDER==='gmail'){await gmailReader(c,fetcher);if(!check())return {status:'Canceled',detail:'Eligibility changed before send'};attempted=true;await sendGmail(c,j,fetcher);return {status:'Accepted',detail:'Gmail accepted request; delivery not confirmed'}}
 if(relayEnabled(c))await relayProfile(c,fetcher);else{if((c.GATEWAY_MODE==='yes'&&c.GRAPH_NATIVE!=='yes')||c.GRAPH_SEND_SCOPE!=='yes')throw Error('Direct Mail.Send unavailable');token=await tokenProvider(c);const me=await request('Outlook','https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName',{Authorization:'Bearer '+token},{},fetcher);if(norm(me.mail||me.userPrincipalName)!==mailbox)throw Error('Mailbox identity mismatch')}
 const payload=outlookSendPayload(j);if(!check())return {status:'Canceled',detail:'Eligibility changed before send'};
 attempted=true;
 const r=relayEnabled(c)?await relaySend(c,j,payload,fetcher):await request('Outlook','https://graph.microsoft.com/v1.0/me/sendMail',{Authorization:'Bearer '+token,'Content-Type':'application/json'},{method:'POST',body:JSON.stringify(payload)},fetcher);
 if(!r.accepted)throw Error('Provider did not return expected acceptance');
 return {status:'Accepted',detail:'Microsoft accepted request; delivery not confirmed'};
 }catch(e){const definite=!relayEnabled(c)&&e instanceof ProviderError&&[400,401,403,404,413,422,429].includes(e.status);return {status:!attempted||definite?'Rejected':'Uncertain',detail:e.message}}
}
export async function dispatchOne(){const c=await runtimeConfig(config().MAIL_PROVIDER||'outlook'),s=read(),ready=readiness(s,c);if((s.mailProvider||'outlook')!==(c.MAIL_PROVIDER||'outlook')||!ready.configured||!s.outlookTestVerified||!s.backgroundSync)return {reason:'Sending mailbox requires a confirmed self-test'};const {result}=mutate(s=>claim(s,sendingMailbox(c)));if(!result.job)return result;const j=result.job;
 const out=await deliver(c,j,()=>recheck(read(),j.id,result.mailbox)&&read().backgroundSync&&read().outlookTestVerified===s.outlookTestVerified);
 return mutate(s=>settle(s,j.id,out.status,out.detail)).result}
export async function selfTest(phrase){const c=await runtimeConfig(config().MAIL_PROVIDER||'outlook');if(!readiness(read(),c).configured)throw Error('Connect and verify your sending mailbox first');const {result:t}=mutate(s=>prepareSelfTest(s,c,phrase));const out=await deliver(c,t,()=>{const s=read();return !s.liveArmed&&(s.outlookConfigEpoch||0)===t.configEpoch&&s.outlookTests?.some(x=>x.id===t.id&&x.status==='Sending')&&['MAIL_PROVIDER','GMAIL_ACCOUNT','GRAPH_EXPECTED_MAILBOX','GRAPH_CLIENT_ID','GRAPH_TENANT','OUTLOOK_TRANSPORT','OUTLOOK_RELAY_URL','OUTLOOK_RELAY_SECRET','GATEWAY_MODE','GRAPH_SEND_SCOPE'].every(k=>config()[k]===c[k])});
 return mutate(s=>resolveSelfTest(s,t.id,out.status,out.detail))}
