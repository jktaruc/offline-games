const key = 'ronin-baboy-best-v1'
export function records() {
  let best = { seconds: 0, dodges: 0 }
  try {
    const value = JSON.parse(localStorage.getItem(key))
    if (value && Number.isFinite(value.seconds)) best = { ...best, ...value }
  } catch {}
  return {
    best,
    save(seconds, dodges) {
      if (
        seconds < best.seconds ||
        (seconds === best.seconds && dodges <= best.dodges)
      )
        return false
      Object.assign(best, { seconds, dodges })
      try {
        localStorage.setItem(key, JSON.stringify(best))
      } catch {}
      return true
    },
  }
}
