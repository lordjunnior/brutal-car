const $=q=>document.querySelector(q), form=$('form'),[email]=form.querySelectorAll('input'),[from,to]=document.querySelectorAll('[type=date]'), period=$('select')
const statusLine=$('#status')
const key='brutal-car:admin:session', choice=key+':remember'
let session=null,seq=0
function stored(){
 try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function reset(message){
 ++seq;session=null
 $('main').hidden=true;form.hidden=false;statusLine.textContent=message
 for(const id of ['stats','days','groups'])$('#'+id).replaceChildren()
}
function persist(){
 try{
  if($('#keep').checked)localStorage.setItem(key,JSON.stringify(session))
  else localStorage.removeItem(key)
 }catch{
  $('#keep').checked=false
  statusLine.textContent='Armazenamento bloqueado. A sessão vale só nesta aba.'
 }
}
$('#keep').onchange=persist
async function post(path,data,access){
 const headers={apikey:BC.key,'Content-Type':'application/json'}
 if(access)headers.Authorization='Bearer '+access
 const r=await fetch(BC.url+path,{method:'POST',headers,body:JSON.stringify(data)})
 if(!r.ok)throw Object.assign(Error(r.status===429?'Aguarde antes de tentar novamente.':r.status>=500?'Serviço indisponível. Tente novamente.':'Acesso negado ou link expirado. Solicite um novo link.'),{status:r.status})
 return r.status===204?null:r.json()
}
function credentials(data){
 return {access:data.access_token,renew:data.refresh_token,until:Date.now()+1000*(Number(data.expires_in)||3600)}
}
async function renew(){
 if(!session||session.until>Date.now()+60000)return
 const saved=$('#keep').checked
 if(saved)session=stored()
 if(!session||session.until>Date.now()+60000)return
 const old=session
 const data=await post('/auth/v1/token?grant_type=refresh_token',{refresh_token:old.renew})
 if(session!==old)return
 session=credentials(data)
 if(saved&&stored()?.renew===old.renew)persist()
}
async function enter(){
 const params=new URLSearchParams(location.hash.slice(1))
 if(location.hash){
  history.replaceState(null,'',location.pathname)
  if(!params.get('access_token')||!params.get('refresh_token'))return reset('Link inválido ou expirado. Solicite um novo link.')
  session=credentials(Object.fromEntries(params))
  try{
   $('#keep').checked=Number(localStorage.getItem(choice))>Date.now()
   localStorage.removeItem(choice)
  }catch{}
 }else{
  session=stored()
  if(!session?.renew)return
  $('#keep').checked=true
 }
 form.hidden=true
 statusLine.textContent='Validando acesso…'
 await update()
 if(session&&!$('main').hidden)persist()
}
window.addEventListener('storage',e=>{
 if(session&&$('#keep').checked&&(e.key===key||e.key===null)){
  session=stored()
  if(!session)reset('Sessão encerrada.')
 }
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
form.onsubmit=async e=>{
 e.preventDefault()
 const button=form.querySelector('button')
 button.disabled=true
 try{
  try{localStorage.setItem(choice,$('#remember').checked?String(Date.now()+3600000):'0')}catch{}
  const dest='https://lordjunnior.github.io/brutal-car/painel.html'
  await post('/auth/v1/otp?redirect_to='+encodeURIComponent(dest),{email:email.value.trim(),create_user:true})
  statusLine.textContent='Abra seu e-mail e clique no link para entrar diretamente no painel.'
 }catch(err){statusLine.textContent=err.message}
 finally{button.disabled=false}
}
function add(parent,tag,value=''){let el=document.createElement(tag);el.textContent=value;parent.append(el);return el}
function draw({days,ranks,...stats}){
 for(let id of ['#stats','#days','#groups'])$(id).replaceChildren()
 for(let [k,v] of Object.entries(stats))add(add($('#stats'),'article',k),'b',v)
 let max=Math.max(1,...(days||[]).flatMap(x=>[x.visits,x.races]))
 for(let d=new Date(from.value+'T12:00Z');d<=new Date(to.value+'T12:00Z');d.setUTCDate(d.getUTCDate()+1)){
 let key=d.toISOString().slice(0,10),row=days?.find(x=>x.d===key),bar=add($('#days'),'div')
 let a=row?.visits||0,b=row?.races||0
 add(bar,'p',a+' / '+b)
 for(let n of [a,b])add(bar,'i').style.height=160*n/max+'px'
 add(bar,'p',key.slice(5).split('-').reverse().join('/'))
 }
 for(let name of ['Pilotos','Rádio • minutos','Plataformas','Dispositivos','FPS por dispositivo','País pelo idioma']){
 let card=add($('#groups'),'section'),list=(ranks||[]).filter(x=>x.g===name)
 add(card,'h2',name)
 if(!list.length)add(card,'p','Sem dados neste período')
 for(let row of list.slice(0,40)){
 const line=add(card,'div',row.k||'Desconhecido');add(line,'strong',row.n)
 let m=add(card,'meter');m.max=list[0].n||1;m.value=row.n
 }
 }
}
function range(){
 if(!+period.value)return
 to.value=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})
 from.valueAsNumber=to.valueAsNumber-(+period.value-1)*86400000
}
async function refresh(){
 if(!session)return
 await (navigator.locks?navigator.locks.request(key,renew):renew())
 if(!session)return
 const n=++seq
 range()
 if(!from.value||!to.value||to.value<from.value||to.valueAsNumber-from.valueAsNumber>365*86400000){statusLine.textContent='Escolha até 366 dias.';return}
 const result=await post('/rest/v1/rpc/bc_panel',{first_day:from.value,last_day:to.value},session.access)
 if(n!==seq)return
 form.hidden=true;$('main').hidden=false;draw(result)
 statusLine.textContent='Atualizado às '+new Date().toLocaleTimeString('pt-BR')+' • atualização a cada 30 s'
}
async function update(){
 try{await refresh()}catch(err){
  if([400,401,403].includes(err.status)){
   if(session&&stored()?.renew===session.renew)localStorage.removeItem(key)
   reset(err.message)
  }else{
   statusLine.textContent='Falha de conexão. Tentando novamente em 30 segundos.'
  }
 }
}
$('#exit').onclick=async()=>{
 const access=session?.access
 reset('Sessão encerrada neste navegador.')
 try{localStorage.removeItem(key);localStorage.removeItem(choice)}catch{}
 try{await post('/auth/v1/logout?scope=local',{},access)}
 catch{statusLine.textContent='Sessão removida deste navegador. Sem confirmação do servidor.'}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()})
period.onchange=$('#reload').onclick=update
from.onchange=to.onchange=()=>period.value='0'
setInterval(()=>{if(!document.hidden)update()},30000)
range()
enter()
