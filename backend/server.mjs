import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {createHandler} from './auth.mjs';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const {DISCORD_CLIENT_ID:clientId,DISCORD_CLIENT_SECRET:clientSecret,PUBLIC_ORIGIN:origin,SESSION_DB,PORT='8080'}=process.env;
if(!clientId||!clientSecret||!origin||!SESSION_DB||new URL(origin).origin!==origin||!origin.startsWith('https://'))throw Error('Configure Discord credentials, HTTPS origin and persistent session DB');
process.umask(0o077);
const db=new DatabaseSync(SESSION_DB);
db.exec('CREATE TABLE IF NOT EXISTS state (bucket TEXT, id TEXT, value TEXT, PRIMARY KEY(bucket,id))');
function store(bucket){
 return {get size(){return db.prepare('SELECT count(*) AS n FROM state WHERE bucket=?').get(bucket).n},get(id){return JSON.parse(db.prepare('SELECT value FROM state WHERE bucket=? AND id=?').get(bucket,id||'')?.value??'null')},set(id,value){db.prepare('INSERT OR REPLACE INTO state VALUES (?,?,?)').run(bucket,id,JSON.stringify(value))},delete(id){return db.prepare('DELETE FROM state WHERE bucket=? AND id=?').run(bucket,id||'').changes>0},*[Symbol.iterator](){for(const row of db.prepare('SELECT id,value FROM state WHERE bucket=?').all(bucket))yield [row.id,JSON.parse(row.value)]}};
}
const handler=createHandler({clientId,clientSecret,origin,sessions:store('session'),pending:store('oauth')});
const root=resolve('public');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'};
createServer(async(req,res)=>{
 try{
 const path=new URL(req.url,origin).pathname;
 if(path.startsWith('/api/'))return await handler(req,res);
 if(req.method!=='GET'||!/^\/(?:[a-zA-Z0-9_.-]+)?$/.test(path)) {res.writeHead(404);return res.end();}
 const file=resolve(root,path==='/'?'index.html':path.slice(1));
 if(!file.startsWith(root+'/')||!mime[extname(file)]){res.writeHead(404);return res.end();}
 const data=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)],'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});res.end(data);
 }catch{res.writeHead(404);res.end();}
}).listen(Number(PORT),'0.0.0.0');
