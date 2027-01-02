// A name belongs to one animal across changes of family role. Decisions are
// made from real, reachable stops. Scores express preferences in metres.
function trait(name,description,trail,wait,comfort,first,second,third) {
  const cycle=Object.freeze([first,second,third]);
  const base={name,description,trail,wait,comfort,cycle,confident:false};
  return [Object.freeze(base),Object.freeze({...base,confident:true,
    trail:trail-.6,wait:wait*.55,comfort:comfort+.8})];
}
const shy=trait('Shy','Leaves a little space and rests quietly.',1.4,4.8,3,'rest','groom','rest');
const cautious=trait('Cautious','Hangs back and settles slowly.',.75,3.6,4,'groom','rest','play');
const adventurous=trait('Adventurous','Ranges ahead and greets from farther away.',-1.5,2.4,6,'groom','play','rest');
const playful=trait('Playful','Flies close and is first to play.',-.45,1.5,5,'play','rest','groom');
const cast=new Map([
  ['Wattle',adventurous],['Cloud',playful],['Nectar',cautious],['Silk',shy],
  // The first young animal should feel different from the first friend.
  ['Pip',shy],['Fig',adventurous]
]);
const types=[shy,cautious,adventurous,playful];

export function character(name) {
  let type=cast.get(name);
  if (!type) {
    // Lineage names, unlike the labels "young" and "parent", follow the animal.
    let id=0;
    for (const c of name) id=id*31+c.charCodeAt(0);
    type=types[id%types.length];
  }
  return type;
}

export function nature(name) {
  return character(name)[0].name;
}

const habits={
  Shy:'Prefers a quiet spot close to home.',
  Cautious:'Checks familiar places with food to spare.',
  Adventurous:'Looks for fresh food beyond the usual route.',
  Playful:'Looks for a meal close enough to share.'
};
export const habit=name=>habits[nature(name)];

// Only compare safe, landable choices. Care for a dependent outranks novelty.
// Trust changes how much a shy youngster will range, never the safety filters.
export function foodCost(trait,d,stock,known,together,confident=false,protecting=false) {
  if(protecting) return d*1.4+(known?0:55)+(stock<2?240:0);
  switch(trait) {
    case 'Shy':return d*(confident?1:1.65)+(known?0:35);
    case 'Cautious':return d+(known?0:55)+(stock<3?42:0);
    case 'Adventurous':return d*.65+(known?65:0)-stock*9;
    case 'Playful':return d*.6+together*.6+(stock<2?120:0);
    default:return d;
  }
}
