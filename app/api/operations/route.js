import {readiness} from '../../../lib/outreach.mjs';
import {config,sendingMailbox} from '../../../lib/credentials.mjs';
import {read,mutate} from '../../../lib/store.mjs';
import {setEligibility,createPlan,authorizePlan,setArmed,cancelPlan} from '../../../lib/live.mjs';
import {prepareCRM,applyCRM} from '../../../lib/crm-write.mjs';
import {triggerN8n} from '../../../lib/n8n-trigger.mjs';
export const runtime='nodejs';export const dynamic='force-dynamic';
function local(req){const host=req.headers.get('host')||new URL(req.url).host,origin=req.headers.get('origin');return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)&&(!origin||new URL(origin).host===host)}
export async function POST(req){try{if(!local(req)||!req.headers.get('content-type')?.includes('application/json'))return Response.json({error:'Local JSON request required'},{status:403});const a=await req.json(),c=config();let r;
 switch(a.action){case 'eligibility':r=mutate(s=>setEligibility(s,a.id,a.basis));break;
 case 'plan':r=mutate(s=>createPlan(s,{campaignId:a.campaignId,ids:a.ids,mailbox:sendingMailbox(c),footer:c.OUTREACH_FOOTER}));break;
 case 'approve':r=mutate(s=>authorizePlan(s,a.id,a.confirmation));break;
 case 'arm':r=mutate(s=>{if(a.value){if(!readiness(s,c).configured||!s.outlookTestVerified)throw Error('Connect your sending mailbox and confirm receipt of the self-test first');if(!s.backgroundSync)throw Error('Enable background synchronization first');}return setArmed(s,a.value,a.confirmation)});break;
 case 'cancel':r=mutate(s=>cancelPlan(s,a.id));break;
 case 'crmPreview':r=await prepareCRM(a.id,a.stageId);break;
 case 'crmApply':r=await applyCRM(a.id,a.confirmation);break;
 case 'n8nHealth':r={result:await triggerN8n(c)};break;
 default:throw Error('Unknown action')}
 return Response.json(r)}catch(e){return Response.json({error:e.message},{status:400})}}
