import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canManage,createTextChannel} from './discord.mjs';
const guildId='123456789012345678';
test('administrator or owner only',()=>{assert.equal(canManage({permissions:'8'}),true);assert.equal(canManage({permissions:'16'}),false);assert.equal(canManage({owner:true}),true)});
test('unauthorized guild never triggers bot write',async()=>{let calls=0;await assert.rejects(createTextChannel({accessToken:'user',botToken:'bot',guildId,name:'general'},async()=>{calls++;return Response.json([{id:guildId,permissions:'0'}])}),/denied/);assert.equal(calls,1)});
test('authorized channel creation uses bot credential',async()=>{let calls=0;const result=await createTextChannel({accessToken:'user',botToken:'bot',guildId,name:'general'},async(url,init)=>{calls++;if(calls===1)return Response.json([{id:guildId,permissions:'8'}]);assert.equal(init.headers.Authorization,'Bot bot');assert.equal(init.method,'POST');assert.deepEqual(JSON.parse(init.body),{name:'general',type:0});return Response.json({id:'new'})});assert.equal(result.id,'new')});
