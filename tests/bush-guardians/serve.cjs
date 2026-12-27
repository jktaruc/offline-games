// Localhost only. The callback lets update tests switch trees without editing game assets.
'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const types={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',webmanifest:'application/manifest+json',
 webp:'image/webp',png:'image/png',woff:'font/woff',mp3:'audio/mpeg',txt:'text/plain'};
const base='/bush-guardians/';
module.exports=function serve(directory,separate){
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  res.setHeader('Cache-Control','no-store');
  if(pathname==='/frame'){
   res.setHeader('Content-Type','text/html');
   return res.end('<!doctype html><link rel="icon" href="data:,"><meta name="viewport" content="width=device-width"><iframe title="Game" src="'+base+'" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>')
  }
  const secondary=separate&&pathname.startsWith('/bush-guardians-v3/');
  const prefix=secondary?'/bush-guardians-v3/':base;
  const file=pathname.slice(prefix.length)||'index.html',mime=types[path.extname(file).slice(1)];
  if(!pathname.startsWith(prefix)||!mime||!/^[a-zA-Z0-9._-]+$/.test(file))return res.writeHead(404).end();
  fs.readFile(path.join(secondary?separate():directory(),file),(error,data)=>{
   if(error)return res.writeHead(404).end();
   res.writeHead(200,{'Content-Type':mime,'Content-Length':data.length}).end(data)
  })
 });
 return new Promise((resolve,reject)=>{
  server.once('error',reject);
  server.listen(0,'127.0.0.1',()=>{
   server.url='http://127.0.0.1:'+server.address().port+base;
   resolve(server)
  })
 })
};
