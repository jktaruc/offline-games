// Loaded before the games and cached by each game's own offline worker.
(() => {
  const tablet = /iPad/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  const canvas = CanvasRenderingContext2D.prototype
  window.mini4Graphics = tablet && Math.min(screen.width, screen.height) === 768 &&
    Math.max(screen.width, screen.height) === 1024 &&
    (/OS 15_|Version\/15\./.test(navigator.userAgent) || !canvas.roundRect)

  // These games draw positive rectangles with one circular corner radius.
  if (!canvas.roundRect) {
    canvas.roundRect = function (x, y, w, h, radius = 0) {
      const r = Math.min(radius, w / 2, h / 2)
      this.moveTo(x + r, y)
      this.arcTo(x + w, y, x + w, y + h, r)
      this.arcTo(x + w, y + h, x, y + h, r)
      this.arcTo(x, y + h, x, y, r)
      this.arcTo(x, y, x + w, y, r)
      this.closePath()
    }
  }

  // Safari 15 has ResizeObserver but no container queries. The scene and
  // the inner board have different dimensions, including after rotation.
  if (!CSS.supports('width', '1cqw')) {
    document.addEventListener('DOMContentLoaded', () => {
      const observer = new ResizeObserver(entries => {
        for (const {target, contentRect: {width, height}} of entries) {
          const unit = target.matches('#stage,#scene-wrap > #scene,#f-world') ? '--inner-' : '--box-'
          target.style.setProperty(unit + 'w', width / 100 + 'px')
          target.style.setProperty(unit + 'h', height / 100 + 'px')
          target.classList.toggle('wide-board', width >= height * 1.25)
          target.classList.toggle('short-board', height <= 300)
          target.classList.toggle('extra-wide-board', width >= height * 2.8)
        }
      })
      for (const el of document.querySelectorAll('#scene-wrap,#scene,#stage,#f-world')) observer.observe(el)
    })
  }
})()
