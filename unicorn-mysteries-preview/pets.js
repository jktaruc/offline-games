import { petNames } from './personalise.js'

// Share the chapter's renderer, light rig, baked vertex colours and scene disposal.
export function makePets({
  group,
  oval,
  form,
  lock,
  star,
  shadow,
  bake,
  scene,
  camera,
  reset,
  render,
  Color,
}) {
  const sides = [-1, 1]
  const cream = '#fff1ce',
    dark = '#21192b',
    white = '#fffdfa',
    gold = '#ffc449'
  const coats = [
    ['#e88132', '#b84a20', '#fff0c4', '#26b2aa'],
    ['#9b542f', '#5a2d25', '#f4cf9d', '#e95182'],
    ['#303041', '#191929', '#a9a9bd', '#6684ff'],
  ]
  function animal(parent, kind) {
    const cat = kind === 0
    const [coat, low, pale, ribbon] = coats[kind]
    const root = group(parent)
    const body = group(root)
    const head = group(body, 0, cat ? 0.515 : 0.48, 0.155)
    const tail = group(body, 0, 0.255, -0.2)
    const eyes = [],
      feet = []
    shadow(root, 0.255, 0.322)
    // A rounded chest, little bib, four articulated paws and a collar.
    oval(body, coat, 0, 0.26, -0.026, cat ? 0.151 : 0.187, 0.184, 0.287)
    oval(body, pale, 0, 0.263, 0.155, 0.139, 0.152, 0.102)
    oval(body, ribbon, 0, 0.319, 0.138, 0.167, 0.056, 0.133)
    star(body, 0, 0.245, 0.284, 0.049, gold)
    for (const side of sides) {
      for (const front of sides) {
        const foot = group(body, side * 0.1, 0.22, front * 0.153 - 0.014)
        const w = cat ? 0.057 : 0.077
        oval(foot, coat, 0, -0.065, 0, w, 0.119, w)
        oval(foot, pale, 0, -0.166, 0.025, w + 0.009, 0.053, 0.086)
        for (const toe of sides) oval(foot, pale, 0.026 * toe, -0.174, 0.083, 0.032, 0.034, 0.032)
        feet.push(foot)
      }
    }
    if (cat) {
      lock(
        tail,
        coat,
        [
          [0, 0, 0],
          [0.175, 0.074, -0.13],
          [0.28, 0.21, -0.115],
          [0.33, 0.45, -0.065],
          [0.443, 0.5, -0.03],
        ],
        0.052,
        0.78,
      )
      for (const h of [0.22, 0.315, 0.405])
        oval(tail, low, 0.287 + (h - 0.22) * 0.2, h, -0.112 + (h - 0.22) * 0.18, 0.052, 0.025, 0.052)
      oval(tail, cream, 0.438, 0.5, -0.03, 0.058, 0.043, 0.045).rotation.z = 0.22
    } else {
      for (let i = 0; i < 6; i++) {
        const d = (i - 2.5) * 0.023
        lock(
          tail,
          i < 2 ? pale : coat,
          [
            [0, 0, 0],
            [0.084 + d, 0.122, -0.105],
            [0.175 + d, 0.221, -0.03],
            [0.121 + d, 0.245, 0.117],
            [0.062 + d, 0.202, 0.14],
          ],
          0.043,
          0.11,
        )
      }
    }
    // Broad cheeks taper towards the crown. Short-nosed dogs have a lower brow.
    form(
      head,
      coat,
      [
        [-0.184, 0, 0, 0.043],
        [-0.166, 0.109, 0.104, 0.035],
        [-0.125, 0.179, 0.155, 0.021],
        [-0.064, 0.218, 0.18, 0.012],
        [0.026, 0.225, 0.195],
        [0.097, 0.204, 0.175],
        [0.151, 0.145, 0.137],
        [0.18, 0.078, 0.071],
        [0.19, 0],
      ],
      28,
    )
    for (const side of sides) {
      if (cat) {
        const ear = group(head, side * 0.135, 0.087, -0.015)
        ear.rotation.z = -side * 0.255
        form(
          ear,
          coat,
          [
            [-0.049, 0.104, 0.061],
            [0.019, 0.097, 0.067],
            [0.142, 0.05, 0.04],
            [0.209, 0.019, 0.019],
            [0.22, 0],
          ],
          12,
        )
        form(
          ear,
          '#ff9990',
          [
            [0.04, 0, 0, 0.068],
            [0.051, 0.055, 0.014, 0.063],
            [0.145, 0.022, 0.012, 0.036],
            [0.181, 0, 0, 0.027],
          ],
          10,
        )
        for (let i = 0; i < 2; i++) {
          const y = -0.038 - i * 0.048
          lock(
            head,
            low,
            [
              [side * 0.205, y + 0.02, 0.047],
              [side * 0.185, y, 0.109],
              [side * 0.143, y - 0.023, 0.149],
            ],
            0.015,
          )
          lock(
            head,
            '#873820',
            [
              [side * 0.096, y - 0.034, 0.213],
              [side * 0.181, y - 0.038, 0.202],
              [side * 0.272, y - 0.039 - i * 0.03, 0.191],
            ],
            0.004,
            0.12,
          )
        }
      } else {
        // Feathered pendant ears and a parted, scalloped fringe.
        const ear = group(head, side * 0.195, 0.044, -0.022)
        ear.rotation.z = side * 0.24
        oval(ear, low, 0, -0.056, 0, 0.101, 0.176, 0.115)
        for (let i = 0; i < 4; i++) {
          const d = (i - 1.5) * 0.031
          lock(
            ear,
            i === 1 ? coat : low,
            [
              [d, 0.031, 0.052],
              [d, -0.076, 0.086],
              [d + side * 0.016, -0.173, 0.067],
              [d + side * 0.033, -0.23 + Math.abs(d), 0.061],
            ],
            0.034,
            0.1,
          )
        }
        for (let i = 0; i < 3; i++) {
          lock(
            head,
            i === 1 ? pale : coat,
            [
              [side * 0.018, 0.161 - i * 0.017, 0.084],
              [side * 0.098, 0.153 - i * 0.022, 0.116],
              [side * 0.174, 0.119 - i * 0.022, 0.124],
              [side * 0.212, 0.056 - i * 0.031, 0.123],
            ],
            0.032,
            0.07,
          )
          lock(
            head,
            pale,
            [
              [side * 0.035, -0.07, 0.176],
              [side * 0.096, -0.099, 0.171],
              [side * (0.145 + i * 0.035), -0.194 + i * 0.035, 0.144],
            ],
            0.04,
            0.07,
          )
        }
        oval(head, coat, 0.052 * side, 0.183, 0, 0.078, 0.066, 0.081).rotation.z = side * 0.42
        oval(head, ribbon, 0.056 * side, 0.198, 0.073, 0.061, 0.041, 0.036).rotation.z = side * 0.34
      }
      const eye = group(head, side * 0.093, cat ? 0.012 : 0.006, 0.176)
      eye.rotation.y = side * 0.34
      oval(eye, dark, 0, 0, 0, 0.049, 0.058, 0.021, true)
      oval(eye, cat ? '#319c86' : '#965237', 0, -0.006, 0.009, 0.043, 0.047, 0.018, true)
      oval(eye, '#181324', 0, 0.004, 0.015, 0.034, 0.043, 0.017, true)
      oval(eye, white, -0.013, 0.021, 0.032, 0.013)
      oval(eye, white, 0.018, -0.016, 0.032, 0.006)
      eyes.push(eye)
      oval(head, pale, side * 0.039, -0.074, 0.194, 0.061, 0.048, 0.04, true)
      lock(
        head,
        dark,
        [
          [0, -0.067, 0.232],
          [side * 0.022, -0.087, 0.234],
          [side * 0.053, -0.082, 0.232],
        ],
        0.0045,
        0.6,
      )
    }
    if (cat) {
      for (const i of [-1, 0, 1])
        lock(
          head,
          low,
          [
            [i * 0.069, 0.158, 0.095],
            [i * 0.055, 0.129, 0.153],
            [i * 0.04, i ? 0.097 : 0.067, 0.183],
          ],
          0.016,
          0.07,
        )
      for (const i of [-1, 1])
        oval(head, '#ff9480', 0.137 * i, -0.053, 0.16, 0.031, 0.01, 0.01).rotation.y = i * 0.55
    } else {
      oval(head, gold, 0, 0.191, 0.105, 0.029)
      lock(
        head,
        pale,
        [
          [0, 0.154, 0.12],
          [0, 0.079, 0.179],
          [0, -0.035, 0.192],
        ],
        0.033,
        0.66,
      )
      oval(head, '#ef6986', 0, -0.119, 0.218, 0.03, 0.043, 0.017, true)
    }
    oval(
      head,
      cat ? '#9a3f45' : dark,
      0,
      -0.042,
      0.23,
      cat ? 0.029 : 0.044,
      cat ? 0.022 : 0.032,
      0.024,
      true,
    )
    oval(head, '#ffe2cd', -0.009, -0.032, 0.251, 0.008, 0.004, 0.004)
    bake(body)
    function animate(time, step = 0, affection = 0, still = false) {
      const t = time + kind * 1.71
      const beat = Math.sin(14 * time)
      body.position.y = 0.006 * Math.sin(3 * t) + step * 0.026 * Math.abs(beat) + affection * 0.068
      tail.rotation.y = (cat ? 0.27 : 0.82) * Math.sin(t * (cat ? 2.5 : 6.7)) + 0.55 * affection
      tail.rotation.z = (cat ? 0.17 : 0.28) * Math.cos(3 * t)
      head.rotation.z = 0.064 * Math.sin(t * 1.8) + (kind === 2 ? -0.09 : 0.025) + affection * 0.28
      head.rotation.x = -0.084 + 0.052 * Math.cos(2.7 * t) - affection * 0.22
      head.rotation.y = 0.119 * Math.sin(t * 1.27)
      const blink = still ? 1 : Math.min(1, Math.abs(Math.sin(t * 0.84)) * 16 + 0.035)
      eyes.forEach((eye) => {
        eye.scale.y = blink * (1 - 0.9 * affection)
      })
      feet.forEach((foot, i) => {
        foot.rotation.x = (i === 0 || i === 3 ? 1 : -1) * beat * 0.66 * step
        if (i === 3) foot.rotation.x -= 1.16 * affection
      })
    }
    return { root, animate }
  }

  // Keep the path to the portal clear. Pets have no collision bodies.
  function home() {
    const pets = [0, 1, 2].map((i) => animal(scene, i))
    let first = true
    return (time, dt, x, z, motion) => {
      pets.forEach(({ root, animate }, i) => {
        const tx = x + [0, -0.553, 0.553][i],
          tz = z + [0.75, 0.49, 0.49][i]
        const dx = tx - root.position.x,
          dz = tz - root.position.z
        const distance = Math.hypot(dx, dz)
        const speed = Math.min(1, distance * 4)
        const u = first || !motion || distance > 2.8 ? 1 : 1 - Math.exp(-dt * 8)
        root.position.x += dx * u
        root.position.z += dz * u
        const radius = Math.hypot(root.position.x, root.position.z)
        root.position.y = radius < 1.15 ? 0.09 : radius < 2.7 ? 0.053 : 0.005
        root.scale.setScalar(0.82)
        const angle = distance > 0.16 ? Math.atan2(dx, dz) : [0.16, 0.28, -0.36][i]
        const delta = angle - root.rotation.y
        root.rotation.y +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) * (first || !motion ? 1 : 1 - Math.exp(-dt * 10))
        animate(time, motion ? speed : 0, 0, !motion)
      })
      first = false
    }
  }

  function family(parent, portrait) {
    const pets = [0, 1, 2].map((i) => animal(parent, i))
    return (t, arrive, cheer, spread, motion) => {
      pets.forEach(({ root, animate }, i) => {
        const x = portrait
          ? [0, -0.56, 0.56][i]
          : (spread < 1 ? [-1.36, -1.073, 1.18] : [-1.486, -1.052, 1.159])[i]
        root.position.set(
          x * spread,
          portrait ? 0.042 : 0.012,
          portrait ? 0.54 : i === 0 ? -0.04 : spread < 1 ? 1.02 : 0.41,
        )
        root.scale.setScalar(portrait ? 0.78 : 0.65)
        root.rotation.y = -x * 0.19
        animate(
          t,
          motion && arrive < 1 ? 1 : 0,
          cheer && motion ? 0.65 * Math.max(0, Math.sin(t * 4 + i)) : 0,
          !motion,
        )
      })
    }
  }

  function garden() {
    scene.background = new Color('#a1ddfa')
    const world = group(scene)
    oval(world, '#8dd5a1', 0, -0.4, 0, 12, 0.39, 10)
    for (let j = 0; j < 3; j++)
      oval(
        world,
        ['#7397cd', '#fed696', '#f59b99'][j],
        0,
        -0.103 + j * 0.032,
        0,
        1.56 - j * 0.073,
        0.115,
        1.39 - j * 0.073,
      )
    for (let j = 0; j < 19; j++) {
      const angle = (j * Math.PI * 2) / 19
      oval(world, cream, Math.sin(angle) * 1.36, 0.022, Math.cos(angle) * 1.22, 0.028, 0.022, 0.028)
    }
    for (let j = 0; j < 5; j++) {
      const r = 2.95 + j * 0.113
      lock(
        world,
        ['#9578e8', '#7ae2ce', '#ffed9c', '#ffa876', '#ff798c'][j],
        Array.from({ length: 18 }, (_, k) => {
          const a = (k / 17) * Math.PI
          return [Math.cos(a) * r, Math.sin(a) * r - 0.49, -5]
        }),
        0.068,
        1,
      )
    }
    for (const side of sides) {
      oval(world, '#82ca9c', side * 2, -0.04, -3.9, 2.9, 0.84, 1.3)
      for (let j = 0; j < 7; j++) {
        const x = side * (1.36 + (j % 3) * 0.41)
        oval(world, '#fffaf6', x, 1.03 + Math.sin(j * 4) * 0.18, -4.6, 0.45, 0.413, 0.43)
        const tree = group(world, side * (1.68 + (j % 4) * 0.535), 0, -1.35 - j * 0.26)
        const h = 0.65 + 0.59 * (1 + Math.cos(j * 9))
        lock(
          tree,
          '#ac6760',
          [
            [0, 0, 0],
            [0.05, h * 0.58, 0],
            [-0.06, h, 0],
          ],
          0.104,
          0.74,
        )
        for (let k = 0; k < 4; k++)
          oval(
            tree,
            ['#f9adc3', '#ffd2c6', '#e585b5', '#ffe1c4'][k],
            Math.cos(k * 4) * 0.28,
            h + Math.sin(k * 3.64) * 0.31,
            k * 0.024,
            0.42,
            0.456,
            0.4,
          )
      }
    }
    // Low foreground daisies frame the group on a tall screen.
    for (const side of sides) {
      for (let j = 0; j < 6; j++) {
        const x = side * (0.435 + 0.106 * j)
        const z = 3.24 - j * 0.214 + 0.055 * Math.sin(j * 4.2)
        const y = 0.114 + 0.078 * Math.sin(j * 1.68)
        oval(world, '#438e72', x, y - 0.08, z, 0.176, 0.122, 0.156)
        for (const dir of sides)
          oval(world, '#69b973', x + 0.076 * dir, y - 0.035, z + 0.054, 0.055, 0.144, 0.059).rotation.z =
            -dir * 0.86
        for (let k = 0; k < 5; k++) {
          const angle = k * 1.2566
          oval(
            world,
            [white, '#ff7195', '#ffe89d'][j % 3],
            x + 0.069 * Math.cos(angle),
            y + 0.086 + 0.048 * Math.sin(angle),
            z - 0.046 * Math.sin(angle),
            0.052,
            0.049,
            0.047,
          )
        }
        oval(world, gold, x, y + 0.121, z + 0.036, 0.044)
      }
    }
    for (let j = 0; j < 51; j++) {
      const a = j * 2.399,
        r = 1.51 + 0.77 * (0.5 + 0.5 * Math.sin(j * 2))
      const x = Math.sin(a) * r,
        z = Math.cos(a) * r - 0.16
      if (z > 1 && Math.abs(x) < 1.15) continue
      const h = 0.14 + 0.12 * Math.cos(1.2 * j)
      oval(world, '#409d7f', x, h * 0.4, z, 0.15, 0.12, 0.125)
      oval(world, '#82c456', x + 0.072, h * 0.5, z + 0.06, 0.061, 0.131, 0.062).rotation.z = -0.45
      for (let k = 0; k < 5; k++) {
        const angle = k * 1.257
        oval(
          world,
          [white, '#ff7ca2', '#fbc350', '#d4a1ff'][j % 4],
          x + 0.063 * Math.cos(angle),
          h + 0.115 + 0.062 * Math.sin(angle),
          z,
          0.048,
          0.048,
          0.03,
        )
      }
      oval(world, gold, x, h + 0.115, z + 0.029, 0.04)
    }
    bake(world)
  }

  function visit(ui, motion, homeButton) {
    reset()
    camera.clearViewOffset()
    garden()
    const pets = [0, 1, 2].map((i) => animal(scene, i))
    const names = petNames()
    const breeds = ['Ginger cat', 'Brown Shih Tzu', 'Black Shih Tzu']
    const reactions = [
      'purrs and curls up close.',
      'gives you a high five!',
      'wiggles from nose to tail!',
    ]
    const lights = group(scene)
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI) / 6
      star(
        lights,
        Math.cos(a) * 0.434,
        0.54 + Math.sin(a) * 0.432,
        0.35,
        0.041,
        i % 2 ? '#ff5b96' : gold,
      )
    }
    bake(lights)
    const house = document.createElement('section')
    house.className = 'pet-garden'
    house.innerHTML = `
      <header>${homeButton}<button id="open-personalise">Names</button></header>
      <div class="pet-heading"><div>Family garden</div><h2>Pet pals</h2></div>
      <div class="pet-pals"></div>
      <div class="pet-bar">
        <div class="pet-line" role="status"></div>
        <div class="pet-names"></div>
        <div class="pet-actions"><button class="pet-all">Everyone</button><button class="primary pet-pat">Pet</button></div>
      </div>`
    ui.replaceChildren(house)
    let focus = -1,
      pulse = 0,
      prev,
      distance,
      lastWidth
    const pick = house.querySelector('.pet-names')
    const pat = house.querySelector('.pet-pat')
    const all = house.querySelector('.pet-all')
    const status = house.querySelector('.pet-line')
    const title = house.querySelector('h2')
    const hits = []
    const point = camera.position.clone()
    pets.forEach((pet, i) => {
      const button = document.createElement('button')
      const hit = document.createElement('button')
      hit.className = 'pet-hit'
      hit.tabIndex = -1
      button.onclick = () => choose(i)
      hit.onclick = () => (focus === i ? cuddle() : choose(i))
      hits.push(hit)
      house.querySelector('.pet-pals').append(hit)
      button.dataset.friend = i
      button.style.order = [1, 0, 2][i]
      pick.append(button)
    })
    function choose(i) {
      focus = i
      pulse = 0
      pat.textContent = i < 0 ? 'Call the pets' : 'Pet ' + names[i]
      all.hidden = i < 0
      title.textContent = i < 0 ? 'Pet pals' : names[i]
      status.textContent = i < 0 ? 'Choose a friend' : breeds[i]
      for (const [j, button] of [...pick.children].entries()) {
        button.textContent = names[j]
        button.setAttribute('aria-pressed', String(i === j))
        hits[j].setAttribute('aria-label', (i === j ? 'Pet ' : 'Meet ') + names[j] + ', ' + breeds[j])
      }
    }
    function cuddle() {
      pulse = 1.65
      status.textContent =
        focus < 0 ? 'Three little friends come running!' : names[focus] + ' ' + reactions[focus]
    }
    choose(-1)
    all.onclick = () => choose(-1)
    pat.onclick = cuddle
    house.addEventListener('names-changed', () => {
      names.splice(0, 3, ...petNames())
      choose(focus)
    })
    return (time) => {
      const dt = prev == null ? 0 : Math.min(0.08, time - prev)
      prev = time
      const t = motion ? time : 1
      if (pulse > 0) {
        pulse = Math.max(0, pulse - dt)
        if (!pulse) status.textContent = focus < 0 ? 'Choose a friend' : breeds[focus]
      }
      const joy = motion ? Math.sin((pulse * Math.PI) / 1.65) ** 2 : 0
      const close = focus >= 0
      const width = camera.aspect
      const compact = innerHeight < 520
      const goal = close
        ? Math.max(compact ? 3.99 : 3.71, 1.94 / width)
        : Math.max(compact ? 3.55 : 3, 3.47 / width)
      const u = motion ? 1 - Math.exp(-dt * 7) : 1
      distance = distance == null || lastWidth !== width ? goal : distance + (goal - distance) * u
      lastWidth = width
      const offset = compact ? -0.01 : close ? -0.043 : -0.022
      const aim = 0.51 + offset * distance
      camera.position.set(0, aim + 0.224 * distance, distance)
      camera.lookAt(0, aim, 0)
      camera.updateMatrixWorld()
      pets.forEach(({ root, animate }, i) => {
        const active = focus === i
        const side = [0, -1, 1][i]
        const x = close
          ? active
            ? 0
            : (side || -Math.sign([0, -1, 1][focus])) * (width < 0.8 ? 1.52 : 1.05)
          : side * 0.628
        const z = close ? (active ? 0.375 : -0.475) : (i === 0 ? 0.316 : -0.061) + joy * 0.33
        const move = Math.abs(root.position.x - x) + Math.abs(root.position.z - z)
        root.position.x += (x - root.position.x) * (root.userData.ready ? u : 1)
        root.position.z += (z - root.position.z) * (root.userData.ready ? u : 1)
        root.position.y = 0.073
        root.userData.ready = true
        root.rotation.y = -root.position.x * 0.42
        const size = active ? 1.21 : close ? 0.84 : 1 + 0.065 * joy
        root.scale.setScalar(root.scale.x + (size - root.scale.x) * u)
        animate(
          t,
          motion ? Math.min(1, move * 2 + (!close && pulse > 1.18 ? 0.86 : 0)) : 0,
          active || !close ? joy : 0,
          !motion,
        )
        point.copy(root.position)
        point.y += 0.43 * root.scale.y
        point.project(camera)
        const hit = hits[i]
        hit.style.left = (point.x + 1) * 50 + '%'
        hit.style.top = (1 - point.y) * 50 + '%'
        hit.style.width = Math.max(44, (innerHeight * 0.78 * root.scale.y) / distance) + 'px'
        hit.style.height = Math.max(44, (innerHeight * 1.12 * root.scale.y) / distance) + 'px'
      })
      lights.visible = pulse > 0
      lights.position.set(0, 0.188 + joy * 0.069, close ? 0.39 : 0.34)
      lights.scale.setScalar(close ? 1.19 : 1.13)
      render()
    }
  }
  return { home, family, visit }
}
