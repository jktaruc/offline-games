import { random } from './field.js?v=9bcd90c681';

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

// Ground and cutouts use linear RGBA8 with hardware filtering. Decode once while the
// generated tiles are still on the CPU. Leave the skylight in alpha alone.
// Round to nearest, so the maximum linear error is half a byte.
export function linearTile(T, tile) {
  const bytes = tile.image.data,
    lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    const s = i / 255;
    lut[i] = 255 * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
  }
  for (let i = 0; i < bytes.length; i += 4) {
    bytes[i] = lut[bytes[i]];
    bytes[i + 1] = lut[bytes[i + 1]];
    bytes[i + 2] = lut[bytes[i + 2]];
  }
  tile.colorSpace = T.NoColorSpace;
}

// A transparent canvas texel reads back as black. Leave coverage alone
// but carry some of the spray's own diffuse colour into the gutters so
// distant mip levels don't surround partially covered leaves with soot.
export function tintGutters(image) {
  const { data, width, height } = image;
  const half = width === 2 * height ? height : width;
  for (let start = 0; start < width; start += half) {
    let red = 0,
      green = 0,
      blue = 0,
      n = 0;
    for (let y = 0; y < height; y++) {
      const first = (width * y + start) * 4;
      for (let i = first; i < first + half * 4; i += 4) {
        if (data[i + 3] < 192) continue;
        red += data[i];
        green += data[i + 1];
        blue += data[i + 2];
        n++;
      }
    }
    if (!n) continue;
    const scale = 0.62 / n;
    red = Math.round(red * scale);
    green = Math.round(green * scale);
    blue = Math.round(blue * scale);
    for (let y = 0; y < height; y++) {
      const first = (width * y + start) * 4;
      for (let i = first; i < first + half * 4; i += 4) {
        if (data[i + 3] !== 0) continue;
        data[i] = red;
        data[i + 1] = green;
        data[i + 2] = blue;
      }
    }
  }
}
