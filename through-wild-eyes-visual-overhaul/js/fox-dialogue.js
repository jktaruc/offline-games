// Each reply borrows the ears, muzzle, forearms and head of the animal
// already on screen. The same grips and background behaviour survive it.
import { MathUtils } from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';

const {smoothstep}=MathUtils;
const {sin,min}=Math;
const pulse=(t,a,b,c,d)=>smoothstep(t,a,b)*(1-smoothstep(t,c,d));

// Start listening as the call arrives, then answer in sequence. The young
// companion echoes a familiar voice a little earlier on the next visit.
export function foxReply(cue,quiet) {
  const {t,delay,duration,index,familiar,reply,kind}=cue;
  const u=t-delay;
  const weight=pulse(t,0,.28,duration-.43,duration);
  const yes=reply==='yes', alarm=yes && kind==='alarm';
  const food=yes && kind==='food', comfort=yes && kind==='comfort';
  const look=food ? pulse(u,.13,1.04,3.58,4.25) : 0;
  const sniff=food ? pulse(u,1.22,1.69,1.9,2.25)+pulse(u,2.71,3.2,3.4,3.8) : 0;
  const guard=reply==='no' ? pulse(u,0,.35,1.13,1.85) : 0;
  const tuck=comfort ? pulse(u,.08,1.21,3.56,4.36) : 0;
  const warning=alarm ? pulse(u,-.08,.28,1.61,2.23) : 0;
  const first=yes && kind==='groom' ? pulse(u,.17,.85,1.68,2.18) : 0;
  const second=yes && kind==='groom' ? pulse(u,2.23,2.75,3.7,4.28) : 0;
  function actor(i) {
    const lead=index===i;
    const a=u-(lead ? 0 : familiar ? .42 : .72);
    const b=t-(lead ? 0 : .21);
    const listen=pulse(b,0,.24,.51,.95);
    const check=pulse(a,0,.31,.75,1.22);
    const answer=yes && (kind==='contact'||alarm) ? pulse(a,0,.09,.17,.27)+pulse(a,.28,.38,.46,.6) : 0;
    const open=yes && kind==='play' ? pulse(a,.04,.56,.88,1.42)+pulse(a,1.6,2.1,2.44,3.1) : 0;
    const back=lead ? guard : .57*guard;
    const peek=reply==='wait' ? check : 0;
    const wash=lead?first:second, receive=lead?second:first;
    const side=i?-1:1;
    // The fruit grows on Pico's side. Either bat can notice it first,
    // but only Pico is within snout's reach of the top fig.
    const nudge=i ? 0 : sniff*(quiet ? .55 : 1);
    const stroke=wash*(quiet ? .55 : .5+.5*sin(11*a));
    const full=quiet ? .37 : 1;
    return {
      tilt:side*(.042*open-.113*back+.071*tuck-.076*warning)*full+
        side*((i?.273:.214)*wash+.134*receive)-(i?-.035*look:.131*nudge),
      fan:min(1,.026+full*(open*(.88+(quiet?0:.1*sin(13*a)))+(lead?.99:.24)*guard+.15*check)*(1-warning)),
      wrap:.62*tuck+.29*peek+.78*warning,
      pitch:-1.38-.13*nudge+.11*receive-.04*wash+.04*stroke+full*(.09*listen-.18*check-.29*warning),
      turn:side*(.31-.34*listen+.58*peek-.89*back+.45*open+1.05*wash-.16*receive+.37*tuck)*
        (1-look)-look*(i?1.04:.99)+full*warning*(lead?.93:-.76),
      tuck:.09*wash+.34*tuck+.16*peek,
      mouth:.82*answer+.91*stroke+.45*back,
      tongue:.97*stroke,
      ear:side*full*(listen-check+.68*answer),
      rest:.69*receive+.72*tuck,
    };
  }
  return {weight,look,sniff,brush:first+second,first:actor(0),second:actor(1)};
}

// The pup remains attached to its mother. It peeps back before she inclines
// her head to meet it and folds the membrane over its back.
export function nurseryReply(cue,quiet) {
  const {t,delay,duration,reply,kind}=cue;
  const u=t-delay;
  const weight=pulse(t,0,.27,duration-.4,duration);
  const alert=kind==='alarm'||reply==='no';
  const alarm=alert ? pulse(u,0,.31,1.73,2.32) : 0;
  const contact=reply==='yes' && kind==='contact';
  const chirp=a=>pulse(a,0,.12,.19,.33)+pulse(a,.35,.46,.51,.64);
  const mother=contact ? chirp(u) : 0;
  const pup=contact ? chirp(u-.61) : 0;
  const meet=contact ? pulse(u,.82,1.6,2.03,2.49) :
    !alert && reply==='yes' ? pulse(u,.12,1.32,3.24,4.28) : 0;
  const ear=(quiet?.4:1)*(pulse(t,0,.28,.49,.95)-pulse(u,.27,.68,.92,1.41));
  return {weight,alarm,mother,pup,meet,ear,quiet};
}
