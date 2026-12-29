const drivers = [
  ['Mestre Tião','Trovão de Aço','4.500 kg • 4.000 HP','Chuva de Sucata Magnética','Puxe os rivais para perto e detone a sucata ao seu redor.'],
  ['Dona Carmela','Opala Exorcista','1.500 kg • 1.900 HP','Almas Penadas','Três espíritos roubam vida e invertem a direção do rival.'],
  ['DJ Kaboom','Paredão Móvel','1.900 kg • 2.400 HP','Grave Sísmico','Uma onda de grave empurra os rivais para fora da trajetória.'],
  ['Padre Severino','Extrema Unção','2.800 kg • 3.000 HP','Caixão-Torpedo','Dispare um caixão guiado que explode ao atingir o alvo.'],
  ['Zé do Gás','Botijão Turbinado','900 kg • 1.200 HP','Entrega Expressa','Quatro botijões quicam pela pista e deixam um rastro de fogo.']
]
const el = id => document.getElementById(id)
drivers.forEach(([name,car,stats,power,effect],i) => {
  const button = document.createElement('button')
  button.className='pilot'
  button.innerHTML = `<img alt="" src="p${i}.webp"><span>${name}</span>`
  el('grid').append(button)
  button.onclick = () => {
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
