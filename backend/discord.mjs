// Server-side Discord integration primitives. Never import into public/.
const API = 'https://discord.com/api/v10';
export function canManage(guild) {
  try { return guild.owner === true || (BigInt(guild.permissions) & 8n) === 8n; }
  catch { return false; }
}
export async function discord(path, token, kind='Bearer', init={}, request=fetch) {
  const response = await request(API+path, {...init, headers:{'Content-Type':'application/json', Authorization:kind+' '+token}});
  if (!response.ok) throw new Error('Discord request failed: '+response.status);
  return response.status===204 ? null : response.json();
}
export async function listManagedGuilds(accessToken, request=fetch) {
  const result=[];
  let after='0';
  for(let page=0;page<100;page++){
    const guilds=await discord('/users/@me/guilds?limit=200&after='+after,accessToken,'Bearer',{},request);
    if(!Array.isArray(guilds)) throw new Error('Invalid guild response');
    result.push(...guilds.filter(canManage).map(({id,name,icon})=>({id,name,icon})));
    if(guilds.length<200)return result;
    const next=guilds.reduce((max,g)=>BigInt(g.id)>BigInt(max)?g.id:max,after);
    if(next===after)throw new Error('Guild pagination stalled');
    after=next;
  }
  throw new Error('Guild pagination limit reached');
}
export async function createTextChannel({accessToken,botToken,guildId,name},request=fetch){
  if(!/^[0-9]{17,20}$/.test(guildId)||typeof name!=='string'||!/^[a-z0-9-]{1,100}$/.test(name))throw new Error('Invalid channel request');
  const guilds=await listManagedGuilds(accessToken,request);
  if(!guilds.some(g=>g.id===guildId))throw new Error('Guild authorization denied');
  return discord('/guilds/'+guildId+'/channels',botToken,'Bot',{method:'POST',body:JSON.stringify({name,type:0})},request);
}
