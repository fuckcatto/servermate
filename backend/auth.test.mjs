import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from './auth.mjs';
test('OAuth state, session, guild filtering, replay and logout',async()=>{
 const origin='https://example.test';let time=0;
 const handler=createHandler({clientId:'test',clientSecret:'secret',origin,now:()=>time,request:async(url)=>url.endsWith('/token')?Response.json({access_token:'private',expires_in:3600}):Response.json([{id:'1',name:'Admin',permissions:'8'},{id:'2',name:'Other',permissions:'0'}])});
 async function call(url,cookie='',method='GET',source=origin){let status,headers,body;await handler({url,method,headers:{cookie,origin:source}},{writeHead(s,h){status=s;headers=h},end(b){body=b}});return {status,headers,body}}
 assert.equal((await call('/api/guilds')).status,401);
 const start=await call('/api/auth/start');const state=new URL(start.headers.Location).searchParams.get('state');const cookie=start.headers['Set-Cookie'].split(';')[0];
 assert.equal((await call('/api/auth/callback?code=x&state='+state)).status,400);
 const finish=await call('/api/auth/callback?code=x&state='+state,cookie);assert.equal(finish.status,302);
 const session=finish.headers['Set-Cookie'][1].split(';')[0];assert.match(finish.headers['Set-Cookie'][1],/HttpOnly; Secure; SameSite=Lax/);
 assert.equal((await call('/api/auth/callback?code=x&state='+state,cookie)).status,400);
 assert.deepEqual(JSON.parse((await call('/api/guilds',session)).body).guilds,[{id:'1',name:'Admin'}]);
 assert.equal((await call('/api/logout',session,'POST','https://other.test')).status,403);
 assert.equal((await call('/api/logout',session,'POST')).status,200);
 assert.equal((await call('/api/guilds',session)).status,401);
});
