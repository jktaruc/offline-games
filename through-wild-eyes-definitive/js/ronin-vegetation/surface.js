import { random } from './field.js';

// A repeating lattice for tileable bark, soil and canopy light. Integer
// frequencies are the number of cells across the entire texture.
export function lattice(seed) {
  const next = random(seed),
    values = Float32Array.from({ length: 256 * 256 }, next);
  return function noise(u, v, cols, rows = cols) {
    const x = u * cols,
      y = v * rows,
      i = Math.floor(x),
      j = Math.floor(y);
    const a = ((i % cols) + cols) % cols,
      b = (a + 1) % cols,
      c = ((j % rows) + rows) % rows,
      d = (c + 1) % rows;
    let s = x - i,
      t = y - j;
    s *= s * (3 - 2 * s);
    t *= t * (3 - 2 * t);
    return (
      (values[c * 256 + a] * (1 - s) + values[c * 256 + b] * s) * (1 - t) +
      (values[d * 256 + a] * (1 - s) + values[d * 256 + b] * s) * t
    );
  };
}

// Alpha is independent data, not opacity. Upload unpremultiplied RGBA bytes
// so a low mask value never erases detail from the colour channels.
export function surfaceMap(T, size, paint, sample) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.scale(size / 512, size / 512);
  paint?.(ctx);
  const pixels = ctx.getImageData(0, 0, size, size).data;
  for (let y = 0, k = 0; y < size; y++)
    for (let x = 0; x < size; x++, k += 4) sample((x + 0.5) / size, (y + 0.5) / size, pixels, k);
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), size, size);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}
