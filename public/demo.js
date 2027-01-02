// The example actions only modify the local sample server.
const initial = () => ({
  channels: [
    {name:'welcome',category:'Information'},
    {name:'rules',category:'Information'},
    {name:'general',category:'Community'},
    {name:'off-topic',category:'Community'}
  ],
  roles: [{name:'@everyone',permissions:'Default'},{name:'Member',permissions:'Default'}],
  embed: false,
  applied: new Set(),
  selected:'general'
})
let state = initial()
let history = []
const descriptions = {
  welcome: 'Introduce yourself and meet the community.',
  rules: 'Please respect other members and keep discussions in the appropriate channels.',
  general: 'This is where the community hangs out.',
  'off-topic': 'For everything that doesn’t fit in general.',
  'looking-for-group': 'Find people to play with.',
  'game-chat': 'Talk about the games you’re playing.',
  clips: 'Share highlights and funny moments.'
}
function showView(name) {
  state.selected = name
  renderServer()
  displaySelectedChannel()
}
function displaySelectedChannel() {
  document.querySelector('.channel-nav.active')?.focus({preventScroll:true})
}
function renderServer() {
  const display = $('server-display')
  display.replaceChildren()
  const sidebar = element('aside', '', 'channels-sidebar')
  sidebar.setAttribute('aria-label','Server channels')
  for (const name of [...new Set(state.channels.map(c=>c.category))]) {
    const group = element('div','','channel-group')
    group.append(element('span',name,'channel-category'))
    state.channels.filter(c=>c.category===name).forEach(c=>{
      const channel=element('button','','channel-nav'+(state.selected===c.name?' active':''))
      channel.type='button'
      channel.append(element('span','#','channel-symbol'), element('span',c.name))
      if(state.selected===c.name) channel.setAttribute('aria-current','true')
      channel.onclick=()=>showView(c.name)
      group.append(channel)
    })
    sidebar.append(group)
  }
  const roleButton=element('button','Roles','channel-nav role-nav'+(state.selected==='roles'?' active':''))
  roleButton.prepend(element('span','◉','channel-symbol'))
  if(state.selected==='roles') roleButton.setAttribute('aria-current','true')
  roleButton.onclick=()=>showView('roles')
  sidebar.append(roleButton)
  const content=element('div','','channel-content')
  const header=element('div','','channel-header')
  header.append(element('span',state.selected==='roles'?'◉':'#','channel-symbol'),element('strong',state.selected==='roles'?'Roles':state.selected))
  content.append(header)
  const body=element('div','','channel-body')
  if(state.selected==='roles') {
    const table=element('div','','role-list')
    for(const r of [...state.roles].reverse()) {
      const item=element('div','','role-row')
      item.append(element('span','','role-dot'+(r.name==='Moderator'?' mod':'')),element('strong',r.name),element('small',r.permissions))
      table.append(item)
    }
    body.append(table)
  } else {
    if(state.selected==='general') {
      const msg=element('div','','demo-message')
      const avatar=element('span','J','message-avatar user-avatar')
      const text=element('div','','message-copy')
      const sender=element('div','','message-sender')
      sender.append(element('strong','Jamie'),element('small','10:24 AM'))
      text.append(sender,element('p','Hey everyone! 👋'))
      msg.append(avatar,text)
      body.append(msg)
    }
    else if(state.selected==='welcome'&&state.embed) {
      const msg=element('div','','demo-message')
      const avatar=element('span','','message-avatar bot-avatar')
      const logo=element('img');logo.src='penguin.png';logo.alt='';avatar.append(logo)
      const text=element('div','','message-copy')
      const sender=element('div','','message-sender')
      sender.append(element('strong','Servermate'),element('small','APP','app-tag'))
      const embed=element('div','','welcome-embed')
      embed.append(element('strong','Welcome to Northstar!'),element('p','Glad you’re here. Read #rules, say hello in #general, and make yourself at home.'))
      text.append(sender,embed)
      msg.append(avatar,text)
      body.append(msg)
    } else {
      const empty=element('div','','channel-empty')
      empty.append(element('p',state.selected==='rules'?descriptions.rules:'No messages yet.'))
      body.append(empty)
    }
  }
  content.append(body)
  display.append(sidebar, content)
  document.querySelectorAll('[data-example]').forEach(btn=>{
    btn.disabled=state.applied.has(btn.dataset.example)
    btn.setAttribute('aria-pressed',String(btn.disabled))
  })
}
function applyExample(example) {
  if(state.applied.has(example)) return
  history.push(structuredClone(state))
  let message
  switch(example) {
    case 'channels':
      state.channels.push(...['looking-for-group','game-chat','clips'].map(name=>({name,category:'Gaming'})))
      state.selected='looking-for-group'
      message='Created 3 channels in Gaming.'
      break
    case 'role':
      state.roles.push({name:'Moderator',permissions:'Manage messages'})
      state.selected='roles'
      message='Created the Moderator role.'
      break
    case 'embed':
      state.embed=true
      state.selected='welcome'
      message='Posted a welcome embed in #welcome.'
      break
    default: return
  }
  state.applied.add(example)
  renderServer()
  $('undo') && ($('undo').disabled=false)
  $('server-summary').textContent='✓ '+message
}
document.querySelectorAll('[data-example]').forEach(btn=>btn.onclick=()=>applyExample(btn.dataset.example))
if($('undo')) $('undo').onclick=()=>{
  if(!history.length)return
  state=history.pop()
  renderServer()
  $('undo') && ($('undo').disabled=!history.length)
  $('server-summary').textContent='Last change undone.'
}
$('reset').onclick=()=>{
  history=[]
  $('undo') && ($('undo').disabled=true)
  state=initial()
  renderServer()
  $('server-summary').textContent=''
}
renderServer()
