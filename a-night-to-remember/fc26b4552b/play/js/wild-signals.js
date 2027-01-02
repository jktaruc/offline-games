// Stylised calls, built from the park's existing noise source and Calls bus.
// Answer on the simulation clock, so a cancelled conversation stays silent.
const voices={
  contact:[.25,.7,.21],
  comfort:[.34,.81,.24],
  alarm:[.17,.57,.52,.19,.39],
  play:[.12,1.28,.42,.17,.35],
  groom:[.26,.9,.21],
  twig:[.13,1.16,.38,.22],
  food:[.24,1.14,.34,.24,.48],
};
export function signalSound(g,kind,reply=false,index=0) {
  const v=g.voices;
  if(!v?.burst || !voices[kind])return;
  const bird=g.animal.species.id==='cockatoo';
  const pan=reply ? (index ? .35 : -.35) : 0;
  const [width,sweep,volume,...offsets]=voices[kind];
  const base=(bird?2150:3850)*(reply ? index?1.18:.9 : 1)*(kind==='comfort'?.72:1);
  const level=volume*(reply?.77:1);
  for(const when of [0,...offsets]) {
    const dur=width*(bird?1:.61),f=base*(when?1.09:1);
    const bus='calls';
    v.burst({bus,when,pan,dur,f,q:bird?6:17,vol:level,sweep});
    v.burst({bus,when:when+.009,pan,dur:dur*.8,f:f*(bird?1.34:.72),q:bird?2:10,vol:level*.56,sweep});
  }
}

const calls={
  contact:['Soft call','You call softly'],
  play:['Invite play','You invite a game'],
  comfort:['Reassure','You give a quiet call'],
  groom:['Groom','You invite grooming'],
  food:['Food call','You call about food'],
  alarm:['Warn','You give a warning'],
  twig:['Offer twig','You offer a twig'],
  chase:['Chase','You invite a chase'],
};
const options={
  birds:['contact','play','twig','groom','food','alarm'],
  foxes:['contact','play','comfort','groom','food','alarm'],
  nursery:['contact','comfort','alarm'],
  company:['contact','play','comfort','groom','chase','alarm']
};
export const actionsFor=group=>options[group];
export function signalLabel(action,bird) {
  return bird && action==='groom'?'Preen':calls[action][0];
}
export function cueText(c) {
  if(!c.answering)return calls[c.action][1];
  const name=c.name;
  if(c.reply==='wait')return name+' watches. Try a soft call.';
  if(c.reply==='no')return name+' needs some space.';
  if(c.group==='nursery')return c.kind==='comfort'?'The pup nestles closer':
    c.kind==='alarm'?'Mother shelters her pup':'Mother and pup call back';
  if(c.action==='chase')return name+' is ready to chase!';
  switch(c.kind) {
    case 'alarm':return c.bird?'Crests up, looking around':'Ears up, wings drawn in';
    case 'contact':return name+' answers you';
    case 'comfort':return name+' relaxes';
    case 'twig':return 'Luma takes the twig';
    case 'food':return c.bird?'A gumnut to crack':'A fig to investigate';
    case 'play':return c.bird?name+' joins the dance':name+' stretches a wing';
    case 'groom':return c.group==='company'?(c.bird?'Preening together':'Grooming together'):
      c.bird?'Luma tidies Kip’s crest':'A gentle groom';
  }
}

// Address one animal at a time. A nervous animal can warm up through
// contact. A warning changes the next invitation for everyone in earshot.
export function response(action,who,aware,uneasy,repeating) {
  const calm=action==='contact'||action==='comfort';
  const careful=who==='Shy'||who==='Cautious';
  const ease=aware && !uneasy;
  const reply=calm||action==='alarm'?'yes':uneasy||repeating?'no':
    !ease && (who==='Shy' || (careful && action!=='food') || action==='groom' && who!=='Affectionate')?'wait':'yes';
  const delay=action==='alarm'?.57:reply==='no'?.84:ease?.77:careful?1.53:1.02;
  const duration=delay+(reply!=='yes'?2.4:action==='contact'||action==='alarm'?2.5:4.6);
  return {reply,delay,duration,familiar:ease};
}

export function signalVoice(kind,t,bird) {
  const voice=voices[kind];
  if(!voice || t<0)return 0;
  const span=voice[0]*(bird?1:.61);
  if(t<span)return 1;
  for(let i=3;i<voice.length;i++)if(t>=voice[i] && t<voice[i]+span)return 1;
  return 0;
}
