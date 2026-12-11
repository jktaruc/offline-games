// Skyfold art: Blender-made meshes (art/skyfold.glb, built by tools/art.py) that replace procedural primitives.
// Builders keep making their primitives and tag meshes with ART.use(mesh, name); once the GLB loads, the geometry is swapped
// in place (outline children that share the geometry follow). If the file is missing (file://, offline, ?noart) the primitives stay.
window.ART = (() => {
  const geos = {}, want = [], done = []; let ready = false;
  function swap(m, name, fix, on) {
    let g = geos[name]; if (!g) return;
    if (fix) g = fix(g);
    const old = m.geometry; done.push([m, old, g, on]); put(m, old, g); if (on) on(true);
  }
  function put(m, from, to) { m.traverse(c => { if (c.geometry === from) c.geometry = to; }); }
  const set = v => { for (const [m, a, b, on] of done) { if (v) put(m, a, b); else put(m, b, a); if (on) on(v); } };   // before/after comparisons: ART.set(false) shows the primitives again
  // on(true|false): optional hook when the art goes in or out (e.g. hide the primitive parts the Blender mesh already covers)
  function use(m, name, fix, on) { if (ready) swap(m, name, fix, on); else want.push([m, name, fix, on]); return m; }
  // a minimal GLB reader: named meshes with POSITION / NORMAL and indices, node transforms ignored (tools/art.py applies them)
  function parse(buf) {
    const dv = new DataView(buf), jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
    const bin = 20 + jl + 8, TYPES = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }, N = { SCALAR: 1, VEC3: 3 };
    const acc = i => { const a = json.accessors[i], v = json.bufferViews[a.bufferView], T = TYPES[a.componentType];
      return new T(buf.slice(bin + (v.byteOffset || 0) + (a.byteOffset || 0), bin + (v.byteOffset || 0) + (a.byteOffset || 0) + a.count * N[a.type] * T.BYTES_PER_ELEMENT)); };
    for (const n of json.nodes) {
      if (n.mesh === undefined) continue;
      const p = json.meshes[n.mesh].primitives[0], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(acc(p.attributes.POSITION), 3));
      if (p.attributes.NORMAL !== undefined) g.setAttribute('normal', new THREE.BufferAttribute(acc(p.attributes.NORMAL), 3)); else g.computeVertexNormals();
      if (p.indices !== undefined) g.setIndex(new THREE.BufferAttribute(acc(p.indices), 1));
      g.computeBoundingSphere(); geos[n.name] = g;
    }
  }
  if (!/[?&]noart\b/.test(location.search)) fetch('art/skyfold.glb').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => {
    parse(b); ready = true; for (const [m, n, f, o] of want) swap(m, n, f, o); want.length = 0;
  }).catch(e => console.warn('ART: using primitives', e));
  return { use, set, geos, get ready() { return ready; } };
})();
