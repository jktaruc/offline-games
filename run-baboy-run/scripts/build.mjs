import { build } from 'esbuild'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'esm',
  outfile: 'fiesta.js',
  minify: true,
  target: 'es2022',
  legalComments: 'inline',
})
const files = [
  'index.html',
  'style.css',
  'fiesta.js',
  'manifest.webmanifest',
  ...readdirSync('assets')
    .sort()
    .map((x) => 'assets/' + x),
]
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(readFileSync(file))
const worker = readFileSync('src/worker.js', 'utf8')
hash.update(worker)
writeFileSync(
  'sw.js',
  `const CACHE='ronin-baboy-v02-${hash.digest('hex').slice(0, 16)}-input2';\nconst files=${JSON.stringify(files)};\n` +
    worker,
)
