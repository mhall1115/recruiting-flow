import {status,check} from '../../../lib/provider-ops.mjs';
export const dynamic='force-dynamic';export const runtime='nodejs';
function local(req){const host=req.headers.get('host')||new URL(req.url).host,origin=req.headers.get('origin');return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)&&(!origin||new URL(origin).host===host)}
export function GET(req){if(!local(req))return Response.json({error:'Loopback only'},{status:403});return Response.json(status(),{headers:{'Cache-Control':'no-store'}})}
export async function POST(req){try{if(!local(req)||!req.headers.get('content-type')?.includes('application/json'))return Response.json({error:'Local JSON required'},{status:403});const {id}=await req.json();return Response.json(await check(id))}catch(e){return Response.json({status:'Disconnected / action required',detail:e.message},{status:400})}}
