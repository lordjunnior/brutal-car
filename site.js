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
const collection=el('collection')
const albums=[
  ['Oficina', 'menu_garage',4],['Pista e combate','race_action',3],
  ['Fúria Metal','final_lap',4],['Vitória','victory',4],['Derrota','defeat',4],
  ...['tiao','carmela','kaboom','severino','ze_do_gas','reigota'].map((id,i)=>[drivers[i][0],'bonus_'+id,i===0?4:2])
]
const tracks=[]
for(const [i,[name,key,count]] of albums.entries()){
  if(i===0 || i===5){
    const group=document.createElement('optgroup')
    group.label=i?'Pilotos':'Trilha do jogo'
    collection.append(group)
  }
  collection.lastChild.append(new Option(name,i))
  for(let v=1;v<=count;v++)tracks.push({album:i,title:(i>=5?drivers[i-5][3]:name)+' / 0'+v,path:'radio/'+key+'_v'+v+'.mp3'})
}
function showAlbum(index){
  collection.value=tracks[index].album
  song.replaceChildren()
  tracks.forEach((t,n)=>{
    if(t.album===tracks[index].album)song.add(new Option(t.title,n))
  })
  song.value=index
}
showAlbum(0)
let pending=0
function updatePlayer(){
  const active=!!pending || !metal.paused
  el('station').classList.toggle('playing',active)
  listen.textContent=active?'Ⅱ':'▶'
  listen.title=active?'Pausar música':'Tocar música'
  listen.setAttribute('aria-label',listen.title)
}
function stopRadio(){
  clearTimeout(pending)
  pending=0
  metal.pause()
  updatePlayer()
}
function playSong(){
  pending=0
  el('radioError').textContent=''
  const path=tracks[song.value].path
  if(metal.getAttribute('src')!==path){
    metal.src=path
    metal.load()
  }
  metal.play().catch(error=>{
    if(error.name!=='AbortError' && metal.getAttribute('src')===path)
      el('radioError').textContent='Não foi possível tocar. Tente outra faixa.'
    updatePlayer()
  })
}
function choose(index){
  stopRadio()
  showAlbum(index)
  el('clock').value='00:00'
  pending=setTimeout(playSong,140)
  updatePlayer()
}
function skip(step){choose((Number(song.value)+step+tracks.length)%tracks.length)}
metal.onplay=metal.onpause=updatePlayer
metal.onended=()=>{if(!pending && metal.ended)skip(1)}
metal.ontimeupdate=()=>{
  if(pending)return
  const s=Math.floor(metal.currentTime)
  el('clock').value=[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')
}
listen.onclick=()=>metal.paused&&!pending?playSong():stopRadio()
collection.onchange=()=>choose(tracks.findIndex(t=>t.album===Number(collection.value)))
song.onchange=()=>choose(Number(song.value))
el('next').onclick=()=>skip(1)
el('prev').onclick=()=>skip(-1)
const volume=el('volume')
try{
  const saved=localStorage.getItem('brutal-car:site:volume')
  if(saved!==null)volume.value=saved
}catch{}
metal.volume=volume.value/100
volume.oninput=()=>{
  metal.volume=volume.value/100
  try{localStorage.setItem('brutal-car:site:volume',volume.value)}catch{}
}
addEventListener('pagehide',stopRadio)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRadio()})
document.querySelectorAll('a[href="jogar/"]').forEach(link=>link.addEventListener('click',stopRadio))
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
