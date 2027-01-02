import {listManagedGuilds} from './discord.mjs';
import {randomBytes, timingSafeEqual} from 'node:crypto';
export function createHandler({clientId,clientSecret,origin,request=fetch,now=Date.now}){
 const sessions=new Map(), pending=new Map();
 const random=()=>randomBytes(32).toString('hex');
 const cookie=(name,value,age)=>name+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age;
 const reply=(res,status,data,headers={})=>{res.writeHead(status,{'Cache-Control':'no-store','Content-Type':'application/json',...headers});res.end(JSON.stringify(data))};
 const redirect=(res,to,headers={})=>{res.writeHead(302,{'Cache-Control':'no-store',Location:to,...headers});res.end()};
 const callback=origin+'/api/auth/callback';
 return async(req,res)=>{
  const url=new URL(req.url,origin);
  const cookies=Object.fromEntries((req.headers.cookie||'').split(';').map(s=>s.trim().split('=')));
  for(const [k,v] of sessions)if(v.expires<=now())sessions.delete(k);
  for(const [k,v] of pending)if(v<=now())pending.delete(k);
  try{
   if(req.method==='GET'&&url.pathname==='/api/auth/start'){
    if(pending.size>=10000)return reply(res,503,{error:'Try again later'});
    const state=random();pending.set(state,now()+300000);
    const params=new URLSearchParams({client_id:clientId,redirect_uri:callback,response_type:'code',scope:'identify guilds',state});
    return redirect(res,'https://discord.com/oauth2/authorize?'+params,{'Set-Cookie':cookie('sm_state',state,300)});
   }
   if(req.method==='GET'&&url.pathname==='/api/auth/callback'){
    const state=url.searchParams.get('state')||'', stored=cookies.sm_state||'';
    if(!/^[a-f0-9]{64}$/.test(state)||! /^[a-f0-9]{64}$/.test(stored)||!timingSafeEqual(Buffer.from(state),Buffer.from(stored))||!pending.delete(state))return reply(res,400,{error:'Invalid OAuth state'});
    const code=url.searchParams.get('code');if(!code)return reply(res,400,{error:'Authorization cancelled'});
    const token=await request('https://discord.com/api/v10/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,grant_type:'authorization_code',code,redirect_uri:callback})});
    if(!token.ok)return reply(res,502,{error:'Discord authorization failed'});
    const data=await token.json();if(typeof data.access_token!=='string'||!Number.isFinite(data.expires_in)||data.expires_in<=0)return reply(res,502,{error:'Invalid token response'});
    if(sessions.size>=10000)return reply(res,503,{error:'Try again later'});
    sessions.delete(cookies.sm_session);const id=random(), age=Math.min(3600,Math.floor(data.expires_in));sessions.set(id,{token:data.access_token,expires:now()+age*1000});
    return redirect(res,'/#servers',{'Set-Cookie':[cookie('sm_state','',0),cookie('sm_session',id,age)]});
   }
   if(req.method==='GET'&&url.pathname==='/api/guilds'){
    const session=sessions.get(cookies.sm_session);if(!session)return reply(res,401,{error:'Sign in required'});
    const guilds=await listManagedGuilds(session.token,request);return reply(res,200,{guilds});
   }
   if(req.method==='POST'&&url.pathname==='/api/logout'){
    if(req.headers.origin!==origin)return reply(res,403,{error:'Invalid origin'});
    sessions.delete(cookies.sm_session);return reply(res,200,{ok:true},{'Set-Cookie':cookie('sm_session','',0)});
   }
   return reply(res,404,{error:'Not found'});
  }catch{return reply(res,502,{error:'Discord service unavailable'});}
 };
}
