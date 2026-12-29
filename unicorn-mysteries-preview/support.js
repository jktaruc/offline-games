// Older 2x tablets have a small graphics budget. Keep the interface at screen
// resolution, without oversampling the 3D layer or allocating multisample buffers.
const shortSide = Math.min(screen.width, screen.height)
const longSide = Math.max(screen.width, screen.height)
export const compactTablet = navigator.maxTouchPoints > 0 &&
  shortSide >= 700 && shortSide <= 820 && longSide <= 1100

// The game passes only its plain JSON save schema to this helper.
export function cloneSave(save) {
  return typeof structuredClone === 'function' ? structuredClone(save) : JSON.parse(JSON.stringify(save))
}

// iPadOS 15.0–15.3 has no dynamic viewport units or native modal dialogs.
const root = document.documentElement
if (!CSS.supports('height', '1dvh')) {
  root.classList.add('fixed-viewport')
  const measure = () => root.style.setProperty('--visible', innerHeight + 'px')
  measure()
  window.addEventListener('resize', measure)
  window.addEventListener('pageshow', measure)
}

if (typeof document.querySelector('dialog').showModal !== 'function') {
  const game = document.querySelector('#game')
  const stack = []
  const focusable = 'button:enabled, input:enabled, textarea:enabled, select:enabled, a[href], [tabindex="0"]'
  const top = () => stack[stack.length - 1]
  const choices = sheet => [...sheet.querySelectorAll(focusable)].filter(el => el.getClientRects().length)
  for (const sheet of document.querySelectorAll('dialog')) {
    const layer = document.createElement('div')
    layer.className = 'dialog-layer'
    layer.hidden = true
    sheet.before(layer)
    layer.append(sheet)
    sheet.setAttribute('role', 'dialog')
    sheet.setAttribute('aria-modal', 'true')
    sheet.tabIndex = -1
    let previous
    Object.defineProperty(sheet, 'open', { get: () => sheet.hasAttribute('open') })
    sheet.showModal = () => {
      if (sheet.open) return
      previous = document.activeElement
      const under = top() || game
      stack.push(sheet)
      sheet.setAttribute('open', '')
      layer.hidden = false
      const target = sheet.querySelector('[autofocus]') || choices(sheet)[0] || sheet
      target.focus({ preventScroll: true })
      under.setAttribute('aria-hidden', 'true')
    }
    sheet.close = () => {
      if (sheet !== top()) return
      stack.pop()
      sheet.removeAttribute('open')
      layer.hidden = true
      const under = top() || game
      under.removeAttribute('aria-hidden')
      if (previous && previous.isConnected) previous.focus({ preventScroll: true })
      sheet.dispatchEvent(new Event('close'))
    }
  }
  window.addEventListener('keydown', event => {
    const sheet = top()
    if (!sheet) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      const cancel = new Event('cancel', { cancelable: true })
      if (sheet.oncancel) sheet.oncancel(cancel)
      if (!cancel.defaultPrevented) sheet.close()
    } else if (event.key === 'Tab') {
      const items = choices(sheet)
      const position = items.indexOf(document.activeElement)
      const step = event.shiftKey ? -1 : 1
      if (position === -1 || !items[position + step]) {
        event.preventDefault()
        const next = items[event.shiftKey ? items.length - 1 : 0] || sheet
        next.focus()
      }
    }
  }, true)
}
