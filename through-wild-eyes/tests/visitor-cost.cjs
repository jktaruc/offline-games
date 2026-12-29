// Microbenchmark for the closest walker group. No browser or GPU work.
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const THREE = require("../../parramatta-park-v2/three.min.js");
let created = 0;
class Counted extends THREE.Vector3 {
  constructor(...args) { super(...args); created++; }
}
const env=vm.createContext({THREE:{...THREE, Vector3:Counted}});
vm.runInContext(fs.readFileSync(path.join(__dirname,"../ecosystem.js"),"utf8"),env);
const draw=env.pathUsers({scene:new THREE.Scene(),H:()=>1});
const agents=[{x:1,z:2,yaw:0,speed:1.4,step:0},{x:4,z:2,yaw:1,speed:2.9,step:1}];
const eye={x:0,z:0};
for(let i=0;i<300;i++) draw(agents,eye,42);
const times=[];
for(let i=0;i<5;i++){
  created=0;
  const t=performance.now();
  for(let j=0;j<1000;j++){
    for (const v of agents) v.step+=v.speed/60;
    draw(agents,eye,42);
  }
  times.push(performance.now()-t);
}
console.log("Vector constructions/frame",created/1000,"median ms per 1,000",times.sort((a,b)=>a-b)[2].toFixed(2));
