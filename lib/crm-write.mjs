import {config} from './credentials.mjs';
import {ghlReader,request} from './providers.mjs';
import {read,mutate} from './store.mjs';
import {uid} from './domain.mjs';
const base='https://services.leadconnectorhq.com',norm=x=>String(x||'').toLowerCase().trim();
function headers(c){if(!c.GHL_TOKEN||!c.GHL_LOCATION_ID||!c.GHL_PIPELINE_ID)throw Error('Configure GHL first');return {Authorization:'Bearer '+c.GHL_TOKEN,Version:'v3','Content-Type':'application/json'}}
export async function inspectCRM(c,candidate,stageId,fetcher=fetch){const h=headers(c);if(!candidate||candidate.id.startsWith('demo-')||!candidate.email||/\.invalid$/i.test(candidate.email))throw Error('Select a real candidate');
 const reader=await ghlReader(c,fetcher);const stage=reader.pipeline.stages.find(x=>x.id===stageId);if(!stage)throw Error('Select a verified stage in the configured pipeline');
 const found=await request('GHL',base+'/contacts/lookup?'+new URLSearchParams({locationId:c.GHL_LOCATION_ID,email:candidate.email,limit:'20'}),h,{},fetcher);
 if(found.nextCursor||(found.contacts||[]).length>1)throw Error('Ambiguous CRM contacts; resolve manually');
 const contact=found.contacts?.[0];if(contact&&norm(contact.email)!==norm(candidate.email))throw Error('CRM returned a non-exact email match');if(candidate.ghlContactId&&contact?.id!==candidate.ghlContactId)throw Error('CRM identity changed; resolve manually');
 let opp=null;if(contact){if(contact.dnd===true||contact.dndSettings?.Email?.status==='active')throw Error('Contact is suppressed in CRM');const x=await request('GHL',base+'/opportunities/search?'+new URLSearchParams({locationId:c.GHL_LOCATION_ID,pipelineId:c.GHL_PIPELINE_ID,contactId:contact.id,status:'all',limit:'20'}),h,{},fetcher);const list=x.opportunities||[];if(list.length>1)throw Error('Multiple existing opportunities; resolve manually');opp=list[0]||null;if(opp&&opp.status!=='open')throw Error('Existing opportunity is not open; resolve manually')}
 return {locationId:c.GHL_LOCATION_ID,pipelineId:c.GHL_PIPELINE_ID,pipelineName:reader.pipeline.name,stageId,stageName:stage.name,candidateId:candidate.id,email:norm(candidate.email),name:candidate.name,contactId:contact?.id||null,opportunityId:opp?.id||null,previousStage:opp?.pipelineStageId||null,operation:opp?'Move existing opportunity':contact?'Create opportunity for existing contact':'Create contact and opportunity'};
}
export async function prepareCRM(candidateId,stageId){const candidate=read().candidates.find(x=>x.id===candidateId);const plan=await inspectCRM(config(),candidate,stageId);return mutate(s=>{s.crmPlans??=[];const p={...plan,id:uid(),status:'Pending approval',createdAt:new Date().toISOString()};s.crmPlans.push(p);return p})}
export async function applyCRM(id,confirmation){if(confirmation!=='APPLY GHL CHANGE')throw Error('Explicit approval required');const c=config(),s=read(),p=s.crmPlans?.find(x=>x.id===id);if(!p||p.status!=='Pending approval'||Date.now()-Date.parse(p.createdAt)>1800000)throw Error('Preview expired or already processed');const cand=s.candidates.find(x=>x.id===p.candidateId);const current=await inspectCRM(c,cand,p.stageId);
 for(const k of ['locationId','pipelineId','stageId','contactId','opportunityId','previousStage','email','name'])if(current[k]!==p[k])throw Error('CRM changed since preview; create another preview');
 const claimed=mutate(state=>{const a=state.crmPlans.find(x=>x.id===id);if(a.status!=='Pending approval')throw Error('Plan already processed');a.status='Applying';return a}).result;
 const h=headers(c);let contactId=p.contactId,oppId=p.opportunityId;
 try{if(!contactId){const r=await request('GHL',base+'/contacts/upsert',h,{method:'POST',body:JSON.stringify({locationId:p.locationId,name:p.name,email:p.email})});contactId=r.contact?.id;if(!contactId)throw Error('Contact write result uncertain');mutate(x=>{x.crmPlans.find(y=>y.id===id).resolvedContactId=contactId})}
 if(oppId){if(p.previousStage!==p.stageId)await request('GHL',base+'/opportunities/'+encodeURIComponent(oppId),h,{method:'PUT',body:JSON.stringify({pipelineStageId:p.stageId})})}
 else{const r=await request('GHL',base+'/opportunities',h,{method:'POST',body:JSON.stringify({locationId:p.locationId,pipelineId:p.pipelineId,pipelineStageId:p.stageId,contactId,name:p.name,status:'open'})});oppId=r.opportunity?.id;if(!oppId)throw Error('Opportunity write result uncertain')}
 return mutate(state=>{const a=state.crmPlans.find(x=>x.id===id),candidate=state.candidates.find(x=>x.id===p.candidateId);a.status='Applied';a.resolvedContactId=contactId;a.resolvedOpportunityId=oppId;Object.assign(candidate,{ghlContactId:contactId,ghlOpportunityId:oppId,ghlStageId:p.stageId,ghlStageName:p.stageName});state.logs.unshift({id:uid(),time:new Date().toISOString(),text:'Explicitly approved GHL change applied'});return a})
 }catch(e){return mutate(state=>{const a=state.crmPlans.find(x=>x.id===id);a.status='Needs reconciliation';a.error=String(e.message).slice(0,200);return a})}
}
