const drivers = [
  ['Mestre Tião','Trovão de Aço','4.500 kg • 4.000 HP','Chuva de Sucata Magnética','Puxe os rivais para perto e detone a sucata ao seu redor.'],
  ['Velha Carcomida','Opala Exorcista','1.500 kg • 1.900 HP','Almas Penadas','Três espíritos roubam vida e invertem a direção do rival.'],
  ['Blade 171','Paredão Móvel','1.900 kg • 2.400 HP','Grave Sísmico','Uma onda de grave empurra os rivais para fora da trajetória.'],
  ['Padre Severino','Extrema Unção','2.800 kg • 3.000 HP','Caixão-Torpedo','Dispare um caixão guiado que explode ao atingir o alvo.'],
  ['Zé do Gás','Botijão Turbinado','900 kg • 1.200 HP','Entrega Expressa','Quatro botijões quicam pela pista e deixam um rastro de fogo.'],
  ['Reigota','Interceptor V8','1.650 kg • 2.000 HP','Descarga V8','Dispare uma rajada perfurante. As chamas laterais dão impulso e queimam quem tentar passar.']
]
const el = id => document.getElementById(id)
const metal=el('metal'), song=el('song'), listen=el('listen')
for(const [key,label,versions] of [
  ['menu_garage','Oficina',4],['race_action','Pista & Combate',3],
  ['final_lap','Fúria Metal',4],['victory','Vitória',4],['defeat','Derrota',4],
  ['bonus_ze_do_gas','Zé do Gás',2],['bonus_carmela','Velha Carcomida',2]
]){
  for(let v=key==='bonus_carmela'?2:1;v<=versions;v++){
    song.add(new Option(label+' / 0'+v,'radio/'+key+'_v'+v+'.mp3'))
  }
}
function updatePlayer(){
  const active=!metal.paused
  el('station').classList.toggle('playing',active)
  listen.textContent=active?'Ⅱ':'▶'
  listen.title=active?'Pausar música':'Tocar música'
  listen.setAttribute('aria-label',listen.title)
}
async function playSong(){
  el('radioError').textContent=''
  if(metal.getAttribute('src')!==song.value)metal.src=song.value
  try{await metal.play()}
  catch(error){
    if(error.name!=='AbortError')el('radioError').textContent='Não foi possível tocar. Tente outra faixa.'
    updatePlayer()
  }
}
function skip(step){
  song.selectedIndex=(song.selectedIndex+step+song.length)%song.length
  playSong()
}
metal.onplay=metal.onpause=updatePlayer
metal.onended=()=>skip(1)
metal.ontimeupdate=()=>{
  const s=Math.floor(metal.currentTime)
  el('clock').value=[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')
}
listen.onclick=()=>metal.paused?playSong():metal.pause()
song.onchange=playSong
el('next').onclick=()=>skip(1)
el('prev').onclick=()=>skip(-1)
el('volume').oninput=()=>{metal.volume=el('volume').value/100}
el('volume').oninput()
addEventListener('pagehide',()=>metal.pause())
drivers.forEach(([name,car,stats,power,effect],i) => {
  const button = document.createElement('button')
  button.className='pilot'
  button.innerHTML = `<img alt="" src="p${i}.webp"><span>${name}</span>`
  el('grid').append(button)
  button.onclick = () => {
    el('pilotos').style.setProperty('--portrait', 'url(p'+i+'.webp)')
    el('pilotos').style.setProperty('--vehicle', 'url(v'+i+'.webp)')
    for(const b of el('grid').children) b.setAttribute('aria-pressed', b===button)
    el('car').src = `v${i}.webp`
    el('car').alt = car
    for(const [id,value] of Object.entries({driver:car,stats,power,effect})) el(id).textContent=value
  }
})
el('grid').children[1].click()
const clips = document.querySelectorAll('[data-gif]')
for(const img of clips) img.dataset.still=img.src
function animate(play){
  for(const img of clips) img.src=play?img.dataset.gif:img.dataset.still
  el('motion').textContent=play?'Parar GIFs':'Reproduzir GIFs'
  el('motion').onclick=()=>animate(!play)
}
animate(!matchMedia('(prefers-reduced-motion: reduce)').matches)
const viewer=document.querySelector('dialog')
for (const a of document.querySelectorAll('.photos a')) a.onclick=e=>{
  e.preventDefault()
  viewer.querySelector('img').src=a.href
  viewer.querySelector('img').alt=a.firstChild.alt
  viewer.showModal()
}
viewer.onclick=()=>viewer.close()

const cover=document.querySelector('.cover')
const sparks=document.querySelector('.sparks')
const motion=matchMedia('(prefers-reduced-motion:no-preference)')
const rush=el('rush')
const replay=el('replay')
let rolling=motion.matches
let inView=false
function roll(){
  if(inView && rolling)rush.play().catch(()=>{if(inView && rolling){rolling=false;roll()}})
  else rush.pause()
  replay.textContent=rolling?'Ⅱ':'▶'
  replay.setAttribute('aria-label',(rolling?'Pausar':'Reproduzir')+' corrida de fundo')
}
replay.onclick=()=>{rolling=!rolling;roll()}
motion.addEventListener('change',()=>{rolling=motion.matches;roll()})
new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting
  roll()
}).observe(rush)
for(let i=0;i<26;i++){
  const spark=document.createElement('i')
  const x=4+Math.random()*24, y=Math.random()*12-7
  spark.style.cssText=`--x:-${x}vw;--y:${y}vw;--angle:${-Math.atan(y/x)}rad;--size:${.2+Math.random()*1.2}vw;--time:${.55+Math.random()*1.25}s;--delay:-${i*.15}s`
  sparks.append(spark)
}
let queued=false
function updateDepth(){
  if(queued)return
  queued=true
  requestAnimationFrame(()=>{
    const distance=motion.matches && innerWidth>760 ? Math.min(innerWidth*.06,Math.max(0,scrollY)*.13) : 0
    cover.style.setProperty('--depth',distance+'px')
    queued=false
  })
}
addEventListener('scroll',updateDepth,{passive:true})
addEventListener('resize',updateDepth)
motion.addEventListener('change',updateDepth)
updateDepth()
const reveal=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
    entry.target.classList.add('enter')
    reveal.unobserve(entry.target)
  }
},{threshold:.08})
document.querySelectorAll('.showroom h2,.clips article,#grid,#spec,.photos a,#baixar .wrap').forEach(node=>reveal.observe(node))
el('grid').addEventListener('click',()=>{
  el('car').classList.remove('arrive')
  requestAnimationFrame(()=>requestAnimationFrame(()=>el('car').classList.add('arrive')))
})
