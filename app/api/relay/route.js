import relay from '../../../n8n/recruiting-flow-outlook-relay.json';
export function GET(){return new Response(JSON.stringify(relay,null,2),{headers:{'Content-Type':'application/json','Content-Disposition':'attachment; filename="recruiting-flow-outlook-relay.json"','Cache-Control':'no-store'}})}
