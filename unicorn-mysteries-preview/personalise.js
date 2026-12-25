// Device settings for this preview only. Never part of a story slot or its export.
const key = 'unicorn-mysteries-preview:personalise:v1'
const form = document.querySelector('#personalise')
const player = form.querySelector('input')
const letter = form.querySelector('textarea')
const status = form.querySelector('[role=status]')
let cast, original, message = ''

// The game also uses names in button markup. Validate stored values on every load.
function valid(value) {
  return typeof value === 'string' && value.length <= 12 &&
    /^\p{L}[\p{L}\p{M}’'-]*$/u.test(value)
}

export function publicCast(defaults) {
  original = defaults[0]
  cast = defaults.slice()
  try {
    const profile = JSON.parse(localStorage.getItem(key))
    if (valid(profile?.player)) cast[0] = profile.player
    if (typeof profile?.message === 'string') message = profile.message.slice(0, 360)
  } catch { /* Use the fictional defaults if the browser blocks storage. */ }
  return cast
}

function greeting(name) {
  return 'Happy birthday, ' + name + '! Seven stars are shining because you helped your friends find their way home.'
}

// The letter view sets textContent, including when it reads a saved message.
export function birthdayLetter() {
  return message || greeting(cast[0])
}

function preview() {
  letter.placeholder = greeting(player.value.trim() || original)
}

document.addEventListener('click', event => {
  if (!event.target.closest('#open-personalise')) return
  player.placeholder = original
  player.value = cast[0] === original ? '' : cast[0]
  letter.value = message
  status.textContent = ''
  preview()
  form.showModal()
  form.scrollTop = 0
})

function apply(reset) {
  const name = reset ? original : player.value.trim().normalize('NFC') || original
  if (!valid(name)) {
    status.textContent = 'Try a short first name with letters, apostrophes or hyphens.'
    player.focus()
    return
  }
  const text = reset ? '' : letter.value.trim()
  try {
    if (reset) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify({ player: name, message: text }))
  } catch {
    status.textContent = 'Your browser blocked this change. Check storage settings.'
    return
  }
  cast[0] = name
  message = text
  form.close()
  const button = document.querySelector('#open-personalise')
  button.textContent = reset ? 'Personalise · Reset to ' + original : 'Personalise · ' + name
  button.focus()
}

player.addEventListener('input', preview)
form.querySelector('[data-apply]').onclick = () => apply(false)
form.querySelector('[data-clear]').onclick = () => apply(true)
form.querySelector('[data-back]').onclick = () => form.close()
form.onclose = () => { player.value = letter.value = letter.placeholder = '' }
