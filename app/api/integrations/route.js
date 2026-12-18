import {status,check} from '../../../lib/provider-ops.mjs';
export const dynamic='force-dynamic';export function GET(){return Response.json(status())}
export async function POST(req){try{const {id}=await req.json();return Response.json(await check(id))}catch(e){return Response.json({status:'Disconnected / action required',detail:e.message})}}
