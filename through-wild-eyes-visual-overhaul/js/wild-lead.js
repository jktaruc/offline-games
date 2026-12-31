// One non-interactive tag for a learned route. The objective and compass
// remain usable when the companion is out of sight or taking shelter.
let tag;
let boxes=[], nextScan=0, owner=null, lastWidth=0, lastHeight=0;
function label() {
  const el=document.createElement('span');
  el.id='routeGuide';
  el.setAttribute('aria-hidden','true');
  el.style.cssText='position:fixed;left:0;top:0;z-index:3;pointer-events:none;white-space:nowrap;'+
    'padding:3px 10px;border:1px solid #4d3b1e;border-radius:14px;background:#ffda86;color:#20281b;'+
    'font:700 calc(12px * var(--ts,1))/1.2 system-ui,sans-serif;box-shadow:0 2px 5px #10190d66';
  const tip=document.createElement('i');
  tip.style.cssText='position:absolute;left:50%;bottom:-5px;transform:translateX(-50%);'+
    'border:5px solid transparent;border-top-color:#ffda86;border-bottom:0';
  el.append(document.createTextNode(''),tip);
  document.getElementById('marks').appendChild(el);
  return el;
}
export function drawLead(g,vec) {
  const company=g.pair?.company,trip=company?.trip;
  const child=g.growth?.visible && g.dyn.cur?.growth && !g.photo && !g.paused && !g.autopilot?.on && !g.blackout;
  const visitor=!child && !g.paused && !g.photo && g.park?.tag();
  if (!visitor && !child && (!trip?.guiding() || !g.dyn.cur?.family || company.warning || g.photo || g.paused ||
      g.autopilot?.on || g.blackout || g.animal.state!=='fly' || !company.plans[1].guide.active)) {
    if (tag && !tag.hidden) tag.hidden=true;
    if (owner) {owner=null;boxes=[];}
    return;
  }
  const friend=visitor?visitor.actor:child?g.growth.actor:company.members[1].a;
  const p=vec.copy(friend.pos);
  // Position a perched pupil's tag above the crest, not at its feet.
  const perched=(child || visitor) && (friend.state==='ground'||friend.state==='perch');
  if(perched)p.y+=.48*friend.sizeK;
  p.project(g.camera);
  const x=Math.round((p.x+1)*innerWidth*.5),y=Math.round((1-p.y)*innerHeight*.5);
  if (!tag) tag=label();
  if (p.z>1 || p.z< -1 || x<48 || x>innerWidth-48 || y<55 || y>innerHeight-14) {
    tag.hidden=true;return;
  }
  if (owner!==(visitor || (child?friend:trip)) || g.t>=nextScan || innerWidth!==lastWidth || innerHeight!==lastHeight) {
    owner=visitor || (child?friend:trip);nextScan=g.t+.15;lastWidth=innerWidth;lastHeight=innerHeight;
    tag.firstChild.nodeValue=visitor?visitor.name:child?(g.growth.control?.parent||g.growth.name):company.profiles[1].name;
    const panels='#status,#obj,#topR,#tb2,#toast.on,#prompt.on,#tip.on,#acts>button,#stickBase,#marker';
    boxes=Array.from(document.querySelectorAll(panels),e=>e.getBoundingClientRect());
  }
  // When the message row is above a flying bird, tuck its label below
  // instead. Keep the triangle pointing at the real animal in either case.
  const blocked=(top,bottom)=>top<4 || bottom>innerHeight-4 ||
    boxes.some(b=>b.width && b.left<x+46 && b.right>x-46 && b.top<bottom && b.bottom>top);
  const below=blocked(y-51,y-10);
  if (below && (perched || child && friend.state==='hang' || blocked(y+10,y+51))) {tag.hidden=true;return;}
  if (tag.hidden) tag.hidden=false;
  const tip=tag.lastChild;
  tip.style.bottom=below?'auto':'-5px';
  tip.style.top=below?'-5px':'auto';
  tip.style.transform=below?'translateX(-50%) rotate(180deg)':'translateX(-50%)';
  tag.style.transform='translate('+x+'px,'+(y+(below?18:-18))+'px) translate(-50%,'+(below?'0':'-100%')+')';
}
