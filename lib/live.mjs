import {escapeHTML,plainHTML,validateEmailMarkup} from './email-format.mjs';
import {requiredSync} from './native.mjs';
import {personalize,uid} from './domain.mjs';
const norm=s=>String(s||'').trim().toLowerCase();
const terminal=new Set(['Declined','Scheduled','Interviewed','Offered','Hired','Nurture']);
const active=new Set(['Pending approval','Queued','Sending','Uncertain','Accepted']);
const validEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)&&!/@(?:example\.(?:invalid|com|net|org)|.*\.invalid|localhost)$/i.test(e);
const real=c=>c&&!c.archived&&!c.demo&&!c.id.startsWith('demo-')&&!/fictional demo|model match/i.test(c.source||'')&&validEmail(norm(c.email));
export function candidateEligible(s,c){return real(c)&&!!c.outreachBasis&&!c.suppressed&&!terminal.has(c.stage)&&!(/scheduled|completed|hiring|withdrawn|not qualified|lost/i.test(c.ghlStageName||''))&&!['lost','abandoned'].includes(c.ghlStatus)&&!s.messages.some(m=>m.candidateId===c.id)&&!s.interviews.some(i=>i.candidateId===c.id&&i.status==='Scheduled')}
function log(s,text){s.logs.unshift({id:uid(),time:new Date().toISOString(),text})}
export function setEligibility(s,id,basis){const c=s.candidates.find(c=>c.id===id);if(!c||!real(c))throw Error('Use a real candidate with a valid professional email');if(typeof basis!=='string'||basis.trim().length<8)throw Error('Record the permitted outreach basis');if(c.suppressed)throw Error('Candidate is suppressed');c.outreachBasis=basis.trim().slice(0,500);c.outreachKind=(s.native?.applications||[]).some(a=>a.candidateId===c.id)||c.stage==='Applied'||/applicant|resume|application/i.test(c.source||'')?'Applicant':'Cold outreach';log(s,'Recorded candidate outreach basis');return {id}}
export function createPlan(s,{campaignId,ids,mailbox,footer},now=Date.now()){
 const camp=s.campaigns.find(c=>c.id===campaignId);if(!camp||!['Draft','Live approved'].includes(camp.status))throw Error('Select a saved draft campaign');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(norm(mailbox))||!footer?.trim()||!/unsubscribe|opt.out|stop/i.test(footer))throw Error('Configure sending mailbox and sender identity / opt-out footer');
 if(!Array.isArray(ids)||!ids.length||ids.length>100)throw Error('Choose 1–100 individually reviewed candidates');
 if(!camp.steps.length||camp.steps.length>24||camp.steps.some((x,i)=>!Number.isFinite(x.day)||x.day<0||(i&&x.day<=camp.steps[i-1].day)))throw Error('Each live follow-up must have a later day than the previous step');
 s.livePlans??=[];s.liveJobs??=[];const candidates=[...new Set(ids)].map(id=>s.candidates.find(c=>c.id===id));const emails=new Set();
 for(const c of candidates){if(!candidateEligible(s,c))throw Error('One or more candidates are not eligible for live outreach');const e=norm(c.email);if(e===norm(mailbox)||emails.has(e)||s.liveJobs.some(j=>norm(j.to)===e&&active.has(j.status)))throw Error('Recipient already has a live plan or duplicate address');emails.add(e)}
 if(camp.audience==='Manual only'||(camp.audience&&candidates.some(c=>c.outreachKind!==camp.audience)))throw Error('Campaign audience does not match selected recipients');
 if(new Set(candidates.map(c=>c.outreachKind||((s.native?.applications||[]).some(a=>a.candidateId===c.id)||c.stage==='Applied'||/applicant|resume|application/i.test(c.source||'')?'Applicant':'Cold outreach'))).size>1)throw Error('Create separate applicant and cold outreach campaigns');
 const plan={id:uid(),campaignId,name:camp.name,mailbox:norm(mailbox),createdAt:new Date(now).toISOString(),status:'Pending approval',recipients:candidates.length,items:[]};
 for(const c of candidates)for(const [index,step] of camp.steps.entries()){const subject=personalize(step.subject,c),html=step.bodyFormat==='html',escaped=Object.fromEntries(Object.entries(c).map(([k,v])=>[k,typeof v==='string'?escapeHTML(v):v])),body=html?validateEmailMarkup(personalize(step.body,escaped)+'<p>'+plainHTML(footer.trim())+'</p>'):personalize(step.body,c)+'\n\n'+footer.trim();if(/\{\{.+?\}\}/.test(subject+body))throw Error('Unresolved template variables');plan.items.push({id:uid(),planId:plan.id,candidateId:c.id,to:norm(c.email),subject,body,...(html?{bodyFormat:'html'}:{}),step:index,delayDays:step.day,kind:c.outreachKind||'',status:'Pending approval'})}
 s.livePlans.push(plan);log(s,'Prepared live plan '+plan.name+'; no emails queued for dispatch');return plan
}
export function authorizePlan(s,id,confirmation,now=Date.now()){
 const plan=s.livePlans?.find(x=>x.id===id);if(!plan||plan.status!=='Pending approval')throw Error('Pending plan not found');if(confirmation!=='APPROVE '+plan.recipients+' RECIPIENTS')throw Error('Enter the exact approval phrase');
 if(now-Date.parse(plan.createdAt)>86400000)throw Error('Plan expired; create a new preview');
 for(const j of plan.items){const c=s.candidates.find(c=>c.id===j.candidateId);if(!candidateEligible(s,c)||norm(c.email)!==j.to||s.liveJobs?.some(x=>x.to===j.to&&active.has(x.status)))throw Error('Recipient eligibility changed or a duplicate plan exists')}
 plan.status='Approved';plan.approvedAt=new Date(now).toISOString();s.liveJobs??=[];for(const j of plan.items)s.liveJobs.push({...j,status:'Queued',due:new Date(now+j.delayDays*86400000).toISOString()});s.campaigns.find(c=>c.id===plan.campaignId).status='Live approved';log(s,'Approved exact campaign plan for '+plan.recipients+' recipients. Live dispatch remains separately armed.');return {jobs:plan.items.length}
}
export function setArmed(s,on,confirmation){if(on&&confirmation!=='ENABLE LIVE OUTREACH')throw Error('Explicit live activation phrase required');s.liveArmed=!!on;if(!on)log(s,'Live dispatch stopped');else log(s,'Live dispatch armed by operator');return {armed:s.liveArmed}}
export function cancelPlan(s,id){const p=s.livePlans?.find(x=>x.id===id);if(!p)throw Error('Plan missing');p.status='Canceled';for(const j of s.liveJobs||[])if(j.planId===id&&j.status==='Queued')j.status='Canceled';log(s,'Live plan canceled');return {id}}
export function fresh(s,id,now,maxAge){const p=s.providerSync?.[id];return p?.complete===true&&now-Date.parse(p.time)<maxAge&&now>=Date.parse(p.time)}
export function claim(s,mailbox,now=Date.now()){
 if(!s.liveArmed||s.paused)return {reason:'Paused or not armed'};
 // If a worker crashed during a network request, disarm rather than ever retry blindly.
 if((s.liveJobs||[]).some(j=>j.status==='Sending'&&now-Date.parse(j.startedAt)>120000)){for(const j of s.liveJobs)if(j.status==='Sending'&&now-Date.parse(j.startedAt)>120000)j.status='Uncertain';s.liveArmed=false;return {reason:'Uncertain send; reconcile manually'}}
 if((s.liveJobs||[]).some(j=>j.status==='Sending'))return {reason:'Another send is in progress'};
 if(!requiredSync(s).every(id=>fresh(s,id,now,['outlook','gmail'].includes(id)?180000:360000)))return {reason:'Configured required providers must have complete fresh syncs'};
 const day=new Date(now).toISOString().slice(0,10);const used=(s.liveJobs||[]).filter(j=>['Sending','Accepted','Uncertain','Rejected'].includes(j.status)&&j.startedAt?.slice(0,10)===day).length;
 if(used>=Math.min(25,s.settings.dailyLimit||10))return {reason:'Daily live cap reached'};
 const local=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',weekday:'short',hour:'numeric',hourCycle:'h23'}).formatToParts(new Date(now));const weekday=local.find(x=>x.type==='weekday').value,h=Number(local.find(x=>x.type==='hour').value);if(['Sat','Sun'].includes(weekday)||h<9||h>=17)return {reason:'Outside Central business hours'};
 for(const j of s.liveJobs||[]){if(j.status!=='Queued'||Date.parse(j.due)>now)continue;const p=s.livePlans.find(x=>x.id===j.planId),c=s.candidates.find(c=>c.id===j.candidateId);
 if(!p||p.status!=='Approved'||!candidateEligible(s,c)||norm(c.email)!==j.to){j.status='Canceled';continue}
 if(p.mailbox!==norm(mailbox)){s.liveArmed=false;return {reason:'Configured mailbox changed'}};
 if(j.step){const prev=s.liveJobs.find(x=>x.planId===j.planId&&x.candidateId===j.candidateId&&x.step===j.step-1&&x.status==='Accepted');if(!prev)continue;const earliest=Date.parse(prev.finishedAt||prev.startedAt)+Math.max(1,j.delayDays-prev.delayDays)*86400000;if(!Number.isFinite(earliest)||earliest>now){if(Number.isFinite(earliest))j.due=new Date(earliest).toISOString();continue}}
 if((s.outlookTests||[]).some(t=>t.status==='Sending'))return {reason:'Outlook self-test is in progress'};
 j.status='Sending';j.startedAt=new Date(now).toISOString();return {job:{...j},mailbox:p.mailbox}}
 return {reason:'No eligible due messages'}
}
export function recheck(s,id,mailbox){const j=s.liveJobs?.find(x=>x.id===id),p=s.livePlans?.find(x=>x.id===j?.planId),c=s.candidates.find(x=>x.id===j?.candidateId);return !!(s.liveArmed&&!s.paused&&j?.status==='Sending'&&p?.status==='Approved'&&p.mailbox===norm(mailbox)&&candidateEligible(s,c)&&norm(c.email)===j.to&&requiredSync(s).every(id=>fresh(s,id,Date.now(),['outlook','gmail'].includes(id)?180000:360000)))}
export function settle(s,id,status,detail){const j=s.liveJobs?.find(x=>x.id===id);if(!j||j.status!=='Sending')throw Error('Claim missing');j.status=status;j.detail=String(detail||'').slice(0,200);j.finishedAt=new Date().toISOString();if(status==='Accepted'){const c=s.candidates.find(c=>c.id===j.candidateId);if(c&&!terminal.has(c.stage)&&!['Interested'].includes(c.stage)){const stages=['1st Contact','2nd Contact','3rd Contact'];if(['Applied','Discovered','1st Contact','2nd Contact','3rd Contact'].includes(c.stage))c.stage=stages[Math.min(j.step,2)];}const next=s.liveJobs.find(x=>x.planId===j.planId&&x.candidateId===j.candidateId&&x.step===j.step+1&&x.status==='Queued');if(next){const d=Date.parse(j.finishedAt)+Math.max(1,next.delayDays-j.delayDays)*86400000;next.due=new Date(Math.max(Date.parse(next.due),d)).toISOString()}}if(status==='Uncertain'||status==='Rejected')s.liveArmed=false;log(s,'Live job '+status+' · '+j.to);return {id,status}}
