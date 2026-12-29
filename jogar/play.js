'use strict'
const canvas = document.querySelector('canvas')
const meter = document.querySelector('progress')
const message = document.querySelector('#status')
const start = document.querySelector('#start')
const full = document.querySelector('#full')
const splash = document.querySelector('#splash')
const portrait=matchMedia('(pointer:coarse) and (orientation:portrait)')
portrait.addEventListener('change',()=>{
  if(portrait.matches && splash.hidden)window.dispatchEvent(new Event('blur'))
})
const saveKey = 'brutal-car:1:'
window.brutalSave = {
  read(key) {
    try { return localStorage.getItem(saveKey + key) || '' } catch { return '' }
  },
  write(key, data) {
    try {
      const old = this.read(key)
      if (old) localStorage.setItem(saveKey + key + '.bak', old)
      localStorage.setItem(saveKey + key, data)
      return true
    } catch { return false }
  }
}
// One media clock for the soundtrack, independent of the WebAssembly frame rate.
const deck = new Audio()
deck.volume = 0.4
let suspended = false
let desired = false
function resumeDeck(){
  if(!desired || suspended || document.hidden)return
  deck.play().catch(err=>{
    if(err.name==='NotAllowedError')document.addEventListener('pointerdown',resumeDeck,{once:true})
    else if(err.name!=='AbortError')console.error('Rádio Brutal',err.name)
  })
}
window.brutalMusic = {
  finished:false,
  select(file){
    this.finished=false
    deck.pause()
    deck.src='../radio/'+encodeURIComponent(file)
    deck.load()
    desired=true
    resumeDeck()
  },
  pause(value){suspended=value; if(value)deck.pause();else resumeDeck()},
  mute(value){deck.muted=value},
  duck(value){deck.volume=value?0.4*Math.pow(10,-8/20):0.4}
}
deck.onended=()=>{
  if(!deck.ended)return
  desired=false
  window.brutalMusic.finished=true
}
document.addEventListener('visibilitychange',()=>document.hidden?deck.pause():resumeDeck())
addEventListener('pagehide',()=>deck.pause())
const loaded = new Map()
async function loadBrutal(file) {
  const response = await fetch(file + '.bin?v=touch1')
  if (!response.ok) throw Error('Download indisponível: ' + file)
  const total = Number(response.headers.get('content-length'))
  let count = 0
  const track = new TransformStream({
    transform(chunk, controller) {
      count += chunk.length
      loaded.set(file, total ? count / total : 0)
      meter.value = Math.min(98, Math.floor([...loaded.values()].reduce((a,b)=>a+b,0)*49))
      message.textContent = meter.value < 98 ? 'Carregando • ' + meter.value + '%' : 'Preparando a pista…'
      controller.enqueue(chunk)
    }
  })
  const body = response.body.pipeThrough(track).pipeThrough(new DecompressionStream('gzip'))
  return new Response(body, {headers:{'Content-Type':file.endsWith('wasm')?'application/wasm':'application/octet-stream'}})
}
function fit() {
  const scale = Math.min(devicePixelRatio,(navigator.maxTouchPoints?1440:1920)/canvas.clientWidth,1080/canvas.clientHeight)
  canvas.width = Math.round(canvas.clientWidth*scale)
  canvas.height = Math.round(canvas.clientHeight*scale)
}
new ResizeObserver(fit).observe(canvas)
full.onclick = async () => {
  try { await document.documentElement.requestFullscreen() }
  catch { full.textContent = navigator.maxTouchPoints?'Tela cheia indisponível':'Use F11' }
  if (splash.hidden) canvas.focus()
}
function fail(error) {
  console.error(error)
  splash.hidden = false
  meter.hidden = true
  message.textContent = 'Falha ao carregar. Confira a conexão e o suporte a WebGL 2.'
  start.textContent = 'Tentar novamente'
  start.disabled = false
  start.hidden = false
  start.onclick = () => location.reload()
}
async function prepare() {
  if (!Engine.isWebGLAvailable(2) || !window.DecompressionStream) throw Error('WebGL 2 ou gzip indisponível')
  fit()
  const engine = new Engine({canvas, executable:'brutal', canvasResizePolicy:0, ensureCrossOriginIsolationHeaders:false,
    onExit:()=>location.replace('../')})
  await Promise.all([engine.init('brutal'),engine.preloadFile('brutal.pck','brutal.pck')])
  meter.value = 100
  message.textContent = 'Tudo pronto • 100%'
  start.hidden = false
  start.focus()
  start.onclick = async () => {
    start.disabled = true
    if(navigator.maxTouchPoints && document.fullscreenEnabled && !document.fullscreenElement){
      document.documentElement.requestFullscreen().catch(()=>{})
    }
    canvas.focus()
    try {
      await engine.start({args:['--main-pack','brutal.pck']})
      splash.hidden = true
      canvas.focus()
    } catch(error) { fail(error) }
  }
}
prepare().catch(fail)
