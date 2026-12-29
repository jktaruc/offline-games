import {cpSync,readdirSync,unlinkSync,existsSync} from 'node:fs'
// Prune only this project's generated Vite entries.
if(existsSync('assets'))for(const name of readdirSync('assets')){
  if(/^index-[\w-]+\.(css|js)$/.test(name)&&!existsSync('dist/assets/'+name))unlinkSync('assets/'+name)
}
cpSync('dist','.',{recursive:true})
