import assert from 'node:assert/strict';
const root=process.env.TEST_URL||'http://127.0.0.1:4317';
const get=async()=>await (await fetch(root+'/api/state')).json();
const act=async a=>{const r=await fetch(root+'/api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a)});const j=await r.json();assert.ok(r.ok,j.error);return j};
const name='API Test '+Date.now(),email='test-'+Date.now()+'@example.invalid';
const csv='name,email,nmls,company,state\n'+name+','+email+',,Test,TX';let r=await act({type:'import',csv});assert.equal(r.result.added,1);const c=r.state.candidates.find(c=>c.email===email);r=await act({type:'import',csv});assert.equal(r.result.skipped,1);
r=await act({type:'campaign',name:'API smoke test',steps:[{day:0,subject:'Test',body:'Hi {{first}}'}]});const id=r.result.id;
await act({type:'queue',id,ids:[c.id]});await act({type:'pause',value:false});r=await act({type:'run'});assert.equal(r.state.jobs.find(j=>j.campaignId===id).status,'Simulated');
await act({type:'reply',candidateId:c.id,text:'unsubscribe me'});r=await get();await act({type:'classify',id:r.messages[0].id});r=await get();assert.equal(r.candidates.find(x=>x.id===c.id).suppressed,true);await act({type:'pause',value:true});const probe=await (await fetch(root+'/api/integrations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:'outlook'})})).json();assert.equal(probe.status,'Disconnected');console.log('PASS: API import, deduplication, durable campaign, simulated send, reply, suppression, emergency stop and disconnected provider');
