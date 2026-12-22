import {type Lead} from './scent'
import {neighbours} from './neighbours'
export const steps=['meet','reference','choose','track','deduce','lift','return','free'] as const
export type Step=typeof steps[number]
export class Mystery{
  step:Step='meet'
  lead:Lead='food'
  clues:Lead[]=[]
  get tracking(){
    return this.step==='reference'||this.step==='choose'||this.step==='track'
  }
  get target(){
    if(this.tracking)return this.lead==='food'?2:3
    return this.step==='deduce'||this.step==='lift'?3:0
  }
  get title(){
    return {meet:'Meet Ate Mila',reference:'Smell the slipper',choose:'Compare scents',track:this.lead==='food'?'Find Kuya Jun':'Find Lola Luz',
      deduce:'Study the paw prints',lift:'Help Bantay search',return:'Return the slipper',free:'High five'}[this.step]
  }
  get notes(){
    const facts=this.clues.map(l=>l==='food'?'The blue strip was a wrapper. Tiny paw prints led away.':'Tiny paw prints and one long drag mark ended at Lola’s pots.')
    if(this.step==='meet')return ['A neighbour by the bench is waving to us.']
    return ['Ate Mila lost a blue slipper. The strap smells of smoke and flowers.',...facts,
      ...(this.tracking?['Pause or tap Sniff. Watch which way Bantay turns. Smoke curls up. Paw prints lead to familiar flowers.']:[]),
      ...(['free','return'].includes(this.step)?['A kitten was sleeping in the slipper!']:[])]
  }
  select(lead:Lead){
    if(this.step!=='choose'&&this.step!=='track')return
    this.lead=lead
    this.step='track'
  }
  investigate(id:number){
    if(this.step!=='track'||(id!==2&&id!==3))return
    const found=id===2?'food':'familiar'
    if(!this.clues.includes(found))this.clues.push(found)
    if(this.clues.length===2)this.step='deduce'
    else this.lead=found==='food'?'familiar':'food'
  }
  get destination(){return neighbours[this.target].pos}
}
