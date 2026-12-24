import { pools } from './pursuit.js'

// Paint a single arena-sized surface at load time. Both renderers use the
// same world coordinates. No tiled grain, stacked mud planes or tiny glints.
export const width = 12.6,
  depth = 18.8
export function groundMap(roughness = false) {
  const canvas = document.createElement('canvas')
  canvas.width = roughness ? 256 : 768
  canvas.height = roughness ? 384 : 1152
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / width, canvas.height / depth)
  ctx.translate(width / 2, depth / 2)
  const wash = ctx.createRadialGradient(-1, -2, 1, 0, 0, 11)
  wash.addColorStop(0, '#d8a466')
  wash.addColorStop(0.65, '#ce9158')
  wash.addColorStop(1, '#a0653b')
  ctx.fillStyle = roughness ? '#eeeeee' : wash
  ctx.fillRect(-width / 2, -depth / 2, width, depth)

  if (!roughness) {
    // Broad, feathered patches of worn earth and a softly shaded fence line.
    for (const [x, z, w, h, a, color] of [
      [-4, -3, 1.4, 6, -0.21, '#8d513452'],
      [2.4, -4, 4.9, 1.2, -0.35, '#f6ce895c'],
      [0.5, 4.5, 5, 1.6, 0.37, '#ffd69755'],
      [-1.6, 6, 2.1, 3.3, 0.62, '#9c552b43'],
      [4.5, 1.7, 1.3, 7, 0.15, '#8a4d2d48'],
      [-1.5, -0.75, 4.3, 1.5, -0.65, '#ffdb935c'],
    ]) {
      ctx.save()
      ctx.translate(x, z)
      ctx.rotate(a)
      ctx.scale(w, h)
      const stain = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      stain.addColorStop(0, color)
      stain.addColorStop(1, color.slice(0, 7) + '00')
      ctx.fillStyle = stain
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
    ctx.lineJoin = 'round'
    for (let i = 1; i <= 12; i++) {
      ctx.strokeStyle = '#63331c0a'
      ctx.lineWidth = 0.19 * i
      ctx.strokeRect(-6.23, -9.29, 12.46, 18.58)
    }
  }

  pools.forEach(({ x, z, rx, rz }, i) => {
    ctx.save()
    ctx.translate(x, z)
    ctx.scale(rx, rz)
    const edge = new Path2D()
    for (let j = 0; j < 96; j++) {
      const a = (j * Math.PI) / 48
      const r = 1 + 0.055 * Math.sin(a * 5 + i) + 0.036 * Math.cos(a * 3 - i)
      edge.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    edge.closePath()
    if (roughness) {
      ctx.fillStyle = '#868686'
      ctx.fill(edge)
    } else {
      for (let j = 10; j > 0; j--) {
        ctx.lineWidth = 0.048 * j
        ctx.strokeStyle = '#79452a12'
        ctx.stroke(edge)
      }
      const wet = ctx.createLinearGradient(0, -1, 0.25, 1)
      wet.addColorStop(0, '#744530')
      wet.addColorStop(0.32, '#986449')
      wet.addColorStop(0.82, '#78432e')
      wet.addColorStop(1, '#633825')
      ctx.fillStyle = wet
      ctx.fill(edge)
      ctx.clip(edge)
      // Soft sky reflections stay anchored to the water, even at low resolution.
      ctx.lineCap = 'round'
      for (const [sx, sy, length] of [
        [-0.66, -0.39, 0.68],
        [0.17, -0.27, 0.39],
        [-0.46, 0.47, 0.36],
      ]) {
        const left = sx + 0.12 * Math.cos(i + sy)
        ctx.beginPath()
        ctx.moveTo(left, sy)
        ctx.quadraticCurveTo(
          left + length * 0.45,
          sy + 0.062,
          left + length,
          sy,
        )
        ctx.strokeStyle = '#ffddaa27'
        ctx.lineWidth = 0.084
        ctx.stroke()
        ctx.strokeStyle = '#ffe7b552'
        ctx.lineWidth = 0.037
        ctx.stroke()
      }
    }
    ctx.restore()
  })
  return canvas
}
