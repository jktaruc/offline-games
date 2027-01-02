// An intentionally quieter, 2D map flight for browsers that cannot render the 3D park.
import {constrainNorth,drawDistrict} from './north-edge.js?v=dd21c0949f';
import DATA, { routePoints } from './riverfront-data.js?v=dd21c0949f';
import { ParkAudio } from './park-audio.js?v=dd21c0949f';
import { loadSave, writeSave } from './save.js?v=dd21c0949f';
export function addMapFlight(host) {
  host.innerHTML =
    '<h2>2D flight · Parramatta River</h2><p id="mfTip">Trace the river from the roost to the white riverfront building. Use the arrow buttons, keyboard arrows, or choose Guide me.</p><canvas id="routeMap" width="640" height="540" aria-label="Map of the flying route" data-ronin-play></canvas><div class="row" id="mapControl"><button class="btn" aria-label="Fly west">←</button><button class="btn" aria-label="Fly north">↑</button><button class="btn" aria-label="Fly south">↓</button><button class="btn" aria-label="Fly east">→</button><button class="btn pri" id="mfGuide">Guide me</button><button class="btn" id="mfReset">Restart</button></div><p id="mfStatus" role="status"></p><p class="small">© OpenStreetMap contributors (ODbL).</p>';
  const canvas = host.querySelector('canvas'),
    ctx = canvas.getContext('2d');
  if (!ctx) return;
  // This path can run independently of Game when WebGL is unavailable.
  const save = loadSave(), levels = save.settings.audio;
  const sound = document.createElement('button');
  sound.className='btn';
  host.querySelector('#mapControl').append(sound);
  const audio = new ParkAudio({save, opts:{build:window.TWE.build},started:true},sound);
  audio.notice=()=>{
    sound.textContent=audio.unsupported?'Sound unavailable':!levels.master?'Unmute':audio.running?'Mute':'Enable sound';
    sound.disabled=!!audio.unsupported;
  };
  audio.notice();
  sound.onclick=()=>{
    if (levels.master && sound.textContent==='Mute') { levels.previous=levels.master; levels.master=0; }
    else { levels.master=levels.master || levels.previous || .8; audio.unlock(true); }
    audio.apply();
    const latest=loadSave();
    latest.settings.audio=levels;
    writeSave(latest);
  };
  let bed, flown;
  const tip = host.querySelector('#mfStatus'),
    guide = host.querySelector('#mfGuide');
  const held = new Map(),
    touches = new Map(),
    arrows = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'],
    dirs = [
      [-1, 0],
      [0, -1],
      [0, 1],
      [1, 0],
    ];
  const k = 0.54,
    X = (x) => (x + 38) * k,
    Z = (z) => (z + 650) * k;
  const museum = DATA.buildings.find((b) => b[0] === 907626857)?.[2];
  let x, z, i, t, auto, last, heading;
  const move = (px, pz) => {
    x = Math.max(-30, Math.min(1130, px));
    z = Math.max(-580, Math.min(262, pz));
    const point={x,z};constrainNorth(point);x=point.x;z=point.z;
  };
  function line(points, close) {
    ctx.beginPath();
    points.forEach(([px, pz], j) => (j ? ctx.lineTo(X(px), Z(pz)) : ctx.moveTo(X(px), Z(pz))));
    if (close) ctx.closePath();
  }
  function reset() {
    audio.silence();
    flown=false;
    i = 0;
    t = 0;
    auto = false;
    heading = Math.PI / 2;
    move(372, -472);
    guide.textContent = 'Guide me';
    tip.textContent = 'Follow the gold dot. Checkpoint 1 of ' + routePoints.length + '.';
  }
  function paint() {
    const sky = ctx.createLinearGradient(0, 0, 0, 540);
    sky.addColorStop(0, '#1c372c');
    sky.addColorStop(0.65, '#405045');
    sky.addColorStop(1, '#6b5345');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 640, 540);
    ctx.fillStyle = '#365b64';
    ctx.strokeStyle = '#5e878b';
    ctx.lineWidth = 1;
    for (const p of DATA.water) {
      line(p, true);
      ctx.fill();
      ctx.stroke();
    }
    for (const [id, , p] of DATA.buildings) {
      line(p, true);
      ctx.fillStyle = id === 907626857 ? '#e8d6b4' : '#716e68';
      ctx.fill();
    }
    drawDistrict(ctx,(a,b)=>[X(a),Z(b)],(p,color)=>{line(p,true);ctx.fillStyle=color;ctx.fill();},k);
    for (const [, p] of DATA.bridges) {
      line(p, false);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#c5b19b';
      ctx.stroke();
    }
    if (museum) {
      line(museum, true);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#fff0cf';
      ctx.stroke();
    }
    ctx.setLineDash([4, 5]);
    line(routePoints, false);
    ctx.strokeStyle = '#e4bc6c88';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.setLineDash([]);
    if (i < routePoints.length) {
      const [a, b] = routePoints[i];
      ctx.fillStyle = '#ffe4a0';
      ctx.beginPath();
      ctx.arc(X(a), Z(b), 6 + Math.sin(t * 4), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(X(x), Z(z));
    ctx.rotate(heading + Math.PI / 2);
    ctx.fillStyle = '#281d22';
    ctx.strokeStyle = '#ffe7b5';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.quadraticCurveTo(-8, -10, -16, -4);
    ctx.quadraticCurveTo(-8, -3, -8, 5);
    ctx.quadraticCurveTo(-4, 1, 0, 7);
    ctx.quadraticCurveTo(4, 1, 8, 5);
    ctx.quadraticCurveTo(8, -3, 16, -4);
    ctx.quadraticCurveTo(8, -10, 0, -5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  function frame(now) {
    if (!host.isConnected) { audio.silence(); return; }
    if (!host.closest('.on')) {
      if (audio.live.size) audio.silence();
      last = now;
      requestAnimationFrame(frame);
      return;
    }
    if (audio.audible && levels.ambience && !bed) {
      bed=true;
      audio.play('river','ambience',.27,{loop:true,ttl:3,fade:.7,finish:()=>{bed=false;}})
        .then(s=>{if (!s) setTimeout(()=>{bed=false;},3000);});
    }
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    t += dt;
    let dx = 0,
      dz = 0;
    for (const at of [...held.values(), ...touches.values()]) {
      dx += dirs[at][0];
      dz += dirs[at][1];
    }
    if (auto && i < routePoints.length) {
      const [a, b] = routePoints[i];
      dx = a - x;
      dz = b - z;
    }
    const n = Math.hypot(dx, dz),
      step = dt * (auto ? 68 : 48);
    if (n) {
      if (!flown && audio.audible) { flown=true; audio.score('leave'); }
      heading = Math.atan2(dz, dx);
      move(
        x + (dx / n) * Math.min(n && auto ? n : Infinity, step),
        z + (dz / n) * Math.min(n && auto ? n : Infinity, step),
      );
    }
    if (i < routePoints.length) {
      const [a, b] = routePoints[i];
      if (Math.hypot(a - x, b - z) < 23) {
        i++;
        tip.textContent =
          i === routePoints.length
            ? 'River to the City complete. You reached the Powerhouse Parramatta.'
            : 'Checkpoint ' + (i + 1) + ' of ' + routePoints.length + '. ' + routePoints[i - 1][3];
        if (i === routePoints.length) {
          audio.score('lattice');
          auto = false;
          guide.textContent = 'Guide me';
        }
      }
    }
    paint();
    requestAnimationFrame(frame);
  }
  host.querySelectorAll('#mapControl button').forEach((btn, j) => {
    if (j >= 4) return;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      auto = false;
      guide.textContent = 'Guide me';
      touches.set(e.pointerId, j);
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {}
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
      btn.addEventListener(name, (e) => touches.delete(e.pointerId));
    btn.addEventListener('click', (e) => {
      if (e.detail === 0) move(x + dirs[j][0] * 12, z + dirs[j][1] * 12);
    });
  });
  const off = () => {
    held.clear();
    touches.clear();
  };
  const key = (e) => {
    if (!host.isConnected || !host.closest('.on')) return;
    const j = arrows.indexOf(e.key);
    if (j < 0) return;
    if (e.type === 'keydown') {
      e.preventDefault();
      held.set(e.key, j);
      auto = false;
      guide.textContent = 'Guide me';
    } else held.delete(e.key);
  };
  const ctl = new AbortController(),
    opts = { signal: ctl.signal };
  const dispose = new MutationObserver(() => {
    if (!host.isConnected) {
      ctl.abort();
      dispose.disconnect();
    }
  });
  dispose.observe(document.body, { subtree: true, childList: true });
  addEventListener('keydown', key, opts);
  addEventListener('keyup', key, opts);
  addEventListener('blur', off, opts);
  document.addEventListener('ronin:input-reset', off, opts);
  document.addEventListener('visibilitychange', off, opts);
  host.querySelector('#mfReset').onclick = reset;
  guide.onclick = () => {
    if (i === routePoints.length) reset();
    auto = !auto;
    guide.textContent = auto ? 'Take control' : 'Guide me';
  };
  reset();
  requestAnimationFrame(frame);
}
