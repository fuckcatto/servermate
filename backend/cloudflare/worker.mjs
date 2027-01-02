const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const b64=b=>btoa(String.fromCharCode(...b));
const key=s=>crypto.subtle.importKey('raw',bytes(s),'AES-GCM',false,['encrypt','decrypt']);
async function seal(t,k){const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(k),new TextEncoder().encode(t));return 'v1:'+b64(iv)+':'+b64(new Uint8Array(data))}
async function unseal(t,k){const [v,iv,data]=t.split(':');if(v!=='v1')throw Error('Invalid token format');return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv)},await key(k),bytes(data)))}
const origin='https://servermate-auth.formline-app-d6e2.workers.dev';
const callback=origin+'/api/auth/callback';
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const valid=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const cookie=(n,v,a)=>n+'='+v+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+a;
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function redirect(to,cookies=[]){const h=new Headers({Location:to,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});for(const c of cookies)h.append('Set-Cookie',c);return new Response(null,{status:302,headers:h})}
export default {async fetch(req,env){
 const u=new URL(req.url),db=env.DB,now=Date.now(),c=Object.fromEntries((req.headers.get('Cookie')||'').split(';').map(x=>x.trim().split('=')));
 const configured=!!(env.DISCORD_CLIENT_ID&&env.DISCORD_CLIENT_SECRET&&env.TOKEN_KEY);
 try{
 if(!u.pathname.startsWith('/api/')){
 if(req.method!=='GET'&&req.method!=='HEAD')return json({error:'Method not allowed'},405);
 if(!/^\/(?:[a-zA-Z0-9_.-]+)?$/.test(u.pathname))return json({error:'Not found'},404);
 const upstream=await fetch('https://fuckcatto.github.io/servermate/'+(u.pathname==='/'?'':u.pathname.slice(1)),{redirect:'error'});
 const h=new Headers(upstream.headers);h.delete('Set-Cookie');h.set('X-Content-Type-Options','nosniff');h.set('Referrer-Policy','no-referrer');return new Response(req.method==='HEAD'?null:upstream.body,{status:upstream.status,headers:h});
 }
 if(u.pathname==='/api/health'){await db.prepare('SELECT 1').first();return json({service:'servermate',storageReady:true,oauthConfigured:configured})}
 if(!configured)return json({error:'OAuth configuration pending'},503);
 if(req.method==='GET'&&u.pathname==='/api/auth/start'){
 const state=random();await db.batch([db.prepare('DELETE FROM oauth_state WHERE expires<=?').bind(now),db.prepare('DELETE FROM sessions WHERE expires<=?').bind(now),db.prepare('INSERT INTO oauth_state VALUES (?,?)').bind(await hash(state),now+300000)]);
 return redirect('https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,redirect_uri:callback,response_type:'code',scope:'identify guilds',state}),[cookie('sm_state',state,300)]);
 }
 if(req.method==='GET'&&u.pathname==='/api/auth/callback'){
 const state=u.searchParams.get('state');if(!valid(state)||state!==c.sm_state)return json({error:'Invalid OAuth state'},400);
 const consumed=await db.prepare('DELETE FROM oauth_state WHERE id=? AND expires>?').bind(await hash(state),now).run();if(consumed.meta.changes!==1)return json({error:'Expired or reused state'},400);
 const code=u.searchParams.get('code');if(!code)return json({error:'Authorization cancelled'},400);
 const r=await fetch('https://discord.com/api/v10/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,client_secret:env.DISCORD_CLIENT_SECRET,grant_type:'authorization_code',code,redirect_uri:callback})});
 if(!r.ok)return json({error:'Discord authorization failed'},502);
 const t=await r.json();if(typeof t.access_token!=='string'||!Number.isFinite(t.expires_in)||t.expires_in<1)return json({error:'Invalid token'},502);
 const id=random(),age=Math.min(3600,Math.floor(t.expires_in));if(valid(c.sm_session))await db.prepare('DELETE FROM sessions WHERE id=?').bind(await hash(c.sm_session)).run();
 await db.prepare('INSERT INTO sessions VALUES (?,?,?)').bind(await hash(id),await seal(t.access_token,env.TOKEN_KEY),now+age*1000).run();
 return redirect('/#servers',[cookie('sm_state','',0),cookie('sm_session',id,age)]);
 }
 if(req.method==='GET'&&u.pathname==='/api/guilds'){
 const s=valid(c.sm_session)?await db.prepare('SELECT token FROM sessions WHERE id=? AND expires>?').bind(await hash(c.sm_session),now).first():null;if(!s)return json({error:'Sign in required'},401);
 const token=await unseal(s.token,env.TOKEN_KEY);let guilds=[],after='0';for(let i=0;i<100;i++){const r=await fetch('https://discord.com/api/v10/users/@me/guilds?limit=200&after='+after,{headers:{Authorization:'Bearer '+token}});if(!r.ok)return json({error:'Discord request failed'},r.status===401?401:502);const page=await r.json();guilds.push(...page.filter(g=>g.owner===true||(BigInt(g.permissions)&8n)===8n).map(({id,name,icon})=>({id,name,icon})));if(page.length<200)return json({guilds});const next=page.reduce((a,g)=>BigInt(g.id)>BigInt(a)?g.id:a,after);if(next===after)break;after=next;}return json({error:'Pagination incomplete'},502);
 }
 if(req.method==='POST'&&u.pathname==='/api/logout'){if(req.headers.get('Origin')!==origin)return json({error:'Invalid origin'},403);if(valid(c.sm_session))await db.prepare('DELETE FROM sessions WHERE id=?').bind(await hash(c.sm_session)).run();return new Response(JSON.stringify({ok:true}),{headers:{'Content-Type':'application/json','Cache-Control':'no-store','Set-Cookie':cookie('sm_session','',0)}})}
 return json({error:'Not found'},404);
 }catch{return json({error:'Service unavailable'},502)}
}};