const $ = id => document.getElementById(id)
const servers = [
  {name:'Northstar', id:'100000000000000001', icon:'N', theme:'north', installed:true},
  {name:'Studio 404', id:'100000000000000002', icon:'404', theme:'studio', installed:false},
  {name:'Evergreen', id:'100000000000000003', icon:'E', theme:'evergreen', installed:false},
  {name:'The Arcade', id:'100000000000000004', icon:'A', theme:'arcade', installed:true}
]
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
$('privacy').onclick = () => modal('Privacy', ['This preview runs locally in your browser. It does not send information to Discord or an AI service. Your demo state resets on reload.', 'Copy ID copies a sample ID to your clipboard only when you choose it.'], 'Close')
$('continue').onclick = () => {
  const show = () => location.hash = 'servers'
  if ($('join').checked) modal('Community membership', ['In the live flow, Discord will request permission to add you to the official Servermate community. This preview joins nothing.'], 'View sample servers', show)
  else show()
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
    $('notice').textContent = 'Sample ID copied for ' + server.name + '.'
    setTimeout(() => button.textContent = 'Copy ID', 1800)
  } catch {
    modal('Copy sample ID', [server.id], 'Done')
  }
}
function renderServers() {
  const query = $('server-search').value.trim().toLowerCase()
  const matches = servers.filter(s => s.name.toLowerCase().includes(query))
  $('server-count').textContent = matches.length + (matches.length === 1 ? ' server' : ' servers')
  $('rows').replaceChildren(...matches.map(server => {
    const card = element('article', '', 'server-card' + (server.installed ? ' installed' : ''))
    const avatar = element('span', server.icon, 'avatar ' + server.theme)
    avatar.setAttribute('aria-hidden','true')
    const info = element('div', '', 'server-info')
    const status = element('small', server.installed ? 'Servermate is in!' : 'Servermate isn’t installed')
    status.prepend(element('span', '', 'status-dot'))
    info.append(element('strong', server.name), status)
    const button = element('button', server.installed ? 'Copy ID' : 'Add Bot', 'button ' + (server.installed ? 'secondary' : 'primary'))
    button.setAttribute('aria-label', button.textContent + ' · ' + server.name)
    button.onclick = () => server.installed ? copy(server, button) :
      modal('Add to ' + server.name + '?', ['This simulates installation on a sample server. No Discord permissions are requested.'], 'Simulate install', () => {
        server.installed = true
        renderServers()
        $('notice').textContent = 'Demo installation complete for ' + server.name + '.'
        const target = [...$('rows').querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Copy ID · ' + server.name)
        target?.focus()
      })
    card.append(avatar, info, button)
    return card
  }))
  if (!matches.length) $('rows').append(element('div','No servers match your search.','empty-search'))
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
}
renderServers()
window.addEventListener('hashchange',route)
route()
