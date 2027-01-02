// Personal wetness must not bleed into flock mates sharing the coat atlas.
// Only the player's shell uses this state. Constants are artistic, in seconds.
export function exposure(model, species) {
  const films = new Set(),
    skins = [];
  const instance = new Map();
  const moonRim = { value: 0 };
  model.root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m.uniforms?.rainFilm) {
      if (!instance.has(m)) {
        const coat = m.clone();
        coat.uniforms = { ...m.uniforms, pin: { value: 0 }, rainFilm: { value: 0 }, moonRim };
        instance.set(m, coat);
        films.add(coat.uniforms.rainFilm);
      }
      o.material = instance.get(m);
    } else if (m.isMeshStandardMaterial && m.roughness >= 0.68 && !instance.has(m)) {
      skins.push({ m, colour: m.color.clone(), roughness: m.roughness });
      instance.set(m, m);
    }
  });
  let water = 0;
  function apply(value) {
    water = value;
    for (const f of films) f.value = value;
    for (const { m, colour, roughness } of skins) {
      m.color.copy(colour).multiplyScalar(1 - 0.21 * value);
      m.roughness = roughness - 0.34 * value;
    }
  }
  return {
    moonRim,
    apply,
    read: () => water,
    step(dt, rain, immersion, wind) {
      const target = Math.max(rain, immersion ? (species === 'duck' ? 0.4 : 1) : 0);
      const rate = target > water ? (immersion ? 3 : 0.46) : 0.065 + 0.009 * Math.min(wind, 10);
      if (target === water) return;
      const change = (target - water) * (1 - Math.exp(-dt * rate));
      apply(Math.abs(target - water) < 0.001 ? target : water + change);
    },
  };
}
