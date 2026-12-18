import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
const engine=resolve(process.argv[2]),runtime=process.argv[3]||process.execPath;
const token='browser-test-'+ 'x'.repeat(48),data=mkdtempSync(join(tmpdir(),'flow-native-browser-'));
const worker=spawn(runtime,[engine+'/supervisor.mjs'],{cwd:engine,env:{...process.env,FLOW_DATA_DIR:data,FLOW_DESKTOP_TOKEN:token},stdio:['ignore','pipe','pipe']});
let browser;
try{
 const origin=await new Promise((resolve,reject)=>{let log='';const timer=setTimeout(()=>reject(Error(log)),30000);worker.stdout.on('data',d=>{log+=d;const m=log.match(/FLOW_READY (http:\/\/127\.0\.0\.1:\d+)/);if(m){clearTimeout(timer);resolve(m[1])}});worker.stderr.on('data',d=>log+=d);worker.once('exit',()=>{clearTimeout(timer);reject(Error(log))})});
 browser=await chromium.launch({headless:true});const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.setExtraHTTPHeaders({'x-flow-desktop-token':token});await p.goto(origin);await p.getByRole('navigation').getByRole('button',{name:'Operate'}).click();
 await p.getByLabel('Job title').fill('Test Loan Officer');await p.getByRole('button',{name:'Add tracked job'}).click();await p.getByText('Test Loan Officer · Open').waitFor();
 await p.getByRole('button',{name:'Automations',exact:true}).click();await p.getByRole('button',{name:'Save local rule'}).click();await p.getByRole('button',{name:'Disable',exact:true}).waitFor();
 await p.getByRole('button',{name:'Jobs',exact:true}).click();await p.getByLabel('I am authorized to process these applicants').check();
 await p.getByPlaceholder('name,email,nmls,company,state').fill('name,email,nmls,company,state\nJane Fixture,jane@fixture.test,1234,Fixture,TX');
 await p.getByRole('button',{name:'Import applicant CSV'}).click();await p.getByText('Jane Fixture',{exact:true}).waitFor();
 await p.getByRole('button',{name:'Automations',exact:true}).click();await p.getByText('Jane Fixture · Open').waitFor();await p.getByRole('button',{name:'Mark done'}).click();await p.getByText('Jane Fixture · Done').waitFor();
 await p.getByRole('button',{name:'Drips',exact:true}).click();assert.equal(await p.getByRole('button',{name:'Create editable draft'}).count(),12);await p.getByRole('button',{name:'Create editable draft'}).first().click();await p.getByRole('button',{name:'Save draft'}).waitFor();assert.equal(await p.getByRole('button',{name:'Move up'}).count(),8);
 await p.getByRole('navigation').getByRole('button',{name:'Convert'}).click();await p.getByText('Interview simulator').waitFor();
 await p.getByRole('navigation').getByRole('button',{name:'Operate'}).click();await p.getByRole('button',{name:'CRM & calendar'}).click();await p.getByText('Active: local / local').waitFor();
 const s=await p.evaluate(()=>fetch('/api/state').then(r=>r.json()));assert.equal(s.liveArmed,false);assert.equal(s.native.applications.length,1);assert.equal(s.campaigns.length,1);assert.deepEqual(errors,[]);
 console.log('PASS: orbital navigation, job setup, applicant CSV, triggered task, drip install/edit, pipeline and native CRM mode');
}finally{await browser?.close();worker.kill()}
