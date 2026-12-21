import {finishOAuth,oauthIds} from '../../../../../lib/oauth.mjs';
import {connection,mailProvider,selectMailProvider} from '../../../../../lib/connection-store.mjs';
import {mutate} from '../../../../../lib/store.mjs';
export const runtime='nodejs';export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"};
function completion(ok,req){const status=ok?'connected':'failed';const desktop=process.env.FLOW_DESKTOP_TOKEN;const session=req.headers.get('cookie')||'';const sameBrowser=!desktop||session.split(';').some(x=>x.trim().startsWith('flow_desktop_session='));
 // External system browser does not have the desktop session; never grant it here.
 if(sameBrowser)return new Response(null,{status:303,headers:{...headers,Location:'/?connections=1&oauth='+status}});
 return new Response('<!doctype html><meta charset="utf-8"><title>Recruiting Flow</title><style>body{background:#111827;color:#eee;font:18px system-ui;margin:4rem;max-width:42rem}h1{color:#d4af65}</style><h1>Recruiting Flow</h1><p>'+ (ok?'Account verified. Return to Recruiting Flow; the connection appears automatically.':'Connection could not be completed. Return to Recruiting Flow and reconnect.')+'</p>',{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
}
export async function GET(req,{params}){const {provider}=await params;if(!oauthIds.includes(provider))return new Response('Unknown provider',{status:404,headers});const q=new URL(req.url).searchParams;try{await finishOAuth(provider,{state:q.get('state'),code:q.get('code'),error:q.get('error')});if(provider==='gmail'&&!connection('outlook')?.verifiedAt&&mailProvider()==='outlook'){// Select Gmail only if no verified Outlook connection exists.
 // Existing legacy Outlook is retained as active unless recruiter explicitly chooses Gmail.
 const {config}=await import('../../../../../lib/credentials.mjs');if(!config().GRAPH_EXPECTED_MAILBOX){selectMailProvider('gmail');mutate(s=>{s.mailProvider='gmail'})}}
 return completion(true,req)}catch{return completion(false,req)}}
