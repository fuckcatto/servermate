// DOM adaptation of 21st.dev/@ibelick/components/prompt-input
const input = document.querySelector('#composer textarea')
const examples = ['Create a channel called highlights','Add a role called Designer','Post an embed saying Welcome to Northstar!']
function resizeInput() {
  input.style.height = 'auto'
  input.style.height = Math.min(input.scrollHeight,120)+'px'
}
input.oninput = resizeInput
input.onkeydown = e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    $('composer').requestSubmit()
  }
}
document.querySelectorAll('.choices button').forEach((button,index) => {
  button.onclick = () => {input.value=examples[index]; resizeInput(); input.focus()}
})
function addItem(text,kind='') {
  const item=document.createElement('div')
  item.textContent=text
  item.className=kind
  $('tree').append(item)
  if (!$("demo").hidden) item.scrollIntoView({block:'nearest'})
}
function resetDemo() {
  $('tree').replaceChildren()
  for(const text of ['#  general','#  announcements','@  Member']) addItem(text)
  input.value=''
  input.style.height='24px'
  $('feedback').textContent='Pick an example or type “Add channel music”.'
}
$('reset').onclick=resetDemo
resetDemo()
$('composer').onsubmit=e=>{
  e.preventDefault()
  const match=input.value.trim().match(/^(?:create|add|post|make)\s+(?:an?\s+)?(channel|role|embed)\s+(?:(?:called|named|saying)\s+)?(.+)$/i)
  if(!match){$('feedback').textContent='Use “Add channel music”, “Add role DJ” or “Post embed Hello”.';return}
  const kind=match[1].toLowerCase()
  let name=match[2].replace(/^[#@]/,'').trim()
  if(kind==='channel') name=name.toLowerCase().replace(/\s+/g,'-')
  const value=({channel:'#  ',role:'@  ',embed:''})[kind]+name
  if(!name||[...$('tree').children].some(x=>x.textContent.toLowerCase()===value.toLowerCase())){
    $('feedback').textContent='Choose a new, unique name or message.';return
  }
  addItem(value,kind)
  $('feedback').textContent='Added to the local demo. Reset to undo all changes.'
  input.value='';resizeInput()
}
// Canvas port of 21st.dev/@cult-ui/components/bg-animated-fractal-dot-grid.
// Use the original penguin raster as a mask and animate only during interaction.
const canvas=$('art'), ctx=canvas.getContext('2d')
const logo=document.querySelector('.mark img')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function initArt(){
  const size=1024, dotSpacing=12, waveRadius=240, waveIntensity=32
  canvas.width=canvas.height=size
  ctx.drawImage(logo,-290,-306,1660,1660)
  const pixels=ctx.getImageData(0,0,size,size).data
  let centerX=-500,centerY=-500,frame=0
  const dots=[]
  for(let x=2;x<size;x+=dotSpacing)for(let y=2;y<size;y+=dotSpacing){
    const mask=pixels[(y*size+x)*4]/255
    const fade=Math.max(0,1-Math.hypot(x-512,y-512)/520)
    const radius=mask>0.4?5.6:fade*2.3
    if(radius>.3)dots.push([x,y,radius,mask])
  }
  const ink=ctx.createLinearGradient(250,90,690,960)
  ink.addColorStop(0,'#fff');ink.addColorStop(.48,'#d8ceff');ink.addColorStop(1,'#8551ff')
  function draw(time){
    ctx.clearRect(0,0,size,size)
    for(const [x,y,r,mask] of dots){
      const distanceX=x-centerX,distanceY=y-centerY
      const distance=Math.sqrt(distanceX*distanceX+distanceY*distanceY)
      let dotX=x,dotY=y
      if(distance<waveRadius){
        const waveStrength=Math.pow(1-distance/waveRadius,2)
        const angle=Math.atan2(distanceY,distanceX)
        const waveOffset=Math.sin(distance*.05-time*.005)*waveIntensity*waveStrength
        dotX+=Math.cos(angle)*waveOffset
        dotY+=Math.sin(angle)*waveOffset
      }
      ctx.fillStyle=mask>.4?ink:'#9384ba'
      ctx.beginPath();ctx.arc(dotX,dotY,r,0,Math.PI*2);ctx.fill()
    }
    frame=centerX>=0?requestAnimationFrame(draw):0
  }
  canvas.onpointermove=e=>{
    if(reduced.matches||e.pointerType==='touch')return
    centerX=e.offsetX*size/canvas.clientWidth;centerY=e.offsetY*size/canvas.clientHeight
    if(!frame)frame=requestAnimationFrame(draw)
  }
  function stop(){centerX=centerY=-500;cancelAnimationFrame(frame);draw(0)}
  canvas.onpointerleave=stop
  window.addEventListener('hashchange',stop)
  stop()
}
if(logo.complete&&logo.naturalWidth)initArt()
else logo.addEventListener('load',initArt)
