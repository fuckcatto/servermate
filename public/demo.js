// Local change previews. Switching examples keeps each independent draft.
const presets = [
  {label:'Category',name:'Game night',items:['team-finder','match-chat','highlights']},
  {label:'Role',name:'Event host',items:['Create events','Send messages','Embed links']},
  {label:'Title',name:'Welcome to Northstar!',items:['Grab a role, introduce yourself in #general, and join us for game night on Friday.']}
]
let drafts, active=0
const tabs=[...document.querySelectorAll('.tabs button')]
function node(tag,text,cls=''){
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=text
  return el
}
function render(){
  const {name,items,applied}=drafts[active]
  const prompts=[
    'Create a “'+name+'” category with '+items.map(x=>'#'+x).join(', ')+'.',
    'Create the “'+name+'” role that can host events and post announcements.',
    'Post a welcome embed titled “'+name+'” in #welcome.'
  ]
  $('request').textContent=prompts[active]
  $('summary').textContent=applied?'Applied to demo':['1 category · 3 channels','1 role · 3 permissions','1 embed · #welcome'][active]
  const preview=$('preview')
  preview.classList.toggle('done',!!applied)
  preview.replaceChildren()
  const title=node('div','Northstar','server')
  title.prepend(node('span','N','north'))
  title.append(node('small',applied?'Updated':'Preview'))
  preview.append(title)
  const body=node('div','','content')
  if(active===0){
    body.append(node('b','⌄  '+name.toUpperCase()))
    items.forEach(item=>body.append(node('div','#   '+item,'line')))
  } else if(active===1){
    body.append(node('b','●   '+name,'role'))
    items.forEach(item=>body.append(node('div','✓   '+item,'line')))
  } else {
    const embed=node('div','','embed')
    embed.append(node('strong',name),node('div',items[0]))
    body.append(embed)
  }
  preview.append(body)
  $('apply').textContent=applied?'Undo changes':'Apply to demo'
  $('edit').textContent=applied?'Next example':'Edit details'
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===active)))
  document.querySelector('.tabs i').style.transform='translateX('+active*100+'%)'
}
function choose(index){active=index;render()}
tabs.forEach((tab,i)=>tab.onclick=()=>choose(i))
$('apply').onclick=()=>{drafts[active].applied=!drafts[active].applied;render()}
$('edit').onclick=()=>{
  const draft=drafts[active]
  if(draft.applied)return choose((active+1)%3)
  const fields=[]
  modal('Edit '+['channels','role','embed'][active],[],'Update preview',()=>{
    draft.name=fields[0].value.trim()
    if(active!==1)draft.items=fields.slice(1).map(f=>f.value.trim())
    render()
  })
  const labels=[draft.label,...[['Channel 1','Channel 2','Channel 3'],[],['Message']][active]]
  labels.forEach((label,i)=>{
    const field=document.createElement(active===2&&i?'textarea':'input')
    field.value=i?draft.items[i-1]:draft.name
    field.maxLength=active===2&&i?220:36
    const wrap=node('label',label,'field')
    wrap.append(field);$('body').append(wrap);fields.push(field)
    field.oninput=()=>{
      if(active===0&&i)field.value=field.value.toLowerCase().replace(/\s/g,'-').replace(/[^a-z0-9-]/g,'')
      const values=fields.map(x=>x.value.trim())
      const duplicate=active===0&&new Set(values.slice(1)).size!==3
      $('confirm').disabled=values.includes('')||duplicate
      $('confirm').textContent=duplicate?'Channel names must be unique':'Update preview'
    }
  })
  fields[0].focus()
}
$('reset').onclick=()=>{drafts=structuredClone(presets);choose(0)}
$('reset').click()
