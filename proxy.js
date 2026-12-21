import {NextResponse} from 'next/server';
import {timingSafeEqual} from 'node:crypto';
function eq(a,b){const x=Buffer.from(a||''),y=Buffer.from(b||'');return x.length===y.length&&timingSafeEqual(x,y)}
export function proxy(req){
 const token=process.env.FLOW_DESKTOP_TOKEN;
 if(!token)return NextResponse.next();
 const host=req.headers.get('host')||'';
 if(!/^127\.0\.0\.1:\d+$/.test(host))return new NextResponse('Local host required',{status:403});
 const initial=req.nextUrl.pathname==='/'&&req.method==='GET'&&eq(req.headers.get('x-flow-desktop-token'),token);
 const session=eq(req.cookies.get('flow_desktop_session')?.value,token);
 const login=req.nextUrl.pathname==='/desktop-login';
 const callback=req.method==='GET'&&/^\/api\/oauth\/(outlook|gmail|ghl|calendly)\/callback$/.test(req.nextUrl.pathname);
 if(!initial&&!session&&!login&&!callback)return new NextResponse('Open Recruiting Flow from the desktop application.',{status:401});
 if(!['GET','HEAD','OPTIONS'].includes(req.method)){
  const origin=req.headers.get('origin');if(origin!=='http://'+host)return new NextResponse('Origin rejected',{status:403});
 }
 const res=NextResponse.next();res.headers.set('Referrer-Policy','same-origin');res.headers.set('Cache-Control','no-store');
 if(initial)res.cookies.set('flow_desktop_session',token,{httpOnly:true,sameSite:'lax',path:'/'});
 return res;
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico).*)']};
