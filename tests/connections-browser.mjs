// Browser smoke uses no real accounts or provider API calls.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=mkdtempSync(join(tmpdir(),'rf-connections-ui-')),port=4339;
const env={...process.env,FLOW_DATA_DIR:dir,HOSTNAME:'127.0.0.1',PORT:String(port)};for(const key of Object.keys(env))if(/^FLOW_(MICROSOFT|GOOGLE|GHL|CALENDLY)_CLIENT_/.test(key))delete env[key];
const child=spawn(process.execPath,['.next/standalone/server.js'],{env,stdio:['ignore','pipe','pipe']});
let output='';child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);
let browser;
try{for(let i=0;i<80&&!output.includes('Ready');i++)await new Promise(r=>setTimeout(r,100));assert.match(output,/Ready/);
 const path=process.env.CHROMIUM_PATH;browser=await chromium.launch({headless:true,...(path?{executablePath:path}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+port+'/?connections=1');await page.getByRole('heading',{name:'Microsoft Outlook',exact:true}).waitFor();await page.getByRole('heading',{name:'Google Gmail',exact:true}).waitFor();await page.getByText('Not connected',{exact:true}).first().waitFor();assert.equal(await page.getByText('Not connected',{exact:true}).count(),5);assert.equal(await page.getByRole('button',{name:'Connect',exact:true}).count(),5);assert.equal(await page.getByRole('button',{name:'Connect',exact:true}).first().isDisabled(),true);assert.equal(await page.getByRole('button',{name:'Connect',exact:true}).last().isEnabled(),true);
 await page.getByRole('button',{name:'Connect',exact:true}).last().click();await page.getByLabel('Server URL').fill('https://n8n.example.test');await page.getByLabel('API key').fill('local-ui-fixture');assert.equal(await page.getByRole('button',{name:'Connect & verify'}).isEnabled(),true);await page.getByRole('button',{name:'Close',exact:true}).click();if(process.env.FLOW_TEST_SCREENSHOT)await page.screenshot({path:process.env.FLOW_TEST_SCREENSHOT,fullPage:true});
 await page.getByRole('button',{name:'Data, backups & reporting →'}).click();await page.getByRole('heading',{name:'System intelligence'}).waitFor();assert.deepEqual(errors,[]);console.log('Browser smoke passed: Connections, unconfigured status, n8n setup form, Intelligence navigation. No outgoing provider calls.');
}catch(e){console.error(output);throw e}finally{await browser?.close();child.kill('SIGTERM');await new Promise(r=>child.once('exit',r))}
