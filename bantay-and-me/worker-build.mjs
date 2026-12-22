import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const files=['index.html',...readdirSync('dist',{recursive:true}).filter(name=>/\.(js|css|png|woff2?|webmanifest)$/.test(name))].sort()
const source=readFileSync('src/worker.js','utf8')
const hash=createHash('sha256').update(source)
for(const file of files)hash.update(file).update(readFileSync('../bantay-and-me-scent/'+file))
const id=hash.digest('hex').slice(0,12)
writeFileSync('../bantay-and-me-scent/sw.js',`const CACHE='ronin-scent-preview-${id}-input2'\nconst files=${JSON.stringify(files)}\n`+source)
