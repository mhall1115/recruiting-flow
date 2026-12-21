import {gatewayCheck} from '../../../lib/gateway.mjs';
import {metadata,check,sync,connect,disconnect,chooseMailbox,configureN8n,saveSelection,discover,saveLegacy} from '../../../lib/provider-ops.mjs';
import {startDevice,pollDevice} from '../../../lib/providers.mjs';
export const runtime='nodejs';export const dynamic='force-dynamic';
function local(req){const expected=new URL(req.url),host=req.headers.get('host')||expected.host,origin=req.headers.get('origin');return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)&&(!origin||new URL(origin).host===host)}
export async function GET(req){if(!local(req))return Response.json({error:'Loopback only'},{status:403});return Response.json(metadata(),{headers:{'Cache-Control':'no-store'}})}
export async function POST(req){try{if(!local(req))return Response.json({error:'Loopback only'},{status:403});if(!req.headers.get('content-type')?.includes('application/json'))return Response.json({error:'JSON required'},{status:415});const a=await req.json();switch(a.action){
 case 'connect':return Response.json(connect(a.id));
 case 'disconnect':return Response.json(disconnect(a.id));
 case 'mailbox':return Response.json(chooseMailbox(a.id));
 case 'n8nConnect':return Response.json(await configureN8n(a.url,a.apiKey));
 case 'selection':return Response.json(await saveSelection(a.id,a.selection));
 case 'configure':return Response.json(saveLegacy(a.values||{}));
 case 'gatewayTest':return Response.json(await gatewayCheck());
 case 'discover':return Response.json(await discover(a.id));
 case 'deviceStart':if(process.env.FLOW_HOSTED_MODE==='yes')throw Error('Use native OAuth sign-in.');return Response.json(await startDevice());
 case 'devicePoll':if(process.env.FLOW_HOSTED_MODE==='yes')throw Error('Use native OAuth sign-in.');return Response.json(await pollDevice(a.id));
 case 'test':return Response.json(await check(a.id));
 case 'sync':return Response.json(await sync(a.id));
 default:throw Error('Unsupported operation')
 }}catch(e){return Response.json({error:String(e.message).slice(0,240)},{status:400})}}
