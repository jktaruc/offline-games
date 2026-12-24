import * as T from 'three'
import { loadCast, rig, runner, place } from './actors.js'
import { barrio } from './barrio.js'
import { effects } from './effects.js'
import { clamp, mud } from './pursuit.js'
import { canvas } from './canvas.js'

function audience(scene, models) {
  const groups = [],
    applause = { value: 0 }
  for (let type = 0; type < 4; type++) {
    const source = models[5 + type]
    const mesh = source.getObjectByProperty('isSkinnedMesh', true)
    const visitors = new T.InstancedMesh(mesh.geometry, mesh.material, 7)
    // Instanced spectators share a vertex pose for clapping.
    visitors.material = mesh.material.clone()
    visitors.material.onBeforeCompile = (shader) => {
      shader.uniforms.applause = applause
      shader.vertexShader =
        'uniform float applause;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
       float side=sign(position.x);
       if(position.y>.62 && position.y<1.38 && abs(position.x)>${[0.213, 0.198, 0.204, 0.254][type]}){
         float wrist=max(0.,1.079-position.y);
         transformed.y+=applause*(wrist*1.17+.065);
         transformed.x-=side*wrist*applause*.60;
         transformed.z+=applause*(.38*(1.38-position.y)+wrist*.18);
       }`,
        )
    }
    scene.add(visitors)
    groups.push(visitors)
  }
  const stand = new T.Object3D()
  return (t, cheer) => {
    applause.value = cheer ? 0.86 + 0.14 * Math.sin(24 * t) : 0
    for (let i = 0; i < 28; i++) {
      let x = i < 12 ? -5.6 + i * 1.02 : i < 20 ? -7.1 : 7.1,
        z = i < 12 ? -10.22 : -7.9 + ((i - 12) % 8) * 2.08
      const crowd = groups[i % 4]
      stand.position.set(
        x,
        cheer ? 0.16 * Math.abs(Math.sin(10 * t + i)) : 0,
        z + Math.cos(i * 3) * 0.12,
      )
      stand.rotation.set(
        0,
        Math.atan2(-x, -z),
        Math.sin(t * 2 + i) * (cheer ? 0.19 : 0.034),
      )
      stand.scale.setScalar(0.91 + 0.064 * Math.cos(i))
      stand.updateMatrix()
      crowd.setMatrixAt(Math.floor(i / 4), stand.matrix)
      crowd.instanceMatrix.needsUpdate = true
    }
  }
}
function contact(scene) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d'),
    gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, '#32180ed9')
  gradient.addColorStop(1, '#32180e00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
  })
  const plane = new T.PlaneGeometry(1, 1)
  return () => {
    const o = new T.Mesh(plane, material)
    scene.add(o)
    o.rotation.x = -Math.PI / 2
    return o
  }
}
export async function view(host) {
  const surface = document.createElement('canvas')
  host.append(surface)
  const context = surface.getContext('webgl2', {
    alpha: false,
    antialias: false,
  })
  if (!context) return canvas(surface)
  const renderer = new T.WebGLRenderer({ canvas: surface, context })
  const scene = new T.Scene()
  scene.background = new T.Color(0x97dcf5)
  scene.fog = new T.Fog(0xffecd2, 16, 38)
  const camera = new T.PerspectiveCamera(40, 1, 0.1, 60)
  const poster = new T.PerspectiveCamera(39, 1, 0.02, 60)
  const light = new T.DirectionalLight(0xffebcd, 2.26)
  light.position.set(-6, 12, 4)
  light.castShadow = true
  Object.assign(light.shadow.camera, {
    left: -10,
    right: 10,
    top: 12,
    bottom: -12,
    near: 0.1,
    far: 36,
  })
  light.shadow.mapSize.set(1024, 1024)
  light.shadow.normalBias = 0.022
  scene.add(light, new T.HemisphereLight(0xfffaf5, 0xffc5a4, 1.64))
  const fill = new T.DirectionalLight(0xfff3d2, 1.02)
  fill.position.set(4, 4, -7)
  scene.add(fill)
  const props = barrio(scene)
  const fx = effects(scene)
  const models = await loadCast()
  const crowd = audience(scene, models)
  const shadow = contact(scene)
  const pig = rig(scene, models[0]),
    shade = shadow()
  shade.scale.set(1.05, 1.85, 1)
  const people = []
  const marker = new T.Vector3()
  const warnings = document.getElementById('warnings')
  function warn(a, c) {
    marker.set(c.x, 0.74, c.z).project(camera)
    const x = marker.x,
      y = -marker.y
    const top = innerHeight < 550 ? 0.58 : 1 - 304 / innerHeight
    const edge = Math.max(
      Math.abs(x) / 0.92,
      y / 0.76,
      -y / Math.max(0.41, top),
    )
    a.arrow.hidden = edge <= 1 || !!c.doll
    if (a.arrow.hidden) return
    a.arrow.style.left = 50 + (50 * x) / edge + '%'
    a.arrow.style.top = 50 + (50 * y) / edge + '%'
    a.arrow.style.transform =
      'translate(-50%,-50%) rotate(' + Math.atan2(x, -y) + 'rad)'
  }
  let size = 1,
    slow = 0,
    fast = 0,
    quality = 'auto',
    pulse = 0,
    last = 0,
    clock = 0
  function resize(settings) {
    const w = innerWidth,
      h = innerHeight,
      a = w / h
    quality = settings.quality
    if (quality !== 'auto') size = quality === 'low' ? 0.74 : 1
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, quality === 'high' ? 1.8 : 1.35) * size,
    )
    renderer.setSize(w, h)
    renderer.shadowMap.enabled =
      quality === 'high' || (quality === 'auto' && size > 0.87)
    renderer.shadowMap.type = T.PCFShadowMap
    const height = Math.max(8.1, Math.min(17, 7.6 / a))
    camera.aspect = a
    camera.fov = (Math.atan(height / 27) * 360) / Math.PI
    camera.updateProjectionMatrix()
    poster.aspect = a
    const d = Math.max(2.19, 2.23 / a)
    poster.position.set(0, 0.52 + d * 0.314, 0.9 + d)
    poster.lookAt(0, 0.42, 0.9)
    poster.setViewOffset(
      w,
      h,
      a > 1.15 ? -0.212 * w : 0,
      a > 1.15 ? 0 : -0.014 * h,
      w,
      h,
    )
    poster.updateProjectionMatrix()
  }
  function render(game, t, dt, mode, settings) {
    const menu = mode === 'menu',
      p = game.player
    if (mode !== 'pause') clock += dt
    if (quality === 'auto' && mode === 'play') {
      slow = dt > 0.035 ? slow + 1 : Math.max(0, slow - 1)
      fast = dt < 0.021 ? fast + 1 : 0
      if ((slow > 15 && size > 0.65) || (fast > 200 && size < 1)) {
        size = clamp(size + (fast > 200 ? 0.1 : -0.14), 0.64, 1)
        slow = fast = 0
        resize(settings)
      }
    }
    pulse = Math.max(0, pulse - dt)
    const win = game.result === 'won'
    place(pig, p, t)
    if (menu) pig.root.rotation.y = -0.86 + Math.sin(clock * 0.72) * 0.24
    const v = menu || game.result ? 0 : Math.hypot(p.vx, p.vz)
    if (mode !== 'pause')
      pig.animate(
        Math.max(0.001, dt),
        clock,
        v,
        clamp(p.turn, -1, 1),
        p.slide,
        !!game.holder,
        win,
        p,
      )
    const pos = pig.root.position
    const focusX = pos.x * 0.84,
      focusZ = pos.z * 0.91
    const kick = settings.shake ? pulse * 0.097 * Math.sin(clock * 36) : 0
    camera.position.set(focusX + kick, 9.76, focusZ + 9.73)
    camera.lookAt(focusX, 0.41, focusZ)
    camera.zoom = win ? 1.16 : 1
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    shade.position.set(pos.x, 0.026, pos.z)
    shade.rotation.set(-1.57, pig.root.rotation.y, 0, 'YXZ')
    fx.halo.visible = !menu
    fx.halo.position.set(pos.x, 0.032, pos.z)
    fx.halo.material.opacity = p.safe
      ? 0.65 + 0.34 * Math.sin(clock * 34)
      : 0.65
    for (let i = 0; i < Math.max(game.actors.length, people.length); i++) {
      const c = game.actors[i]
      if (!people[i]) {
        const full = rig(scene, models[c.type + 1]),
          low = rig(scene, models[c.type + 5])
        const arrow = document.createElement('i')
        warnings.append(arrow)
        people.push({
          full,
          low,
          arrow,
          ring: fx.indicator(),
          shadow: shadow(),
          track: { contact: null },
        })
      }
      const a = people[i]
      const show = !!c && !menu
      const reduced =
        show && (quality === 'low' || Math.hypot(c.x - p.x, c.z - p.z) > 6)
      a.full.root.visible = show && !reduced
      a.low.root.visible = show && reduced
      a.shadow.visible = show
      a.ring.visible = show && c.state === 'aim'
      if (!show) {
        a.arrow.hidden = true
        continue
      }
      warn(a, c)
      const rigged = reduced ? a.low : a.full
      runner(rigged, c, t, p)
      const o = rigged.root.position
      a.shadow.position.set(o.x, 0.025, o.z)
      a.shadow.scale.set(c.doll ? 1.61 : 1, c.doll ? 1.61 : 1, 1)
      if (c.state === 'fall' && mode === 'play' && last !== game.frames)
        fx.slide(a.track, c.doll)
      else if (c.state !== 'fall') a.track.contact = null
      if (a.ring.visible) {
        a.ring.position.set(c.tx, 0.041, c.tz)
        a.ring.scale.setScalar(0.86 + Math.sin(28 * clock) * 0.13)
      }
      const hidden =
        !c.doll &&
        Math.abs(c.x - p.x) < 0.47 &&
        c.z > p.z + 0.08 &&
        c.z - p.z < 1.25
      const material = rigged.material
      if (material.transparent !== hidden) {
        material.transparent = hidden
        material.opacity = hidden ? 0.41 : 1
        material.needsUpdate = true
      }
    }
    for (let i = 0; i < props.length; i++) {
      props[i].position.copy(game.arena.props[i].translation())
      props[i].quaternion.copy(game.arena.props[i].rotation())
    }
    if (last !== game.frames && mode === 'play') {
      if (
        p.drive > 0.2 &&
        v > 4 &&
        Math.floor(last / 5) !== Math.floor(game.frames / 5)
      )
        fx.kickUp(p, mud(p.x, p.z))
      if (Math.floor(last / 7) !== Math.floor(game.frames / 7)) {
        if (v > 0.4 && mud(p.x, p.z)) fx.splat(p.x, p.z, 3)
        if (v > 0.4 && p.dirt > 0.1) fx.print(p, true)
        for (const c of game.actors)
          if (
            !c.doll &&
            c.state !== 'dive' &&
            c.dirt > 0.1 &&
            Math.hypot(c.vx, c.vz) > 0.45
          )
            fx.print(c, false)
      }
      fx.particleTick(dt)
    }
    last = game.frames
    crowd(clock, win || pulse > 0)
    renderer.render(scene, menu ? poster : camera)
  }
  return {
    resize,
    render,
    clear: fx.clear,
    react(c) {
      pulse = 0.53
      if (!c.doll) fx.splat(c.x, c.z, 7)
    },
    stats: renderer.info,
  }
}
