const $ = id => document.getElementById(id)
const servers = [
  {name:'Northstar', id:'100000000000000001', installed:true},
  {name:'Studio 404', id:'100000000000000002', installed:false},
  {name:'Evergreen', id:'100000000000000003', installed:false}
]
const dialog = document.querySelector('dialog')
function modal(title, paragraphs, action, callback) {
  $("confirm").disabled=false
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
    'Link Discord to see servers you own or administer.',
    'Add Servermate to a server, then copy its ID into ChatGPT with the Servermate plugin enabled.',
    'Ask ChatGPT to create channels, roles or embeds. Servermate carries out approved changes. The demo uses a sample server.'
  ], 'Try the demo', () => location.hash = 'demo'))
$('privacy').onclick = () => modal('Privacy', [
  'This demo runs in your browser. It does not send data to Discord or store your selections after a reload.',
  'Copy ID writes a sample server ID to your clipboard when you choose it.'
], 'Close')
$('continue').onclick = () => {
  const show = () => location.hash = 'servers'
  if ($('join').checked) modal('Community membership', ['In the live flow, Discord will ask for permission to add you to the official Servermate community. This preview joins nothing.'], 'View sample servers', show)
  else show()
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
  $('rows').replaceChildren(...servers.map(server => {
    const row = document.createElement('div')
    row.className = 'row'
    row.innerHTML = '<span class="avatar" aria-hidden="true"></span><div class="details"><strong></strong><small></small></div><button class="pill"></button>'
    row.querySelector('.avatar').textContent = server.name[0]
    row.querySelector('strong').textContent = server.name
    row.querySelector('small').textContent = server.installed ? 'Servermate is in!' : 'Servermate isn’t installed'
    const button = row.querySelector('button')
    button.textContent = server.installed ? 'Copy ID' : 'Add Bot'
    button.setAttribute('aria-label', button.textContent + ' · ' + server.name)
    button.classList.add(server.installed ? 'ghost' : 'primary')
    button.onclick = () => server.installed ? copy(server, button) :
      modal('Add to ' + server.name + '?', ['This simulates installation on a sample server. No Discord permissions are requested.'], 'Simulate install', () => {
        server.installed = true
        renderServers()
        $('notice').textContent = 'Demo installation complete for ' + server.name + '.'
        $('rows').children[servers.indexOf(server)].querySelector('button').focus()
      })
    return row
  }))
}
function route() {
  const target = ['servers','connect','demo'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home'
  document.querySelectorAll('main section').forEach(section => section.hidden = section.id !== target)
  document.body.classList.toggle('inner', target !== 'home')
  $(target).querySelector('h1').focus({preventScroll:true})
  document.body.classList.toggle('demonstrating', target === 'demo')
  window.scrollTo(0,0)
}
renderServers()
window.addEventListener('hashchange',route)
route()
