import {clamp,type Point,distance,pt} from './navigation'
export type Lead='food'|'familiar'
type Scent={source:Point,age:number,strength:number,kind:Lead|'animal'|'object'|'environment'|'unknown'}
export const scents:Record<Lead,Scent>={
  food:{source:pt(-161,214),age:2,strength:1,kind:'food'},
  familiar:{source:pt(858,207),age:8,strength:.94,kind:'familiar'}
}
export function sample(trail:Scent,p:Point,interference:number){
  const dist=distance(p,trail.source)
  return {strength:clamp(trail.strength/(1+trail.age*.025+dist/260)-interference,0,1),
    direction:Math.sign(trail.source.x-p.x),kind:trail.kind}
}
export function sniff(p:Point,lead:Lead){
  const other=lead==='food'?'familiar':'food'
  return sample(scents[lead],p,sample(scents[other],p,0).strength*.22)
}
