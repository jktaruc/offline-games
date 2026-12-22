import {el} from './input'
export function offline(save:()=>boolean){
  if(!import.meta.env.PROD||!('serviceWorker' in navigator))return
  const update=el<HTMLButtonElement>('update')
  const sw=navigator.serviceWorker
  let requested=false
  sw.addEventListener('controllerchange',()=>{
    if(requested){requested=false;location.reload()}
  })
  sw.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
    const check=()=>{
      if(!reg.waiting||!sw.controller)return
      update.hidden=false
      update.onclick=()=>{
        if(!save()||!reg.waiting)return
        requested=true
        update.disabled=true
        reg.waiting.postMessage('activate')
      }
    }
    check()
    const watch=()=>reg.installing?.addEventListener('statechange',check)
    watch()
    reg.addEventListener('updatefound',watch)
  }).catch(()=>el('status').textContent='Offline setup unavailable')
}
