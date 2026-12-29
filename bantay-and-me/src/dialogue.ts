import {el} from './input'
export function dialogue(speaker:string,line:string,choices:Record<string,()=>void>={}){
  const dialog=document.querySelector('dialog')!
  el('settings').hidden=el('journal').hidden=true
  el('conversation').hidden=false
  el('speaker').textContent=speaker
  el('speech').textContent=line
  el('choices').replaceChildren(...Object.entries(choices).map(([label,fn])=>{
    const b=document.createElement('button')
    b.className='panel'
    b.textContent=label
    b.onclick=()=>{dialog.close();fn()}
    return b
  }))
  if(!dialog.open)dialog.showModal()
}
