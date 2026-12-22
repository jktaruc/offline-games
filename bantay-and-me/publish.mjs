import {cpSync,readdirSync,unlinkSync,existsSync} from 'node:fs'
// Prune only this project's generated Vite entries.
if(existsSync('../bantay-and-me-scent/assets'))for(const name of readdirSync('../bantay-and-me-scent/assets')){
  if(/^index-[\w-]+\.(css|js)$/.test(name)&&!existsSync('dist/assets/'+name))unlinkSync('../bantay-and-me-scent/assets/'+name)
}
cpSync('dist','../bantay-and-me-scent',{recursive:true})
cpSync('PHASER-LICENSE.md','../bantay-and-me-scent/PHASER-LICENSE.md')
