import { Object3D } from 'three'
import { anatomy } from './physics.js'
import { runner } from './actors.js'
import { groundMap, width, depth } from './ground.js'
const mix = (a, b, t) => a + (b - a) * t
export function canvas(canvas) {
  const ctx = canvas.getContext('2d')
  const floor = groundMap()
  const crowd = Array.from({ length: 24 }, (_, i) =>
    person({
      x: i < 10 ? -5.5 + i * 1.2 : i < 17 ? -7.1 : 7.1,
      z: i < 10 ? -10.2 : -7 + ((i - 10) % 7) * 1.9,
      yaw: 0,
      phase: 0,
    }),
  )
  // Reuse the flight, ragdoll and get-up poses without loading GLBs.
  // One scratch skeleton per body type is enough for immediate-mode drawing.
  const rigs = []
  function skeleton(type) {
    const root = new Object3D(),
      b = {},
      pivots = {}
    for (const [name, pivot, , , , , parent] of anatomy(type)) {
      const joint = (b[name] = new Object3D())
      pivots[name] = pivot
      joint.position.copy(pivot)
      if (parent) joint.position.sub(pivots[parent])
      ;(b[parent] ?? root).add(joint)
    }
    for (const s of [-1, 1]) {
      const hand = (b['hand' + s] = new Object3D())
      hand.position.set(0.05 * s, -0.34, 0.01)
      b['fore' + s].add(hand)
    }
    b.face = new Object3D()
    b.face.position.set(0, 0.135, 0)
    b.head.add(b.face)
    return { root, b, dirt: { value: 0 } }
  }
  function person(c) {
    return {
      root: { position: { x: c.x, z: c.z, y: 0 }, rotation: { y: c.yaw } },
      legs: [{ leg: { rotation: { x: Math.sin(c.phase) } } }],
    }
  }
  return {
    resize() {
      canvas.width = innerWidth
      canvas.height = innerHeight
    },
    render(game, t) {
      const pig = person(game.player).root,
        phase = game.player.phase,
        slippery = game.player.slip
      const catchers = game.actors.map((c) => ({
        actor: c,
        t,
        p: person(c),
        ring: { visible: c.state === 'aim', position: { x: c.tx, z: c.tz } },
        index: c.index,
        state: c.state,
      }))
      drawFallback(
        ctx,
        canvas.width,
        canvas.height,
        game,
        pig,
        phase,
        slippery,
        catchers,
      )
    },
  }
  function rng(seed) {
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0
      return seed / 4294967296
    }
  }
  function drawFallback(ctx, w, h, game, pig, phase, slippery, catchers) {
    const scale = h / Math.max(20.5, 14.3 / (w / h)),
      sy = 0.74,
      originY = h * 0.5
    ctx.clearRect(0, 0, w, h)
    const bg = ctx.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, '#829d5b')
    bg.addColorStop(0.55, '#9baa68')
    bg.addColorStop(1, '#577b49')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    ctx.save()
    ctx.translate(w / 2, originY)
    ctx.scale(scale, scale)
    function ell(x, y, rx, ry, color, stroke, line = 0.035) {
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
      if (stroke) {
        ctx.strokeStyle = stroke
        ctx.lineWidth = line
        ctx.stroke()
      }
    }
    function line(ax, ay, bx, by, color, width) {
      ctx.beginPath()
      ctx.moveTo(ax, ay)
      ctx.lineTo(bx, by)
      ctx.lineCap = 'round'
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.stroke()
    }
    function rect(x, y, ww, hh, c) {
      ctx.fillStyle = c
      ctx.fillRect(x, y, ww, hh)
    }
    function poly(p, c) {
      ctx.beginPath()
      p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.closePath()
      ctx.fillStyle = c
      ctx.fill()
    }
    const project = (x, z, y = 0) => [x, z * sy - y * 0.79]
    ctx.drawImage(floor, -width / 2, (-depth * sy) / 2, width, depth * sy)
    ctx.strokeStyle = '#6f563c'
    ctx.lineWidth = 0.11
    ctx.strokeRect(-6.14, -9.08 * sy, 12.28, 18.16 * sy)
    const r = rng(339)
    for (let i = 0; i < 110; i++) {
      let x = (r() - 0.5) * 28,
        z = (r() - 0.5) * 26
      if (Math.abs(x) < 6.5 && Math.abs(z) < 7) continue
      line(x, z, x - 0.08, z - 0.19, '#608548', 0.035)
      line(x, z, x + 0.13, z - 0.14, '#54733c', 0.04)
      line(x, z, x + 0.02, z - 0.25, '#a6b36c', 0.032)
    }
    // Environment silhouettes: trees, nipa huts and stalls.
    function tree2(x, z, k = 1) {
      let [sx, yy] = project(x, z)
      ctx.save()
      ctx.translate(sx, yy)
      ctx.scale(k, k)
      ell(0.25, 0.12, 1.36, 0.42, '#354c2b38')
      line(0, 0, 0.12, -2.1, '#6b4c31', 0.28)
      line(0.07, -0.91, -0.65, -1.74, '#7d5739', 0.14)
      line(0.1, -1.15, 0.69, -2.15, '#7d5739', 0.13)
      for (let j = 0; j < 8; j++) {
        let a = (j / 8) * 6.28
        ell(
          Math.cos(a) * 0.72,
          -2.06 + Math.sin(a) * 0.48,
          0.67,
          0.56,
          ['#587e41', '#6d9247', '#406a3a', '#83a654'][j % 4],
        )
      }
      ell(-0.07, -2.47, 0.95, 0.55, '#7dad59')
      ctx.restore()
    }
    function hut2(x, z, col) {
      let [sx, y] = project(x, z)
      ctx.save()
      ctx.translate(sx, y)
      ell(0.2, 0.12, 1.65, 0.35, '#263c2633')
      rect(-1.35, -1.55, 2.7, 1.5, col)
      for (let i = 0; i < 12; i++)
        line(-1.25 + i * 0.23, -1.5, -1.25 + i * 0.23, 0, '#8d6c3f55', 0.022)
      rect(-0.32, -1.03, 0.64, 1.03, '#593d2a')
      rect(-1.05, -1.15, 0.5, 0.38, '#463d29')
      rect(0.55, -1.15, 0.5, 0.38, '#463d29')
      poly(
        [
          [-1.63, -1.53],
          [0, -2.55],
          [1.63, -1.53],
          [1.49, -1.39],
          [-1.49, -1.39],
        ],
        '#8b6c3d',
      )
      for (let i = 0; i < 13; i++)
        line(0, -2.52, -1.55 + i * 0.258, -1.48, '#b3955a', 0.025)
      ctx.restore()
    }
    tree2(-9, -10, 1.2)
    tree2(9, -10, 1.15)
    tree2(-9, -3, 1)
    tree2(9, 4, 1.2)
    tree2(-9, 11, 1.35)
    tree2(9, 11, 1.35)
    hut2(-4.9, -12.8, '#c9a36b')
    hut2(4.7, -13, '#d4b683')
    hut2(10, -1, '#b79c62')
    function fence(a, b, low = false) {
      const [x, y] = project(...a),
        [xx, yy] = project(...b),
        height = low ? 0.42 : 0.88
      for (const q of [0.2, height * 0.8]) {
        line(x, y - q, xx, yy - q, '#8c672f', 0.105)
        line(x, y - q - 0.025, xx, yy - q - 0.025, '#dcb46d', 0.065)
      }
      line(x, y + 0.04, x, y - height, '#87602f', 0.16)
      line(x - 0.033, y + 0.04, x - 0.033, y - height, '#e6be75', 0.085)
      line(
        x - 0.09,
        y - height * 0.45,
        x + 0.09,
        y - height * 0.45,
        '#8b6538',
        0.045,
      )
    }
    for (let x = -6; x < 6; x += 1.2) fence([x, -9.1], [x + 1.2, -9.1])
    for (let z = -9; z < 8.8; z += 1.15) {
      fence([-6.15, z], [-6.15, z + 1.15])
      fence([6.15, z], [6.15, z + 1.15])
    }
    function bun(a, b, n) {
      const [x, y] = project(...a),
        [xx, yy] = project(...b)
      for (let j = 0; j < n; j++) {
        let t = j / n,
          u = (j + 1) / n
        const x1 = mix(x, xx, t),
          x2 = mix(x, xx, u),
          y1 = mix(y, yy, t) - 2.98 + Math.sin(t * Math.PI) * 0.33,
          y2 = mix(y, yy, u) - 2.98 + Math.sin(u * Math.PI) * 0.33
        line(x1, y1, x2, y2, '#554939', 0.035)
        poly(
          [
            [mix(x1, x2, 0.15), mix(y1, y2, 0.15)],
            [mix(x1, x2, 0.88), mix(y1, y2, 0.88)],
            [mix(x1, x2, 0.57), mix(y1, y2, 0.57) + 0.37],
          ],
          ['#f3c34d', '#dc654e', '#3d8a93', '#ec9845', '#eee0bc', '#72a55e'][
            j % 6
          ],
        )
      }
    }
    bun([-6.5, -9.6], [6.5, -9.6], 18)
    bun([-6.5, -9.6], [-6.5, 4], 18)
    bun([6.5, -9.6], [6.5, 4], 18)
    function drawPerson(p, idx, action = null, reach = false, isCrowd = false) {
      const pos = p.root.position,
        xy = project(pos.x, pos.z)
      ctx.save()
      ctx.translate(xy[0], xy[1])
      const size = isCrowd ? 0.83 : 1
      ctx.scale(size, size)
      ell(0.12, 0.045, 0.36, 0.15, '#35291d60')
      const skin = ['#b77a52', '#c99870', '#975f43', '#d1a079', '#a96d4e'][
          idx % 5
        ],
        shade = ['#875737', '#946445', '#6b432f', '#a07555', '#754b34'][
          idx % 5
        ],
        shirt = [
          '#e47c3e',
          '#4093a4',
          '#e0bc54',
          '#754974',
          '#c85f48',
          '#58976c',
          '#ddd3ba',
        ][idx % 7],
        a = p.root.rotation.y,
        s = Math.sin(a),
        front = Math.cos(a),
        walk = p.legs[0].leg.rotation.x
      if (action) {
        const c = action.actor
        const r = (rigs[c.type] ??= skeleton(c.type))
        runner(r, c, action.t, game.player)
        r.root.updateMatrixWorld(true)
        function point(name) {
          const m = r.b[name].matrixWorld.elements
          return project(m[12] - pos.x, m[14] - pos.z, m[13])
        }
        const hip = point('pelvis'),
          neck = point('head'),
          face = point('face')
        for (const side of [-1, 1]) {
          const knee = point('shin' + side),
            foot = point('foot' + side)
          line(...hip, ...knee, '#34464a', 0.22)
          line(...knee, ...foot, skin, 0.15)
          ell(...foot, 0.13, 0.073, '#484331')
        }
        line(...hip, ...neck, shirt, 0.46)
        for (const side of [-1, 1]) {
          const elbow = point('fore' + side),
            hand = point('hand' + side)
          line(...point('arm' + side), ...elbow, shade, 0.15)
          line(...elbow, ...hand, skin, 0.13)
          ell(...hand, 0.09, 0.09, skin)
        }
        ell(...face, 0.185, 0.2, skin)
        ell(face[0] - 0.046 * s, face[1] - 0.078, 0.18, 0.146, '#302921')
        ctx.restore()
        return
      }
      const armY = reach ? -0.86 : -0.67
      for (let j of [-1, 1]) {
        const bend = walk * j * 0.28
        line(j * 0.135, -0.67, j * 0.17 + bend, -0.3, '#34464a', 0.23)
        line(j * 0.17 + bend, -0.31, j * 0.16 - bend * 0.45, -0.07, skin, 0.14)
        ell(j * 0.16 - bend * 0.45, -0.048, 0.135, 0.073, '#484331')
      }
      line(-0.24, -1.2, -0.4 + (reach ? s * 0.25 : 0), armY, shade, 0.16)
      ell(-0.4 + (reach ? s * 0.25 : 0), armY, 0.09, 0.092, skin)
      const g = ctx.createLinearGradient(-0.32, 0, 0.35, 0)
      g.addColorStop(0, '#40524b')
      g.addColorStop(0.18, shirt)
      g.addColorStop(0.75, shirt)
      g.addColorStop(1, '#7c634b')
      ell(0, -0.96, 0.3, 0.39, g, '#3e3e2b40', 0.03)
      ell(0, -0.68, 0.245, 0.14, '#3f4d4c')
      line(0.24, -1.2, 0.4 + (reach ? s * 0.27 : 0), armY, skin, 0.16)
      ell(0.4 + (reach ? s * 0.27 : 0), armY, 0.09, 0.092, skin)
      line(0, -1.24, 0, -1.41, skin, 0.16)
      ell(0, -1.54, 0.2, 0.24, skin, shade, 0.035)
      ell(0, -1.71, 0.208, 0.135, '#302921')
      ell(-0.17, -1.54, 0.044, 0.066, skin)
      ell(0.17, -1.54, 0.044, 0.066, skin)
      if (front > -0.25) {
        const eyeX = s * 0.06
        ell(eyeX - 0.07, -1.57, 0.037, 0.027, '#f8ebd4')
        ell(eyeX + 0.07, -1.57, 0.037, 0.027, '#f8ebd4')
        ell(eyeX - 0.065, -1.57, 0.017, 0.02, '#2e241e')
        ell(eyeX + 0.075, -1.57, 0.017, 0.02, '#2e241e')
        ell(s * 0.07, -1.52, 0.047, 0.05, skin, shade, 0.015)
        line(
          s * 0.045 - 0.045,
          -1.46,
          s * 0.045 + 0.045,
          -1.46,
          '#754f3a',
          0.022,
        )
      } else ell(0, -1.61, 0.19, 0.2, '#302921')
      ctx.restore()
    }
    function drawPig() {
      const [x, y] = project(pig.position.x, pig.position.z, pig.position.y)
      ctx.save()
      ctx.translate(x, y)
      ell(0, 0.085, 0.65, 0.25, '#402b2250')
      ctx.strokeStyle = '#ffe8a4'
      ctx.lineWidth = 0.05
      ctx.beginPath()
      ctx.ellipse(0, 0, 0.68, 0.39, 0, 0, 6.28)
      ctx.stroke()
      const a = pig.rotation.y
      ctx.rotate(Math.PI / 2 - a)
      const { load, drive, bump } = game.player
      ctx.translate(0, 0.06 * load - 0.04 * drive * Math.abs(Math.sin(phase)))
      ctx.rotate(
        0.13 * load - 0.11 * drive + 0.1 * Math.sin((bump * Math.PI) / 0.16),
      )
      const anim = Math.sin(phase) * (0.13 + 0.065 * drive)
      const bodyGradient = ctx.createLinearGradient(-0.6, -0.48, 0.6, 0.3)
      bodyGradient.addColorStop(0, '#ffdbc8')
      bodyGradient.addColorStop(0.55, '#f1af9d')
      bodyGradient.addColorStop(1, '#c97874')
      for (let i of [-1, 1])
        for (let j of [-1, 1]) {
          const px = i * 0.36,
            py = j * 0.255 + 0.12
          line(px, py, px + anim * i * j, py + 0.16, '#e3a294', 0.16)
          ell(px + anim * i * j, py + 0.19, 0.104, 0.079, '#77574c')
          line(
            px + anim * i * j,
            py + 0.14,
            px + anim * i * j,
            py + 0.22,
            '#463832',
            0.025,
          )
        }
      ell(-0.07, -0.16, 0.67, 0.42, bodyGradient, '#ad6f64', 0.035)
      if (slippery > 0.48) {
        for (let i = 0; i < 10; i++)
          if (slippery > 0.48 + i * 0.045)
            ell(
              -0.47 + i * 0.084,
              -0.2 + Math.sin(i * 2.4) * 0.22,
              0.085,
              0.045,
              '#9a6f4d99',
            )
      }
      const tailx = -0.73
      ctx.beginPath()
      ctx.moveTo(tailx, -0.15)
      ctx.bezierCurveTo(-1.0, -0.2, -0.9, -0.42, -0.73, -0.34)
      ctx.bezierCurveTo(-0.59, -0.2, -0.95, -0.19, -0.95, -0.32)
      ctx.strokeStyle = '#e5a092'
      ctx.lineWidth = 0.065
      ctx.stroke()
      ell(0.42, -0.18, 0.36, 0.33, bodyGradient, '#b77768', 0.035)
      for (let j of [-1, 1]) {
        poly(
          [
            [0.25, -0.17 + j * 0.18],
            [0.24, -0.17 + j * 0.43],
            [0.51, -0.17 + j * 0.27],
          ],
          '#e8a49b',
        )
        poly(
          [
            [0.29, -0.17 + j * 0.22],
            [0.29, -0.17 + j * 0.36],
            [0.44, -0.17 + j * 0.26],
          ],
          '#c97f7e',
        )
        ell(0.56, -0.18 + j * 0.18, 0.074, 0.067, '#fff1da')
        ell(0.58, -0.18 + j * 0.18, 0.039, 0.046, '#3a2622')
        ell(0.59, -0.195 + j * 0.18, 0.014, 0.015, '#fff')
      }
      ell(0.72, -0.18, 0.18, 0.185, '#e39090', '#b56d69', 0.032)
      ell(0.78, -0.12, 0.034, 0.048, '#8e4647')
      ell(0.78, -0.24, 0.034, 0.048, '#8e4647')
      ctx.restore()
    }
    // Draw at world depth so the chase remains clearly readable.
    for (const body of game.arena.props) {
      const v = body.translation()
      ell(v.x, v.z * sy, 0.22, 0.22, '#285e84', '#fff', 0.04)
    }
    const actors = []
    for (let i = 0; i < crowd.length; i++)
      actors.push({
        z: crowd[i].root.position.z,
        draw: () => drawPerson(crowd[i], i + 10, false, false, true),
      })
    for (const c of catchers) {
      if (c.ring.visible) {
        ctx.strokeStyle = '#e9b14d'
        ctx.lineWidth = 0.1
        ctx.beginPath()
        ctx.ellipse(
          c.ring.position.x,
          c.ring.position.z * sy,
          0.78,
          0.54,
          0,
          0,
          6.28,
        )
        ctx.stroke()
        ell(c.ring.position.x, c.ring.position.z * sy, 0.7, 0.46, '#f2ae5233')
      }
      actors.push({
        z: c.p.root.position.z,
        draw: () =>
          drawPerson(
            c.p,
            c.index,
            c.actor.doll || c.state === 'dive' || c.state === 'aim' ? c : null,
            c.state === 'dive' || c.state === 'aim' || c.state === 'grip',
          ),
      })
    }
    actors.push({ z: pig.position.z, draw: drawPig })
    actors.sort((a, b) => a.z - b.z).forEach((a) => a.draw())
    for (let x = -6; x < 6; x += 1.2) fence([x, 9.08], [x + 1.2, 9.08], true)
    ctx.restore()
  }
}
