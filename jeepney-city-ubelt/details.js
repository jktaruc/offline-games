// Original artwork for the palengke frontage and the player's existing jeepney.
// Bake rigid pieces once. A stall, its stock and its neighbours share a draw call.
window.CityDetails = (() => {
  const { Vector3, Quaternion, Matrix4, Matrix3, BufferGeometry, Float32BufferAttribute } = THREE;
  const cube = new THREE.BoxGeometry().toNonIndexed();
  const pipe = new THREE.CylinderGeometry(1, 1, 1, 8).toNonIndexed();
  const fruit = new THREE.IcosahedronGeometry(1, 0);
  const panel = new THREE.PlaneGeometry().toNonIndexed();
  const upright = new Vector3(0, 1, 0), white = 0xffffff;
  const chalk = 0xffedbc, teal = 0x126463, ink = 0x192733, gold = 0xffb636, red = 0xcb3426;
  class Batch {
    constructor() {
      this.xyz = []; this.normals = []; this.colors = []; this.uv = [];
    }
    part(shape, color, x, y, z, w, h, d, rotation, tile) {
      const q = rotation?.isQuaternion ? rotation :
        new Quaternion().setFromEuler(new THREE.Euler(...(rotation || [])));
      const matrix = new Matrix4().compose(new Vector3(x, y, z), q, new Vector3(w, h, d));
      const normal = new Matrix3().getNormalMatrix(matrix), v = new Vector3(), c = new THREE.Color(color);
      const a = shape.attributes;
      for (let i = 0; i < a.position.count; i++) {
        v.fromBufferAttribute(a.position, i).applyMatrix4(matrix);
        this.xyz.push(v.x, v.y, v.z);
        v.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal);
        this.normals.push(v.x, v.y, v.z);
        this.colors.push(c.r, c.g, c.b);
        if (tile) {
          const [u, top, width, height] = tile;
          this.uv.push(u + width * a.uv.getX(i), 1 - top - height * (1 - a.uv.getY(i)));
        }
      }
    }
    box(...args) { this.part(cube, ...args); }
    rod(color, r, x, y, z, x2, y2, z2) {
      const v = new Vector3(x2 - x, y2 - y, z2 - z);
      this.part(pipe, color, (x + x2) / 2, (y + y2) / 2, (z + z2) / 2,
        r, v.length(), r, new Quaternion().setFromUnitVectors(upright, v.normalize()));
    }
    face(tile, x, y, z, w, h, yaw = 0) {
      this.part(panel, white, x, y, z, w, h, 1, [0, yaw, 0], tile);
    }
    add(parent, material = new THREE.MeshLambertMaterial({ vertexColors: true })) {
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(this.xyz, 3));
      g.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
      g.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
      if (this.uv.length) g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
      const mesh = new THREE.Mesh(g, material);
      parent.add(mesh);
      return mesh;
    }
  }

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c.getContext('2d');
  }
  function lettering(ctx, label, x, y, font, color, width) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color; ctx.font = font;
    ctx.fillText(label, x, y, width);
  }

  // Two columns of enamel signs, plus the dark shelves inside the tindahan.
  function shopSigns() {
    const ctx = canvas(1024, 512);
    const words = [
      ['PALENGKENG BAYAN', '•   SARIWANG ANI   •   ARAW-ARAW   •', '#064948', '#fff1c9', '#ffbf40'],
      ['Aling Nena', 'KARINDERYA    •    SILOG  AT  PANCIT', '#a72119', '#fff1c9', '#ffcb46'],
      ['Tindahan ni Luz', 'S A R I - S A R I    S T O R E', '#ffbd33', '#9c231b', '#04484b'],
      ['GULAY  AT  PRUTAS', 'SARIWA  MULA  SA  BUKID', '#245c35', '#ffe686', '#fbf0c6'],
      ['ISDAAN', 'BANGUS    •    GALUNGGONG    •    TILAPIA', '#135078', '#fff7d5', '#74e3d1'],
      ['LOAD DITO', 'SIM   •   TEXT   •   DATA', '#ad1917', '#ffdf55', '#fff5da'],
    ];
    words.forEach(([name, tag, base, title, accent], i) => {
      ctx.save(); ctx.translate(i % 2 * 512, (i >> 1) * 128);
      ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.strokeRect(7, 7, 498, 114);
      const font = i === 1 || i === 2 ? 'italic 900 78px Georgia,serif' : '900 70px sans-serif';
      lettering(ctx, name, 258, 55, font, '#22181870', 462);
      lettering(ctx, name, 256, 51, font, title, 462);
      lettering(ctx, tag, 256, 100, 'bold 23px sans-serif', accent, 458);
      ctx.restore();
    });
    ctx.translate(512, 384);
    ctx.fillStyle = '#1c2825'; ctx.fillRect(0, 0, 512, 128);
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 23; i++) {
        const k = (i * i + j * 7 + (i >> 2)) % 5;
        ctx.fillStyle = ['#ce3529', '#206b73', '#ec9e30', '#508443', '#783d2e'][k];
        ctx.fillRect(4 + i * 22, j * 40 + 8 + k, 18, 28 - k);
        ctx.fillStyle = '#ffeb9e'; ctx.fillRect(6 + i * 22, j * 40 + 15 + k, 14, 6);
      }
      ctx.fillStyle = '#a17546'; ctx.fillRect(0, j * 40 + 36, 512, 4);
    }
    // Half of the bottom left tile holds the chalkboard menu.
    ctx.setTransform(1, 0, 0, 1, 0, 384);
    ctx.fillStyle = '#4a251e'; ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#162f30'; ctx.fillRect(256, 0, 256, 128);
    ctx.strokeStyle = '#edb458'; ctx.lineWidth = 3;
    for (const x of [6, 262]) ctx.strokeRect(x, 6, 244, 116);
    lettering(ctx, 'KAPE', 128, 50, '900 58px sans-serif', '#ffcf6a', 215);
    lettering(ctx, 'MAINIT  •  ₱15', 128, 96, 'bold 26px sans-serif', '#fff1da', 210);
    lettering(ctx, 'ULAM NGAYON', 384, 28, 'bold 24px sans-serif', '#ffcf6a', 214);
    lettering(ctx, 'Adobo  •  Tinola', 384, 65, 'italic bold 29px Georgia,serif', '#fff1da', 212);
    lettering(ctx, 'Ginisang Monggo', 384, 96, 'italic bold 27px Georgia,serif', '#fff1da', 212);
    const map = new THREE.CanvasTexture(ctx.canvas); map.anisotropy = 4;
    return new THREE.MeshLambertMaterial({ map });
  }

  function market(scene, block) {
    // Local +Z faces the road. The inner edge of the footpath is at Z=2,
    // the curb at 6. Leave the central aisle and the fishball cart clear.
    const row = new THREE.Group();
    row.position.set(block.x + 22, 0, block.z); row.rotation.y = Math.PI / 2;
    scene.add(row);
    const facade = new Batch(), stock = new Batch(), boards = new Batch();
    const sign = (i, x, y, z, w, h, yaw) => boards.face(
      [(i % 2) / 2 + .002, (i >> 1) / 4 + .004, .496, .242], x, y, z, w, h, yaw);
    const wood = 0xac6a36, shade = 0x49362b, tin = 0x638385;
    facade.box(0x938370, 0, .324, -.82, 44, .012, 5.6);
    facade.box(0x635952, 0, .335, -.86, 43.9, .008, 3.9);
    facade.box(teal, 0, 5.93, .11, 44.3, .66, .35);
    facade.box(chalk, 0, 6.23, .31, 44.5, .1, .15);
    for (const x of [-21.8, -13, -4.35, 4.35, 13, 21.8]) {
      facade.box(chalk, x, 3.03, 0, .45, 5.45, .52);
      facade.box(teal, x, 1, 0, .61, 1.36, .69);
      facade.box(gold, x, 1.65, 0, .65, .09, .72);
      for (const s of [-1, 1]) facade.rod(tin, .085, x, 4.61, -.4, x + s * 1.1, 5.83, -.4);
    }
    // Stepped pediment of the public market and a pair of tiled gateposts.
    facade.box(teal, 0, 6.46, .32, 9.7, 2.48, .88);
    for (const s of [-1, 1]) {
      facade.box(chalk, s * 4.41, 4.09, .51, .59, 7.43, .83);
      facade.box(teal, s * 4.41, 1.21, .51, .7, 1.77, .96);
      facade.box(gold, s * 4.41, 7.88, .51, .78, .16, 1.05);
      facade.box(chalk, s * 2.29, 8.01, .32, 4.83, .18, .93, [0, 0, -s * .14]);
      facade.box(teal, s * 2.14, 7.55, .36, 4.39, .69, .7, [0, 0, -s * .14]);
    }
    facade.box(gold, 0, 5.26, .95, 9.6, .14, .15);
    sign(0, 0, 6.53, .777, 8.19, 2.21);
    // Hanging direction board, readable coming up Bayan Loop.
    facade.rod(teal, .072, -4.35, 5.1, .81, -4.35, 5.1, 3.69);
    facade.box(ink, -4.35, 4.54, 2.44, .15, 1.05, 2.55);
    for (const s of [-1, 1]) sign(0, -4.35 + s * .083, 4.54, 2.44, 2.5, .96, s * Math.PI / 2);

    for (const [bay, x, color, trim] of [[1, -17.4, red, chalk], [2, -8.7, gold, 0x9f2919],
      [3, 8.7, 0x288350, chalk], [4, 17.4, 0x215f92, 0xa4dfd7]]) {
      facade.box(ink, x, 2.36, -1.3, 8.67, 4.08, .12);
      facade.box(tin, x, 5.08, -.13, 8.35, 1.54, .16);
      for (let i = -11; i <= 11; i++) stock.box(0x405b5e, x + i * .35, 5.15, 0, .04, 1, .08);
      facade.box(shade, x, 4.57, .29, 7.97, 1.55, .28);
      sign(bay, x, 4.57, .45, 7.8, 1.45);
      // Sloped canvas awnings with folded valances and brackets.
      // Stop the first awning short of the existing cart and vendor at Z=127.
      for (let i = bay === 1 ? -5 : -7; i <= 7; i++) {
        const pigment = i % 2 ? color : trim, dx = x + i * .57;
        facade.box(pigment, dx, 3.48, 1.23, .571, .095, 2.51, [.29, 0, 0]);
        facade.box(pigment, dx, 3.03, 2.44, .571, .23, .082);
        stock.part(pipe, pigment, dx, 2.95, 2.44, .276, .078, .148, [Math.PI / 2, 0, 0]);
      }
      for (const s of [-1, 1]) {
        const post = x + s * (bay === 1 && s < 0 ? 2.85 : 3.83);
        facade.rod(tin, .055, post, .32, 2, post, 3.19, 2);
        facade.rod(tin, .049, post, 2.58, 0, post, 3.16, 2.35);
        stock.rod(ink, .018, x + s * 2, 3.5, .74, x + s * 2, 2.83, .74);
        stock.rod(gold, .165, x + s * 2, 2.85, .74, x + s * 2, 2.72, .74);
        stock.part(fruit, chalk, x + s * 2, 2.72, .74, .094, .12, .094);
      }
      facade.box(bay < 3 ? 0x9b3821 : teal, x, .83, .27, 7.6, 1, 1.22);
      facade.box(wood, x, 1.33, .27, 7.87, .135, 1.37);
      facade.box(shade, x, .52, .91, 7.59, .18, .074);
      for (let k = -8; k <= 8; k++) stock.box(wood, x + k * .44, .96, .9, .036, .68, .032);
      if (bay === 2) {
        for (const s of [-1, 1]) sign(7, x + s * 1.93, 2.23, -1.21, 3.79, 1.95);
        for (let k = -13; k <= 13; k++) stock.box(0x594636, x + k * .28, 2.4, .18, .028, 2, .04);
        for (let k = 0; k < 4; k++) stock.box(wood, x, 1.62 + k * .46, .18, 7.54, .03, .04);
        sign(5, x + 2.51, 2.22, .28, 1.55, .8);
        for (let k = 0; k < 8; k++) for (let j = 0; j < 4; j++)
          stock.box([gold, red, 0x43b88c][(k + (j >> 1)) % 3], x - 3.5 + k * .23, 3 - j * .3, .38, .2, .28, .042);
      } else if (bay === 1) {
        facade.box(0x623126, x, 2.19, -1.14, 7.7, 1.98, .08);
        for (let k = -14; k <= 14; k++) stock.box(shade, x + k * .26, 2.19, -1.087, .024, 1.98, .03);
        boards.face([.002, .754, .246, .242], x - 2.83, 2.39, -.98, 1.48, .75);
        boards.face([.252, .754, .246, .242], x, 2.43, -.98, 2.27, 1.14);
        stock.box(wood, x + 2.57, 2.053, -.88, 1.87, .071, .38);
        for (let j = 0; j < 6; j++) {
          const px = x + 1.89 + j * .28;
          stock.rod(j % 2 ? red : gold, .096, px, 2.09, -.83, px, 2.43, -.83);
          stock.rod(chalk, .054, px, 2.43, -.83, px, 2.51, -.83);
        }
        for (let i = -2; i <= 2; i++) {
          const dx = x + i * .95;
          stock.rod(tin, .37, dx, 1.41, .48, dx, 1.73, .48);
          stock.rod(0xd7dfd9, .39, dx, 1.73, .48, dx, 1.78, .48);
          stock.rod(ink, .079, dx, 1.78, .48, dx, 1.85, .48);
        }
        for (const s of [-1, 1]) {
          stock.rod(red, .32, x + s * 1.95, .92, 1.71, x + s * 1.95, 1.04, 1.71);
          stock.rod(shade, .14, x + s * 1.95, .33, 1.71, x + s * 1.95, .95, 1.71);
        }
      } else {
        for (let k = -3; k <= 3; k++) {
          const dx = x + k * 1.07;
          stock.box(wood, dx, 1.56, .42, 1.01, .29, 1.06, [.24, 0, 0]);
          stock.box(shade, dx, 1.65, .951, .98, .045, .035);
          for (let j = 0; j < 8; j++) {
            const col = bay === 4 ? 0x94b9c1 : [gold, 0x8bb63c, 0xf46929, 0x3d9449][(k + 3) % 4];
            stock.part(fruit, col, dx - .32 + j % 3 * .32, 1.72 + .08 * (j >> 1), .7 - Math.floor(j / 3) * .32,
              .153, bay === 4 ? .075 : .16, bay === 4 ? .27 : .17, [.2, 0, 0]);
          }
        }
      }
    }
    // Banderitas sag between the outer posts. No cables across traffic.
    const flag = new THREE.ConeGeometry(.212, .52, 3, 1, true).toNonIndexed();
    for (const side of [-1, 1]) {
      const at = t => [side * (4.4 + t * 17.35), 4.24 - 3.72 * t * (1 - t), 2.94];
      for (let i = 0; i < 32; i++) {
        const [x, y, z] = at((i + .5) / 32);
        stock.rod(shade, .012, ...at(i / 32), ...at((i + 1) / 32));
        stock.part(flag, [red, 0x34abb8, gold, chalk, 0x258850][i % 5], x, y - .25, z, 1, 1, .32, [0, 0, Math.PI]);
      }
      for (const i of [0, 1]) {
        const [x, y, z] = at(i);
        facade.rod(tin, .039, x, y, z, x, 5.28, .42);
      }
    }
    // Leaf clusters and tapered terracotta pots.
    for (const x of [-19.62, -13.35, -4.95, -3.51, 3.5, 5.12, 13.3, 21.2]) {
      const z = 1.45;
      stock.rod(0x9a4629, .35, x, .34, z, x, .91, z);
      stock.rod(0xd87544, .39, x, .84, z, x, .97, z);
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4, tilt = .24 + i * .096, r = Math.sin(tilt) * .52;
        stock.part(fruit, [0x417830, 0x80b647, 0x2f6532, 0x528c39][i % 4],
          x + r * Math.sin(a), .93 + .55 * Math.cos(tilt), z + r * Math.cos(a),
          .193, .78, .074, [tilt, a, 0, 'YXZ']);
      }
    }
    // Faded curb face and storm grates, flush with the existing sidewalk.
    for (let i = -22; i < 22; i++) {
      stock.box(i % 2 ? 0xd39b3d : 0x48453f, i + .5, .15, 6.008, .991, .246, .016);
      if (i % 9) continue;
      stock.box(ink, i, .311, 5.71, 1.07, .01, .52);
      for (let j = -5; j <= 5; j++) stock.box(0x69635c, i + j * .092, .323, 5.71, .041, .012, .51);
    }
    facade.add(row);
    boards.add(row, shopSigns());
    const near = stock.add(row);
    return camera => {
      const d2 = row.position.distanceToSquared(camera.position);
      row.visible = d2 < 180 * 180;
      near.visible = d2 < 78 * 78;
    };
  }
  // Painted recess in the GLB's closed rear panel. The steps and handholds
  // sit in front in 3D. The original glass and body geometry stay intact.
  function jeepPaint() {
    const c = canvas(512, 256);
    function patch(fill, ...pts) {
      c.fillStyle = fill; c.beginPath();
      for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.closePath(); c.fill();
    }
    const shade = c.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, '#0a1721'); shade.addColorStop(1, '#504138');
    c.fillStyle = shade; c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#95babe'; c.fillRect(91, 91, 74, 28);
    c.fillStyle = '#38494b'; c.fillRect(125, 91, 5, 28);
    c.fillStyle = '#11252e'; c.fillRect(96, 112, 24, 31);
    c.fillRect(136, 112, 24, 31);
    patch('#85735b', 0, 256, 100, 156, 156, 156, 256, 256);
    for (let i = 0; i < 2; i++) {
      c.save(); if (i) { c.translate(256, 0); c.scale(-1, 1); }
      patch('#18252b', 0, 0, 87, 83, 87, 166, 0, 251);
      patch('#4d231e', 0, 139, 92, 144, 92, 170, 0, 248);
      patch('#b65734', 0, 137, 86, 139, 98, 150, 21, 182, 0, 177);
      patch('#ebb967', 0, 177, 98, 150, 97, 152, 0, 184);
      for (const a of [1, .59, .34, .19]) {
        const x = 94 * (1 - a), w = 33 * a;
        patch('#609597', x, 86 - a * 57, x + w, 86 - a * 34, x + w, 124, x, 118);
        patch('#e5cc92', x, 86 - a * 57, x + w, 86 - a * 34, x + w, 92 - a * 34, x, 93 - a * 57);
      }
      patch('#aec4be', 34, 0, 99, 81, 98, 84, 26, 0);
      patch('#d3dcbd', 17, 0, 20, 0, 20, 232, 17, 237);
      patch('#3b3c34', 55, 256, 105, 164, 107, 164, 61, 256);
      c.restore();
    }
    c.translate(256, 0);
    c.fillStyle = '#f5bb28'; c.fillRect(0, 0, 256, 104);
    c.strokeStyle = '#2a2923'; c.lineWidth = 5; c.strokeRect(7, 7, 242, 90);
    lettering(c, 'JCY 218', 128, 57, '900 59px sans-serif', '#181b17', 215);
    // Pinstriped wing and eight-ray sun on the front quarter panels.
    c.fillStyle = '#08355b'; c.fillRect(0, 104, 256, 152);
    for (const y of [110, 243]) { c.fillStyle = '#fbd77c'; c.fillRect(0, y, 256, 5); }
    for (let j = 0; j < 2; j++) {
      c.save(); if (j) { c.translate(256, 0); c.scale(-1, 1); }
      for (let i = 0; i < 3; i++) {
        const y = 138 + 23 * i;
        patch(i === 1 ? '#ec3e23' : '#fbecd7', i * 14, y, 88, y + 21, 88, y + 35, i * 14 + 9, y + 16);
      }
      c.restore();
    }
    c.translate(128, 180);
    for (let i = 0; i < 8; i++) {
      patch('#ffca29', -7, -32, -4, -57, 4, -57, 7, -32);
      c.rotate(Math.PI / 4);
    }
    c.fillStyle = '#ffca29'; c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.fill();
    return new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c.canvas) });
  }
  function destination(sign, text) {
    const c = sign.image.getContext('2d');
    c.fillStyle = '#082945'; c.fillRect(0, 0, 256, 64);
    c.strokeStyle = '#ffbc35'; c.lineWidth = 3; c.strokeRect(3, 3, 250, 58);
    lettering(c, text, 128, 34, 'italic 900 47px sans-serif', '#fff7d4', 193);
    for (const x of [17, 239]) lettering(c, '★', x, 33, 'bold 19px sans-serif', '#ffca2b', 19);
    sign.needsUpdate = true;
  }

  function jeepney(jeep, body, hood, envMats, route) {
    const data = jeep.userData, silver = 0xdee7ea, navy = 0x073456;
    const trim = new Batch(), enamel = new Batch(), decals = new Batch();
    const chrome = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .83, roughness: .205 });
    envMats.add(chrome);
    const glass = new THREE.MeshStandardMaterial({ color: 0x224856, metalness: .64, roughness: .14 });
    envMats.add(glass);
    body.traverse(m => { if (m.material?.name === 'Glass') m.material = glass; });
    data.body.roughness = .235;
    const backBoard = data.routeBoard.clone();
    backBoard.rotation.y = Math.PI;
    backBoard.position.z = 2.087;
    jeep.add(backBoard);
    data.setSign = text => destination(data.routeBoard.material.map, text);
    data.setSign(route);
    trim.box(silver, 0, 2.68, 2.205, 1.91, .51, .22);
    trim.rod(silver, .047, -.94, 2.94, 2.27, .94, 2.94, 2.27);
    enamel.box(navy, 0, 2.45, 2.18, 2.46, .082, .51);
    trim.box(silver, 0, 2.406, 2.412, 2.49, .031, .07);
    trim.box(silver, 0, 1.997, 2.052, .055, .784, .05);
    for (let i = 0; i < 6; i++) {
      const z = -3.23 + i * 1.01;
      trim.rod(silver, .025, -1.15, 2.556, z, 1.15, 2.556, z);
    }
    // Front bumper, number plates and a second tread below the rear step.
    trim.rod(silver, .048, -.82, 1.34, 4.101, .82, 1.34, 4.101);
    enamel.box(ink, 0, .785, 4.096, .62, .258, .048);
    decals.face([.506, .008, .488, .387], 0, .785, 4.126, .59, .239);
    decals.face([.006, .008, .489, .983], 0, 1.508, -3.48, 1.4, 1.16, Math.PI);
    enamel.box(ink, 0, .466, -3.947, 1.35, .1, .41);
    trim.box(silver, 0, .43, -4.137, 1.4, .071, .082);
    for (let j = 0; j < 4; j++) trim.box(silver, 0, .778, -3.54 - j * .089, 1.5, .018, .023);
    decals.face([.506, .008, .488, .387], 0, .634, -3.891, .491, .198, Math.PI);
    enamel.box(ink, 0, .635, -3.864, .52, .213, .04);
    for (const s of [-1, 1]) {
      trim.rod(silver, .033, s * .59, .474, -3.969, s * .59, .73, -3.685);
      trim.rod(silver, .026, s * 1.12, .981, 3.733, s * .933, 1.006, 3.667);
      trim.rod(silver, .044, s * .778, .672, 4.1, s * .778, 1.345, 4.1);
      trim.rod(silver, .033, s * .78, .979, 4.1, s * 1.12, .982, 3.737);
      trim.rod(silver, .025, s * 1.14, 1.694, 1.94, s * 1.423, 2.05, 2.02);
      enamel.rod(ink, .019, s * .855, 1.64, 2.064, s * .374, 1.715, 2.064);
      // The side design and player lettering occupy Y=.82 to 1.60.
      trim.rod(silver, .034, s * 1.201, 1.653, -3.38, s * 1.201, 1.653, 1.94);
      trim.rod(silver, .024, s * 1.205, 1.851, -3.28, s * 1.205, 1.851, 1.02);
      trim.rod(silver, .029, s * 1.192, 2.267, -3.35, s * 1.192, 2.267, 1.95);
      trim.rod(silver, .041, s * 1.203, .684, -1.61, s * 1.203, .684, 1.787);
      for (let i = 0; i <= 6; i++) {
        const z = -3.16 + .82 * i;
        trim.box(silver, s * 1.182, 1.972, z, .066, .595, .044);
      }
      for (let i = 0; i < 5; i++) {
        const z = -3.21 + i * 1.278;
        trim.rod(silver, .029, s * 1.15, 2.435, z, s * 1.15, 2.571, z);
        enamel.box(gold, s * 1.27, 2.401, z, .032, .058, .132);
      }
      const face = [.505, .414, .49, .574];
      decals.face(face, s * 1.18, 1, 1.615, .52, .295, s * Math.PI / 2);
      trim.rod(silver, .034, s * .754, .797, -3.71, s * .754, 2.05, -3.71);
      for (const y of [.8, 2.05]) trim.rod(silver, .034, s * .754, y, -3.71, s * .754, y, -3.426);
      enamel.rod(gold, .041, s * .754, 1.245, -3.71, s * .754, 1.68, -3.71);
      trim.box(silver, s * 1.126, 1.651, -3.478, .045, .862, .03);
      decals.face(face, s * .956, 1.631, -3.486, .285, .217, Math.PI);
      for (const y of [1.193, 1.24, 1.987, 2.034]) enamel.box(gold, s * .974, y, -3.477, .251, .021, .026);
      enamel.box(ink, s * .999, .466, -2.94, .413, .425, .05);
      enamel.box(gold, s * .999, .321, -2.972, .399, .029, .021);
    }
    const paint = jeepPaint();
    trim.add(jeep, chrome); enamel.add(jeep); decals.add(jeep, paint);
    // The GLB has a solid rear panel. Repaint the two benches in its existing
    // texture only when occupancy changes, in the riders' actual shirt colours.
    const ctx = paint.map.image.getContext('2d'), empty = ctx.getImageData(0, 0, 256, 256);
    data.occupants = riders => {
      ctx.save(); ctx.resetTransform(); ctx.putImageData(empty, 0, 0);
      for (let i = 0; i < riders.length; i++) {
        const row = Math.floor(i / 2), scale = .42 + .11 * row;
        ctx.save(); ctx.translate(128, 0);
        if (i % 2) ctx.scale(-1, 1);
        ctx.translate(-35 - 9 * row, 137 + row * 4); ctx.scale(scale, scale);
        const { shirt, skin } = riders[i];
        ctx.fillStyle = '#142631'; ctx.fillRect(-16, 0, 38, 14); ctx.fillRect(11, 8, 12, 31);
        ctx.fillStyle = '#' + new THREE.Color(shirt).getHexString();
        ctx.beginPath(); ctx.ellipse(-2, -20, 19, 31, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#' + new THREE.Color(skin).getHexString();
        ctx.beginPath(); ctx.arc(2, -59, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#241f21'; ctx.beginPath(); ctx.arc(-2, -62, 17, .56, 5.95); ctx.fill();
        ctx.restore();
      }
      ctx.restore(); paint.map.needsUpdate = true;
    };

    // Fit one reusable turned hub on each rotating wheel without altering the tyres.
    const hub = new Batch();
    hub.rod(silver, .316, .179, 0, 0, .202, 0, 0);
    hub.rod(0x192634, .269, .2, 0, 0, .208, 0, 0);
    hub.rod(silver, .147, .206, 0, 0, .248, 0, 0);
    hub.rod(gold, .082, .247, 0, 0, .257, 0, 0);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      hub.box(silver, .214, .206 * Math.cos(a), .206 * Math.sin(a), .019, .139, .044, [a, 0, 0]);
    }
    const cap = hub.add(data.wheels[0], chrome);
    for (const wheel of data.wheels) {
      const piece = wheel === data.wheels[0] ? cap : cap.clone();
      piece.rotation.set(0, wheel.position.x < 0 ? Math.PI : 0, 0);
      if (piece !== cap) wheel.add(piece);
    }
    const bonnet = new Batch();
    for (const s of [-1, 1]) {
      bonnet.rod(silver, .015, s * .613, 1.61, 2.061, s * .613, 1.61, 3.62);
      bonnet.rod(gold, .007, s * .574, 1.608, 2.061, s * .574, 1.608, 3.62);
    }
    bonnet.add(hood, chrome);
  }

  function cabin(cockpit) {
    // Keep the wheel below the sightline and the pendant off to the right.
    const dash = new Batch(), rim = new Batch();
    dash.box(ink, 0, 1.604, 2.409, 2.23, .236, .192);
    dash.box(0xb73a25, 0, 1.664, 2.32, 2.231, .083, .024);
    dash.box(0xe9e6cd, 0, 1.711, 2.32, 2.231, .011, .03);
    dash.box(ink, .245, 2.251, 2.28, .246, .078, .039);
    dash.box(0x75a1ac, .245, 2.251, 2.256, .228, .058, .012);
    dash.rod(ink, .012, .245, 2.284, 2.28, .245, 2.47, 2.28);
    for (let i = 0; i < 7; i++) dash.part(fruit, i % 2 ? gold : 0x512e1f,
      .245, 2.205 - .014 * i, 2.28, .009, .009, .009);
    dash.box(gold, .245, 2.084, 2.28, .01, .064, .01);
    dash.box(gold, .245, 2.099, 2.28, .039, .01, .01);
    dash.add(cockpit);
    rim.part(new THREE.TorusGeometry(.184, .017, 7, 32).toNonIndexed(), 0x281f1c, 0, 0, 0, 1, 1, 1);
    for (const angle of [.34, Math.PI - .34, -Math.PI / 2])
      rim.rod(0xd0c7ad, .011, 0, 0, 0, .18 * Math.cos(angle), .18 * Math.sin(angle), 0);
    rim.rod(ink, .049, 0, 0, .01, 0, 0, -.03);
    rim.rod(gold, .023, 0, 0, -.03, 0, 0, -.035);
    const wheel = rim.add(cockpit);
    wheel.position.set(.55, 1.67, 2.184); wheel.rotation.x = .42;
    cockpit.userData.wheel = wheel;
  }

  return { market, jeepney, cabin };
})();
