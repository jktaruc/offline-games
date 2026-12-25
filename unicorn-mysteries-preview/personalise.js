// This device profile is independent of all three story slots and their exports.
const key = 'unicorn-mysteries-preview:personalise:v1'
const form = document.querySelector('#personalise')
const fields = [...form.querySelectorAll('[data-role]')]
const player = fields[0]
const letter = form.querySelector('textarea')
const status = form.querySelector('[role=status]')
const defaults = { cat: 'Maple', brown: 'Biscuit', black: 'Soot' }
const roles = ['player', 'father', 'mother', 'baby']
const cast = []
let profile = {}

// Keep the name editor available even on WebKit without Unicode property escapes.
let namePattern = /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ’'-]*$/
try {
  namePattern = new RegExp("^\\p{L}[\\p{L}\\p{M}’'-]*$", 'u')
} catch {
  // Use the Latin fallback.
}

function valid(value) {
  return typeof value === 'string' && value.length <= 12 && namePattern.test(value)
}

function display(role) {
  return profile[role] || defaults[role]
}

function syncCast() {
  roles.forEach((role, i) => {
    cast[i] = display(role)
  })
}

export function publicCast(original) {
  roles.forEach((role, i) => {
    defaults[role] = original[i]
  })
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    for (const role of Object.keys(defaults)) {
      if (valid(saved?.[role])) profile[role] = saved[role]
    }
    if (typeof saved?.message === 'string') profile.message = saved.message.slice(0, 360)
  } catch {
    /* The fictional cast is also available without storage. */
  }
  syncCast()
  return cast
}

export function petNames() {
  return ['cat', 'brown', 'black'].map(display)
}

function greeting(name) {
  return (
    'Happy birthday, ' +
    name +
    '! Seven stars are shining because you helped your friends find their way home.'
  )
}

export function birthdayLetter() {
  return profile.message || greeting(cast[0])
}

function preview() {
  letter.placeholder = greeting(player.value.trim() || defaults.player)
}

// iPad Safari can pan the visual viewport without resizing the page when typing.
// Fit the sheet above the keyboard and leave pinch zoom and manual scrolling alone.
const viewport = window.visualViewport
function fitSheet() {
  const typing = viewport && viewport.scale === 1 && window.innerHeight - viewport.height > 120
  form.toggleAttribute('data-keyboard', !!typing)
  if (!typing) return
  form.style.setProperty('--sheet-top', viewport.offsetTop + 12 + 'px')
  form.style.setProperty('--sheet-height', viewport.height - 24 + 'px')
  const field = document.activeElement
  if (form.contains(field) && field.matches('input, textarea')) {
    field.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('#open-personalise')) return
  for (const field of fields) {
    const role = field.dataset.role
    field.placeholder = defaults[role]
    field.value = display(role) === defaults[role] ? '' : display(role)
  }
  letter.value = profile.message || ''
  status.textContent = ''
  preview()
  form.showModal()
  form.scrollTop = 0
  viewport?.addEventListener('resize', fitSheet)
  viewport?.addEventListener('scroll', fitSheet)
  form.addEventListener('focusin', fitSheet)
  fitSheet()
})

// Accept a single deliberate paste, including on Safari. Never request clipboard access.
player.addEventListener('paste', (event) => {
  const text = event.clipboardData?.getData('text/plain') || ''
  if (!text.includes(',')) return
  event.preventDefault()
  const names = text.split(',').map((n) => n.trim().normalize('NFC'))
  if (![4, 7].includes(names.length) || !names.every(valid)) {
    status.textContent = 'Paste four or seven short names, separated by commas.'
    return
  }
  names.forEach((name, i) => {
    fields[i].value = name
  })
  status.textContent = 'Check the names, then save.'
  preview()
})

function apply(reset) {
  const next = {}
  if (!reset) {
    for (const field of fields) {
      const name = field.value.trim().normalize('NFC')
      if (name && !valid(name)) {
        status.textContent = 'Use up to 12 letters, apostrophes or hyphens per name.'
        field.focus()
        return
      }
      if (name) next[field.dataset.role] = name
    }
    next.message = letter.value.trim()
  }
  try {
    if (reset) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(next))
  } catch {
    status.textContent = 'Your browser blocked this change. Check storage settings.'
    return
  }
  profile = next
  syncCast()
  form.close()
  const button = document.querySelector('#open-personalise')
  const garden = button.closest('.pet-garden')
  if (garden) {
    garden.dispatchEvent(new Event('names-changed'))
    button.focus()
    return
  }
  button.textContent = reset ? 'Personalise · Reset to ' + cast[0] : 'Personalise · ' + cast[0]
  button.focus()
}

player.addEventListener('input', preview)
form.querySelector('[data-apply]').onclick = () => apply(false)
form.querySelector('[data-clear]').onclick = () => apply(true)
form.querySelector('[data-back]').onclick = () => form.close()
form.addEventListener('close', () => {
  viewport?.removeEventListener('resize', fitSheet)
  viewport?.removeEventListener('scroll', fitSheet)
  form.removeEventListener('focusin', fitSheet)
  form.removeAttribute('data-keyboard')
  for (const field of fields) field.value = ''
  letter.value = letter.placeholder = ''
})
