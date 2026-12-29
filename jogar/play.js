'use strict'
const canvas = document.querySelector('canvas')
const meter = document.querySelector('progress')
const message = document.querySelector('#status')
const start = document.querySelector('#start')
const full = document.querySelector('#full')
const splash = document.querySelector('#splash')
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
const loaded = new Map()
async function loadBrutal(file) {
  const response = await fetch(file + '.bin?v=grid6')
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
  const scale = Math.min(devicePixelRatio,1920/canvas.clientWidth,1080/canvas.clientHeight)
  canvas.width = Math.round(canvas.clientWidth*scale)
  canvas.height = Math.round(canvas.clientHeight*scale)
}
new ResizeObserver(fit).observe(canvas)
full.onclick = async () => {
  try { await document.documentElement.requestFullscreen() }
  catch { full.textContent = 'Use F11' }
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
    canvas.focus()
    try {
      await engine.start({args:['--main-pack','brutal.pck']})
      splash.hidden = true
      canvas.focus()
    } catch(error) { fail(error) }
  }
}
prepare().catch(fail)
