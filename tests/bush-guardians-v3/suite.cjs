// The v3 game now lives at the main path. Run its real suite, without
// substituting a preview directory or rewriting test files at runtime.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),test=path.join(root,'tests/bush-guardians');
const separate=['browser','update','source','serve','difficulty','readability','handover'];
const names=process.argv.slice(2);
for(const file of names.length?names:fs.readdirSync(test).filter(n=>n.endsWith('.cjs')&&!separate.includes(n.slice(0,-4)))){
 console.log(file);
 execFileSync(process.execPath,[path.join(test,file)],{cwd:root,stdio:'inherit'})
}
