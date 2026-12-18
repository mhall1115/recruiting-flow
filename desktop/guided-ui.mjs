import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {mkdtempSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {once} from 'node:events';
const app=resolve(process.argv[2]),engine=app+'/Contents/Resources/engine',node=app+'/Contents/Resources/runtime/node',data=mkdtempSync(resolve(process.argv[3])+'/ui-'),token=randomUUID()+randomUUID();
const child=spawn(node,[engine+'/supervisor.mjs'],{cwd:engine,env:{...process.env,FLOW_DATA_DIR:data,FLOW_DESKTOP_TOKEN:token},stdio:['ignore','pipe','pipe']});let browser;
try{
 const origin=await new Promise((ok,fail)=>{let s='';const t=setTimeout(()=>fail(Error('startup timeout')),30000);child.stdout.on('data',d=>{s+=d;const m=s.match(/FLOW_READY (http:\/\/127\.0\.0\.1:\d+)/);if(m){clearTimeout(t);ok(m[1])}})});
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/desktop-login');await page.locator('input').fill(token);await page.getByRole('button',{name:'Open workspace'}).click();await page.getByRole('button',{name:'Start a campaign'}).waitFor();
 await page.screenshot({path:resolve(process.argv[3],'home.png')});
 await page.getByRole('button',{name:'Connections',exact:true}).click();await page.getByRole('button',{name:'Connect',exact:true}).first().click();await page.getByRole('link',{name:'Download Outlook relay workflow'}).waitFor();assert.equal((await page.request.get(origin+'/api/relay')).status(),200);
 // Fixture-only configure; never test, sync, arm or send.
 const post=async(path,data)=>{const r=await page.request.post(origin+path,{headers:{Origin:origin},data});assert.equal(r.status(),200,await r.text());return r.json()};
 await post('/api/providers',{action:'configure',values:{GRAPH_EXPECTED_MAILBOX:'recruiter@fixture.test',OUTREACH_FOOTER:'Fixture sender. Reply to opt out.',OUTLOOK_TRANSPORT:'n8n'}});
 await page.getByRole('button',{name:'People',exact:true}).click();await page.getByRole('button',{name:'Import CSV'}).click();await page.getByLabel('Who is in this file?').selectOption('Applicant');await page.getByPlaceholder('name,email,nmls,company,state').fill('name,email,nmls,company,state\nJane Fixture,jane@fixture.test,12345,Fixture Lending,TX');await page.getByRole('button',{name:'Confirm local import'}).click();await page.locator('tbody').getByText('Jane Fixture',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Campaigns',exact:true}).click();await page.getByRole('button',{name:/Applicant → interview/}).click();await page.getByRole('heading',{name:'Make it yours'}).waitFor();assert.equal(await page.locator('.email-step').count(),8);await page.screenshot({path:resolve(process.argv[3],'campaign.png')});await page.getByRole('button',{name:'Choose recipients'}).click();await page.getByRole('checkbox',{name:/Jane Fixture/}).check();await page.getByPlaceholder('Applied to my job posting on…').fill('Authorized applicant fixture from job posting.');await page.getByText('I reviewed the selected contacts and their outreach basis.').click();await page.getByRole('button',{name:'Preview 1 recipients'}).click();await page.getByRole('heading',{name:'Review before sending'}).waitFor();await page.getByText('I approve these exact messages and recipients.').click();await page.getByRole('button',{name:'Approve queue (does not send)'}).click();await page.getByText('Approved. Live sending must be enabled separately below.').waitFor();
 const s=await (await page.request.get(origin+'/api/state')).json();assert.equal(s.liveArmed,false);assert.equal(s.liveJobs.length,8);assert.equal(s.liveJobs.every(j=>j.status==='Queued'),true);assert.deepEqual(errors,[]);console.log('PASS: guided home, connections, relay download, applicant import, editable 8-step campaign, recipient review, frozen preview, approval without dispatch.');
}finally{await browser?.close();child.kill();if(child.exitCode===null)await once(child,'exit')}
