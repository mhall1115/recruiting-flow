import {read} from '../../../lib/store.mjs';
export const runtime='nodejs';export const dynamic='force-dynamic';
export function GET(){return Response.json(read())}
