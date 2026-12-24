const mobile = window.RoninMobileInput
const prefs = mobile.preferences('run-baboy-run')
const key = 'ronin-baboy-display-v1'
let options = {}
try {
  options = JSON.parse(localStorage.getItem(key)) || {}
} catch {}
export const settings = {
  ...prefs.get(),
  audio: options.audio !== false,
  text: options.text || 'regular',
  quality: options.quality || 'auto',
}
const $ = (id) => document.getElementById(id)
export function controls(action, pause, playing, held, resize) {
  let id = null,
    x = 0,
    z = 0,
    ox,
    oy,
    previous = null
  const keys = new Set()
  const stick = $('joystick')
  function reset() {
    id = null
    x = z = 0
    previous = null
    stick.hidden = true
    keys.clear()
  }
  function move(e) {
    if (e.pointerId !== id) return
    const radius =
      settings.size === 'large' ? 56 : settings.size === 'small' ? 32 : 42
    const dx = e.clientX - ox,
      dy = e.clientY - oy,
      l = Math.hypot(dx, dy)
    const delta = mobile.joystick(dx, dy, radius, settings.sensitivity)
    x = delta.x
    z = delta.y
    if (l > radius * 1.55) {
      ox = e.clientX - (dx / l) * radius * 1.55
      oy = e.clientY - (dy / l) * radius * 1.55
    }
    stick.style.left = ox + 'px'
    stick.style.top = oy + 'px'
    stick.style.width = stick.style.height = radius * 2 + 34 + 'px'
    const k = Math.min(radius, l) / Math.max(1, l)
    $('knob').style.transform = 'translate(' + dx * k + 'px,' + dy * k + 'px)'
    if (l > radius * 0.48) {
      const a = Math.atan2(dy, dx)
      if (held() && previous !== null && Math.cos(a - previous) < 0.21) action()
      previous = a
    }
  }
  const release = (e) => {
    if (e.pointerId === id) {
      id = null
      x = z = 0
      previous = null
      stick.hidden = true
    }
  }
  const joystick = mobile.bindPointers($('scene'), {
    down(e) {
      if (id !== null || !playing()) return false
      id = e.pointerId
      ox = e.clientX
      oy = e.clientY
      stick.hidden = false
      move(e)
    },
    move,
    up: release,
    cancel: release,
  })
  mobile.onReset(reset)
  // Non-primary fingers may never emit a compatibility click.
  let touchAt = -Infinity
  const taps = mobile.bindPointers($('dash'), {
    capture: false,
    down(e) {
      if (e.pointerType !== 'touch' || !playing()) return false
      touchAt = performance.now()
    },
    up: (e) => {
      touchAt = performance.now()
      if (
        playing() &&
        $('dash').contains(document.elementFromPoint(e.clientX, e.clientY))
      )
        action()
    },
  })
  $('dash').onclick = (e) => {
    if (
      e.detail === 0 ||
      (e.pointerType !== 'touch' &&
        !e.sourceCapabilities?.firesTouchEvents &&
        (e.pointerType || performance.now() - touchAt > 750))
    )
      action()
  }
  $('pause').onclick = pause
  document.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase()
    if (k === 'escape' && !e.repeat) {
      pause()
      return
    }
    if (
      !playing() ||
      ![
        'arrowleft',
        'arrowright',
        'arrowdown',
        'arrowup',
        'a',
        'd',
        's',
        'w',
        ' ',
      ].includes(k)
    )
      return
    if (e.target.closest('button,input,select') && k === ' ') return
    e.preventDefault()
    if (!e.repeat && (k === ' ' || (held() && !keys.has(k)))) action()
    keys.add(k)
  })
  document.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  const interrupt = () => {
    if (playing()) pause()
  }
  window.addEventListener('blur', interrupt)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interrupt()
  })
  const keyHeld = (a, b) => +(keys.has(a) || keys.has(b))
  function apply() {
    $('game').classList.toggle('left', settings.hand === 'right')
    $('game').classList.toggle('large', settings.text === 'large')
    resize()
  }
  apply()
  return {
    get x() {
      return x + keyHeld('arrowright', 'd') - keyHeld('arrowleft', 'a')
    },
    get z() {
      return z + keyHeld('arrowdown', 's') - keyHeld('arrowup', 'w')
    },
    reset() {
      joystick.reset()
      taps.reset()
      reset()
    },
    panel(host) {
      mobile.settingsPanel(
        host,
        {
          get: () => settings,
          set(patch) {
            Object.assign(settings, patch)
            prefs.set(settings)
            try {
              localStorage.setItem(
                key,
                JSON.stringify({
                  audio: settings.audio,
                  text: settings.text,
                  quality: settings.quality,
                }),
              )
            } catch {}
            return settings
          },
        },
        [
          ['sensitivity', 'Sensitivity'],
          [
            'size',
            'Joystick size',
            [
              ['small', 'Small'],
              ['normal', 'Regular'],
              ['large', 'Large'],
            ],
          ],
          [
            'hand',
            'Action hand',
            [
              ['left', 'Right'],
              ['right', 'Left'],
            ],
          ],
          [
            'text',
            'Text size',
            [
              ['regular', 'Regular'],
              ['large', 'Large'],
            ],
          ],
          ['audio', 'Sound effects', 'bool'],
          ['haptics', 'Vibration', 'bool'],
          ['shake', 'Camera shake', 'bool'],
          [
            'quality',
            'Graphics',
            [
              ['auto', 'Auto'],
              ['low', 'Low'],
              ['high', 'High'],
            ],
          ],
        ],
        apply,
      ).open = true
    },
  }
}
