import { sound } from './audio.js'
import { ready, dt } from './physics.js'
import { Round } from './round.js'
import { view } from './render.js'
import { controls, settings } from './input.js'
import { records } from './records.js'

const $ = (id) => document.getElementById(id)
const panel = $('panel'),
  overlay = $('overlay'),
  save = records()
let mode = 'menu',
  last = 0,
  acc = 0,
  until = 0
const arena = await view($('scene'))
await ready
const audio = sound(settings)
const game = new Round((text, c) => {
  $('callout').textContent = text
  $('callout').classList.add('on')
  until = game.time + 0.83
  // Footfalls drive dash effects. Reserve the camera kick and splash for impacts.
  if (text === 'DASH!') {
    RoninMobileInput.haptic(settings)
    return
  }
  arena.react?.(c)
  audio.play(
    text.includes('TUMBLE') ||
      text.includes('COLLISION') ||
      text.includes('ESCAPE')
      ? 'cheer'
      : 'splat',
  )
  RoninMobileInput.haptic(settings)
})
function resize() {
  arena.resize(settings)
}
const input = controls(
  () => {
    if (mode === 'play') game.action()
  },
  pause,
  () => mode === 'play',
  () => !!game.holder,
  resize,
)
window.addEventListener('resize', resize)
function screen(name) {
  mode = name
  if (name === 'play') audio.enable()
  else if (name !== 'end') audio.pause()
  overlay.hidden = name === 'play'
  overlay.classList.toggle('home', name === 'menu')
  for (const id of ['pause', 'controls', 'stats'])
    $(id).hidden = name !== 'play'
  $('grip').hidden = true
  $('callout').classList.remove('on')
  input.reset()
  panel.scrollTop = 0
  if (mode === 'play') $('scene').focus({ preventScroll: true })
}
function menu() {
  game.reset()
  arena.clear?.()
  screen('menu')
  panel.replaceChildren($('intro').content.cloneNode(true))
  $('best').textContent = save.best.seconds
    ? save.best.seconds.toFixed(1) + 's'
    : '—'
  $('start').onclick = start
  $('settings').onclick = () => preferences(menu)
}
function preferences(back) {
  screen('settings')
  panel.innerHTML =
    '<h2>Settings</h2><div id="prefs"></div><button class="primary" id="done">Done</button>'
  input.panel($('prefs'))
  $('done').onclick = back
}
function start() {
  game.reset()
  arena.clear?.()
  until = 0
  acc = 0
  screen('play')
  hud()
}
function paused() {
  screen('pause')
  panel.innerHTML =
    '<div class="kicker">FIESTA ON HOLD</div><h2>Paused</h2><button class="primary" id="resume">Resume</button><button class="secondary" id="restart">Restart round</button><button class="secondary" id="settings">Settings</button><button class="secondary" id="quit">Main menu</button>'
  $('resume').onclick = () => {
    screen('play')
    hud()
  }
  $('restart').onclick = start
  $('settings').onclick = () => preferences(paused)
  $('quit').onclick = menu
}
function pause() {
  if (mode === 'play') paused()
  else if (mode === 'pause') $('resume').click()
  else if (mode === 'settings') $('done').click()
}
function finish() {
  screen('end')
  const win = game.result === 'won'
  if (win) audio.play('cheer')
  const record = save.save(game.time, game.escapes + game.near)
  panel.innerHTML = `<div class="kicker">${win ? 'FIESTA CHAMPION' : record ? 'NEW PERSONAL BEST' : 'ROUND OVER'}</div>
 <h2>${win ? 'Free at last!' : 'Huli ka!'}</h2>
 <div class="resultnum">${game.time.toFixed(1)}<small>s</small></div>
 <p>Best ${save.best.seconds.toFixed(1)}s · Fiesta chaos ${game.score}</p>
 <div class="resultstats">${[
   [game.escapes, 'Escapes'],
   [game.near, 'Near misses'],
   [game.falls, 'Falls'],
   [game.maxChain, 'Chain'],
 ]
   .map(([n, name]) => '<div><b>' + n + '</b><small>' + name + '</small></div>')
   .join('')}</div>
 <button class="primary" id="again">Run again</button><button class="secondary" id="quit">Main menu</button>`
  $('again').onclick = start
  $('quit').onclick = menu
}
function label(id, value) {
  const el = $(id)
  if (el.textContent !== value) el.textContent = value
}
function hud() {
  const p = game.player,
    t = game.time,
    held = !!game.holder
  label('time', Math.ceil(60 - t) + 's')
  $('clockBar').style.width = (1 - t / 60) * 100 + '%'
  label('dodges', String(game.near + game.escapes))
  label(
    'wave',
    t < 10
      ? 'FIESTA START'
      : t < 24
        ? 'MORE CATCHERS'
        : t < 39
          ? 'THE HEAT IS ON'
          : t < 49
            ? 'FIESTA FRENZY'
            : 'FINAL SPRINT',
  )
  label('slip', Math.round(p.slip * 100) + '%')
  $('slipBar').style.width = p.slip * 100 + '%'
  $('dash').classList.toggle('cool', !held && p.cool > 0)
  $('dash').setAttribute('aria-disabled', String(!held && p.cool > 0))
  label(
    'dashStatus',
    held ? 'TAP FAST' : p.cool ? p.cool.toFixed(1) + 's' : 'READY',
  )
  label('action', held ? 'WIGGLE' : 'DASH')
  $('game').classList.toggle('held', held)
  $('grip').hidden = !held
  if (held) {
    label('gripTimer', game.holder.timer.toFixed(1) + 's')
    $('gripBar').style.width = game.progress * 100 + '%'
  }
  if (t >= until) $('callout').classList.remove('on')
}
function frame(now) {
  const delta = Math.min(0.1, (now - last) / 1000)
  last = now
  if (mode === 'play') {
    acc += delta
    while (acc >= dt && mode === 'play') {
      game.step(input.x, input.z)
      acc -= dt
      if (game.result) finish()
    }
    if (mode === 'play') hud()
  }
  arena.render(game, acc / dt, delta, mode, settings)
  requestAnimationFrame(frame)
}
menu()
requestAnimationFrame(frame)
if ('serviceWorker' in navigator && isSecureContext)
  navigator.serviceWorker.register('./sw.js')
