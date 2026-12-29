// A deterministic, browser-local sandbox. Requests are planned and validated against
// a shared state, then committed only after confirmation. There is no AI/API call.
const initial = () => ({
  categories: ['General'],
  channels: [{name:'general',category:'General'}],
  roles: [{name:'@everyone',permissions:'Default'}],
  embeds: []
})
let state = initial()
let history = []
let activeView = 'channels'
let selected = 'general'
let pending = null
let changes = new Set()
let summary = 'No changes yet.'
const normalize = value => value.toLowerCase().replace(/^#/, '').trim().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g,'').slice(0, 40)
const cleanRole = value => value.trim().replace(/^["']|["']$/g,'').slice(0, 40)
const viewButtons = [...document.querySelectorAll('[data-view]')]
function newPlan(request) {
  const after = structuredClone(state)
  const actions = []
  const changed = new Set()
  let nextView = 'channels', open = selected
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
    open = slug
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
    open = channel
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
      nextView = 'roles'
    } else if ((match = input.match(/^(?:post|send|create) (?:a )?(?:welcome )?embed(?: in\s+#?([a-z0-9_-]{1,40}))?(?:\s+(?:saying|with text)\s+(.{1,200}))?$/i))) {
      addEmbed(normalize(match[1] || 'welcome'), match[2])
    } else {
      return null
    }
  }
  return {after, actions, changed, nextView, open}
}
function assistant(message) {
  const line = element('div','','assistant-message')
  const mark = element('span','','mark')
  const img = document.createElement('img')
  img.src = 'penguin.png'
  img.alt = ''
  mark.append(img)
  const content = element('div')
  content.append(element('strong','Servermate'),element('p', message))
  line.append(mark, content)
  $('conversation').append(line)
  return content
}
function scrollChat() { $('conversation').scrollTop = $('conversation').scrollHeight }
function setInputs() {
  $('send').disabled = !!pending || !$('prompt').value.trim()
  document.querySelectorAll('[data-prompt]').forEach(b => b.disabled = !!pending)
  $('prompt').disabled = !!pending
  $('undo').disabled = !!pending || history.length === 0
}
function finishPlan(plan, status) {
  plan.card.querySelector('.plan-actions')?.remove()
  plan.card.append(element('div',status,'plan-status'))
  pending = null
  setInputs()
  scrollChat()
}
function request(value) {
  const text = value.trim().slice(0,240)
  if (!text || pending) return
  $('conversation').append(element('div',text,'user-message'))
  $('prompt').value = ''
  const plan = newPlan(text)
  if (!plan) {
    assistant('This sandbox supports gaming and community server setups, creating individual channels and roles, and posting welcome embeds. Try an example below or use “Create channel clips”.')
  } else if (!plan.actions.length) {
    assistant('Those items already exist or the name is invalid. No changes are needed.')
  } else {
    const content = assistant('Here is what I’ll change in Northstar. Review the plan before applying it.')
    const card = element('div','','plan')
    card.append(element('div',plan.actions.length + (plan.actions.length === 1 ? ' proposed change' : ' proposed changes'),'plan-title'))
    const list = element('ul','','plan-list')
    const groups = [
      ['Categories', 'Create category '],
      ['Channels', 'Create #'],
      ['Roles', 'Create role '],
      ['Messages', 'Post welcome embed in ']
    ]
    for (const [label, prefix] of groups) {
      const entries = plan.actions.filter(action => action.startsWith(prefix))
      if (!entries.length) continue
      const values = entries.map(action => {
        const rest = action.slice(prefix.length)
        if (label === 'Channels') return '#' + rest.split(' in ')[0]
        if (label === 'Messages') return 'Welcome embed in ' + rest
        return rest
      })
      const item = element('li')
      const detail = element('div')
      detail.append(element('strong', label + ' · ' + entries.length),
        element('span', values.join(', ')))
      item.append(detail)
      list.append(item)
    }
    const controls = element('div','','plan-actions')
    const apply = element('button','Apply changes','button primary')
    const cancel = element('button','Cancel','button secondary')
    apply.onclick = () => {
      if (pending !== plan) return
      history.push({state: structuredClone(state), selected, activeView, changes: [...changes], summary})
      state = plan.after
      changes = plan.changed
      activeView = plan.nextView
      selected = plan.open
      summary = plan.actions.length + (plan.actions.length===1?' change applied.':' changes applied.')
      finishPlan(plan,'✓ Applied to Northstar')
      assistant(summary + ' You can continue editing this server or undo the last change.')
      renderServer()
      scrollChat()
      if (window.matchMedia('(max-width: 740px)').matches) {
        document.querySelector('.server-pane').scrollIntoView({block:'start'})
      } else $('prompt').focus({preventScroll:true})
    }
    cancel.onclick = () => {
      if (pending !== plan) return
      finishPlan(plan,'Cancelled · no changes made')
      $('prompt').focus()
    }
    controls.append(apply,cancel)
    card.append(list,controls)
    content.append(card)
    plan.card = card
    pending = plan
  }
  setInputs()
  scrollChat()
}
function renderServer() {
  $('role-count').textContent = state.roles.length
  $('server-status').textContent = history.length ? 'Updated' : 'Ready'
  $('server-status').classList.toggle('changed', history.length > 0)
  $('server-summary').textContent = summary
  $('server-summary').classList.toggle('updated', history.length > 0)
  viewButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === activeView)))
  const display = $('server-display')
  display.replaceChildren()
  if (activeView === 'roles') {
    const list = element('div','','roles-panel')
    list.append(element('div','SERVER ROLES','group-heading'))
    state.roles.forEach(role => {
      const row = element('div','','role-line' + (changes.has('role:'+role.name)?' new':''))
      row.append(element('span','','role-dot'),element('span',role.name),element('small',role.permissions))
      list.append(row)
    })
    display.append(list)
    return
  }
  if (!state.channels.some(c => c.name === selected)) selected = state.channels[0].name
  const sidebar = element('div','','channel-sidebar')
  for (const category of state.categories) {
    const channels = state.channels.filter(c => c.category === category)
    if (!channels.length) continue
    const group = element('div','','channel-group')
    group.append(element('div','⌄ '+category,'group-heading'))
    channels.forEach(c => {
      const isNew = changes.has('channel:'+c.name)
      const button = element('button','','channel-row' + (isNew ? ' new' : ''))
      button.setAttribute('aria-label','#'+c.name)
      button.setAttribute('aria-pressed',String(c.name===selected))
      button.append(element('span','#','hash'),element('span',c.name))
      if (isNew) button.append(element('span','New','new-marker'))
      button.onclick = () => {selected=c.name;renderServer();[...$('server-display').querySelectorAll('.channel-row')].find(b=>b.getAttribute('aria-label')==='#'+c.name)?.focus({preventScroll:true})}
      group.append(button)
    })
    sidebar.append(group)
  }
  const main = element('div','','channel-main')
  main.append(element('div','# '+selected,'channel-header'))
  const messages = element('div','','channel-messages')
  messages.append(element('div','This is the start of #'+ selected +'.','channel-start'))
  state.embeds.filter(e=>e.channel===selected).forEach(e=>{
    const post = element('div','','chat-post')
    const author = element('div','','post-author')
    const mark = element('span','','mark')
    const img = document.createElement('img'); img.src='penguin.png';img.alt='';mark.append(img)
    author.append(mark,element('strong','Servermate'),element('span','BOT','bot-label'))
    const embed = element('div','','embed')
    embed.append(element('strong',e.title),element('p',e.text))
    post.append(author,embed);messages.append(post)
  })
  main.append(messages)
  display.append(sidebar,main)
}
$('composer').addEventListener('submit',e=>{e.preventDefault();request($('prompt').value)})
$('prompt').addEventListener('input',setInputs)
$('prompt').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();request($('prompt').value)}})
document.querySelectorAll('[data-prompt]').forEach(button=>button.onclick=()=>{
  if (!pending) { $('prompt').value=button.dataset.prompt;setInputs();$('prompt').focus() }
})
viewButtons.forEach(button=>button.onclick=()=>{activeView=button.dataset.view;renderServer()})
$('undo').onclick=()=>{
  if (pending || !history.length) return
  const prior=history.pop()
  state=prior.state;selected=prior.selected;activeView=prior.activeView;changes=new Set(prior.changes)
  summary='Last change undone.'
  assistant('Undid the last approved request.')
  renderServer();setInputs();scrollChat()
}
function reset() {
  state=initial();history=[];pending=null;changes=new Set();activeView='channels';selected='general';summary='No changes yet.'
  $('conversation').replaceChildren()
  $('prompt').value=''
  assistant('Northstar is a fresh server with one channel. Ask me to build a gaming server, add a channel or role, or post a welcome embed. Pick a suggestion to get started.')
  renderServer();setInputs()
}
$('reset').onclick=reset
reset()
