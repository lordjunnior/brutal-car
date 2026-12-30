const BC={"url":"https://ytdumnjzpmiccfweqgxr.supabase.co","key":"sb_publishable_cdSbcwPO0Kwb9iCH4XFrtw_eYjNgfmD"}
window.brutalVisitor=crypto.randomUUID?.()||''
try{
 const key="brutal-car:metrics"
 window.brutalVisitor=localStorage.getItem(key)||window.brutalVisitor
 localStorage.setItem(key,window.brutalVisitor)
}catch{}
if(document.querySelector('#metal') && BC.url){
 const player=document.querySelector('#metal')
 function emit(event,label='',amount=0){
 const data={visitor:window.brutalVisitor,app:'Site',model:matchMedia('(pointer:coarse)').matches?'Celular / tablet':'Desktop',region:new Intl.Locale(navigator.language).region||'',event,label,amount}
 fetch(BC.url+'/rest/v1/rpc/bc_event',{method:'POST',keepalive:true,headers:{apikey:BC.key,'Content-Type':'application/json'},body:JSON.stringify(data)}).catch(()=>{})
 }
 emit('visit')
 let start=0,title=''
 function flush(){
 if(start)emit('music',title,Math.min(60,Math.round((performance.now()-start)/1000)))
 start=0
 }
 function begin(){flush();start=performance.now();title=document.querySelector('#song').selectedOptions[0]?.text||'Rádio'}
 player.addEventListener('playing',begin)
 for(const event of ['pause','waiting','ended'])player.addEventListener(event,flush)
 window.addEventListener('pagehide',flush)
 setInterval(()=>{if(!document.hidden)emit('pulse');if(start)begin()},30000)
 for(const a of document.querySelectorAll('a[href*="/download/"]'))a.addEventListener('click',()=>emit('download',a.href.endsWith('.apk')?'Android':'Windows'))
}