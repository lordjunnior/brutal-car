const $=q=>document.querySelector(q), form=$('form'),[email]=form.querySelectorAll('input'),[from,to]=document.querySelectorAll('[type=date]'), period=$('select')
const statusLine=$('#status')
let token='',seq=0
async function post(path,data){
 const headers={apikey:BC.key,'Content-Type':'application/json'}
 if(token)headers.Authorization='Bearer '+token
 const r=await fetch(BC.url+path,{method:'POST',headers,body:JSON.stringify(data)})
 if(!r.ok)throw Error(r.status===429?'Aguarde antes de solicitar outro link.':'Acesso negado ou link expirado. Solicite um novo link.')
 return r.status===204?null:r.json()
}
form.onsubmit=async e=>{
 e.preventDefault()
 const button=form.querySelector('button')
 button.disabled=true
 try{
  const dest='https://lordjunnior.github.io/brutal-car/painel.html'
  await post('/auth/v1/otp?redirect_to='+encodeURIComponent(dest),{email:email.value.trim(),create_user:true})
  statusLine.textContent='Abra seu e-mail e clique no link para entrar diretamente no painel.'
 }catch(err){statusLine.textContent=err.message}
 finally{button.disabled=false}
}
async function enter(){
 const params=new URLSearchParams(location.hash.slice(1))
 if(!location.hash)return
 history.replaceState(null,'',location.pathname)
 token=params.get('access_token')
 if(!token){statusLine.textContent='Link inválido ou expirado. Solicite um novo link.';return}
 form.hidden=true
 statusLine.textContent='Validando acesso…'
 try{await refresh()}
 catch(err){token='';form.hidden=false;statusLine.textContent=err.message}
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
 if(!token)return
 const n=++seq
 range()
 if(!from.value||!to.value||to.value<from.value||to.valueAsNumber-from.valueAsNumber>365*86400000){statusLine.textContent='Escolha até 366 dias.';return}
 const result=await post('/rest/v1/rpc/bc_panel',{first_day:from.value,last_day:to.value})
 if(n!==seq)return
 form.hidden=true;$('main').hidden=false;draw(result)
 statusLine.textContent='Atualizado às '+new Date().toLocaleTimeString('pt-BR')+' • atualização a cada 30 s'
}
function update(){refresh().catch(err=>statusLine.textContent=err.message)}
$('#exit').onclick=()=>{post('/auth/v1/logout',{}).catch(()=>{});location.reload()}
period.onchange=$('#reload').onclick=update
from.onchange=to.onchange=()=>period.value='0'
setInterval(()=>{if(!document.hidden)update()},30000)
range()
enter()
