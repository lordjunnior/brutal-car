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
let renderWidth=navigator.maxTouchPoints?1080:1920
window.brutalSave = {
  setWidth(width) {
    if(renderWidth===width)return
    renderWidth=width
    requestAnimationFrame(fit)
  },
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
// Decode the game's short clips once. The audio thread schedules each voice independently of rendering.
const sounds=fetch('sounds.json?v=1.4.3').then(r=>r.json())
let ctx,master,score,musicBus,effectsBus,voiceBus,deck,serial=0,selected
const clips=new Map(),live=new Map()
function gain(parent,value){
  const g=ctx.createGain()
  g.gain.value=value
  g.connect(parent)
  return g
}
function ease(param,value,seconds=.025){
  const now=ctx.currentTime
  param.cancelScheduledValues(now)
  param.setValueAtTime(param.value,now)
  param.linearRampToValueAtTime(value,now+seconds)
}
async function initAudio(){
  ctx=new AudioContext({latencyHint:'interactive'})
  await ctx.resume()
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-6
  limiter.ratio.value=10
  limiter.knee.value=6
  limiter.connect(ctx.destination)
  master=gain(limiter,1)
  musicBus=gain(master,1)
  effectsBus=gain(master,1)
  voiceBus=gain(master,1)
  score=gain(musicBus,.39)
  await Promise.all(Object.entries(await sounds).map(async ([name,data])=>{
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
    clips.set(name,await ctx.decodeAudioData(bytes.buffer))
  }))
}
function stopCue(key){
  const old=live.get(key)
  if(!old)return
  live.delete(key)
  ease(old.gain.gain,0,.025)
  old.source.stop(ctx.currentTime+.03)
}
function cue(name,key,db,pitch=1){
  if(!clips.has(name))return
  if(key==='voice' && name==='whammy' && live.has(key))return
  stopCue(key)
  const source=ctx.createBufferSource()
  source.buffer=clips.get(name)
  source.loop=key==='engine'||key==='skid'
  source.playbackRate.value=pitch
  const volume=10**(db/20)
  const g=gain(key==='voice'?voiceBus:key==='stinger'?musicBus:effectsBus,0)
  source.connect(g)
  ease(g.gain,volume,.006)
  live.set(key,{source,gain:g,volume,pitch})
  source.onended=()=>{
    if(live.get(key)?.source===source)live.delete(key)
    source.disconnect()
    g.disconnect()
  }
  source.start()
}
function freeze(value){
  for(const [key,v] of live){
    if(key==='ui')continue
    ease(v.gain.gain,value?0:v.volume)
    v.source.playbackRate.value=value?0:v.pitch
  }
}
const players=[]
function player(){
  const audio=new Audio()
  const g=gain(score,0)
  ctx.createMediaElementSource(audio).connect(g)
  players.push({audio,g})
  return players.at(-1)
}
function retire(p){
  if(!p)return
  ease(p.g.gain,0,.22)
  clearTimeout(p.timer)
  p.timer=setTimeout(()=>p.audio.pause(),240)
}
window.brutalMusic={
  finished:false,
  cue,freeze,
  held:false,
  stopSpecial(){stopCue('stinger')},
  mix(music,effects,voices){
    ease(musicBus.gain,music/100)
    ease(effectsBus.gain,effects/100)
    ease(voiceBus.gain,voices/100)
  },
  drive(rate,sliding){
    const motor=live.get('engine')
    if(motor && Math.abs(motor.pitch-rate)>.006){
      motor.pitch=rate
      motor.source.playbackRate.setTargetAtTime(rate,ctx.currentTime,.04)
    }
    if(sliding!==live.has('skid')){
      if(sliding)cue('drift','skid',-21)
      else stopCue('skid')
    }
  },
  reset(){for(const k of live.keys())if(k!=='ui')stopCue(k)},
  select(file,seconds){
    this.finished=false
    const token=++serial
    const last=players.find(p=>p.audio===deck)
    const next=players.find(p=>p!==last)||player()
    selected=next.audio
    clearTimeout(next.timer)
    next.audio.pause()
    next.audio.src='../radio/'+encodeURIComponent(file)
    next.g.gain.cancelScheduledValues(ctx.currentTime)
    next.g.gain.value=0
    next.audio.onended=()=>{if(token===serial)this.finished=true}
    next.audio.onplaying=()=>{
      if(token!==serial)return
      next.audio.onplaying=null
      retire(last)
      deck=next.audio
      ease(next.g.gain,1,seconds)
    }
    if(!this.held)next.audio.play().catch(e=>{if(token===serial && e.name!=='AbortError')console.error('Rádio',e.name)})
  },
  pause(value){
    this.held=value
    if(value)players.forEach(p=>p.audio.pause())
    else if(selected && !selected.ended && selected.paused)selected.play().catch(()=>{})
  },
  mute(value){ease(master.gain,value?0:1)},
  duck(value){ease(score.gain,value ? .155 : .39,value ? .06 : .25)}
}
document.addEventListener('visibilitychange',()=>{
  if(!ctx)return
  if(document.hidden)ctx.suspend()
  else ctx.resume()
})
addEventListener('pagehide',()=>players.forEach(p=>p.audio.pause()))
const loaded = new Map()
async function loadBrutal(file) {
  const response = await fetch(file + '.bin?v=1.4.3')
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
  const scale = Math.min(devicePixelRatio,renderWidth/canvas.clientWidth,1080/canvas.clientHeight)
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
  await Promise.all([sounds,engine.init('brutal'),engine.preloadFile('brutal.pck','brutal.pck')])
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
      await initAudio()
      await engine.start({args:['--main-pack','brutal.pck']})
      splash.hidden = true
      canvas.focus()
    } catch(error) { fail(error) }
  }
}
prepare().catch(fail)
