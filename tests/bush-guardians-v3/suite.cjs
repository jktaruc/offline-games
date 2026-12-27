// Exercise the production test suite against an isolated preview directory.
// A temporary fixture gives unmodified tests their original relative paths.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'living-bush-'));
const test=path.join(temp,'tests/bush-guardians');
try{
 fs.cpSync(path.resolve(__dirname,'../bush-guardians'),test,{recursive:true});
 fs.symlinkSync(path.resolve(__dirname,'../../bush-guardians-v3'),path.join(temp,'bush-guardians'),'dir');
 fs.copyFileSync(path.join(__dirname,'rivals.cjs'),path.join(test,'rivals.cjs'));
 const offline=path.join(test,'offline.cjs');
 fs.writeFileSync(offline,fs.readFileSync(offline,'utf8').replaceAll('ronin-bush-guardians-','ronin-bush-guardians-v3-'));
 // The canvas stub in living.cjs loads only the production renderer's
 // dependencies. Include the preview light sampler and its image constructor.
 const living=path.join(test,'living.cjs');
 fs.writeFileSync(living,fs.readFileSync(living,'utf8')
  .replace("['draw','fx']","['draw','fx','daylight']")
  .replace("new Function('document',drawSrc","new Function('document','Image',drawSrc")
  .replace("+code)(document);","+code)(document,class {});"));
 const names=process.argv.slice(2);
 for(const file of names.length?names:fs.readdirSync(test).filter(n=>n.endsWith('.cjs')&&!['browser.cjs','update.cjs','source.cjs','serve.cjs','difficulty.cjs','readability.cjs'].includes(n))){
  console.log(file);
  execFileSync(process.execPath,[path.join(test,file)],{cwd:temp,stdio:'inherit'})
 }
}finally{fs.rmSync(temp,{recursive:true,force:true})}
