import {config} from '../../../../lib/credentials.mjs';
import {verifyCalendly,parseCalendlyEvent} from '../../../../lib/webhooks.mjs';
import {mutate} from '../../../../lib/store.mjs';
import {mergeProvider} from '../../../../lib/sync.mjs';
export const runtime='nodejs';
export async function POST(req){try{const c=config(),raw=Buffer.from(await req.arrayBuffer());if(raw.length>200000||!verifyCalendly(raw,req.headers.get('calendly-webhook-signature'),c.CALENDLY_SIGNING_KEY))return new Response('Unauthorized',{status:401});const item=parseCalendlyEvent(JSON.parse(raw.toString()),c.CALENDLY_EVENT_TYPE);if(item)mutate(s=>{const previous=s.providerSync?.calendly;mergeProvider(s,'calendly',{items:[item],complete:false});if(previous)s.providerSync.calendly=previous;else delete s.providerSync.calendly;return null});return Response.json({received:true})}catch{return new Response('Invalid request',{status:400})}}
