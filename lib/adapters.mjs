// Server-only, read-only probes. The app intentionally has no live send/write route.
const configs={
 outlook:{keys:['GRAPH_ACCESS_TOKEN'],url:()=> 'https://graph.microsoft.com/v1.0/me?$select=id,displayName',header:()=>({Authorization:'Bearer '+process.env.GRAPH_ACCESS_TOKEN})},
 ghl:{keys:['GHL_TOKEN','GHL_LOCATION_ID'],url:()=> 'https://services.leadconnectorhq.com/locations/'+encodeURIComponent(process.env.GHL_LOCATION_ID),header:()=>({Authorization:'Bearer '+process.env.GHL_TOKEN,Version:'2021-07-28'})},
 calendly:{keys:['CALENDLY_TOKEN'],url:()=> 'https://api.calendly.com/users/me',header:()=>({Authorization:'Bearer '+process.env.CALENDLY_TOKEN})},
 n8n:{keys:['N8N_URL','N8N_API_KEY'],url:()=>process.env.N8N_URL.replace(/\/$/,'')+'/api/v1/workflows?limit=1',header:()=>({'X-N8N-API-KEY':process.env.N8N_API_KEY})},
 ai:{keys:['AI_BASE_URL','AI_API_KEY'],url:()=>process.env.AI_BASE_URL.replace(/\/$/,'')+'/models',header:()=>({Authorization:'Bearer '+process.env.AI_API_KEY})}
};
export function integrations(){return Object.entries(configs).map(([id,c])=>({id,configured:c.keys.every(k=>!!process.env[k]),required:c.keys}))}
export async function probe(id){const c=configs[id];if(!c)throw Error('Unknown integration');if(!c.keys.every(k=>process.env[k]))return {status:'Disconnected',detail:'Missing server environment configuration'};const url=new URL(c.url());if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error('HTTPS required');try{const r=await fetch(url,{headers:c.header(),cache:'no-store',signal:AbortSignal.timeout(8000),redirect:'error'});return {status:r.ok?'Read access verified':'Connection failed',detail:'HTTP '+r.status+' — read-only probe; no writes performed'}}catch{return {status:'Connection failed',detail:'Network or authorization issue'}}}
