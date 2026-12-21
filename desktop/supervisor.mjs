import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {fileURLToPath} from 'node:url';
import {existsSync, mkdirSync,openSync,writeFileSync,readFileSync,unlinkSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {mutate} from './lib/store.mjs';
const dir=dirname(fileURLToPath(import.meta.url));
const data=process.env.FLOW_DATA_DIR,token=process.env.FLOW_DESKTOP_TOKEN;
if(!data||!token||token.length<32)throw Error('App data path and desktop session token required');
mkdirSync(data,{recursive:true,mode:0o700});
const lock=join(data,'desktop.lock');
let fd;
for(let i=0;i<2;i++){try{fd=openSync(lock,'wx',0o600);writeFileSync(fd,String(process.pid));break}catch(e){if(e.code!=='EEXIST')throw e;const old=Number(readFileSync(lock,'utf8'));let alive=true;try{if(!old)throw Error('Invalid PID');process.kill(old,0)}catch(err){alive=err.code==='EPERM'}if(alive)throw Error('Recruiting Flow is already running. Quit the existing instance first.');unlinkSync(lock)}}
if(fd===undefined)throw Error('Could not lock desktop data');
let server,worker,stopping=false,watchdog;
function disarm(){mutate(s=>{s.paused=true;s.liveArmed=false;s.backgroundSync=false;for(const t of s.outlookTests||[])if(t.status==='Sending'){t.status='Uncertain';t.detail='Desktop closed during test; inspect Sent Items'}for(const j of s.liveJobs||[])if(j.status==='Sending'){j.status='Uncertain';j.detail='Desktop process exited during send; reconcile manually'}})}
function stop(code=0){if(stopping)return;stopping=true;clearInterval(watchdog);try{disarm()}catch(e){console.error('Could not record pause:',e.message)}
 for(const p of [worker,server])if(p&&!p.killed)p.kill('SIGTERM');
 setTimeout(()=>{for(const p of [worker,server])if(p&&p.exitCode===null)p.kill('SIGKILL');try{unlinkSync(lock)}catch{}process.exit(code)},1000)}
process.on('SIGTERM',()=>stop());process.on('SIGINT',()=>stop());process.on('uncaughtException',e=>{console.error(e.message);stop(1)});process.on('unhandledRejection',e=>{console.error(e?.message||e);stop(1)});
const parent=Number(process.env.FLOW_DESKTOP_PARENT||0);if(parent)watchdog=setInterval(()=>{try{process.kill(parent,0)}catch{stop()}},2000);
disarm();
const port=await new Promise((res,rej)=>{const s=createServer();s.once('error',rej);s.listen(Number(process.env.FLOW_DESKTOP_PORT||0),'127.0.0.1',()=>{const p=s.address().port;s.close(()=>res(p))})});
const origin='http://127.0.0.1:'+port;
const env={...process.env,HOSTNAME:'127.0.0.1',PORT:String(port),NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1'};
server=spawn(process.execPath,[join(dir,'server.js')],{cwd:dir,env,stdio:['ignore','inherit','inherit']});
server.on('error',e=>{console.error(e.message);stop(1)});server.on('exit',()=>{if(!stopping){console.error('Web server stopped');stop(1)}});
let ready=false;
for(let i=0;i<150&&!stopping;i++){try{const r=await fetch(origin+'/',{headers:{'x-flow-desktop-token':token},signal:AbortSignal.timeout(500)});if(r.ok&&r.headers.get('set-cookie')?.includes('flow_desktop_session')){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,200))}
if(!ready){console.error('Desktop server failed security/readiness check');stop(1)}else{
 worker=spawn(process.execPath,[join(dir,'worker.mjs')],{cwd:dir,env,stdio:['ignore','inherit','inherit']});
 worker.on('error',e=>{console.error(e.message);stop(1)});worker.on('exit',()=>{if(!stopping){console.error('Automation worker stopped');stop(1)}});
 console.log('FLOW_READY '+origin);
}
