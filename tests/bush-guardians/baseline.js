// Always test the update against the released files, including its original worker.
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const tag='bush-guardians-2.11-final';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'bg-release-'));
process.on('exit',()=>fs.rmSync(temp,{recursive:true,force:true}));
function tree(rev=tag,folder='bush-guardians'){
 const dir=path.join(temp,rev+'-'+folder);
 if(!fs.existsSync(dir)){
  const input=execFileSync('git',['archive','--format=tar',rev+':'+folder],{maxBuffer:24*1024*1024});
  fs.mkdirSync(dir);execFileSync('tar',['-xf','-','-C',dir],{input})
 }
 return dir
}
function source(dir){
 const modules=['data','shadows','wild','run','rivals','crossroads','talents','chronicle','missions','ui','living','recruit','legacy','fusion','transfer'];
 return modules.map(k=>path.join(dir,k+'.js')).filter(f=>fs.existsSync(f)).map(f=>fs.readFileSync(f,'utf8')).join('\n')
}
module.exports={tag,tree,source,temp};
