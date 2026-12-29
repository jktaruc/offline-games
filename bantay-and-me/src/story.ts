import {dialogue} from './dialogue'
import {neighbours} from './neighbours'
import {Mystery} from './mystery'
import {pt} from './navigation'
import {type Bantay} from './companion'
export function interact(id:number,q:Mystery,dog:Bantay){
  const {name,line}=neighbours[id]
  if(q.step==='free')return dialogue(name,id===0?'Both slippers accounted for! I left a little basket for the kitten.':line)
  if(id===0&&q.step==='meet'){
    return dialogue(name,'Magandang umaga! I’m trying to get to the market, but I seem to be one slipper short. Could you two help?',{
      'Where did you last see it?'(){
        dialogue(name,'By the barbecue cart. I stopped to buy a few skewers. Then I watered Lola’s flowers. Here’s the other slipper.',{
          'Let Bantay smell it'(){q.step='reference';dog.search(pt(136,303),'sniff',pt(120,290))}
        })
      }
    })
  }
  if(id===0&&q.step==='reference'){
    q.step='choose'
  }
  if(id===0&&q.step==='choose'){
    return dialogue('Two scents','Bantay’s nose twitches at the smoky breeze from the left. Then one ear lifts toward the flower pots on the right. Which way first?',{
      '← Smoke · barbecue cart'(){q.select('food');dog.search(pt(48,271),'tilt')},
      'Flowers · Lola’s porch →'(){q.select('familiar');dog.search(pt(149,270),'look')}
    })
  }
  if(q.step==='track'&&(id===2||id===3)){
    if(q.clues.includes(id===2?'food':'familiar'))return dialogue(name,'Bantay’s already checked here. Try the other scent!')
    if(id===2)return dialogue(name,'Something blue caught under my cart. Bantay’s nose is going like a little motor!',{
      'Check the blue strip'(){
        dog.search(pt(-160,214),'sniff')
        dialogue('A smoky surprise','It’s a blue wrapper, not a strap. Tiny paw prints cross the sauce stain. Whoever came here went east.',{
          'Record the paw prints'(){q.investigate(id)}
        })
      }
    })
    return dialogue(name,'Mila helped me with my flowers. See the tiny footprints? I thought a little bird had been hopping about.',{
      'Look beside the pots'(){
        dog.search(pt(944,224),'sniff')
        dialogue('A strange track','Four little toes, no claw marks. Beside them there’s a long groove, as if something was dragged across the soil.',{
          'Sketch the tracks'(){q.investigate(id)}
        })
      }
    })
  }
  if(id===3&&q.step==='deduce'){
    const solve=()=>interact(id,q,dog)
    return dialogue('What fits both clues?','A tiny visitor left prints in the sauce and a long mark by the pots. Who could move a slipper?',{
      'A bird flew off with it'(){dialogue(name,'Would a flying bird leave a long groove? Look for a little paw with four toes.',{'Look again':solve})},
      'A kitten dragged it here'(){q.step='lift';dog.search(pt(942,222),'dig',pt(867,161))},
      'Jun wrapped up the slipper'(){dialogue(name,'The wrapper was empty. What about those soft little paw prints?',{'Look again':solve})}
    })
  }
  if(id===3&&q.step==='lift'){
    return dialogue(name,'Bantay has found a gap beside the basket. I’ll move the pot. Can you lift the lid while he keeps watch?',{
      'Lift the lid together'(){
        q.step='return';dog.search(pt(941,243),'down',pt(867,161));dog.love=2
        dialogue('One very small bed','A kitten is curled up in Mila’s slipper. Bantay lies down quietly. Lola brings a soft towel and the kitten trades up to a bigger bed.')
      }
    })
  }
  if(id===0&&q.step==='return'){
    return dialogue(name,'Salamat! That little puspin has good taste. These really are my comfiest slippers. Can I teach Bantay something?',{
      'Offer a high five'(){
        q.step='free'
        dog.bond.add('The Missing Slipper · our first mystery')
        dog.command('five',neighbours[0].pos)
      }
    })
  }
  dialogue(name,line)
}
