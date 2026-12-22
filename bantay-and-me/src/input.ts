import {pt, type Point} from './navigation'
import type { Action } from './companion'
export function el<T extends HTMLElement=HTMLElement>(id:string){return document.getElementById(id) as T}
interface PointerCallbacks {
 down(e:PointerEvent):boolean|void
 move(e:PointerEvent):void
 up():void
 cancel():void
}
declare global{
 interface Window{
  RoninMobileInput:{
   bindPointers(target:HTMLElement,callbacks:PointerCallbacks):void
   joystick(x:number,y:number,r:number):Point
   onReset(fn:()=>void):void
  }
 }
}
type Command=Action|'sniff'
const keys:Record<string,Command>={r:'sniff',c:'call',e:'pet',f:'play',x:'sit'}
export class Controls{
  keys=new Set<string>()
  stick=pt(0,0)
  dialog=document.querySelector('dialog')!
  constructor(command:(a:Command)=>void,reset:()=>void,memories:Set<string>){
    const controller=window.RoninMobileInput
    // Trackpad pinch arrives as Ctrl+wheel. Keep browser gestures in native menus.
    for(const surface of [el("game"),el("hud")]){
      surface.addEventListener("wheel",e=>{if(e.ctrlKey)e.preventDefault()},{passive:false})
      surface.addEventListener("dblclick",e=>e.preventDefault())
      surface.addEventListener("contextmenu",e=>e.preventDefault())
    }
    const pad=el('stick'),knob=pad.querySelector('b')!
    let held=false
    const clear=()=>{held=false;this.stick=pt(0,0);knob.style.transform=''}
    const move=(e:PointerEvent)=>{
      const b=pad.getBoundingClientRect(),r=b.width/2
      this.stick=controller.joystick(e.clientX-b.x-r,e.clientY-b.y-r,r*.7)
      knob.style.transform='translate('+this.stick.x*r*.66+'px,'+this.stick.y*r*.66+'px)'
    }
    controller.bindPointers(pad,{down:e=>{if(held)return false;held=true;move(e)},move,up:clear,cancel:clear})
    const release=()=>{this.keys.clear();clear();reset()}
    controller.onReset(release)
    const show=(journal=false)=>{
      release()
      el('memories').replaceChildren(...Array.from(memories,m=>{const li=document.createElement('li');li.textContent=m;return li}))
      el('conversation').hidden=true
      el('journal').hidden=!journal
      el('settings').hidden=journal
      this.dialog.showModal()
    }
    el('pause').onclick=()=>show()
    el('book').onclick=()=>show(true)
    el('close').onclick=el('resume').onclick=()=>this.dialog.close()
    el<HTMLInputElement>('big').onchange=()=>document.documentElement.style.setProperty('--size',el<HTMLInputElement>('big').checked?'1.2':'1')
    document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(b=>{
      const act=()=>{
        this.dialog.close()
        command(b.dataset.action as Command)
      }
      if(!b.closest('#hud')){b.onclick=act;return}
      // Multi-touch browsers can omit the compatibility click on the second contact.
      const touches=new Set<number>()
      let lastTouch=-Infinity
      b.onpointerdown=e=>{e.preventDefault();if(e.pointerType==='touch')touches.add(e.pointerId)}
      b.onpointercancel=e=>touches.delete(e.pointerId)
      b.onlostpointercapture=e=>touches.delete(e.pointerId)
      b.onpointerup=e=>{
        if(!touches.delete(e.pointerId))return
        lastTouch=performance.now()
        if(b.contains(document.elementFromPoint(e.clientX,e.clientY)))act()
      }
      b.onclick=e=>{if(!e.detail||performance.now()-lastTouch>650)act()}
      controller.onReset(()=>touches.clear())
    })
    window.addEventListener('keydown',e=>{
      if(this.dialog.open||e.ctrlKey||e.altKey||e.metaKey)return
      const k=e.key.toLowerCase()
      if(!e.repeat&&keys[k])command(keys[k])
      if(!e.repeat&&k===' ' && !(e.target instanceof HTMLButtonElement) && !el('talk').hidden){e.preventDefault();el('talk').click()}
      if(k==='escape'){e.preventDefault();show();return}
      this.keys.add(k)
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()))
  }
  axis(){
    const on=(a:string,b:string)=>Number(this.keys.has(a)||this.keys.has(b))
    const x=on('d','arrowright')-on('a','arrowleft'),y=on('s','arrowdown')-on('w','arrowup')
    const n=Math.hypot(x,y)
    return n?pt(x/n,y/n):this.stick
  }
}
