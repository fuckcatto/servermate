const $ = id => document.getElementById(id)
let servers = []
let serverStatus = "Connect Discord to view your servers."
const dialog = document.querySelector('dialog')
function modal(title, paragraphs, action, callback) {
  $('title').textContent = title
  $('body').replaceChildren(...paragraphs.map(text => {
    const p = document.createElement('p')
    p.textContent = text
    return p
  }))
  $('confirm').textContent = action
  $('confirm').onclick = () => { dialog.close(); callback?.() }
  dialog.showModal()
}
$('close').onclick = () => dialog.close()
document.querySelectorAll('[data-guide]').forEach(button => button.onclick = () =>
  modal('How it works', [
    'Link Discord to find servers you own or administer.',
    'Add Servermate to your server, then copy its ID into ChatGPT with the Servermate plugin enabled.',
    'Ask ChatGPT to make a change. The local demo shows the result using sample data.'
  ], 'Try the demo', () => location.hash = 'demo'))
$('privacy').onclick = () => modal('Privacy', ['The demo runs locally. Live sign-in uses Discord OAuth and server-side sessions.', 'Copy ID copies a server ID only when you choose it.'], 'Close')
$('continue').onclick = async () => {
 const button=$('continue');button.disabled=true
 try {
 const r=await fetch('/api/guilds',{cache:'no-store'})
 if(r.status!==401&&!r.ok)throw Error()
 if(!(r.headers.get('content-type')||'').includes('application/json'))throw Error()
 location.href='/api/auth/start'
 }catch{modal('Discord connection unavailable',['The live backend has not been connected to this website yet. You can still try the interactive demo.'],'Try demo',()=>location.hash='demo')}
 finally{button.disabled=false}
}
$('logout').onclick=async()=>{try{const r=await fetch('/api/logout',{method:'POST'});if(!r.ok)throw Error();++loadVersion;servers=[];$('logout').hidden=true;location.hash='connect'}catch{ $('notice').textContent='Sign out failed. Try again.' }}
let loadVersion=0
async function loadServers(){
 const version=++loadVersion;servers=[];serverStatus='Loading servers…';renderServers()
 try{
 const r=await fetch('/api/guilds',{cache:'no-store'})
 if(version!==loadVersion)return
 if(r.status===401){serverStatus='Connect Discord to view your servers.';$('logout').hidden=true;return}
 if(!r.ok)throw Error()
 const data=await r.json()
 servers=data.guilds.map(g=>({...g,icon:g.name.slice(0,1),theme:'north'}))
 serverStatus='No manageable servers found.';$('logout').hidden=false
 }catch{serverStatus='Live backend unavailable. Try again later.'}
 finally{if(version===loadVersion)renderServers()}
}
function element(tag, text = '', className = '') {
  const e = document.createElement(tag)
  e.textContent = text
  e.className = className
  return e
}
async function copy(server, button) {
  try {
    await Promise.race([navigator.clipboard.writeText(server.id), new Promise((_, reject) => setTimeout(reject, 1800))])
    button.textContent = 'Copied!'
    $('notice').textContent = 'Server ID copied for ' + server.name + '.'
    setTimeout(() => button.textContent = 'Copy ID', 1800)
  } catch {
    modal('Copy server ID', [server.id], 'Done')
  }
}
function renderServers() {
  const query = $('server-search').value.trim().toLowerCase()
  const matches = servers.filter(s => s.name.toLowerCase().includes(query))
  $('rows').replaceChildren(...matches.map(server => {
    const card = element('article', '', 'server-card' + (server.installed ? ' installed' : ''))
    const avatar = element('span', server.icon, 'avatar ' + server.theme)
    avatar.setAttribute('aria-hidden','true')
    const info = element('div', '', 'server-info')
    const status = element('small', 'Administrator access')
    status.prepend(element('span', '', 'status-dot'))
    info.append(element('strong', server.name), status)
    const button = element('button', 'Copy ID', 'button ' + ('secondary'))
    button.setAttribute('aria-label', button.textContent + ' · ' + server.name)
    button.onclick = () => copy(server, button)
    card.append(avatar, info, button)
    return card
  }))
  if (!matches.length) $('rows').append(element('div',servers.length?'No servers match your search.':serverStatus,'empty-search'))
}
$('server-search').addEventListener('input', renderServers)
function route() {
  const hash = location.hash.slice(1)
  const target = ['servers','connect','demo'].includes(hash) ? hash : 'home'
  document.querySelectorAll('main>section').forEach(section => section.hidden = section.id !== target)
  document.querySelectorAll('[data-route]').forEach(a => {
    if (a.dataset.route === target) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  })
  document.body.dataset.page = target
  $(target).querySelector('h1').focus({preventScroll: true})
  window.scrollTo(0, 0)
  if(target==='servers')loadServers()
}
renderServers()
window.addEventListener('hashchange',route)
route()
