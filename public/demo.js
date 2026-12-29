// The demo applies supported requests to local sandbox data only.
const initial = () => ({
  categories: ['General'],
  channels: [{name:'general',category:'General'}],
  roles: [{name:'@everyone',permissions:'Default'}],
  embeds: []
})
let state = initial()
let changes = new Set()
const normalize = value => value.toLowerCase().replace(/^#/, '').trim().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g,'').slice(0, 40)
const cleanRole = value => value.trim().replace(/^["']|["']$/g,'').slice(0, 40)
function newPlan(request) {
  const after = structuredClone(state)
  const actions = []
  const changed = new Set()
  const addCategory = name => {
    if (after.categories.some(c => c.toLowerCase() === name.toLowerCase())) return
    after.categories.push(name)
    actions.push('Create category ' + name)
  }
  const addChannel = (name, category = 'General') => {
    const slug = normalize(name)
    if (!slug || after.channels.some(c => c.name === slug)) return
    addCategory(category)
    after.channels.push({name:slug, category})
    actions.push('Create #' + slug + ' in ' + category)
    changed.add('channel:' + slug)
  }
  const addRole = (name, permissions = 'Default') => {
    const role = cleanRole(name)
    if (!role || role.startsWith('@') || after.roles.some(r => r.name.toLowerCase() === role.toLowerCase())) return
    after.roles.push({name:role,permissions})
    actions.push('Create role ' + role)
    changed.add('role:'+role)
  }
  const addEmbed = (channel, message) => {
    if (!after.channels.some(c => c.name === channel)) addChannel(channel,'Welcome')
    const title = 'Welcome to Northstar!'
    const text = (message?.trim() || 'Glad you’re here! Introduce yourself in #general and enjoy the community.').slice(0,200)
    if (after.embeds.some(e => e.channel === channel && e.title === title && e.text === text)) return
    after.embeds.push({channel,title,text})
    actions.push('Post welcome embed in #' + channel)
    changed.add('embed:' + channel)
  }
  const input = request.trim().replace(/[.!?]+$/,'')
  if (/^(?:build|make|create|set up|setup) (?:me )?(?:a |an |my )?(?:gaming|game) server$/i.test(input)) {
    addChannel('welcome','Welcome')
    addChannel('rules','Welcome')
    addChannel('looking-for-group','Gaming')
    addChannel('game-chat','Gaming')
    addChannel('clips','Gaming')
    addRole('Moderator','Manage messages')
    addRole('Gamer')
    addEmbed('welcome')
  } else if (/^(?:build|make|create|set up|setup) (?:me )?(?:a |an |my )?community server$/i.test(input)) {
    addChannel('welcome','Welcome');addChannel('rules','Welcome');addChannel('announcements','Welcome')
    addChannel('introductions','General');addChannel('events','General')
    addRole('Moderator','Manage messages');addRole('Member');addEmbed('welcome')
  } else {
    let match
    if ((match = input.match(/^(?:add|create|make) (?:a )?(?:text )?channel(?: named| called)?\s+[#"'“”]?([a-z0-9_-][a-z0-9 _-]{0,39})["'“”]?$/i))) {
      addChannel(match[1])
    } else if ((match = input.match(/^(?:add|create|make)\s+#([a-z0-9_-]{1,40})$/i))) {
      addChannel(match[1])
    } else if ((match = input.match(/^(?:add|create|make) (?:a )?role(?: named| called)?\s+["'“”]?([a-z0-9][a-z0-9 _-]{0,39})["'“”]?$/i))) {
      addRole(match[1])
    } else if ((match = input.match(/^(?:post|send|create) (?:a )?(?:welcome )?embed(?: in\s+#?([a-z0-9_-]{1,40}))?(?:\s+(?:saying|with text)\s+(.{1,200}))?$/i))) {
      addEmbed(normalize(match[1] || 'welcome'), match[2])
    } else {
      return null
    }
  }
  return {after, actions, changed}
}

function renderServer() {
  const display = $('server-display')
  display.replaceChildren()
  for (const name of state.categories) {
    const entries = state.channels.filter(c => c.category === name)
    if (!entries.length) continue
    const group = element('div','','simple-group')
    group.append(element('span',name,'simple-label'))
    const children=element('div','','simple-items')
    for (const channel of entries) {
      const item = element('span','# ' + channel.name, 'channel-item' + (changes.has('channel:'+channel.name)?' new':''))
      children.append(item)
    }
    group.append(children)
    display.append(group)
  }
  const roles = state.roles.filter(r=>r.name!=='@everyone')
  if (roles.length) {
    const group = element('div','','simple-group')
    group.append(element('span','Roles','simple-label'))
    const children = element('div','','simple-items')
    roles.forEach(r=>children.append(element('span','@' + r.name,'role-item' + (changes.has('role:'+r.name)?' new':''))))
    group.append(children);display.append(group)
  }
  for (const message of state.embeds) {
    const group = element('div','','simple-group')
    group.append(element('span','Embed · #' + message.channel,'simple-label'))
    const embed = element('div','','simple-embed' + (changes.has('embed:'+message.channel)?' new':''))
    embed.append(element('strong',message.title),element('p',message.text))
    group.append(embed);display.append(group)
  }
}
function run(value) {
  const text=value.trim()
  if(!text) return
  const plan = newPlan(text)
  if(!plan) {
    $('server-summary').textContent='Try a gaming or community server, a new channel or role, or a welcome embed.'
    return
  }
  if(!plan.actions.length) {
    $('server-summary').textContent='Already exists. No changes made.'
    return
  }
  state=plan.after
  changes=plan.changed
  renderServer()
  $('server-summary').textContent='✓ '+plan.actions.length+(plan.actions.length===1?' change made.':' changes made.')
  $('prompt').value=''
  $('send').disabled=true
}
$('composer').addEventListener('submit',e=>{e.preventDefault();run($('prompt').value)})
$('prompt').addEventListener('input',()=>{$('send').disabled=!$('prompt').value.trim()})
$('reset').onclick=()=>{
  state=initial();changes=new Set();renderServer()
  $('prompt').value='Build a gaming server';$('send').disabled=false
  $('server-summary').textContent=''
}
renderServer()
