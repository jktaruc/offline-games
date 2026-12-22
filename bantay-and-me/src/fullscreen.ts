import {el} from './input'
import {dialogue} from './dialogue'

// Safari on some devices only exposes the prefixed API, or only video fullscreen.
type WebKitDocument=Document & {webkitFullscreenElement?:Element; webkitExitFullscreen?:()=>void}
type WebKitRoot=HTMLElement & {webkitRequestFullscreen?:()=>void}

export function bindFullscreen(){
  const button=el<HTMLButtonElement>('fullscreen')
  const doc=document as WebKitDocument
  const root=document.documentElement as WebKitRoot
  const active=()=>Boolean(doc.fullscreenElement||doc.webkitFullscreenElement)
  const sync=()=>{
    button.setAttribute('aria-pressed',String(active()))
    button.title=active()?'Exit fullscreen':'Fullscreen'
    button.setAttribute('aria-label',button.title)
  }
  const unavailable=()=>{
    if(document.querySelector('dialog')!.open)return
    dialogue('Fullscreen','This browser can’t hide its bars here. Open the game in your browser, choose Add to Home Screen from Share or the browser menu, then launch it from there.')
  }
  button.onclick=async()=>{
    try{
      if(active()){
        if(doc.exitFullscreen)await doc.exitFullscreen()
        else doc.webkitExitFullscreen?.()
      }else if(root.requestFullscreen){
        await root.requestFullscreen({navigationUI:'hide'})
      }else if(root.webkitRequestFullscreen)root.webkitRequestFullscreen()
      else unavailable()
    }catch{unavailable()}
    sync()
  }
  doc.addEventListener('fullscreenchange',sync)
  doc.addEventListener('webkitfullscreenchange',sync)
  doc.addEventListener('webkitfullscreenerror',unavailable)
  sync()
}
