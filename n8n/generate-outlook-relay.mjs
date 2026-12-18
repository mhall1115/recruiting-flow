import {randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const nodes=[],connections={};
const add=(name,type,typeVersion,parameters,x,y,extra={})=>{nodes.push({name,type,typeVersion,parameters,id:randomUUID(),position:[x,y],...extra});return name};
const link=(a,b)=>connections[a]={main:[[{node:b,type:'main',index:0}]]};
const hook=(action,y)=>add('Webhook '+action,'n8n-nodes-base.webhook',2,{httpMethod:'POST',path:'recruiting-flow-outlook/'+action,authentication:'headerAuth',responseMode:'lastNode',options:{}},0,y,{webhookId:randomUUID()});
const code=(name,jsCode,x,y)=>add(name,'n8n-nodes-base.code',2,{jsCode},x,y);
const http=(name,parameters,x,y)=>add(name,'n8n-nodes-base.httpRequest',4.2,{authentication:'predefinedCredentialType',nodeCredentialType:'microsoftOutlookOAuth2Api',options:{timeout:15000,redirect:{redirect:{followRedirects:false}}},...parameters},x,y,{retryOnFail:false});
const profile='https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName';
link(hook('profile',0),http('Outlook profile',{url:profile},360,0));
for(const [action,y,path] of [['inbox',240,'me/messages'],['sent',480,'me/mailFolders/sentitems/messages']]){
 const w=hook(action,y),v=code('Validate '+action,`const b=$input.first().json.body; if(b?.version!==1||typeof b.url!=='string'||b.url.length>12000||!b.url.startsWith('https://graph.microsoft.com/v1.0/${path}?')||/[#\\r\\n]/.test(b.url))throw Error('Invalid Graph page');return [{json:{url:b.url}}];`,220,y);
 const h=http('Read '+action,{url:'={{ $json.url }}',sendHeaders:true,headerParameters:{parameters:[{name:'Prefer',value:'IdType="ImmutableId"'}]}},440,y);link(w,v);link(v,h)
}
const w=hook('send',720);
const validate=code('Validate send',`const b=$input.first().json.body;const m=b?.payload?.message;const email=x=>typeof x==='string'&&/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(x)&&x.length<320;const norm=x=>String(x||'').trim().toLowerCase();if(b?.version!==1||!email(b.mailbox)||typeof b.jobId!=='string'||!/^[a-zA-Z0-9_-]{8,100}$/.test(b.jobId)||!m||!Array.isArray(m.toRecipients)||m.toRecipients.length!==1||!email(m.toRecipients[0].emailAddress?.address)||typeof m.subject!=='string'||!m.subject.trim()||m.subject.length>1000||typeof m.body?.content!=='string'||!m.body.content.trim()||m.body.content.length>50000||m.body.contentType!=='Text')throw Error('Invalid send request');return [{json:{mailbox:norm(b.mailbox),jobId:b.jobId,payload:{message:{subject:m.subject,body:{contentType:'Text',content:m.body.content},toRecipients:[{emailAddress:{address:norm(m.toRecipients[0].emailAddress.address)}}],internetMessageHeaders:[{name:'x-recruiting-flow-id',value:b.jobId}]},saveToSentItems:true}}}];`,220,720);
const me=http('Verify sender',{url:profile},440,720);
const guard=code('Check mailbox',`const profile=$input.first().json;const b=$('Validate send').first().json;if(String(profile.mail||profile.userPrincipalName||'').trim().toLowerCase()!==b.mailbox)throw Error('Mailbox identity mismatch');return [{json:b}];`,660,720);
const send=http('Send one message',{method:'POST',url:'https://graph.microsoft.com/v1.0/me/sendMail',sendBody:true,specifyBody:'json',jsonBody:'={{ JSON.stringify($json.payload) }}',options:{timeout:15000,redirect:{redirect:{followRedirects:false}},response:{response:{fullResponse:true,responseFormat:'text'}}}},880,720);
const ack=code('Return acceptance',`const response=$input.first().json;const b=$('Check mailbox').first().json;if(response.statusCode!==202)throw Error('Graph did not return 202');return [{json:{accepted:true,mailbox:b.mailbox,jobId:b.jobId}}];`,1100,720);
for(const [a,b] of [[w,validate],[validate,me],[me,guard],[guard,send],[send,ack]])link(a,b);
const workflow={name:'Recruiting Flow Outlook relay - isolated',nodes,connections,active:false,settings:{executionOrder:'v1',saveDataSuccessExecution:'none',saveDataErrorExecution:'none',saveManualExecutions:false}};
writeFileSync(new URL('./recruiting-flow-outlook-relay.json',import.meta.url),JSON.stringify(workflow,null,2)+'\n');
