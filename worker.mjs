// Separate local worker. Live messages require explicit approval plus arming.
import {requiredSync} from './lib/native.mjs';
import {dailyBackup} from './lib/backup.mjs';
import {read,mutate,transact} from './lib/store.mjs';
import {dispatchOne} from './lib/live-ops.mjs';
import {sync,status} from './lib/provider-ops.mjs';
let running=false;const interval={ghl:300000,outlook:120000,gmail:120000,calendly:300000,n8n:300000};
async function cycle(){if(running)return;running=true;try{
 mutate(s=>{s.workerHeartbeat=new Date().toISOString()});
 let s=read();try{dailyBackup(s)}catch(e){console.error("Daily backup failed:",e.message)}
 if(s.backgroundSync){for(const p of status()){if(!p.configured||!interval[p.id])continue;s=read();if(!s.backgroundSync)break;if(['ghl','calendly'].includes(p.id)&&!requiredSync(s).includes(p.id))continue;const previous=s.providerSync?.[p.id]?.time;const attempted=s.workerAttempts?.[p.id];const last=Math.max(previous?Date.parse(previous):0,attempted?Date.parse(attempted):0);if(Date.now()-last<interval[p.id])continue;mutate(x=>{x.workerAttempts??={};x.workerAttempts[p.id]=new Date().toISOString()});try{await sync(p.id);mutate(x=>{if(x.workerErrors)delete x.workerErrors[p.id]})}catch(e){mutate(x=>{x.providerSync??={};x.providerSync[p.id]={time:new Date().toISOString(),complete:false};x.workerErrors??={};x.workerErrors[p.id]={time:new Date().toISOString(),error:String(e.message).slice(0,240)}})}}}
 s=read();if(s.liveArmed&&!s.paused)await dispatchOne();
 if(!s.paused&&s.jobs.some(j=>j.status==='Queued'&&Date.parse(j.due)<=Date.now()))transact({type:'run'});
 }catch(e){console.error('Worker operation failed:',e.message)}finally{running=false}}
await cycle();setInterval(cycle,30000);
