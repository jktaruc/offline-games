import type Phaser from 'phaser'
import {Mystery} from './mystery'
import {sniff} from './scent'
import {el} from './input'
import {distance,pt,route} from './navigation'
import type {Player} from './player'
import type {Bantay} from './companion'
export class Investigation{
  story=new Mystery()
  slipper:Phaser.GameObjects.Image
  kitten:Phaser.GameObjects.Image
  particles:Phaser.GameObjects.Image[]
  private last=''
  constructor(scene:Phaser.Scene,hero:Player,dog:Bantay){
    this.slipper=scene.add.image(134,280,'slipper').setDepth(2).setScale(.68)
    scene.add.image(866,161,'basket').setDepth(1)
    this.kitten=scene.add.image(866,153,'kitten').setDepth(194)
    this.particles=Array.from({length:6},()=>scene.add.image(0,0,'paw').setDepth(390))
    el('task').onclick=()=>{
      el('task').blur()
      const dest=this.story.destination
      if(distance(hero.pos,dest)<69)el('talk').click()
      else hero.path=route(hero.pos,pt(dest.x+32,dest.y+23))
    }
    el("five").onclick=()=>{document.querySelector("dialog")!.close();dog.command("five",hero.pos)}
  }
  update(t:number,hero:Player,dog:Bantay){
    const q=this.story
    const task=el('task')
    const nearby=distance(hero.pos,q.destination)<69
    const label=(nearby?'':hero.pos.x>q.destination.x?'← ':'→ ')+q.title
    if(label!==this.last){
      task.textContent=label
      const title=document.createElement('h2')
      title.textContent='The Missing Slipper'
      el('case').replaceChildren(title,...[...q.notes,label].map(text=>{
        const p=document.createElement('p')
        p.textContent=text
        return p
      }))
      this.last=label
    }
    task.hidden=q.step==='free'||!el<HTMLInputElement>('hints').checked
    el('five').hidden=q.step!=='free'
    this.slipper.setVisible(q.step!=='free').setPosition(q.step==='return'?864:120,q.step==='return'?178:290)
    this.kitten.setVisible(q.step==='return'||q.step==='free')
    for(let j=0;j<this.particles.length;j++){
      const img=this.particles[j]
      if(q.step!=='choose'&&q.step!=='track'&&q.step!=='reference'){img.visible=false;continue}
      const lead=q.step==='track'?q.lead:j%2?'food':'familiar'
      const sample=sniff(dog.pos,lead)
      const age=(t*.66+j*.17)%1
      img.setTexture(lead==='food'?'smoke':'paw').setVisible(true).setScale(.6)
      img.setPosition(Math.round(dog.pos.x+sample.direction*(26+age*41)),Math.round(dog.pos.y-10-age*23+4*Math.sin(age*12)))
      img.alpha=Math.sin(age*Math.PI)*(.28+sample.strength*.7)
    }
  }
}
