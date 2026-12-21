import {uid,parseCSV} from './domain.mjs';
import {audit,isDemo} from './workspace.mjs';
const clean=(v,n=500)=>String(v??'').trim().slice(0,n);
const now=()=>new Date().toISOString();
const norm=v=>clean(v).toLowerCase();
import {catalog} from './campaign-library.mjs';
export {catalog};
export function defaults(s){s.native??={};const n=s.native;for(const k of ['posts','applications','notices','rules','tasks','research','creditLedger','crmExports'])n[k]??=[];n.policy??={crm:'ghl',calendar:'calendly'};n.budget??={cycle:'',included:0,remaining:0};return n}
export function requiredSync(s){const p=s.native?.policy;return [s.mailProvider==='gmail'?'gmail':'outlook',...(p?.calendar==='local'?[]:['calendly']),...(p?.crm==='local'||p?.crm==='export'?[]:['ghl'])]}
function post(n,id){const p=n.posts.find(p=>p.id===id);if(!p)throw Error('Choose a job posting');return p}
function fire(n,c,p,app){for(const r of n.rules.filter(r=>r.enabled&&(!r.postId||r.postId===p.id)&&(!r.nmlsRequired||/^\d+$/.test(c.nmls||'')))){if(!n.tasks.some(t=>t.ruleId===r.id&&t.applicationId===app.id))n.tasks.push({id:uid(),ruleId:r.id,applicationId:app.id,candidateId:c.id,task:r.task,status:'Open',createdAt:now()})}}
function ingest(s,n,p,row,source){
 const name=clean(row.name),email=norm(row.email),nmls=clean(row.nmls,30);
 if(!name||(!email&&!nmls)||email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||nmls&&!/^\d+$/.test(nmls))return 'invalid';
 const hits=s.candidates.filter(c=>!isDemo(c)&&((email&&norm(c.email)===email)||(nmls&&c.nmls===nmls)));
 if(hits.length>1||hits.some(c=>c.archived||(email&&c.email&&norm(c.email)!==email)||(nmls&&c.nmls&&c.nmls!==nmls)))return 'conflict';
 let c=hits[0];if(c&&n.applications.some(a=>a.postId===p.id&&a.candidateId===c.id))return 'duplicate';
 if(!c){c={id:uid(),name,email,nmls,company:clean(row.company),state:clean(row.state),phone:clean(row.phone),source,stage:'Applied',volume:0,suppressed:false,outreachBasis:'',createdAt:now()};s.candidates.push(c)}
 const app={id:uid(),postId:p.id,candidateId:c.id,source,createdAt:now(),review:'Pending',screening:{}};n.applications.push(app);fire(n,c,p,app);return 'added';
}
export function nativeAction(s,a){const n=defaults(s);let result={};switch(a.type){
 case 'policy':{if(!['local','ghl','export'].includes(a.crm)||!['local','calendly'].includes(a.calendar)||a.confirmation!=='CHANGE INTEGRATION POLICY')throw Error('Confirm policy change');if((s.liveJobs||[]).some(j=>j.status==='Sending')||(s.crmPlans||[]).some(j=>j.status==='Applying'))throw Error('In-flight operation');s.liveArmed=false;s.paused=true;s.backgroundSync=false;for(const p of [...(s.livePlans||[]),...(s.crmPlans||[])])if(['Approved','Pending approval'].includes(p.status))p.status='Canceled';for(const j of s.liveJobs||[])if(j.status==='Queued')j.status='Canceled';s.providerSync={};n.policy={crm:a.crm,calendar:a.calendar};break}
 case 'template':{const t=catalog.find(x=>x.id===a.id);if(!t)throw Error('Template not found');const id=uid();s.campaigns.push({id,name:t.name,audience:t.audience,status:'Draft',candidateIds:[],steps:structuredClone(t.steps)});result={id};break}
 case 'post':{const title=clean(a.title);if(!title)throw Error('Job title required');const spend=Number(a.spend||0);if(!Number.isFinite(spend)||spend<0)throw Error('Invalid job spend');const url=clean(a.url,1000);if(url){const u=new URL(url);if(u.protocol!=='https:')throw Error('HTTPS job URL required')}const p={id:uid(),title,url,externalId:clean(a.externalId),source:'LinkedIn Jobs / authorized intake',spend,createdAt:now(),status:'Open'};n.posts.push(p);result={id:p.id};break}
 case 'postUpdate':{const p=post(n,a.postId);const spend=Number(a.spend);if(!Number.isFinite(spend)||spend<0||!['Open','Closed'].includes(a.status))throw Error('Invalid job status or spend');p.spend=spend;p.status=a.status;break}
 case 'applicants':{const p=post(n,a.postId);if(a.confirmation!=='AUTHORIZED APPLICANT DATA')throw Error('Confirm authorized applicant data');if(typeof a.csv!=='string'||a.csv.length>2000000)throw Error('CSV too large');const rows=parseCSV(a.csv);if(!rows.length||rows.length>2000)throw Error('Choose 1–2000 rows');result={added:0,duplicate:0,conflict:0,invalid:0};for(const r of rows)result[ingest(s,n,p,r,'LinkedIn Jobs – authorized applicant import')]++;break}
 case 'applicant':{const p=post(n,a.postId);if(a.confirmation!=='AUTHORIZED APPLICANT DATA')throw Error('Confirm authorized applicant data');result={status:ingest(s,n,p,a.fields||{},'LinkedIn Jobs – reviewed applicant')};break}
 case 'screen':{const app=n.applications.find(x=>x.id===a.id);if(!app||!['Pending','Reviewed','Interview recommended','Not proceeding'].includes(a.review))throw Error('Invalid review');app.review=a.review;app.screening=Object.fromEntries(['licensed','selfGenerated','commissionOnly','remote','experience'].map(k=>[k,['Yes','No','Unknown'].includes(a.screening?.[k])?a.screening[k]:'Unknown']));app.notes=clean(a.notes,2000);break}
 case 'booking':{const c=s.candidates.find(c=>c.id===a.candidateId&&!isDemo(c)&&!c.archived);if(!c||!Number.isFinite(Date.parse(a.date)))throw Error('Select a real candidate and date');if((s.liveJobs||[]).some(j=>j.candidateId===c.id&&j.status==='Sending'))throw Error('Wait for in-flight dispatch');c.stage='Scheduled';for(const j of [...s.jobs,...(s.liveJobs||[])])if(j.candidateId===c.id&&j.status==='Queued')j.status='Canceled';s.interviews.push({id:uid(),candidateId:c.id,date:new Date(a.date).toISOString(),status:'Scheduled',source:'Manually confirmed'});break}
 case 'notice':{const p=post(n,a.postId);const subject=clean(a.subject);if(!subject)throw Error('Subject required');n.notices.push({id:uid(),postId:p.id,subject,notes:clean(a.notes,2000),createdAt:now(),status:'Needs applicant review'});break}
 case 'noticeAssign':{const notice=n.notices.find(x=>x.id===a.id);if(!notice)throw Error('Notification missing');post(n,a.postId);notice.postId=a.postId;break}
 case 'rule':{if(!clean(a.task))throw Error('Task required');if(a.postId)post(n,a.postId);n.rules.push({id:uid(),event:'Applicant added',postId:a.postId||'',nmlsRequired:a.nmlsRequired===true,task:clean(a.task),enabled:true});break}
 case 'ruleToggle':{const r=n.rules.find(r=>r.id===a.id);if(!r)throw Error('Rule not found');r.enabled=!r.enabled;break}
 case 'task':{const t=n.tasks.find(t=>t.id===a.id);if(!t)throw Error('Task not found');t.status=t.status==='Open'?'Done':'Open';break}
 case 'research':{if(a.confirmation!=='AUTHORIZED AGGREGATE DATA')throw Error('Confirm authorization');const company=clean(a.company),state=clean(a.state,2).toUpperCase(),period=clean(a.period,40),volume=Number(a.volume),count=Number(a.count);if(!company||!period||!/^[A-Z]{2}$/.test(state)||!Number.isFinite(volume)||volume<0||!Number.isInteger(count)||count<5)throw Error('Company, state, period, nonnegative volume and aggregate count of at least 5 required');n.research.push({id:uid(),company,state,period,volume,count,source:'Authorized Model Match aggregate (manual)',createdAt:now()});break}
 case 'budget':{const included=Number(a.included),remaining=Number(a.remaining);if(!clean(a.cycle)||!Number.isInteger(included)||!Number.isInteger(remaining)||remaining<0||included<remaining)throw Error('Invalid credit allowance');n.budget={cycle:clean(a.cycle,40),included,remaining};n.creditLedger.push({...n.budget,recordedAt:now(),type:'Manual balance observation'});break}
 default:throw Error('Unknown native action')
 }audit(s,'Local operation: '+a.type+'; no outbound request');return result}

// Treat matching sender/subject only as a review hint, never verified identity.
export function captureApplicantNotice(s,m){
 const sender=norm(m.from?.emailAddress?.address),subject=clean(m.subject),externalId=clean(m.internetMessageId||m.id);
 if(!externalId||!/@(?:[a-z0-9-]+\.)*linkedin\.com$/.test(sender)||!/applicant|applied|application|new candidate/i.test(subject))return false;
 const n=defaults(s);if(n.notices.some(x=>x.externalId===externalId))return true;
 const preview=clean(m.bodyPreview,1000);
 const matching=n.posts.filter(p=>p.externalId&&/^\d+$/.test(p.externalId)&&new RegExp('(?:^|[^0-9])'+p.externalId+'(?:$|[^0-9])').test(subject+' '+preview));
 n.notices.push({id:uid(),externalId,postId:matching.length===1?matching[0].id:'',subject,notes:preview,createdAt:now(),status:'Unverified Outlook notification · review manually'});return true;
}
