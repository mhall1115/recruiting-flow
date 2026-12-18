import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
const engine=resolve(process.argv[2]),node=process.argv[3]||process.execPath;
const data=mkdtempSync(resolve(process.argv[4])+'/run-');
const token=randomUUID()+randomUUID();
async function start(){
 const p=spawn(node,[engine+'/supervisor.mjs'],{cwd:engine,env:{...process.env,FLOW_DATA_DIR:data,FLOW_DESKTOP_TOKEN:token},stdio:['ignore','pipe','pipe']});
 const origin=await new Promise((resolve,reject)=>{let chunks='';const timer=setTimeout(()=>{p.kill();reject(Error('Startup timeout: '+chunks))},30000);p.stdout.on('data',d=>{chunks+=d;const m=chunks.match(/FLOW_READY (http:\/\/127\.0\.0\.1:\d+)/);if(m){clearTimeout(timer);resolve(m[1])}});p.stderr.on('data',d=>{chunks+=d});p.once('exit',code=>{clearTimeout(timer);reject(Error('Startup exited '+code+': '+chunks))})});
 return {p,origin}
}
let run;
try{
 run=await start();let {origin}=run;
 assert.equal((await fetch(origin+'/api/state')).status,401);
 assert.equal((await fetch(origin+'/api/providers')).status,401);
 assert.equal((await fetch(origin+'/desktop-login')).status,200);
 const formLogin=code=>fetch(origin+'/desktop-login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code}),redirect:'manual'});
 assert.equal((await formLogin('wrong')).status,401);const login=await formLogin(token);assert.equal(login.status,303);assert.ok(login.headers.get('set-cookie').includes('HttpOnly'));
 const boot=await fetch(origin+'/',{headers:{'x-flow-desktop-token':token}});assert.equal(boot.status,200);
 const cookie=boot.headers.get('set-cookie').split(';')[0];
 const get=async()=>await (await fetch(origin+'/api/state',{headers:{cookie}})).json();
 const initial=await get();assert.equal(initial.paused,true);assert.equal(!!initial.liveArmed,false);assert.equal(initial.candidates.length,0);
 assert.equal((await fetch(origin+'/api/workspace?format=backup')).status,401);
 const action=(body,originHeader=origin)=>fetch(origin+'/api/action',{method:'POST',headers:{cookie,Origin:originHeader,'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await action({type:'pause',value:false},'https://external.test')).status,403);
 const imported=await action({type:'import',csv:'name,email,company,state\nDesktop Fixture,fixture@example.invalid,Demo,TX'});assert.equal(imported.status,200,await imported.text());
 const work=body=>fetch(origin+'/api/workspace',{method:'POST',headers:{cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await work({type:'loadDemo'})).status,200);
 assert.equal((await work({type:'clearDemo',confirmation:'REMOVE DEMO DATA'})).status,200);
 const form=new FormData();form.set('text','Jane Doe\nNMLS #12345\njane@fixture.test');const parsed=await fetch(origin+'/api/resume',{method:'POST',headers:{cookie,Origin:origin},body:form});assert.equal(parsed.status,200);assert.equal((await parsed.json()).nmls,'12345');
 const backup=await fetch(origin+'/api/workspace?format=backup',{headers:{cookie}});assert.equal(backup.status,200);assert.equal((await backup.json()).workspace.candidates.length,1);
 const native=body=>fetch(origin+'/api/native',{method:'POST',headers:{cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await fetch(origin+'/api/native',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,401);
 let nr=await native({type:'post',title:'Fixture originator'});assert.equal(nr.status,200);const job=(await nr.json()).result.id;
 assert.equal((await native({type:'rule',postId:job,task:'Review applicant'})).status,200);
 nr=await native({type:'applicants',postId:job,csv:'name,email,nmls\nJane Fixture,jane@fixture.test,12345',confirmation:'AUTHORIZED APPLICANT DATA'});assert.equal(nr.status,200);assert.equal((await nr.json()).result.added,1);
 assert.equal((await native({type:'template',id:'applicant'})).status,200);
 const outreach=body=>fetch(origin+'/api/outreach',{method:'POST',headers:{cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 let s=await get();const c=s.candidates.find(c=>c.name==='Jane Fixture');assert.equal((await outreach({action:'review',ids:[c.id],kind:'Applicant',basis:'Authorized applicant intake fixture',confirmation:'REVIEW 1 RECIPIENTS'})).status,200);
 assert.equal((await outreach({action:'selfTest',confirmation:'SEND TEST TO nobody@fixture.test'})).status,400);
 const arm=await fetch(origin+'/api/operations',{method:'POST',headers:{cookie,Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({action:'arm',value:true,confirmation:'ENABLE LIVE OUTREACH'})});assert.equal(arm.status,400);
 const report=await fetch(origin+'/api/outreach',{headers:{cookie}});assert.equal(report.status,200);assert.equal((await report.json()).readiness.configured,false);
 const csv=await fetch(origin+'/api/outreach?format=csv',{headers:{cookie}});assert.equal(csv.status,200);assert.match(await csv.text(),/sent_copy/);
 s=await get();assert.equal(s.native.applications.length,1);assert.equal(s.native.tasks.length,1);assert.equal(s.campaigns.at(-1).steps.length,8);assert.ok(s.candidates.some(c=>c.name==='Desktop Fixture'));assert.ok(existsSync(data+'/flow.sqlite'));
 for(let i=0;i<20&&!s.workerHeartbeat;i++){await new Promise(r=>setTimeout(r,100));s=await get()}assert.ok(s.workerHeartbeat);
 run.p.kill();await once(run.p,'exit');run=await start();origin=run.origin;
 let b=await fetch(origin+'/',{headers:{'x-flow-desktop-token':token}});assert.equal(b.status,200);
 const nextCookie=b.headers.get('set-cookie').split(';')[0];
 s=await (await fetch(origin+'/api/state',{headers:{cookie:nextCookie}})).json();
 assert.ok(s.candidates.some(c=>c.name==='Desktop Fixture'));assert.equal(s.native.applications.length,1);assert.equal(s.native.tasks.length,1);assert.equal(s.paused,true);
 assert.equal(!!s.liveArmed,false);assert.equal(!!s.backgroundSync,false);
 console.log('PASS: packaged server, session authentication, cross-origin rejection, startup, worker, CSV persistence across restart, safe defaults, browser sign-in, review and unconfigured live-send guard');
}finally{if(run?.p.exitCode===null){run.p.kill();await once(run.p,'exit')}}
