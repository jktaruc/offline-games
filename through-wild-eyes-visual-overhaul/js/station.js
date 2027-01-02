// Exhibition is a launch surface for the same Game. Each visit gets a new
// document, a new in-memory profile and exactly one engine and event graph.
const HOME = 'https://jktaruc.github.io/offline-games/through-wild-eyes-visual-overhaul/';
// Generated offline from HOME with python-qrcode, M correction, four-unit margin.
const badge = '<svg aria-label="Scan to play at home" role="img" viewBox="0 0 45 45" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="#071a20" d="M4 4h7v1H4zM15 4h1v1H15zM17 4h2v1H17zM20 4h2v1H20zM27 4h1v1H27zM29 4h2v1H29zM32 4h1v1H32zM34 4h7v1H34zM4 5h1v1H4zM10 5h1v1H10zM14 5h2v1H14zM17 5h1v1H17zM24 5h1v1H24zM26 5h1v1H26zM28 5h5v1H28zM34 5h1v1H34zM40 5h1v1H40zM4 6h1v1H4zM6 6h3v1H6zM10 6h1v1H10zM12 6h1v1H12zM15 6h1v1H15zM17 6h2v1H17zM20 6h1v1H20zM25 6h3v1H25zM31 6h2v1H31zM34 6h1v1H34zM36 6h3v1H36zM40 6h1v1H40zM4 7h1v1H4zM6 7h3v1H6zM10 7h1v1H10zM12 7h4v1H12zM18 7h1v1H18zM20 7h2v1H20zM28 7h3v1H28zM34 7h1v1H34zM36 7h3v1H36zM40 7h1v1H40zM4 8h1v1H4zM6 8h3v1H6zM10 8h1v1H10zM12 8h1v1H12zM14 8h2v1H14zM18 8h1v1H18zM21 8h3v1H21zM25 8h1v1H25zM27 8h1v1H27zM34 8h1v1H34zM36 8h3v1H36zM40 8h1v1H40zM4 9h1v1H4zM10 9h1v1H10zM12 9h2v1H12zM15 9h3v1H15zM21 9h1v1H21zM24 9h3v1H24zM29 9h4v1H29zM34 9h1v1H34zM40 9h1v1H40zM4 10h7v1H4zM12 10h1v1H12zM14 10h1v1H14zM16 10h1v1H16zM18 10h1v1H18zM20 10h1v1H20zM22 10h1v1H22zM24 10h1v1H24zM26 10h1v1H26zM28 10h1v1H28zM30 10h1v1H30zM32 10h1v1H32zM34 10h7v1H34zM12 11h1v1H12zM14 11h1v1H14zM16 11h2v1H16zM21 11h2v1H21zM24 11h3v1H24zM28 11h1v1H28zM4 12h1v1H4zM6 12h5v1H6zM14 12h1v1H14zM20 12h1v1H20zM26 12h2v1H26zM29 12h3v1H29zM34 12h5v1H34zM7 13h1v1H7zM11 13h1v1H11zM13 13h1v1H13zM15 13h1v1H15zM18 13h2v1H18zM22 13h1v1H22zM24 13h1v1H24zM26 13h2v1H26zM35 13h1v1H35zM39 13h1v1H39zM4 14h2v1H4zM7 14h1v1H7zM9 14h2v1H9zM12 14h3v1H12zM16 14h6v1H16zM23 14h1v1H23zM26 14h1v1H26zM29 14h4v1H29zM39 14h2v1H39zM6 15h4v1H6zM16 15h1v1H16zM19 15h1v1H19zM23 15h5v1H23zM30 15h1v1H30zM35 15h2v1H35zM40 15h1v1H40zM4 16h7v1H4zM12 16h1v1H12zM19 16h1v1H19zM21 16h1v1H21zM23 16h1v1H23zM26 16h6v1H26zM33 16h2v1H33zM36 16h5v1H36zM5 17h1v1H5zM14 17h1v1H14zM16 17h1v1H16zM18 17h1v1H18zM20 17h1v1H20zM22 17h4v1H22zM27 17h1v1H27zM29 17h1v1H29zM32 17h1v1H32zM35 17h1v1H35zM39 17h1v1H39zM4 18h4v1H4zM9 18h2v1H9zM14 18h2v1H14zM19 18h1v1H19zM22 18h1v1H22zM28 18h1v1H28zM31 18h7v1H31zM39 18h2v1H39zM5 19h5v1H5zM15 19h2v1H15zM18 19h3v1H18zM23 19h3v1H23zM27 19h1v1H27zM30 19h3v1H30zM34 19h3v1H34zM39 19h1v1H39zM8 20h1v1H8zM10 20h3v1H10zM15 20h2v1H15zM19 20h1v1H19zM22 20h2v1H22zM26 20h7v1H26zM34 20h1v1H34zM36 20h1v1H36zM38 20h2v1H38zM6 21h3v1H6zM12 21h3v1H12zM16 21h1v1H16zM18 21h3v1H18zM27 21h1v1H27zM29 21h2v1H29zM32 21h1v1H32zM35 21h1v1H35zM39 21h1v1H39zM4 22h1v1H4zM6 22h1v1H6zM10 22h1v1H10zM12 22h1v1H12zM14 22h3v1H14zM18 22h1v1H18zM22 22h1v1H22zM24 22h1v1H24zM26 22h1v1H26zM31 22h2v1H31zM35 22h1v1H35zM38 22h3v1H38zM4 23h1v1H4zM7 23h2v1H7zM11 23h2v1H11zM14 23h1v1H14zM16 23h1v1H16zM18 23h1v1H18zM20 23h1v1H20zM23 23h4v1H23zM30 23h4v1H30zM36 23h1v1H36zM40 23h1v1H40zM4 24h2v1H4zM7 24h2v1H7zM10 24h1v1H10zM12 24h1v1H12zM20 24h2v1H20zM23 24h1v1H23zM26 24h9v1H26zM36 24h3v1H36zM7 25h2v1H7zM12 25h3v1H12zM20 25h5v1H20zM27 25h2v1H27zM30 25h1v1H30zM32 25h2v1H32zM37 25h1v1H37zM4 26h1v1H4zM7 26h1v1H7zM9 26h2v1H9zM19 26h3v1H19zM24 26h2v1H24zM28 26h2v1H28zM31 26h1v1H31zM33 26h1v1H33zM35 26h3v1H35zM39 26h2v1H39zM6 27h1v1H6zM8 27h2v1H8zM11 27h4v1H11zM16 27h1v1H16zM20 27h3v1H20zM25 27h1v1H25zM27 27h2v1H27zM30 27h1v1H30zM33 27h4v1H33zM4 28h1v1H4zM7 28h2v1H7zM10 28h2v1H10zM14 28h5v1H14zM20 28h1v1H20zM23 28h1v1H23zM26 28h1v1H26zM28 28h4v1H28zM33 28h2v1H33zM36 28h1v1H36zM38 28h1v1H38zM40 28h1v1H40zM4 29h1v1H4zM11 29h1v1H11zM14 29h1v1H14zM17 29h3v1H17zM21 29h3v1H21zM25 29h1v1H25zM27 29h2v1H27zM30 29h1v1H30zM32 29h1v1H32zM35 29h1v1H35zM37 29h2v1H37zM4 30h1v1H4zM6 30h5v1H6zM12 30h2v1H12zM15 30h6v1H15zM26 30h1v1H26zM28 30h1v1H28zM30 30h8v1H30zM39 30h2v1H39zM4 31h1v1H4zM6 31h2v1H6zM11 31h2v1H11zM14 31h1v1H14zM16 31h1v1H16zM18 31h2v1H18zM24 31h2v1H24zM31 31h1v1H31zM34 31h2v1H34zM37 31h1v1H37zM4 32h1v1H4zM8 32h1v1H8zM10 32h1v1H10zM12 32h1v1H12zM15 32h1v1H15zM18 32h2v1H18zM21 32h1v1H21zM23 32h1v1H23zM26 32h5v1H26zM32 32h7v1H32zM12 33h3v1H12zM16 33h2v1H16zM22 33h4v1H22zM27 33h1v1H27zM32 33h1v1H32zM36 33h2v1H36zM39 33h1v1H39zM4 34h7v1H4zM13 34h2v1H13zM17 34h1v1H17zM19 34h2v1H19zM22 34h1v1H22zM25 34h1v1H25zM30 34h1v1H30zM32 34h1v1H32zM34 34h1v1H34zM36 34h1v1H36zM38 34h3v1H38zM4 35h1v1H4zM10 35h1v1H10zM12 35h4v1H12zM17 35h1v1H17zM24 35h3v1H24zM30 35h1v1H30zM32 35h1v1H32zM36 35h2v1H36zM40 35h1v1H40zM4 36h1v1H4zM6 36h3v1H6zM10 36h1v1H10zM12 36h1v1H12zM14 36h1v1H14zM16 36h1v1H16zM19 36h1v1H19zM22 36h2v1H22zM26 36h1v1H26zM28 36h9v1H28zM38 36h1v1H38zM4 37h1v1H4zM6 37h3v1H6zM10 37h1v1H10zM12 37h1v1H12zM14 37h1v1H14zM16 37h1v1H16zM19 37h2v1H19zM23 37h5v1H23zM29 37h1v1H29zM33 37h2v1H33zM36 37h1v1H36zM38 37h1v1H38zM40 37h1v1H40zM4 38h1v1H4zM6 38h3v1H6zM10 38h1v1H10zM12 38h4v1H12zM18 38h1v1H18zM24 38h1v1H24zM26 38h1v1H26zM31 38h1v1H31zM39 38h2v1H39zM4 39h1v1H4zM10 39h1v1H10zM13 39h2v1H13zM18 39h1v1H18zM20 39h1v1H20zM24 39h2v1H24zM28 39h1v1H28zM32 39h3v1H32zM36 39h1v1H36zM40 39h1v1H40zM4 40h7v1H4zM12 40h5v1H12zM20 40h2v1H20zM26 40h1v1H26zM29 40h2v1H29zM33 40h2v1H33zM36 40h1v1H36zM38 40h3v1H38z"/></svg>';
const choices = {
  night: ['flyingfox','A Night to Remember'],
  feather: ['cockatoo','The Lost Feather'],
  filmFox: ['flyingfox','Night of the pollinators'],
  filmBird: ['cockatoo','A day with the flock'],
};

export class IdleClock {
  constructor(seconds,now) {
    this.interval = ({ 0:0, 60:60000, 180:180000 })[seconds] ?? 60000;
    if (typeof this.interval !== 'number') this.interval=60000;
    this.resume(now);
  }
  resume(now) { this.last = now; this.warning = 0; }
  tick(now, busy) {
    if (!this.interval) return 'wait';
    if (this.warning) return now >= this.warning ? 'reset' : 'warn';
    if (busy) this.last = now;
    if (now - this.last < this.interval) return 'wait';
    this.warning = now + 15000;
    return 'warn';
  }
}

export function stationURL(url, seconds) {
  const clean = new URL(url), keep = clean.searchParams;
  clean.hash = '';
  for (const key of [...keep.keys()]) if (!['q','v','single'].includes(key)) keep.delete(key);
  keep.set('exhibit','1');
  // A supervised run may disable reset, but never hand that setting to a guest.
  keep.set('idle', Number(seconds)===180?'180':'60');
  return clean.href;
}

export function stationAccess(query) {
  const staff=query.get('staff')==='1';
  const idle=query.get('idle');
  return {staff,seconds:idle==='180'?180:staff && idle==='0'?0:60};
}

// Only new progress towards a waypoint buys more time. On the first landing
// prompt, latch that target so a Guide orbit cannot restart the visitor clock.
export class GuideProgress {
  advances(g) {
    const route=g.dusk||g.feather, dest=g.objTarget;
    if(!route?.assist || !dest || g.animal?.state!=='fly') {
      this.goal=null;
      return false;
    }
    if(route.step==='scent' || route.step==='answer' ||
       (route.step==='leadHome' && !route.invited)) return false;
    const goal=route.step+'|'+dest.x+'|'+dest.z;
    if(goal!==this.goal){
      this.goal=goal;
      this.best=Infinity;
    }
    if(route.landing()) this.best=0;
    const pos=g.animal.pos;
    const distance=Math.hypot(pos.x-dest.x,pos.z-dest.z);
    if(distance+1>this.best) return false;
    this.best=distance;
    return true;
  }
}

function padHeld() {
  // padPrev contains button edges from the last read, even after unplugging.
  try {
    for(const pad of navigator.getGamepads?.() || []) {
      if(pad?.connected && (pad.buttons.some(b=>b.pressed) || pad.axes.some(v=>Math.abs(v)>.15))) return true;
    }
  } catch {} // Gamepad access may be disabled in embedded browsers.
  return false;
}

export function stationBusy(g,progress,sinceInput,reunion) {
  if(!g || g.paused) return false;
  if(reunion) return true;
  if(g.tour) return !!g.autopilot?.on && !g.tour.hold && !g.tour.ended;
  const controls=g.input, a=g.animal;
  const guided=progress.advances(g);
  const held=controls && (controls.stick.id!==null || Object.values(controls.held).some(Boolean) ||
    Object.values(controls.keys).some(Boolean) || (controls.pads && padHeld()));
  // Allow a deliberate unassisted glide, even when no control is held.
  const glide=a?.state==='fly' && !(g.dusk||g.feather)?.assist && sinceInput<20000;
  return !!held || glide || guided || a?.state==='approach' || a?.feedT>0;
}

const styles = `
body.station #loader{display:grid;place-items:center;padding:max(16px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));background:#081b23;isolation:isolate}
body.station #loader:before{content:"";position:fixed;inset:0;z-index:-1;background:linear-gradient(180deg,#06192038,#081b23 92%),url(eyes.webp) center 40% / cover;animation:stationDusk 26s ease-in-out infinite alternate}
@keyframes stationDusk{from{transform:scale(1);transform-origin:90% 20%}to{transform:scale(1.12);transform-origin:35% 68%}}
body.station.still #loader:before{animation:none}
@media(prefers-reduced-motion:reduce){body.station #loader:before{animation:none}}
body.station.watching :is(#tPilot,#bCam),body.station #loader>.card,body.station :is(#fps,#bWild,#bPhoto,#tip,#tVoice,.followAnimal,.nextFilm){display:none!important}
#stationCover{width:min(100%,870px);color:#fff9e6;text-align:center;margin:auto 0}
#stationCover h1{font-size:clamp(37px,6vw,75px);text-shadow:0 2px 12px #031820,0 3px 24px #021218;margin:.1em 0}
#stationCover .hook{font-size:1.1em;margin:0 0 1.4em;font-weight:650;text-shadow:0 1px 5px #001a21,0 1px 7px #001a21}
#stationCover .stCards{display:flex;justify-content:center;flex-wrap:wrap;gap:14px}
.stStory{display:grid;grid-template-columns:76px 1fr;align-items:center;gap:16px;flex:1 1 310px;max-width:450px;padding:20px 15px;text-align:left;border:1px solid #ffdcab95;border-radius:20px;box-shadow:0 8px 25px #0003;background:linear-gradient(125deg,#392a35f7,#102434f7);color:#fff8e4}
.stStory:nth-child(2){background:linear-gradient(125deg,#173d36f7,#102434f7);border-color:#bde3d4a6}
.stStory .portrait{width:76px;border-radius:50%;aspect-ratio:1;background:#273638 url(wildlife.webp) top right / 200% auto no-repeat;box-shadow:0 0 0 2px #ffe4bd88}
.stStory:nth-child(2) .portrait{background-position:top left}
.stStory b,.stStory small,.stStory strong{display:block}
.stStory b{font:normal clamp(23px,2.5vw,30px)/1.12 Georgia,serif;color:#fff1cc;margin:.16em 0}
.stStory small{font-size:.9em;color:#cee8e4}
.stStory strong{border-radius:22px;width:fit-content;padding:.55em 1em;margin-top:.8em;background:var(--gold);color:#10242b}
.stStory:nth-child(2) strong{background:#bcebd4}
.stStory[aria-pressed=true]{outline:3px solid var(--acc);outline-offset:2px}
#stationCover .stInfo{font-size:.96em;color:#e1f2ee;margin:.8em auto;text-shadow:0 2px 6px #000}
#stationCover .row{justify-content:center;margin-top:.5em}
#stationCover .row .btn{font-size:.96em;background:#102a36ef}
#stationCover #ldBar{max-width:380px;margin:7px auto}
#stationCover #ldDetail{display:none}
#stationCover #ldStatus{min-height:1.4em}
#stationCover #offline{display:none}
#stationPanel{z-index:150;background:#04151edd;align-items:center;padding:max(14px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left))}
#stationPanel .box{max-width:460px;text-align:left;padding:22px}
#stationPanel h2{font:normal 2em Georgia,serif;color:var(--sand);margin:0 0 .5em}
#stationPanel .filmChoices{display:grid;grid-template-columns:minmax(0,1fr)}
#stationPanel .filmChoices .btn{white-space:normal;text-wrap:balance}
#stationPanel .filmChoices small{display:block;margin-top:3px}
#stationPanel .filmPicker h2{font-size:min(1.9em,7vw);text-wrap:balance}
@media(min-width:570px) and (max-height:500px){
 #stationPanel .filmPicker{max-width:560px;padding:15px}
 #stationPanel .filmChoices{grid-template-columns:1fr 1fr auto}
}
#stationPanel label{display:flex;align-items:center;gap:.7em;min-height:44px}
#stationPanel select{max-width:65%;margin-left:auto;min-height:44px}
#stationPanel input{width:1.5em;height:1.5em}
#stHome{display:flex;align-items:center;justify-content:center;gap:14px;margin:.9em auto 0;text-align:left;overflow-wrap:anywhere;font-size:.9em}
#stHome svg{width:110px;flex:none}
#stHome span{max-width:250px}
body.station.tourEnd #summary .row button{flex:1 0 6em;text-wrap:balance}
body.station #summary .box{overflow-y:auto;max-height:100%}
body.station :focus-visible{outline:3px solid #fff0ba;outline-offset:3px}
@media(max-width:680px){
 #stationCover .stCards{gap:10px}
 .stStory{max-width:430px;grid-template-columns:62px 1fr;gap:12px;padding:14px}
 .stStory .portrait{width:62px}
 .stStory b{font-size:1.6em}
 #stationCover .hook{margin-bottom:1em}
}
@media(max-height:500px) and (orientation:landscape){
 body.station #loader{padding-block:8px}
 #stationCover h1{font-size:34px}
 #stationCover .hook{display:none}
 #stationCover .stCards{flex-wrap:nowrap;gap:8px}
 .stStory{gap:10px;padding:10px;grid-template-columns:44px 1fr}
 .stStory .portrait{width:44px}
 .stStory b{font-size:1.38em}
 .stStory strong{padding:.4em .9em;margin-top:.35em}
 #stationCover .stInfo{margin:.4em 0}
}
`;

export function mountStation(ui, query) {
  const $ = id => document.getElementById(id);
  const game = () => window.__twe;
  const single = query.get('single') === '1';
  const now = () => Date.now();
  const {staff,seconds}=stationAccess(query);
  let visitSeconds=seconds;
  // Never leave an unattended operator screen or result screen without a timer.
  const clock = new IdleClock(seconds || 60,now());
  const progress = new GuideProgress();
  // Staff setup is a one-shot launch option on the operator's device. Keep
  // it out of reloads, Back, shared links and all subsequent guest visits.
  if(query.has('staff') || query.get('idle')==='0') {
    try { history.replaceState(history.state,'',stationURL(location.href,seconds)); } catch {}
  }
  const access = { mute:false, music:true, narrate:true, subtitles:true, lefty:false, reduced:matchMedia('(prefers-reduced-motion:reduce)').matches, textSize:'normal' };
  const allowed = id => Object.prototype.hasOwnProperty.call(choices,id) && !(single && choices[id][0]==='cockatoo');
  let pending = '', enter = null, selected = '', resetting = false;
  let panel = '', lastPanel = '', previousFocus = null, hiddenSince = 0, finished = false;
  let handoffAt = 0, changed = false, lastHint = 0, lastHuman = now();
  const style = document.createElement('style');
  style.textContent=styles;document.head.appendChild(style);
  document.body.classList.add('station');
  const cover = document.createElement('main');
  cover.id = 'stationCover';
  const card = (id,animal,hook,minutes) => `<button id="st-${id}" class="stStory" data-start="${id}"><span class="portrait" aria-hidden="true"></span><span><small>${animal} · ~${minutes} min</small><b>${choices[id][1]}</b>${hook}<strong>Take flight →</strong></span></button>`;
  cover.innerHTML=`<h1>Through <em>Wild</em> Eyes</h1>
    <p class="hook">Parramatta Park · ${single?'One young flying fox. A hundred voices.':'Choose an adventure and help your animal get home.'}</p>
    <div class="stCards">${card('night','Grey-headed flying fox','Carry pollen between two gum trees, then fly home to Mum.','5')}${single?'':card('feather','Sulphur-crested cockatoo','Find your friend Pip after the storm and lead him home.','2')}</div>
    <p class="stInfo">Steer with the stick or arrow keys. Choose Guide for help flying.</p>
    <div class="row"><button class="btn" id="stAccess">Access &amp; sound</button><button class="btn" id="stFilm">Wildlife Documentaries</button><button class="btn" id="stStaff">${staff?'Staff':'Station info'}</button></div>
    <div class="stInfo"><span id="stQueue" role="status"></span> <button class="btn" id="stCancel" hidden>Cancel</button></div>`;
  $('loader').appendChild(cover);
  $('loader').setAttribute('aria-label','Choose an adventure');
  for (const el of [$('ldStatus'),$('ldBar'),$('ldHint'),$('ldDetail'),$('ldRetry').parentNode]) cover.appendChild(el);
  $('ldMap').hidden=true;
  $('glLost').querySelector('p').textContent='Reload to begin a fresh guest session.';
  const overlay = document.createElement('div');
  overlay.id='stationPanel';overlay.className='sheet';
  overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','stHeading');
  document.body.appendChild(overlay);
  const summary=$('summary');
  const more=document.createElement('button');
  more.className='btn';more.id='stChoose';more.textContent='Choose another story';more.hidden=single;
  $('sumFree').parentNode.appendChild(more);
  const home=document.createElement('div');
  home.id='stHome';home.innerHTML=badge+'<span><b>Play at home</b><br>'+HOME.slice(8)+'</span>';
  summary.querySelector('.box').appendChild(home);

  // A queued launch may run after the browser's gesture window has closed.
  // Only a real, unmuted visitor interaction may resume the existing context.
  function wakeSound(event) {
    if (!event.isTrusted || !ui.started || access.mute || resetting || document.hidden) return;
    game()?.amb?.unlock?.(true);
  }
  for (const key of ['pointerup','keydown','change']) addEventListener(key,wakeSound,true);
  function silence() {
    const amb=game()?.amb, gain=amb?.master?.gain;
    if (!gain || !amb.ctx) return;
    gain.cancelScheduledValues(amb.ctx.currentTime);
    gain.setValueAtTime(0,amb.ctx.currentTime);
  }
  function apply() {
    document.body.classList.toggle('still',access.reduced);
    document.documentElement.style.setProperty('--ts',({normal:1,large:1.15,larger:1.3})[access.textSize]);
    const g=game();
    if (!g?.rig || !g?.save) return;
    const s=g.save.settings;
    s.lefty=access.lefty;s.reduced=access.reduced;s.textSize=access.textSize;
    s.audio.master=access.mute?0:.8; s.audio.music=access.music ? .65 : 0;
    s.narrate=access.narrate;s.subtitles=access.subtitles;
    g.tourVoice?.labels();
    if(!access.narrate)g.tourVoice?.interrupt();
    g.rig.reduced=g.env.reducedMotion=access.reduced;
    document.body.classList.toggle('lefty',access.lefty);
    if (g.started) { g.applyAudio();g.applyTextSize();if(access.mute)silence(); }
  }
  function release() {
    window.RoninMobileInput?.active?.release('station');
    game()?.input?.consume();
  }
  function reset(replay=false) {
    if (resetting) return;
    resetting=true;
    release();
    const g=game();
    if(g) {
      g.paused=true;
      if(g.started) { g.save.settings.audio.master=0;g.applyAudio(); }
    }
    const url=stationURL(location.href,visitSeconds);
    // One-shot handoff lives only in this history entry. Never put a visitor
    // identifier or start command in a link, personal store or worker cache.
    try {
      history.replaceState({station:true,replay:replay?selected:null},'',url);
      location.reload();
    } catch { location.replace(url); }
  }
  function queue(id) {
    pending=id;
    $('stQueue').textContent=id?choices[id][1]+' will start when the park is ready.':'';
    $('stCancel').hidden=!id;
    cover.querySelectorAll('button[data-start]').forEach(el=>el.setAttribute('aria-pressed', String(el.dataset.start===id)));
  }
  function start(id) {
    if (resetting || selected || ui.failed || !allowed(id)) return;
    if (!enter) {
      queue(id);
      return;
    }
    selected=id;
    queue('');
    close();
    clock.interval=visitSeconds*1000;
    apply();
    ui.tour=id==='filmFox'||id==='filmBird';
    ui.dusk=id==='night';ui.feather=id==='feather';
    try {
      if(!history.state?.station) history.pushState({station:true},'',stationURL(location.href,clock.interval/1000));
    } catch {}
    document.activeElement?.blur();
    enter(choices[id][0]);
    clock.resume(lastHuman=now());
    if(access.mute)silence();
  }

  function activity() {
    if(panel!=='warning') clock.resume(lastHuman=now());
  }
  function close() {
    panel='';overlay.classList.remove('on');
    if(game() && ui.started) game().paused=false;
    release();
    previousFocus?.focus({preventScroll:true});previousFocus=null;
    clock.resume(now());
  }
  function resume() {
    close();
    if(pending && enter) start(pending);
  }
  const button = (id,text,primary=false) => `<button id="${id}" class="btn${primary?' pri':''}">${text}</button>`;
  function show(view) {
    if(resetting)return;
    if(!panel) previousFocus=document.activeElement;
    if (view==='warning') lastPanel=panel;
    panel=view;
    release();
    if(game() && ui.started) {
      const g=game();
      g.paused=true;
      g.tourVoice?.interrupt();
      g.amb?.silence();
    }
    let title,body='',actions=button('stResume',selected?'Resume':'Back',true);
    if(view==='warning'){
      title='Still playing?';
      body='<p>This visit ends in <span id="stRemaining">15</span> seconds.</p>';
      actions=button('stKeep','Keep playing',true)+button('stEnd','Finish');
    } else if(view==='exit'){
      title='Finish this visit?';body='<p>The next visitor will start with a fresh story.</p>';
      actions=button('stResume','Keep playing',true)+button('stEnd','Finish');
    } else if(view==='film'){
      title='Wildlife Documentaries';body='<p>Choose a film and watch it play automatically. Each lasts six minutes.</p>';
      actions=button('stFilmFox',choices.filmFox[1]+'<small>Flying fox</small>',true)+(single?'':button('stFilmBird',choices.filmBird[1]+'<small>Cockatoo</small>'))+button('stResume','Back');
    } else if(view==='staff'){
      title='Station info';
      body='<p id="stInfo"></p>';
      if(staff && !selected) {
        body+='<label>Idle reset<select id="stIdle"><option value="60">1 minute</option><option value="180">3 minutes</option><option value="0">Off for this visit</option></select></label><p>Visitors get a 15-second warning. Off is for supervised rehearsal only. Reset restores a timed station.</p>';
        actions+=button('stReset','Reset station');
      }
    } else {
      const watching=!!game()?.tour;
      title=watching?'Film paused':selected?'Flight paused':'Access & sound';
      const toggle=(key,label)=>`<label><input type="checkbox" data-setting="${key}" ${access[key]?'checked':''}>${label}</label>`;
      body=(watching?'<p>Tap the picture for playback controls, chapters and captions.</p>':selected?'<p>Use the stick or arrows to steer. Hold Flap or Space to climb. Tap Guide for help steering. You choose when to land and call.</p>':'')+
        (ui.started && game()?.animal ? '<p>'+ $(game().animal.species.id==='cockatoo' ? 'uvGuide' : 'foxGuide').innerHTML +'</p>' : '')+
        toggle('mute','Mute sound')+toggle('music','Music')+toggle('narrate','Narration')+toggle('subtitles','Subtitles')+toggle('reduced','Reduce motion')+toggle('lefty','Swap touch controls')+
        '<label>Text size<select id="stText" data-setting="textSize"><option value="normal">Normal</option><option value="large">Large</option><option value="larger">Larger</option></select></label>';
      if(selected) actions+=button('stExit','Finish visit')+button('stOperator','Station info');
    }
    overlay.innerHTML=`<div class="box panel${view==='film'?' filmPicker':''}"><h2 id="stHeading">${title}</h2>${body}<div class="row${view==='film'?' filmChoices':''}">${actions}</div></div>`;
    if($('stIdle')) $('stIdle').value=String(visitSeconds);
    if($('stText')) $('stText').value=access.textSize;
    status();
    overlay.classList.add('on');
    overlay.querySelector('button').focus({preventScroll:true});
  }
  function status(){
    const info=$('stInfo'),g=game();
    if(!info)return;
    const input=g?.input,active=input && (input.stick.id!==null || input.held.primary || Object.values(input.keys).some(Boolean));
    info.textContent='Build '+ui.build+' · '+($('offline').textContent || 'Offline status pending')+
      ' · '+(g?.presetName || 'Preparing graphics')+' · '+(access.mute?'Muted':'Sound on')+
      ' · '+(active?'Controls held':'Controls released');
  }
  function keep(){
    clock.resume(now());
    if(lastPanel) show(lastPanel);else resume();
  }
  overlay.addEventListener('change',e=>{
    const el=e.target;
    if(el.id==='stIdle' && staff && !selected) {
      visitSeconds=Number(el.value);
      clock.interval=(visitSeconds||60)*1000;
      try {history.replaceState(history.state,'',stationURL(location.href,el.value));}catch{}
    } else if(el.dataset.setting) {
      access[el.dataset.setting]=el.type==='checkbox'?el.checked:el.value;
      changed=true;apply();wakeSound(e);
    }
    activity();
  });
  const actions={
    stAccess:()=>show('access'),stFilm:()=>show('film'),stStaff:()=>show('staff'),stOperator:()=>show('staff'),
    stFilmFox:()=>{close();start('filmFox');},stFilmBird:()=>{close();start('filmBird');},
    stCancel:()=>queue(''),stExit:()=>show('exit'),stResume:resume,stKeep:keep,stEnd:()=>reset(),stReset:()=>reset(),
    tExit:()=>show('exit'),sumAgain:()=>reset(true),sumFree:()=>reset(),stChoose:()=>reset(),
  };
  document.addEventListener('click',e=>{
    const el=e.target.closest?.('button');
    if(!el)return;
    const run=actions[el.id];
    if(!run && !el.dataset.start)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(resetting || now()<handoffAt || (panel && !overlay.contains(el)))return;
    if(el.dataset.start)start(el.dataset.start);else run();
  },true);
  const result = new MutationObserver(()=>{
    const showing=summary.classList.contains('on') && !summary.classList.contains('reunion');
    if(!showing || finished)return;
    finished=true;
    if(!clock.interval) clock.interval=60000;
    const film=selected.startsWith('film');
    $('sumAgain').textContent=film?'Replay film':'Replay this story';
    if (film) more.textContent='Choose another';
    $('sumFree').textContent='Finish';
    handoffAt=now()+450;clock.resume(now());
    $('sumAgain').focus({preventScroll:true});
  });
  result.observe(summary,{attributes:true,attributeFilter:['class']});
  addEventListener('keydown',e=>{
    if(e.key==='Escape' && panel) {
      e.stopImmediatePropagation();e.preventDefault();
      panel==='warning'?keep():resume();return;
    }
    if(e.key==='Tab' && (panel || !selected || finished)){
      const root=panel?overlay:finished?summary:cover;
      const focus=[...root.querySelectorAll('button:not([disabled]),input,select')].filter(el=>el.getClientRects().length);
      if(!focus.length)return;
      const boundary=e.shiftKey?focus[0]:focus[focus.length-1];
      if(document.activeElement===boundary||!root.contains(document.activeElement)){
        e.preventDefault();(e.shiftKey?focus[focus.length-1]:focus[0]).focus();
      }
    }
    activity();
  },true);
  for(const type of ['pointerdown','pointerup','keyup','wheel']) addEventListener(type,activity,{capture:true,passive:true});
  addEventListener('blur',release);
  addEventListener('popstate',()=>reset());
  addEventListener('pageshow',event=>{if(event.persisted)reset();});
  addEventListener('visibilitychange',()=>{
    if(document.hidden){hiddenSince=now();release();return;}
    if(hiddenSince && clock.interval && now()-hiddenSince>=clock.interval+15000 && (selected || changed || panel || pending || staff))reset();
    else if(!panel)activity();
    hiddenSince=0;
  });
  setInterval(()=>{
    if(resetting||document.hidden)return;
    status();
    const g=game(),a=g?.animal;
    // A queued story is still loading. A long shader compile must not
    // put a warning over the picker before the first playable frame.
    if(ui.failed || (!panel && !ui.started && (pending || (!changed && !staff))))return;
    const moving=!panel && !finished && stationBusy(g,progress,now()-lastHuman,summary.classList.contains('reunion'));
    if(!moving && !panel && !finished && selected && !g?.tour && now()-clock.last>18000 && now()-lastHint>30000 && !a?.feedT){
      lastHint=now();
      // The objective already shows the next input. Keep the animal clear
      // instead of repeating the same text over the centre of the scene.
      if(!g?.feather && !g?.dusk && a?.state!=='fly' && !g?.hud?.prompt)
        g?.hud?.toast('Hold the gold button or Space to fly.',3200);
    }
    const state=clock.tick(now(),moving);
    if(state==='reset')reset();
    if(state==='warn'){
      if(panel!=='warning')show('warning');
      $('stRemaining').textContent=String(Math.max(0,Math.ceil((clock.warning-now())/1000)));
    }
  },500);
  function intercept(action) {
    if(!selected || resetting || panel)return true;
    if(summary.classList.contains('on'))return false;
    if(action==='menu'||action==='escape'){show('pause');return true;}
    if(game()?.tour && ['autopilot','first','camera'].includes(action))return true;
    return ['photo','hideui','time'].includes(action);
  }
  apply();
  const replay=history.state?.replay;
  if(history.state?.station && allowed(replay)){
    history.replaceState({station:true},'',location.href);
    start(replay);
  } else $('st-night').focus({preventScroll:true});
  return {
    ready(callback) {
      enter=callback;
      if(pending && !panel)start(pending);
    },
    intercept,
  };
}
