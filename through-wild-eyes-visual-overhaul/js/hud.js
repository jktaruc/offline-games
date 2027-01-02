import { AdventureGuide } from './adventure-guide.js?v=962e692c3f';
import {drawDistrict} from './north-edge.js?v=962e692c3f';
import {outlooks} from './north-bank.js?v=962e692c3f';
import {parkCard,parkStatus} from './wild-park-ui.js?v=962e692c3f';
import { installFlightLayout, placeFlightNotice } from './wild-controls.js?v=962e692c3f';
import { drawLead } from './wild-lead.js?v=962e692c3f';
import { markerLabel } from './wild-landing.js?v=962e692c3f';
import { chapterLabel } from './wild-family.js?v=962e692c3f';
import { renderGuide, renderLife } from './wild-menu.js?v=962e692c3f';
// HUD and menus. Only the actions that the current animal can do right now are shown.
import * as THREE from '../../parramatta-park-v3/js/vendor/three-bundle.min.js';
import { SPECIES, PLAYABLE } from './species.js?v=962e692c3f';
import { CAMP } from './ambient.js?v=962e692c3f';
import { NEED_KEYS, NEED_LABEL } from './needs.js?v=962e692c3f';
import { SENSE } from './senses.js?v=962e692c3f';
import { VISION } from './vision.js?v=962e692c3f';
import { AUTOPILOT_MODES } from './autopilot.js?v=962e692c3f';
import { FOOD, eats } from './resources.js?v=962e692c3f';
import { LIFE } from './life.js?v=962e692c3f';
import { SKILLS, skillLevel, NOTES, MASTERY, tierOf } from './progress.js?v=962e692c3f';
import { CAREER, careerDef, dailyDef, dateKey, JOURNEYS, DISCOVERIES, DISC_CATS, criteria, scoreText } from './modes.js?v=962e692c3f';
import { SPECIES_TIPS, MODE_TIPS } from './tips.js?v=962e692c3f';
import { PLACE_NAMES } from './places.js?v=962e692c3f';

const $ = id => document.getElementById(id);
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const STATE_LABEL = { fly: 'Flying', approach: 'Landing', perch: 'Perched', hang: 'Hanging', ground: 'On the ground', climb: 'Climbing', swim: 'Swimming', pounce: 'Pouncing' };
const WARN = { health: 'You’re worn out. Rest somewhere safe, and eat and drink.', water: 'Thirsty: find water', food: 'Hungry: find food', safety: 'You feel exposed. Get somewhere safer.', energy: 'Tired. Rest on a branch.', energyDuck: 'Tired. Rest quietly on the water.' };

export class HUD {
  constructor(g) {
    installFlightLayout();
    this.adventure = new AdventureGuide();
    this.touchHints = globalThis.matchMedia?.('(pointer: coarse)');
    this.g = g; this.v = new THREE.Vector3(); this.acc = 0; this.mapAcc = 0; this.prompt = ''; this.marks = []; this.markUntil = 0;
    $('marker').addEventListener('click', e => { e.preventDefault(); const a = this.g.animal; if (a.pounceTarget && a.state === 'perch') this.g.pounceAt(); else if (this.g.target) a.act('perchAt', { site: this.g.target }); });
    $('needs').innerHTML = NEED_KEYS.map(k => `<div class="nd" id="nd_${k}">${NEED_LABEL[k]}<i><b></b></i></div>`).join('');
    for (let i = 0; i < 14; i++) { const d = document.createElement('div'); d.className = 'smark'; d.hidden = true; $('marks').appendChild(d); this.marks.push(d); }
    this.buildMenu();
  }
  clearNotices() {
    clearTimeout(this._tt);
    this.untilTakeoff=false;
    // The status node remains in the accessibility tree at zero opacity.
    $('toast').classList.remove('on');
    $('toast').textContent='';
    this.markUntil=0;
    this.say('');
    // Refresh controls and the new objective together on the next frame.
    this.acc=.1;
  }
  toast(t, ms = 2600, untilTakeoff = false) {
    if (this.g.dusk?.revealing || (this.g.tour && (this.g.autopilot.on || this.g.tour.ended))) return;
    const el = $('toast');
    this.untilTakeoff=untilTakeoff;
    el.textContent=t;
    el.classList.add('on');
    placeFlightNotice();
    clearTimeout(this._tt);
    this._tt=setTimeout(()=>el.classList.remove('on'),ms);
  }
  say(t) { if (t === this.prompt) return; this.prompt = t; $('prompt').textContent = t; $('prompt').classList.toggle('on', !!t); }
  showMarks(pts, secs = 7) { this.markPts = pts; this.markUntil = this.g.t + secs; }
  updateMarks(refresh) {
    const g = this.g, a = g.animal;
    // sense markers follow the scene every frame while they last
    const on = this.markPts && g.t < this.markUntil;
    this.marks.forEach((m, i) => { const p = on && this.markPts[i]; if (!p) { m.hidden = true; return; }
      // The gold ring already marks the exact branch. Avoid pointing to
      // the same gum twice, once at its trunk and once at the flowers.
      if (g.dusk && p.kind === 'blossom' && g.dusk.site && g.objTarget &&
          Math.hypot(p.x - g.objTarget.x, p.z - g.objTarget.z) < 8) { m.hidden = true; return; }
      this.v.set(p.x, p.y, p.z).project(g.camera); const x = (this.v.x + 1) / 2 * innerWidth, y = (1 - this.v.y) / 2 * innerHeight;
      if (this.v.z > 1 || x < 0 || x > innerWidth || y < 0 || y > innerHeight) { m.hidden = true; return; }
      m.hidden=false;
      m.className='smark '+p.kind;
      if(p.resident){
        // The controls refresh at 10 Hz. Keep the same clearance on the
        // intervening camera frames, without measuring layout every frame.
        if(refresh)this.markPrompt=this.prompt?$('prompt').getBoundingClientRect():null;
        const hint=this.markPrompt,ring=this.markLanding;
        let cy=y+(p.below?20:-38);
        if(hint && x>hint.left-40 && x<hint.right+40 && cy+30>hint.top && cy-14<hint.bottom){
          if(cy>hint.top+12){m.hidden=true;return;}
          cy=hint.top-31;
        }
        m.hidden=x<36 || x>innerWidth-36 || cy<12 || cy>innerHeight-32 ||
          !!(ring && Math.abs(x-ring.x)<65 && Math.abs(cy-ring.y)<58);
        m.style.transform=`translate(calc(${x}px - 50%),${cy-11}px)`;
      } else m.style.transform=`translate(${x-11}px,${y-11}px)`;
      m.textContent=`${p.label} ${Math.round(Math.hypot(p.x-a.pos.x,p.z-a.pos.z))} m`;
    });
  }
  landmark() {
    const g=this.g, tag=$('galleryName');
    const visible=!!g.dusk?.revealing && !g.photo && !g.paused;
    if (this.overlook!==visible) {
      document.body.classList.toggle('overlook',visible);
      this.overlook=visible;
      if (visible) $('toast').classList.remove('on');
    }
    if (!visible) { if (!tag.hidden) tag.hidden=true; return; }
    // Project the river face of the gallery. Never pin a name onto the
    // horizon when the player looks away, or cover the helm on a phone.
    const p=this.v.set(1005,g.env.waterLevel+48,185).project(g.camera);
    const x=(p.x+1)*innerWidth/2, y=(1-p.y)*innerHeight/2;
    tag.hidden=p.z>1 || p.z< -1 || x<62 || x>innerWidth-62 ||
      y<56 || y>innerHeight*.61 || (x>innerWidth-205 && y<145) ||
      (x<Math.min(340,innerWidth*.45) && y<172);
    if(!tag.hidden)tag.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)';
  }
  update(dt) {
    const g = this.g, a = g.animal, sp = a.species;
    this.landmark();
    // The guide is visible over the canopy as soon as the player launches.
    // Dismiss just the takeoff hint. A replacement warning owns its own timer.
    if (this.untilTakeoff && a.state==='fly') {
      this.untilTakeoff=false;
      clearTimeout(this._tt);
      $('toast').classList.remove('on');
    }
    drawLead(g,this.v);
    this.acc += dt; if (this.acc < 0.1) return this.updateMarks(false); this.acc = 0; this.tipCheck();
    const compact = !g.tour && !g.journey && (a.state === 'fly' || a.state === 'approach');
    if (this.compact !== compact) {
      this.compact = compact;
      document.body.classList.toggle('flightHud', compact);
      this.mapAcc = 0.25; // redraw the resized map on this update
    }
    // context buttons
    const acts = a.actions(), prim = acts.find(x => x.primary), land = acts.find(x => x.id === 'land' || x.id === 'hangnear' || x.id === 'den'), alt = acts.find(x => ['ground', 'clamber', 'climb', 'ashore', 'trunk', 'jumpdown'].includes(x.id) && !x.primary);
    const bp = $('bPrimary'); bp.querySelector('span').textContent = prim ? (a.state === 'ground' && a.hold > 0 ? `Flapping… ${Math.round(100 * a.hold / sp.flight.groundTakeoff.hold)}%` : prim.label) : ''; bp.hidden = !prim; bp.classList.toggle('dim', !!prim?.disabled);
    const bl = $('bLand'), food = g.food, kl = sp.hunter ? g.kookaLand() : null;   // at rest, the landing button becomes feed / drink (kookaburra: bash, swallow, look inside)
    if (kl) { bl.hidden = false; bl.classList.toggle('dim', kl === 'Bashing…'); bl.querySelector('span').textContent = kl; }
    else if (land) { bl.hidden = false; bl.querySelector('span').textContent = land.label + (g.target && a.state === 'fly' ? ' · '+(markerLabel(g,g.target) || Math.round(g.target._d)+' m') : ''); bl.classList.toggle('dim', a.state === 'fly' && !g.target); }
    else if (food && !a.feedT) { bl.hidden = false; bl.classList.remove('dim'); bl.querySelector('span').textContent = FOOD[food.kind].verb; }
    else if (a.feedT) { bl.hidden = false; bl.classList.add('dim'); bl.querySelector('span').textContent = food?.kind === 'water' ? 'Drinking…' : 'Feeding…'; }
    else bl.hidden = true;
    if (g.dusk && a.state==='fly') {
      bl.hidden=!g.target;
      if (g.target) bl.querySelector('span').textContent = 'Hang';
    }
    const ba = $('bAlt'); ba.hidden = !alt;
    if (alt) {
      ba.querySelector('span').textContent = alt.label;
      ba.setAttribute('aria-label', alt.label);
    }
    $('acts').classList.toggle('onBranch', (a.state==='hang'||a.state==='perch') && !g.feather);
    const company=g.pair.company, meal=company?.trip;
    const growing=g.growth?.label();
    if(g.feather){
      ba.hidden=true;
      if(a.state==='fly'){
        bl.hidden=!g.target;
        if(g.target)bl.querySelector('span').textContent='Perch';
      }else{
        bl.hidden=g.feather.step!=='play' || g.feather.shared!==null;
        bl.classList.remove('dim');
        bl.querySelector('span').textContent='Share';
      }
    }
    const call=g.feather?g.feather.callLabel:g.sky?.danger?(g.sky.danger.warned?'Warned':'Warn'):g.park?.greeting?'Call':g.encounters?.label() || growing || (g.neighbours?.canAnswer()?'Call':company?.rescue?company.rescue.label():company?.scout?.away?'Recall':meal?.canOffer()?(meal.companionReady()?'Share':'Wait'):
      g.mode==='free' && g.pair.members?'Part':
      g.mode==='free'?'Call':sp.calls==='screech'?'Screech':'Call');
    const callButton=$('bCall');
    if (callButton._verb!==call) {
      callButton._verb=call;
      callButton.querySelector('span').textContent=call;
      callButton.setAttribute('aria-label',call);
    }
    const bv = $('bVision'), vision = VISION[sp.id], vOn = !!vision && !!g.save.settings[vision.key];
    const guide=g.dusk || g.feather;
    const ba2=$('bAuto'), aOk=!!guide || AUTOPILOT_MODES.includes(g.mode) && !g.journey;
    const aOn=guide ? !!guide.assist : !!g.autopilot?.on;
    const aKey=(guide ? 4 : 0) + (aOk ? 1 : 0) + (aOn ? 2 : 0);
    if (ba2 && ba2._k !== aKey) {
      ba2._k=aKey;
      ba2.textContent=guide ? 'Guide' : 'Auto';
      ba2.setAttribute('aria-label',guide ? 'Guide flight' : 'Autopilot');
      ba2.hidden=!aOk;
      ba2.classList.toggle('on',aOn);
      ba2.setAttribute('aria-pressed',String(aOn));
    }
    if (bv && (bv._profile !== vision || bv._enabled !== vOn)) {
      bv._profile = vision; bv._enabled = vOn; bv.hidden = !vision;
      bv.classList.toggle('on', vOn);
      const bird = sp.id === 'cockatoo';
      bv.classList.toggle('birdSight', bird);
      const fox=sp.id==='flyingfox';
      bv.classList.toggle('foxSight',fox);
      bv.querySelector('span').textContent = !vOn ? 'Vision' : bird ? 'UV on' : 'Fox view';
      bv.title = bird ? 'Compare human and cockatoo vision (G)' : 'Compare human and flying-fox vision (G)';
      if (vision) bv.setAttribute('aria-describedby', bird ? 'uvGuide' : 'foxGuide');
      else bv.removeAttribute('aria-describedby');
      $('uvGuide').hidden=!bird;
      $('foxGuide').hidden=!fox;
      $('tVisionKey').hidden = !vOn;
      $('tVisionKey').textContent = bird
        ? 'Cockatoos see ultraviolet light. Violet suggests UV patterns and gold marks food.'
        : 'Flying foxes use sight and smell. Silver edges suggest night vision. Warm glows represent scent.';
      bv.setAttribute('aria-label', vision?.name || 'Animal vision');
      bv.setAttribute('aria-pressed', String(vOn));
    }
    $('bSense').querySelector('span').textContent = SENSE[sp.id].label; $('bSense').classList.toggle('dim', g.t < (g.senseReady || 0));
    // status
    $('spName').textContent = g.growth?.piloting ? g.growth.name+(sp.id==='cockatoo'?' · Fledgling':' · Young flying fox') : sp.name; $('spState').textContent = sp.hunter ? (a.state === 'pounce' ? 'Pouncing' : g.bashT > 0 ? 'Bashing its catch' : a.state === 'perch' && a.watch ? 'Watching' : a.site?.nest && a.state === 'perch' ? 'At a hollow' : STATE_LABEL[a.state] || a.state) + (g.catchText ? ' · ' + g.catchText : '') : a.species.lizard ? (a.state === 'swim' ? (a.submerged ? `Under water · breath ${Math.round(100 * (a.breath ?? 90) / a.species.swim.dive.breath)}%` : 'Swimming') : a.basking ? 'Basking' : (g.stillT > 2 ? 'Keeping still' : STATE_LABEL[a.state] || a.state)) + ' · ' + (g.warmth < 30 ? 'cold' : g.warmth > 88 ? 'too hot' : g.warmth < 55 ? 'cool' : 'warm') : a.denned ? 'In a hollow' : a.hop && a.species.canopy ? 'Leaping' : a.species.canopy && a.state === 'perch' ? (a.steady > 0 ? 'Steadying' : a.site?.hollow ? 'At a hollow' : 'On a branch') : a.wading && a.state === 'ground' ? 'Wading' : a.feedT > 0 && this.g.feeding?.kind === 'bin' ? 'Raiding a bin' : STATE_LABEL[a.state] || a.state;
    const h = Math.max(0, a.pos.y - Math.max(g.env.floor(a.pos.x, a.pos.z), g.env.overWater(a.pos.x, a.pos.z) ? g.env.waterLevel : -1e9));
    const heading = ((-a.yaw * 180 / Math.PI) % 360 + 360) % 360;
    $('spInfo').textContent = `${DIRS[Math.round(heading / 45) % 8]} · ${h.toFixed(h < 10 ? 1 : 0)} m up · ${Math.round((a.state === 'fly' || a.state === 'approach' ? a.speed : a.walk || 0) * 3.6)} km/h`;
    $('clock').textContent = (g.mode === 'survival' ? `Day ${g.clock.day} · ` : '') + g.clock.text + (g.weatherText ? ` · ${g.weatherText}` : '');
    $('place').textContent = g.placeText || '';
    delete $('spInfo').dataset.instinct;parkStatus(g);
    const N = g.needs; $('needs').hidden = !N.on;
    const dr = !!a.species.lizard; $('needs').hidden = !N.on && !dr; let wb = $('nd_warmth');
    if (dr && !wb) { $('needs').insertAdjacentHTML('afterbegin', '<div class="nd" id="nd_warmth">Warmth<i><b></b></i></div>'); wb = $('nd_warmth'); }
    if (wb) { wb.hidden = !dr; if (dr) { wb.querySelector('b').style.width = g.warmth.toFixed(0) + '%'; wb.classList.toggle('low', g.warmth < 30 || g.warmth > 88); } }
    const kb = !!sp.hunter; if (kb) $('needs').hidden = false; let hb = $('nd_home');
    if (kb && !hb) { $('needs').insertAdjacentHTML('afterbegin', '<div class="nd" id="nd_home">Home ground<i><b></b></i></div>'); hb = $('nd_home'); }
    if (hb) { hb.hidden = !kb; if (kb) { hb.querySelector('b').style.width = g.homeGround.toFixed(0) + '%'; hb.classList.toggle('low', g.homeGround < 25); } }
    for (const k of NEED_KEYS) { const el = $('nd_' + k); if (el) el.hidden = !N.on; }
    if (N.on) for (const k of NEED_KEYS) { const el = $('nd_' + k), val = k === 'energy' ? a.energy : N.v[k]; el.querySelector('b').style.width = val.toFixed(0) + '%'; el.classList.toggle('low', val < 20); }
    document.documentElement.style.setProperty('--statusH', ($('status').offsetHeight + 8) + 'px');
    // objective card + guidance arrow
    const st = g.story, ob = $('obj');
    const path=g.dusk||g.feather;
    const opening=g.feather?.step==='play';
    const deciding=opening && g.feather.shared===null;
    const locked=!!g.feather?.takeoffLocked;
    // Course updates the climb/descend cue. Read it once before matching
    // the prompt and the highlighted control, including on a slow frame.
    const course=path && st && !st.done && g.objTarget && a.state==='fly'
      ? path.course(g.objTarget) : null;
    const instruction=path?.hint(this.touchHints?.matches) || '';
    bp.disabled=locked;
    if (locked) bp.hidden=true;
    // Keep the two choices equally prominent and remove them as soon
    // as Pip starts to answer. The next valid action takes their place.
    callButton.hidden=opening && !deciding;
    callButton.classList.toggle('nextAction', deciding || call==='Lead home' ||
      instruction.startsWith('Tap Call'));
    bl.classList.toggle('nextAction',!!deciding || /^Tap (Hang|Perch|Feed)/.test(instruction));
    $('bSense').classList.toggle('nextAction',/^Tap (Sniff|Look)/.test(instruction));
    for(const button of [bp,bl,ba,$('bSense')]) {
      const label=button.querySelector('span').textContent;
      if (label && button.getAttribute('aria-label')!==label) button.setAttribute('aria-label',label);
    }
    ob.classList.toggle('river', !!path);
    // Keep the objective, bearing and next input together. Reuse the live
    // prompt so it is never announced twice or left behind in Free Roam.
    const hint=$('prompt');
    const dock=!!path;
    const goal=this.adventure.update(path && st, g.t);
    const progress=$('goalProgress'), feedback=$('goalFeedback');
    if (progress.hidden === Boolean(goal)) {
      progress.hidden = !goal;
      $('objHead').setAttribute('aria-live', goal ? 'polite' : 'off');
    }
    if (goal && progress.dataset.task !== goal.title) {
      progress.setAttribute('aria-label', st.def.title);
      progress.setAttribute('aria-valuenow', goal.part);
      progress.dataset.task = goal.title;
      progress.setAttribute('aria-valuetext', `${goal.title}, part ${goal.part} of ${progress.children.length}`);
      for (let i=0;i<progress.children.length;i++) {
        progress.children[i].className=i+1<goal.part?'done':i+1===goal.part?'current':'';
      }
    }
    const message=goal?.feedback || '';
    if (feedback.textContent!==message) feedback.textContent=message;
    if(dock && hint.parentNode!==ob){
      this.hintHome=hint.parentNode;
      ob.appendChild(hint);
    }else if(!dock && this.hintHome){
      this.hintHome.appendChild(hint);
      this.hintHome=null;
    }
    ob.classList.toggle('opt', !st && !!g.dyn?.cur);
    if (g.tour || ($('tip').classList.contains('on') && !g.dusk)) ob.hidden=true;
    else if (g.autopilot?.on) { ob.hidden = false; ob.classList.remove('opt'); $('objHead').textContent = 'Autopilot · steer to take over'; const tx = g.autopilot.text || 'Deciding what to do'; if ($('objText').textContent !== tx) $('objText').textContent = tx; $('objNav').hidden = true; }
    else if (st && !st.done) {
      ob.hidden = false;
      const heading = goal ? goal.title : g.mode === 'life' ? `${LIFE[sp.id].stages[st.def.stage]} · ${st.def.title} · ${st.i + 1}/${st.total}` : `${st.def.title} · ${st.i + 1}/${st.total}`;
      const detail = path ? path.objective() : chapterLabel(g,st);
      if ($('objHead').textContent !== heading) $('objHead').textContent = heading;
      if ($('objText').textContent !== detail) $('objText').textContent = detail;
      const tg = g.objTarget;
      if (!path) this.nav(tg);
      else {
        $('objNav').hidden = !course;
        if (course) {
          const { bearing, label } = course;
          $('objArrow').style.transform = `rotate(${bearing}rad)`;
          $('objDist').textContent = g.target ? 'Branch in reach' : label;
        }
      }
    }
    else if (g.run) { ob.hidden = false; ob.classList.remove('opt'); $('objHead').textContent = `${g.run.def.daily ? 'Daily Challenge' : 'Wildlife Career'} · ${g.run.def.title}`; $('objText').textContent = g.run.text(); this.nav(g.objTarget); }
    else if (g.mode === 'discovery') { ob.hidden = false; const c = g.discovery.counts(), n = Object.values(c).reduce((x, v) => x + v[0], 0), N = Object.values(c).reduce((x, v) => x + v[1], 0), d = g.discovery.nearest();
      $('objHead').textContent = `Discovery · ${n} of ${N} found`; $('objText').textContent = d ? `Next place: ${d.hint.replace(/^Visit /, '').replace(/^Explore /, '')}` : 'All the places are found. Watch the animals for the behaviours still to find (see the journal in the menu).'; this.nav(g.objTarget); }
    else if (g.dyn?.cur) { ob.hidden = false; $('objHead').textContent = (g.mode === 'survival' ? `Survival · ${g.survivedText()} · ` : '') + (g.dyn.cur.encounter?'Encounter · Tap to leave':g.dyn.cur.growth?(g.growth.piloting?'Solo flight · Tap to pause':g.growth.active?'Growing Up · Tap to pause':'Growing Up · Tap to hide'):g.dyn.cur.rescue?'Storm · Tap to pause':g.dyn.cur.scout?'Scout · Tap to recall':g.dyn.cur.family?'Family flight · Tap to pause':g.dyn.cur.guide?'What matters now · '+g.dyn.cur.ordinal+' · Tap to pause':'Optional · Tap to skip'); $('objText').textContent = g.dyn.cur.text;
      const tg = g.objTarget; $('objNav').hidden = !tg; if (tg) { const dx = tg.x - a.pos.x, dz = tg.z - a.pos.z, brg = Math.atan2(-dx, -dz) - (g.rig.mode === 'third' ? g.rig.chase + g.rig.yawOff : a.yaw); $('objArrow').style.transform = `rotate(${-brg}rad)`; $('objDist').textContent = `${Math.round(Math.hypot(dx, dz))} m`; } }
    else if (g.mode === 'survival') { ob.hidden = false; $('objHead').textContent = `Survival · ${g.save.settings.intensity}`; $('objText').textContent = `Survived ${g.survivedText()}`; $('objNav').hidden = true; }
    else ob.hidden = true;
    if(!$('tip').classList.contains('on'))parkCard(g,ob);
    const J = g.journey, cap = $('caption'); if (J && J.captionT > 0) { if (cap.textContent !== J.caption) cap.textContent = J.caption; cap.classList.add('on'); } else cap.classList.remove('on');
    // landing marker over the highlighted branch
    const m = $('marker');
    this.markLanding=null;
    const waypoint = !!path && !!g.objTarget && !g.target && a.state === 'fly';
    if (m.disabled !== waypoint) m.disabled = waypoint;
    if (waypoint) {
      const t=g.objTarget, p=this.v.set(t.x,t.y,t.z).project(g.camera);
      const x=(p.x+1)*innerWidth/2, y=(1-p.y)*innerHeight/2;
      m.hidden=p.z>1 || x<30 || x>innerWidth-30 || y<70 || y>innerHeight-70;
      m.style.transform='translate('+(x-24)+'px,'+(y-24)+'px)';
      m.querySelector('span').textContent=g.feather?g.feather.label:g.dusk.site?'Blossom':'River';
      if(g.dusk?.step==='home'&&g.dusk.site)m.querySelector('span').textContent='Camp';
    } else if (g.target && a.state === 'fly') {
      const p = this.v.copy(g.target[a.contact === 'top' ? 'top' : 'bottom']).project(g.camera), x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight;
      const ok = p.z < 1 && x > 20 && x < innerWidth - 20 && y > 70 && y < innerHeight - 60;
      // The tappable landing ring takes precedence over the resident label.
      if(ok)this.markLanding={x,y};
      m.hidden = !ok; if (ok) { m.style.transform = `translate(${x - 24}px,${y - 24}px)`; m.querySelector('span').textContent = g.feather ? 'Perch' : g.dusk ? 'Hang' : markerLabel(g,g.target) || Math.round(g.target._d) + ' m'; }
    } else if (a.pounceTarget && a.state === 'perch') {                // kookaburra: the prey a pounce would go for
      const P = a.pounceTarget, p = this.v.set(P.x, P.y + 0.1, P.z).project(g.camera), x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight;
      const ok = p.z < 1 && x > 20 && x < innerWidth - 20 && y > 70 && y < innerHeight - 60;
      m.hidden = !ok; if (ok) { m.style.transform = `translate(${x - 24}px,${y - 24}px)`; m.querySelector('span').textContent = 'Pounce · ' + Math.round(Math.hypot(P.x - a.pos.x, P.z - a.pos.z)) + ' m'; }
    } else m.hidden = true;
    if (g.lab.active) { const r = g.lab.result; $('labBar').hidden = false;
      $('labTxt').textContent = r ? `Done: ${r.time}s (${r.hits}/${r.of} rings)${r.medal ? ' · ' + r.medal : ''}` : `Flight Lab · ${g.lab.t.toFixed(1)} s · rings ${g.lab.rings.filter(x => x.done).length}/${g.lab.rings.length} → then ${a.contact === 'top' ? 'perch on the beacon tree' : a.contact === 'water' ? 'land on the water at the beacon' : 'hang on the beacon tree'}`; }
    else $('labBar').hidden = true;
    this.say(g.tour && (g.autopilot.on || g.tour.ended) ? '' : path ? instruction : g.promptText() || (N.on && N.warn ? WARN[N.warn === 'energy' && sp.id === 'duck' ? 'energyDuck' : N.warn] : ''));
    // Clear the opening pair and the right thumb controls on phones.
    if (dock && innerWidth <= 840 && innerHeight >= innerWidth && !$('spoken').hidden) {
      $('spoken').style.setProperty('--speech-top',Math.ceil(ob.getBoundingClientRect().bottom+9)+'px');
    }
    placeFlightNotice();
    this.updateMarks(true);
    if ((this.mapAcc += 0.1) > 0.25) { this.mapAcc = 0; this.drawMap(); }
  }
  // first-time tip cards: a Phase 8 mode first, then the animal; each shows once (see tips.js)
  tipCheck() {
    const g = this.g, S = g.save, T = S.tutorials, card = $('tip');
    if (card.classList.contains('on')) { if (g.t > this.tipUntil) this.tipClose(); return; }
    if (g.tour || g.feather || g.dusk || g.mode === 'free' || !g.started || g.bench || g.mode === 'lab' || g.photo || g.paused || window.__TWE_NO_TIPS || S.settings.tips === false || $('summary').classList.contains('on') || $('modeSheet').classList.contains('on')) return;
    const m = g.mode, mk = MODE_TIPS[m] ? 'tip:mode:' + m : null, sk = 'tip:' + g.animal.species.id;
    const key = mk && !T[mk] ? mk : !T[sk] ? sk : null; if (!key) return;
    const tip = key === mk ? (m === 'journey' && g.journey && !g.journey.auto && !g.journey.def.auto ? MODE_TIPS.journeyManual : MODE_TIPS[m]) : SPECIES_TIPS[g.animal.species.id]; if (!tip) { T[key] = true; return; }
    T[key] = true; this.tipKey = key; this.tipUntil = g.t + 30;
    $('tipHead').textContent = tip.title; $('tipText').textContent = tip.text; card.classList.add('on');
  }
  tipClose() { $('tip').classList.remove('on'); }
  // a caption for an important sound the player didn't make (with subtitles on): thunder, a dog, an alarm, a laugh
  cue(key, text, gap = 12) {
    const g = this.g; if (g.dusk || g.mode === 'free' || !g.started || g.bench || !g.save.settings.subtitles) return; const C = this.cues ||= {};
    if (C[key] !== undefined && g.t - C[key] < gap) return; C[key] = g.t; this.toast(text, 1600);
  }
  nav(tg) { const g = this.g, a = g.animal; $('objNav').hidden = !tg; if (!tg) return; const dx = tg.x - a.pos.x, dz = tg.z - a.pos.z, brg = Math.atan2(-dx, -dz) - (g.rig.mode === 'third' ? g.rig.chase + g.rig.yawOff : a.yaw); $('objArrow').style.transform = `rotate(${-brg}rad)`; $('objDist').textContent = `${Math.round(Math.hypot(dx, dz))} m`; }
  // Phase 8 mode sheets: Wildlife Career, Daily Challenge, Scenic Journey and Sandbox
  openSheet(kind) {
    const g = this.g, sp = g.animal.species, S = g.save, body = $('modeBody'), go = (m, opt) => { $('modeSheet').classList.remove('on'); this.closeMenu(); g.setMode(m, opt); };
    if (kind === 'career') {
      const L = CAREER[sp.id] || [], C = S.career || {}, all = Object.values(C), cnt = m => all.filter(r => r.medal === m).length;
      body.innerHTML = `<h2>Wildlife Career</h2><p class="small">Mastery challenges for the ${sp.name.toLowerCase()}, with bronze, silver and gold. Switch animals in the menu for theirs. All animals so far: ${cnt('Gold')} gold, ${cnt('Silver')} silver, ${cnt('Bronze')} bronze.</p>` +
        L.map(d => { const r = C[d.id]; return `<div class="chal"><b>${d.title}</b>${r?.medal ? ` <span class="tier ${r.medal}">${r.medal}</span>` : ''}<div class="small">${d.blurb}</div><div class="small">${criteria(d).join(' · ')}</div><div class="small">Best: ${r ? scoreText(d, r.best) : 'not tried yet'}${r ? ` · ${r.runs} tr${r.runs > 1 ? 'ies' : 'y'}` : ''}</div><div class="row"><button class="btn pri" data-go="${d.id}">Start</button></div></div>`; }).join('');
      body.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go('career', { def: careerDef(b.dataset.go) }));
    }
    if (kind === 'daily') {
      const key = dateKey(), d = dailyDef(key, PLAYABLE), D = S.daily || {}, today = D[key];
      const r = today?.species === d.species ? today : today?.alternates?.[d.species];
      const past = Object.entries(D).sort((u, v) => v[0] < u[0] ? -1 : 1).slice(0, 7)
        .flatMap(([k, entry]) => [entry, ...Object.values(entry.alternates || {})].map(x => [k, x]))
        .map(([k, x]) => `<li>${k}: ${SPECIES[x.species]?.name || x.species}, ${x.title} · best ${scoreText(x, x.best)}${x.medal ? ` · ${x.medal}` : ''}</li>`).join('');
      body.innerHTML = `<h2>Daily Challenge · ${key}</h2><p><b>${SPECIES[d.species].name}: ${d.title}</b></p><p class="small">${d.blurb}</p><p class="small">${d.kind === 'count' ? criteria(d).join(' · ') : 'Bronze, silver and gold times are set from the length of today’s course; they are shown when you start.'}</p>` +
        `<p class="small">Today: ${r ? `${r.runs} tr${r.runs > 1 ? 'ies' : 'y'}, best ${scoreText(r, r.best)}${r.medal ? ` (${r.medal})` : ''}` : 'not tried yet'}. Medal streak: ${g.dailyStreak()} day${g.dailyStreak() === 1 ? '' : 's'}.</p><p class="small">Everyone playing today gets the same animal and task, with targets placed from the same seed. Records stay on this device; nothing is sent anywhere.</p>` +
        `<div class="row" style="justify-content:flex-start"><button class="btn pri" id="dailyGo">Start</button></div>${past ? `<h3>Recent days</h3><ul class="small">${past}</ul>` : ''}`;
      $('dailyGo').onclick = () => go('daily', { def: dailyDef(key, PLAYABLE) });
    }
    if (kind === 'journey') {
      const J = JOURNEYS[sp.id], n = g.rec().records.journeys?.[J?.id] || 0;
      body.innerHTML = J ? `<h2>Scenic Journey</h2><div class="chal"><b>${J.title}</b><div class="small">${J.blurb}</div><div class="small">${J.auto ? 'Autopilot available: sit back, or steer to take the controls.' : 'You steer; follow the glowing points.'} Almost no interface; Photo mode works as usual.${n ? ` Taken ${n} time${n > 1 ? 's' : ''}.` : ''}</div><div class="row"><button class="btn pri" id="journeyGo">Start</button></div></div><p class="small">Switch animals in the menu for their journeys.</p>` : '<p>No journey for this animal yet.</p>';
      if (J) $('journeyGo').onclick = () => go('journey', { def: { ...J, species: sp.id } });
    }
    if (kind === 'sandbox') {
      const c = { ...g.sandboxDefaults(), ...(S.sandbox || {}), species: sp.id }, opt = (v, list) => list.map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('');
      const playable = PLAYABLE.map(id => [id, SPECIES[id].name]), places = [['home', 'The animal’s usual place'], ...g.landmarks.map(l => [l.id, PLACE_NAMES[l.id] || l.id]), ...Object.entries(outlooks).map(([id,o])=>[id,o[5]+' · in flight'])];
      body.innerHTML = `<h2>Sandbox</h2><p class="small">Set up the world, then play freely. You can switch animals at any time from the menu without restarting.</p><div class="set">
        <label for="sbSp">Animal</label><select id="sbSp">${opt(c.species, playable)}</select>
        <label for="sbStart">Start at</label><select id="sbStart">${opt(c.start, places)}</select>
        <label for="sbTime">Time of day</label><select id="sbTime">${opt(c.time, [['auto', 'Animal’s usual time'], ['morning', 'Morning'], ['midday', 'Midday'], ['golden', 'Golden hour'], ['dusk', 'Dusk'], ['night', 'Night']])}</select>
        <label for="sbFlow">Time flows (1 hour a minute)</label><input type="checkbox" id="sbFlow"${c.flow ? ' checked' : ''}>
        <label for="sbWeather">Weather</label><select id="sbWeather">${opt(c.weather, [['calm', 'Calm'], ['breezy', 'Breezy'], ['windy', 'Windy'], ['changing', 'Changing (storms roll in)'], ['storm', 'Storm now']])}</select>
        <label for="sbNeeds">Survival needs</label><select id="sbNeeds">${opt(c.needs, [['off', 'Off'], ['relaxed', 'Relaxed'], ['normal', 'Normal'], ['challenging', 'Challenging']])}</select>
        <label for="sbWild">Wildlife</label><select id="sbWild">${opt(c.wildlife, [['quiet', 'Quiet (fewer animals)'], ['normal', 'Normal'], ['busy', 'Busy (an extra cockatoo flock and more ibis)']])}</select>
        <label for="sbPeople">People</label><select id="sbPeople">${opt(c.people, [['none', 'None'], ['normal', 'Normal'], ['busy', 'Busy (picnics, dogs and joggers all day)']])}</select>
        <label for="sbFood">Food</label><select id="sbFood">${opt(c.food, [['scarce', 'Scarce'], ['normal', 'Normal'], ['plenty', 'Plenty']])}</select>
        <label for="sbAssist">Movement assistance</label><input type="checkbox" id="sbAssist"${c.assist ? ' checked' : ''}>
      </div><div class="row" style="justify-content:flex-start"><button class="btn pri" id="sbGo">Start sandbox</button></div>`;
      $('sbGo').onclick = () => go('sandbox', { cfg: { species: $('sbSp').value, start: $('sbStart').value, time: $('sbTime').value, flow: $('sbFlow').checked, weather: $('sbWeather').value, needs: $('sbNeeds').value, wildlife: $('sbWild').value, people: $('sbPeople').value, food: $('sbFood').value, assist: $('sbAssist').checked } });
    }
    $('modeSheet').classList.add('on');
  }
  drawMap() {
    const g = this.g, c = $('mini'), dpr = Math.min(2, devicePixelRatio || 1), W = c.clientWidth * dpr, H = c.clientHeight * dpr; if (!W) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; this.bg = null; }
    const RF = g.riverfront?.userData?.data, view = { x0: -440, z0: -820, x1: RF ? 1250 : 700, z1: 960 }, s = Math.min(W / (view.x1 - view.x0), H / (view.z1 - view.z0)), ox = (W - (view.x1 - view.x0) * s) / 2, oz = (H - (view.z1 - view.z0) * s) / 2;
    const P = (x, z) => [ox + (x - view.x0) * s, oz + (z - view.z0) * s]; const x = c.getContext('2d');
    if (!this.bg) { const b = document.createElement('canvas'); b.width = W; b.height = H; const q = b.getContext('2d'), D = g.W.data.V1;
      q.fillStyle = '#d8d3c4'; q.fillRect(0, 0, W, H); const poly = (pts, f) => { q.beginPath(); pts.forEach((p, i) => { const [u, v] = P(p[0], p[1]); i ? q.lineTo(u, v) : q.moveTo(u, v); }); q.fillStyle = f; q.fill(); };
      D.park.forEach(p => poly(p, '#a9c48a')); D.water.forEach(p => poly(p, '#6f9aa6'));
      q.strokeStyle = '#6f9aa6'; q.lineWidth = 4 * dpr; q.beginPath(); D.river.forEach((p, i) => { const [u, v] = P(p[0], p[1]); i ? q.lineTo(u, v) : q.moveTo(u, v); }); q.stroke();
      D.buildings.forEach(b => poly(b[0], '#8f8f97'));
      if (RF) { RF.water.forEach(p => poly(p, '#6f9aa6')); RF.buildings.forEach(b => poly(b[2], b[0] === 1415865381 || b[0] === 1415865382 || b[0] === 1415865383 ? '#e9e4d8' : '#8f8f97')); }   // Phase 10: the riverfront
      if(g.north)drawDistrict(q,P,poly,s);
      this.bg = b; }
    x.drawImage(this.bg, 0, 0);
    const [cx, cz] = P(CAMP.x, CAMP.z); x.beginPath(); x.arc(cx, cz, 5 * dpr, 0, 6.283); x.strokeStyle = '#2a1d18'; x.lineWidth = 2 * dpr; x.stroke();
    // food the animal has found
    const sp = g.animal.species.id;
    for (const n of g.res.nodes) { if (!n.found || !eats(n.kind, sp)) continue; const [u, v] = P(n.x, n.z); x.fillStyle = n.uses > 0 ? (n.kind === 'water' ? '#3b7fa0' : n.kind === 'weed' ? '#4f8a3a' : n.kind === 'fig' ? '#8a3a4a' : n.kind === 'grubs' ? '#a07a4a' : n.kind === 'shallows' ? '#5aa0a8' : n.kind === 'bin' ? '#5c7a5c' : n.kind === 'sticks' ? '#8a6a48' : '#e8c34a') : '#8f8a7a'; x.beginPath(); x.arc(u, v, 2.6 * dpr, 0, 6.283); x.fill(); }
    if (g.objTarget) { const [u, v] = P(g.objTarget.x, g.objTarget.z); x.strokeStyle = '#ffc928'; x.lineWidth = 2 * dpr; x.beginPath(); x.arc(u, v, 6 * dpr, 0, 6.283); x.stroke(); }
    if (g.lab.active) for (const r of g.lab.rings) { const [u, v] = P(r.c.x, r.c.z); x.fillStyle = r.done ? '#7ee08a' : '#ffc928'; x.fillRect(u - 2 * dpr, v - 2 * dpr, 4 * dpr, 4 * dpr); }
    if (sp === 'kookaburra') { const K = g.kookas, [hx, hz] = P(K.home.x, K.home.z); x.setLineDash([3 * dpr, 3 * dpr]); x.strokeStyle = '#7a4a2a'; x.lineWidth = 1.5 * dpr; x.beginPath(); x.arc(hx, hz, K.R * s, 0, 6.283); x.stroke(); x.setLineDash([]);
      if (K.intruding) { const [u, v] = P(K.rival.pos.x, K.rival.pos.z); x.fillStyle = '#c0392b'; x.beginPath(); x.arc(u, v, 3 * dpr, 0, 6.283); x.fill(); } }
    const a = g.animal, [px, pz] = P(a.pos.x, a.pos.z); x.save(); x.translate(px, pz); x.rotate(-a.yaw); x.fillStyle = '#d63b2a'; x.beginPath(); x.moveTo(0, -8 * dpr); x.lineTo(5 * dpr, 6 * dpr); x.lineTo(-5 * dpr, 6 * dpr); x.closePath(); x.fill(); x.restore();
  }
  buildMenu() {
    const g = this.g, S = g.save.settings;
    const box = $('menu').querySelector('.box');
    const sections = Array.from($('menuNav').querySelectorAll('button[data-jump]'));
    box.onscroll = () => {
      const top = box.getBoundingClientRect().top + 32;
      const end = box.scrollHeight - box.clientHeight - box.scrollTop < 2;
      let current = sections[0];
      for (const btn of sections) {
        const target = $(btn.dataset.jump);
        if (target && !target.hidden && (end || target.getBoundingClientRect().top <= top)) current = btn;
      }
      if (!current.hasAttribute('aria-current')) {
        for (const btn of sections) btn.removeAttribute('aria-current');
        current.setAttribute('aria-current', 'location');
      }
    };
    $('menuNav').onclick = e => {
      const id = e.target.closest('button[data-jump]')?.dataset.jump;
      const target = id && $(id);
      if (!target || target.hidden) return;
      if (id === 'wildGuide') target.open = true;
      const focus = id === 'wildGuide' ? target.querySelector('summary') : target;
      focus.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    };
    $('animals').innerHTML = PLAYABLE.map(id => {
      const s = SPECIES[id];
      return `<button class="animal" data-id="${s.id}"><b>${s.name}</b><i>${s.sci}${s.darug ? ` · ${s.darug} (Darug)` : ''}</i><span>${s.blurb}</span></button>`;
    }).join('');
    $('animals').onclick = e => { const b = e.target.closest('.animal'); if (!b || b.disabled) return; if (b.dataset.id !== g.animal.species.id) g.setSpecies(b.dataset.id); this.closeMenu(); };
    const sel = (id, val, fn) => { const el = $(id); el.value = String(val); el.onchange = () => fn(el.value); };
    sel('qTime', S.time || 'auto', v => { S.time = v; if (g.mode === 'free') g.applyTime(); g.persist(); });
    sel('qWeather', S.weather, v => { S.weather = v; g.applyWeather(); g.persist(); });
    sel('qPreset', g.presetName, v => {
      S.preset = v; g.persist(true);
      if(g.feather && !window.TWE.exhibit){
        const url=new URL(location.href);
        url.searchParams.delete('q');
        for(const [key,value] of Object.entries({mode:'story',species:'cockatoo',adventure:'lostFeather',autostart:'1'}))url.searchParams.set(key,value);
        location.replace(url);
      }else location.reload();
    });
    sel('qText', S.textSize || 'normal', v => { S.textSize = v; g.applyTextSize(); g.persist(); });
    sel('qIntensity', S.intensity, v => { S.intensity = v; g.persist(); if (g.mode === 'survival') this.toast('Applies to your next Survival run'); });
    const chk = (id, key, fn) => { const el = $(id); el.checked = !!S[key]; el.onchange = () => { S[key] = el.checked; fn?.(el.checked); g.persist(); }; };
    chk('qGoals','suggestions', on=>{ if (g.mode==='free') { g.dyn.reset(); if (!on && g.rec().wild) g.rec().wild.guided=false; } renderGuide(this); }); chk('qAssist', 'assist'); chk('qMeters', 'freeNeeds', () => { if (g.mode === 'free') g.applyModeRules(); }); chk('qTimeFlow', 'timeFlow', () => { if (g.mode === 'free') g.applyModeRules(); });
    chk('qLefty', 'lefty', v => document.body.classList.toggle('lefty', v)); chk('qUpDown', 'updown', v => document.body.classList.toggle('updown', v));
    chk('qReduced', 'reduced', v => { g.rig.reduced = v; }); chk('qSubs', 'subtitles');
    $('tipOk').onclick = () => this.tipClose(); $('tipOff').onclick = () => { g.save.settings.tips = false; this.tipClose(); g.persist?.(); };
    $('qTips').onclick = () => { g.save.tutorials = {}; g.save.settings.tips = true; g.persist?.(); this.toast('Tips and first-time prompts will show again', 2600); };
    const rng = (id, get, set) => { const el = $(id); el.value = get(); el.oninput = () => { set(+el.value); g.persist(); }; };
    $('qSteer').value = g.input.steering;
    $('qSteer').oninput = e => { g.input.steering = g.input.prefs.set({sensitivity:+e.target.value}).sensitivity; };
    rng('qSens', () => S.sens, v => { S.sens = v; g.input.sens = v; });
    for (const k of ['master', 'music', 'narration', 'ambience', 'effects', 'calls']) rng('a_' + k, () => S.audio[k], v => { S.audio[k] = v; g.applyAudio(); if (k==='master' && v) g.amb.unlock(true); });
    $('menuX').onclick = () => this.closeMenu();
    $('mFree').onclick = () => { g.setMode('free'); this.closeMenu(); };
    $('mStory').onclick = () => { g.setMode('story'); this.closeMenu(); };
    $('mTour').onclick = () => {
      if (!g.tour || g.tour.ended) g.setMode('tour');
      else if (!g.autopilot.on) g.setAutopilot(true);
      this.closeMenu();
    };
    $('mFeather').onclick = () => { if (!g.feather) g.setMode('story',{adventure:'lostFeather'}); this.closeMenu(); };
    $('mRiver').onclick = () => { if (!g.dusk) g.setMode('river'); this.closeMenu(); };
    $('mLife').onclick = () => { g.setMode('life'); this.closeMenu(); };
    $('mSurv').onclick = () => { g.setMode('survival'); this.closeMenu(); };
    $('mLab').onclick = () => { g.setMode('lab'); this.closeMenu(); };
    $('mCareer').onclick = () => this.openSheet('career'); $('mDaily').onclick = () => this.openSheet('daily'); $('mJourney').onclick = () => this.openSheet('journey'); $('mSandbox').onclick = () => this.openSheet('sandbox');
    $('mDisc').onclick = () => { g.setMode('discovery'); this.closeMenu(); }; $('modeBack').onclick = () => $('modeSheet').classList.remove('on');
    $('sExport').onclick = () => g.exportSave(); $('sImport').onchange = e => g.importSave(e.target.files[0]); $('sReset').onclick = () => { if (confirm('Erase Through Wild Eyes progress on this device?')) g.resetSave(); };
  }
  openMenu() {
    window.RoninMobileInput?.active?.release('menu');
    const g = this.g, id = g.animal.species.id;
    $('menu').classList.add('on');
    g.paused = true; g.tourVoice?.interrupt(); g.amb?.silence();
    g.persist();
    $('mStory').textContent = id === 'flyingfox' ? 'Story: First Night' : id === 'duck' ? 'Story: River Morning' : id === 'ibis' ? 'Story: City Ibis' : id === 'possum' ? 'Story: Night Out' : id === 'waterdragon' ? 'Story: Sun on the River' : id === 'kookaburra' ? 'Story: Home Ground' : 'Story: First Day';
    $('mTour').querySelector('small').textContent = g.tour ? 'Return to film' :
      (id === 'flyingfox' ? 'Flying fox' : 'Cockatoo') + ' · 6 min';
    $('mLife').hidden = $('mLife').disabled = !LIFE[id];
    this.renderStats();
    for (const btn of $('animals').querySelectorAll('[data-id]'))
      btn.setAttribute('aria-pressed', String(btn.dataset.id === id));
    // Pip shares the story engine with First Day, but has its own menu entry.
    const active = g.feather ? 'lostFeather' : g.mode;
    for (const btn of $('menu').querySelectorAll('button[data-mode]'))
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === active));
    const more = $('moreModes');
    more.open = !!more.querySelector('button[aria-pressed=true]');
    $('menuX').focus({preventScroll:true});
    const box = $('menu').querySelector('.box');
    box.scrollTop = 0;
    box.onscroll();
  }
  closeMenu() { $('menu').classList.remove('on'); this.g.paused = false; }
  renderProgress() {
    renderGuide(this);
    const g = this.g, sp = g.animal.species.id, r = g.rec(), L = LIFE[sp], life = r.life;
    if (!L) { $('lifeBox').innerHTML = `<div class="small">Life Story for the ${g.animal.species.name.toLowerCase()} (from ${SPECIES[sp].progression[0].toLowerCase()} to ${SPECIES[sp].progression[4].toLowerCase()}) comes in a later update.</div>`; }
    else renderLife(this,L,CAREER[sp]);
    $('skillsBox').innerHTML = Object.entries(SKILLS).filter(([, S]) => !S.only || S.only.includes(sp)).map(([k, S]) => { const xp = r.skills[k] || 0, l = skillLevel(k, xp), lo = S.steps[l], hi = S.steps[Math.min(5, l + 1)], p = l >= 5 ? 1 : (xp - lo) / (hi - lo);
      return `<div class="sk"><span>${S.label}</span><span>Level ${l}/5</span><i><b style="width:${Math.round(p * 100)}%"></b></i><small>${l ? S.effect(l) : 'practise to improve'} · ${Math.floor(xp)} ${S.unit}</small></div>`; }).join('');
    $('masteryBox').innerHTML = MASTERY[sp].map(m => { const v = m.value(r), t = tierOf(m, v); return `<div class="ms"><span>${m.label}: ${m.fmt ? m.fmt(v) : v}${t === 'Gold' ? '' : ` / ${m.fmt ? m.fmt(m.tiers[t === 'Silver' ? 2 : t === 'Bronze' ? 1 : 0]) : m.tiers[t === 'Silver' ? 2 : t === 'Bronze' ? 1 : 0]}`}</span><span class="tier ${t}">${t || '–'}</span></div>`; }).join('');
    const D = g.discovery, dc = D.counts();
    $('discBox').innerHTML = Object.entries(DISC_CATS).map(([c, label]) => `<details><summary>${label}: ${dc[c][0]} of ${dc[c][1]}</summary>${DISCOVERIES.filter(d => d.cat === c).map(d => D.has(d.id) ? `<div class="disc"><b>${d.title}</b><br>${d.text}<em>Source: ${d.src}</em></div>` : `<div class="disc no">Not found yet: ${d.hint.charAt(0).toLowerCase() + d.hint.slice(1)}</div>`).join('')}</details>`).join('') + '<p class="small">Discoveries are shared by all your animals. Discovery mode shows beacons at the places still to find.</p>';
    const C = g.save.codex || [], mine = Object.entries(NOTES).filter(([id, n]) => !n.species || n.species === sp);
    $('notesBox').innerHTML = mine.filter(([id]) => C.includes(id)).map(([id, n]) => `<div class="note"><b>${n.title}</b> · <span class="small">${n.cat}</span><br>${n.text}<em>Source: ${n.src}</em></div>`).join('') + `<p class="small">${mine.filter(([id]) => C.includes(id)).length} of ${mine.length} notes found for this animal. Watch, explore and try things to find more.</p>`;
  }
  renderStats() {
    this.renderProgress();
    const g = this.g, rows = Object.entries(g.save.species).map(([id, r]) => { const st = r.stats || {}, sv = r.records?.survival || {}, story = Object.values(r.story || {})[0];
      return `<li><b>${SPECIES[id]?.name || id}</b>: ${r.flights || 0} flights, ${((r.distance || 0) / 1000).toFixed(2)} km, ${st.feeds || 0} feeds, ${(r.discoveries || []).length} places${st.pollinated ? `, ${st.pollinated} trees pollinated` : ''}${story?.done ? `, story done (best ${story.best} min)` : ''}${Object.keys(sv).length ? `, survival best ${Object.entries(sv).map(([k, v]) => `${k} ${v}`).join(', ')}` : ''}${r.records?.lab ? `, Flight Lab best ${r.records.lab.time}s ${r.records.lab.medal || ''}` : ''}</li>`; });
    $('stats').innerHTML = rows.length ? rows.join('') : '<li>No flights yet.</li>';
  }
}
