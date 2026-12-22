import {distance,pt,type Point} from './navigation'
export const neighbours=[
  {name:'Ate Mila',pos:pt(101,281),line:'Magandang umaga! Is this your new friend? His ears are pointing in two directions!'},
  {name:'Tita Nena',pos:pt(-386,211),line:'Bantay knows the sound of a biscuit wrapper already. That’s quite a pair of ears.'},
  {name:'Kuya Jun',pos:pt(-223,225),line:'Those ears perk up every time the barbecue sizzles. Sorry, Bantay. These skewers are for people.'},
  {name:'Lola Luz',pos:pt(907,210),line:'Tara, rest a while! Even the kittens are asleep behind my pots.'},
  {name:'Nico',pos:pt(1100,259),line:'Want to play doubles? I’ll take the one with four feet!'}
]
export const nearestNeighbour=(p:Point,tracking=false)=>neighbours.find((n,i)=>
  distance(n.pos,p)<69 || (tracking && (i===2||i===3) && Math.abs(n.pos.x-p.x)<65))
export function locationName(x:number){
 if(x<-300)return 'Sari-sari Store'
 if(x<-45)return 'Barbecue Corner'
 if(x>1025)return 'Barangay Court'
 if(x>770)return 'Lola’s Garden'
 return 'Sampaguita Lane'
}
