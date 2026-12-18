import {nativeAction} from "../../../lib/native.mjs";
import {mutate} from '../../../lib/store.mjs';
export const runtime='nodejs';
export async function POST(req){try{
 const host=req.headers.get('host')||new URL(req.url).host,origin=req.headers.get('origin');
 if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)||(origin&&new URL(origin).host!==host)||!req.headers.get('content-type')?.includes('application/json'))return Response.json({error:'Local JSON request required'},{status:403});
 const a=await req.json();return Response.json(mutate(s=>nativeAction(s,a)))
}catch(e){return Response.json({error:e.message},{status:400})}}
