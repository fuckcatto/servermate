// Local examples: each approved action modifies one shared sample server.
const examples = [
  {
    prompt: 'Create a Gaming category with team-finder, match-chat, and highlights channels in Northstar.',
    response: 'Created the Gaming category and all 3 text channels.',
    summary: '3 channels added'
  },
  {
    prompt: 'Create an Event Host role that can create events and send messages in Northstar.',
    response: 'Created @Event Host with permission to create events and send messages.',
    summary: '1 role added'
  },
  {
    prompt: 'Post a welcome embed in #welcome inviting new members to introduce themselves.',
    response: 'Posted the welcome embed in #welcome.',
    summary: '1 embed posted'
  }
]
let active = 0
const applied = [false, false, false]
const exampleButtons = Array.from(document.querySelectorAll('[data-example]'))
function el(tag, text, className = '') {
  const element = document.createElement(tag)
  element.textContent = text
  element.className = className
  return element
}
function group(label, entries) {
  const section = el('div', '', 'server-group')
  section.append(el('div', label, 'group-label'))
  entries.forEach(([icon, text, isNew]) => {
    const row = el('div', '', 'server-row' + (isNew ? ' added' : ''))
    row.append(el('span', icon, 'row-icon'), el('span', text))
    if (isNew) row.append(el('span', 'New', 'row-new'))
    section.append(row)
  })
  return section
}
function render() {
  const done = applied[active]
  $('request').textContent = examples[active].prompt
  $('result').textContent = done ? examples[active].response : 'Ready to run this request.'
  $('answer').classList.toggle('complete', done)
  $('run').disabled = done
  $('run').textContent = done ? '✓ Completed' : 'Run example →'
  $('undo').hidden = !done
  $('server-state').textContent = done ? 'Updated' : 'Before'
  $('server-state').classList.toggle('updated', done)
  $('summary').textContent = done ? '✓ ' + examples[active].summary : 'Run the example to see the change.'
  exampleButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)))
  const view = $('preview')
  view.replaceChildren()
  if (active === 0) {
    view.append(group('⌄  INFORMATION', [['#', 'welcome'], ['#', 'announcements']]),
      group('⌄  COMMUNITY', [['#', 'general'], ['#', 'media']]))
    if (applied[0]) view.append(group('⌄  GAMING', [['#', 'team-finder', true], ['#', 'match-chat', true], ['#', 'highlights', true]]))
    else view.append(el('div', 'The Gaming category will appear here.', 'placeholder'))
  } else if (active === 1) {
    view.append(group('SERVER ROLES', [['●', 'Admin'], ['●', 'Moderator'], ['●', 'Member'], ...(applied[1] ? [['●', 'Event Host', true]] : [])]))
    if (applied[1]) {
      view.append(group('EVENT HOST PERMISSIONS', [['✓', 'Create events'], ['✓', 'Send messages']]))
    } else view.append(el('div', 'The new role will appear here.', 'placeholder'))
  } else {
    view.append(el('div', '# welcome', 'channel-title'), el('div', 'Welcome to #welcome. This is the start of the channel.', 'empty-message'))
    if (applied[2]) {
      const post = el('div', '', 'post')
      const author = el('div', '', 'post-author')
      const logo = el('img', '', 'bot-icon')
      logo.src = 'penguin.png'
      logo.alt = ''
      author.append(logo, el('strong', 'Servermate'), el('span', 'BOT', 'bot-label'))
      const embed = el('div', '', 'embed added')
      embed.append(el('strong', 'Welcome to Northstar!'), el('p', 'Glad you’re here. Introduce yourself in #general and check out #announcements for updates.'))
      post.append(author, embed)
      view.append(post)
    } else view.append(el('div', 'The welcome message will appear here.', 'placeholder'))
  }
}
exampleButtons.forEach((button, i) => button.onclick = () => { active = i; render() })
$('run').onclick = () => {
  applied[active] = true
  render()
  if (window.matchMedia('(max-width: 760px)').matches) {
    const panel = $('preview').closest('.demo-panel')
    panel.tabIndex = -1
    panel.focus({preventScroll: true})
    panel.scrollIntoView({block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
  } else $('undo').focus()
}
$('undo').onclick = () => { applied[active] = false; render(); $('run').focus() }
$('reset').onclick = () => { applied.fill(false); active = 0; render() }
render()
