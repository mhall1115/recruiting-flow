// Optional hosted deployment: one authenticated, isolated existing app/worker per recruiter.
// Listen only on loopback behind an operator-managed TLS reverse proxy.
import http from 'node:http';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {readAccounts,verifyPassword,sessionToken,sessionUser} from './accounts.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const origin=new URL(process.env.FLOW_OAUTH_ORIGIN||'');
if(origin.protocol!=='https:'||origin.pathname!=='/'||origin.username||origin.password||origin.search||origin.hash)throw Error('Hosted mode requires a fixed HTTPS FLOW_OAUTH_ORIGIN');
if(!process.env.FLOW_DATA_ROOT||!process.env.FLOW_ACCOUNTS_FILE||!process.env.FLOW_SESSION_KEY)throw Error('Configure hosted data, accounts and session key');
if(!existsSync(resolve(root,'.next/standalone/server.js')))throw Error('Build Recruiting Flow first: npm run build');
const users=readAccounts();if(!users.some(u=>u.role==='admin'))throw Error('Provision an administrator first');
const instances=new Map(),attempts=new Map(),sessionsRevoked=new Map();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function dataDir(u){if(process.env.FLOW_LEGACY_OWNER_ID===u.id&&process.env.FLOW_LEGACY_DATA_DIR)return resolve(process.env.FLOW_LEGACY_DATA_DIR);return resolve(process.env.FLOW_DATA_ROOT,u.id)}
const freePort=()=>new Promise((resolve,reject)=>{const s=createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function child(file,args,env){return spawn(process.execPath,[file,...args],{cwd:root,env,stdio:['ignore','ignore','inherit']})}
async function start(u){const dir=dataDir(u);mkdirSync(dir,{recursive:true,mode:0o700});const port=await freePort(),token=randomBytes(32).toString('hex');const env={...process.env,FLOW_DATA_DIR:dir,FLOW_HOSTED_MODE:'yes',FLOW_RECRUITER_ID:u.id,FLOW_DESKTOP_TOKEN:token,HOSTNAME:'127.0.0.1',PORT:String(port),NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1'};
 delete env.FLOW_SESSION_KEY;delete env.FLOW_ACCOUNTS_FILE;delete env.FLOW_DATA_ROOT;
 const disarm=child(resolve(root,'hosting/disarm.mjs'),[],env);await new Promise((ok,no)=>{disarm.on('error',no);disarm.on('exit',c=>c===0?ok():no(Error('Could not safely initialize recruiter workspace')))});
 const server=child(resolve(root,'.next/standalone/server.js'),[],env),base='http://127.0.0.1:'+port;let worker,dead=false;
 function stop(){dead=true;server.kill();worker?.kill();instances.delete(u.id)}
 server.on('error',stop);server.on('exit',stop);
 try{for(let i=0;i<100&&!dead;i++){try{const r=await fetch(base+'/',{headers:{'x-flow-desktop-token':token},signal:AbortSignal.timeout(500)});if(r.ok&&r.headers.get('set-cookie')?.includes('flow_desktop_session')){worker=child(resolve(root,'worker.mjs'),[],env);worker.on('error',stop);worker.on('exit',()=>{if(!dead)stop()});return {port,base,token,stop}}}catch{}await wait(200)}throw Error('Recruiter workspace did not start')}catch(e){stop();throw e}}
function instance(u){if(!instances.has(u.id)){const p=start(u);instances.set(u.id,p);p.catch(()=>instances.delete(u.id))}return instances.get(u.id)}
function respond(res,status,body,type='text/html; charset=utf-8',headers={}){res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",...headers});res.end(body)}
const page=(title,body)=>'<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>body{background:#10151e;color:#e6e8eb;font:16px system-ui;margin:5vw}main{max-width:1000px;margin:auto}h1{color:#d8b775}label{display:block;margin:18px 0}input,button{padding:12px;color:inherit;background:#1b2432;border:1px solid #46566b;border-radius:6px}button,a{color:#d8b775}table{width:100%;border-collapse:collapse}td,th{text-align:left;border-bottom:1px solid #313a48;padding:12px;vertical-align:top}small{color:#aeb8c7}</style><main>'+body+'</main></html>';
const login=(error='')=>page('Recruiting Flow sign in','<h1>Recruiting Flow</h1><h2>Sign in</h2><form method="post" action="/login"><label>Email<br><input name="email" type="email" autocomplete="username" required></label><label>Password<br><input type="password" name="password" autocomplete="current-password" required></label><button>Sign in</button></form>'+(error?'<p>'+esc(error)+'</p>':''));
function getCookie(req){return (req.headers.cookie||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('__Host-flow_session='))?.split('=')[1]||''}
function cookie(token,maxAge=28800){return '__Host-flow_session='+token+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+maxAge}
async function input(req){let size=0,chunks=[];for await(const c of req){size+=c.length;if(size>8192)throw Error('Request too large');chunks.push(c)}return new URLSearchParams(Buffer.concat(chunks).toString())}
async function adminHealth(){const rows=[];for(const u of readAccounts()){let data;if(instances.has(u.id)){try{const i=await instances.get(u.id),r=await fetch(i.base+'/api/providers',{headers:{cookie:'flow_desktop_session='+i.token},signal:AbortSignal.timeout(3000)});if(r.ok)data=await r.json()}catch{}}rows.push('<tr><td>'+esc(u.email)+'<br><small>'+esc(u.role)+'</small></td><td>'+(data?data.providers.map(p=>esc(p.id)+' · '+esc(p.connected?'Verified':p.status)+'<br><small>'+esc(p.lastSync?.time||'Never synced')+'</small>').join('<br>'):'Offline / not started')+'</td></tr>')}return page('Integration health','<h1>Recruiter integration health</h1><p><a href="/">Return to workspace</a></p><p>Read-only status and last sync; private credentials and message content are not displayed.</p><table><thead><tr><th>Recruiter</th><th>Integration status and last sync</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>')}
function forward(req,res,i){const headers={...req.headers,host:'127.0.0.1:'+i.port,cookie:'flow_desktop_session='+i.token};for(const k of ['x-flow-desktop-token','authorization','forwarded','x-forwarded-for','x-forwarded-host','x-forwarded-proto','referer','connection','upgrade','proxy-authorization'])delete headers[k];for(const k of Object.keys(headers))if(/^(x-middleware-|x-nextjs-|x-invoke-|x-now-)/i.test(k))delete headers[k];if(headers.origin)headers.origin=i.base;const p=http.request({hostname:'127.0.0.1',port:i.port,path:req.url,method:req.method,headers},r=>{const h={...r.headers};delete h['set-cookie'];if(h.location&&h.location.startsWith(i.base))h.location=h.location.slice(i.base.length)||'/';h['cache-control']='no-store';res.writeHead(r.statusCode,h);r.pipe(res)});p.on('error',()=>{if(!res.headersSent)respond(res,502,'Workspace unavailable');else res.end()});req.pipe(p)}
const server=http.createServer(async(req,res)=>{try{if(req.headers.host!==origin.host)return respond(res,403,'Unexpected host');if(!req.url?.startsWith('/')||req.url.startsWith('//'))return respond(res,400,'Invalid request path');const path=new URL(req.url,origin).pathname;const method=req.method||'GET';if(!['GET','HEAD','POST'].includes(method))return respond(res,405,'Method not allowed');if(method==='POST'&&req.headers.origin!==origin.origin)return respond(res,403,'Origin rejected');const token=getCookie(req),u=sessionUser(token);const user=u&&!sessionsRevoked.has(token)?u:null;
 if(path==='/login'){if(method==='GET')return respond(res,200,login());const key=req.socket.remoteAddress||'local',now=Date.now();for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);const a=attempts.get(key)||{count:0,until:now+60000};if(a.count>=10)return respond(res,429,login('Too many attempts. Try again in one minute.'));a.count++;attempts.set(key,a);const form=await input(req),account=verifyPassword(form.get('email'),form.get('password'));if(!account)return respond(res,401,login('Invalid credentials.'));return respond(res,303,'','text/plain',{Location:'/','Set-Cookie':cookie(sessionToken(account))})}
 if(!user)return respond(res,303,'','text/plain',{Location:'/login'});
 if(path==='/logout'&&method==='POST'){sessionsRevoked.set(token,Date.now()+8*3600000);return respond(res,303,'','text/plain',{Location:'/login','Set-Cookie':cookie('',0)})}
 if(path==='/api/hosted-session')return respond(res,200,JSON.stringify({email:user.email,role:user.role}),'application/json');
 if(path==='/admin/integrations')return user.role==='admin'&&method==='GET'?respond(res,200,await adminHealth()):respond(res,403,'Administrator access required');
 if(path==='/desktop-login')return respond(res,404,'Not available in hosted mode');
 // The backend never sees a user-supplied recruiter identifier or credential.
 forward(req,res,await instance(user));
 }catch(e){console.error('Hosted request failed:',String(e.message).slice(0,120));if(!res.headersSent)respond(res,500,'Recruiting Flow is unavailable; contact your administrator.');else res.end()}});
setInterval(()=>{for(const [t,exp] of sessionsRevoked)if(exp<Date.now())sessionsRevoked.delete(t)},60000).unref();
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{server.close();for(const p of instances.values())p.then(i=>i.stop()).catch(()=>{});setTimeout(()=>process.exit(0),500).unref()});
server.listen(Number(process.env.FLOW_GATEWAY_PORT||4318),'127.0.0.1',()=>console.log('Recruiting Flow hosted gateway ready on loopback.'));
