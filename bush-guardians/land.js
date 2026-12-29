/* Bush Guardians • Regional colossi & seasonal life
   Every pose is drawn on an integer pixel grid, then cached in a compact sheet.
   The old enemy keys remain the stable identifiers in saved battles. */
(function () {
'use strict';
const {floor, round, abs, sin, cos, min, max, sqrt, PI}=Math;
let activePose=null;
const sheets=Object.create(null),w=120,h=84,cx=w/2,gy=h-8;
const ink='130e24', ivory='fff9d9', coal='22152e', leather='462137', pearl='ffe8b8', bone='e2ad72';
const colors=Object.create(null);
const rgb=k=>colors[k]||(colors[k]=parseInt('ff'+k.slice(4,6)+k.slice(2,4)+k.slice(0,2),16));
let px, dx, dy, frame, run, attack, phase, bob, gait, sway;
function shift(x,y){dx+=x;dy+=y}
function box(k,x,y,a=1,b=1){
 x=round(x+dx);y=round(y+dy);a=round(a);b=round(b);
 if(x>=w||x+a<=0||y>=h||y+b<=0)return;
 const c=rgb(k),l=max(x,0),r=min(w,x+a),e=min(h,y+b);
 for(let j=max(0,y);j<e;j++)px.fill(c,j*w+l,j*w+r)
}
function oval(k,x,y,a,b){
 a=round(a);b=round(b);
 for(let j=-b;j<=b;j++){let d=floor((a+.4)*sqrt(1-(j/(b+.35))**2));box(k,x-d,y+j,d*2+1)}
}
function line(k,...p){
 let x=p[0],y=p[1];box(k,x,y);
 for(let j=2;j<p.length;j+=2){
  let a=p[j],b=p[j+1],n=max(abs(a-x),abs(b-y));
  for(let i=1;i<=n;i++)box(k,x+(a-x)*i/n,y+(b-y)*i/n);
  x=a;y=b
 }
}
function poly(k,...p){
 let a=h,b=-h;
 for(let i=1;i<p.length;i+=2){a=min(a,p[i]);b=max(b,p[i])}
 for(let j=Math.ceil(a);j<b;j++){
  let cuts=[];
  for(let i=0,q=p.length-2;i<p.length;q=i,i+=2){
   let y=p[i+1],z=p[q+1];
   if((y>j)!==(z>j))cuts.push(round(p[i]+(p[q]-p[i])*(j-y)/(z-y)))
  }
  cuts.sort((m,n)=>m-n);
  for(let i=0;i<cuts.length-1;i+=2)box(k,cuts[i],j,cuts[i+1]-cuts[i]+1)
 }
 line(k,...p,p[0],p[1])
}
function star(k,x,y,r=2){
 box(k,x-r,y,2*r+1,1);box(k,x,y-r,1,r*2+1);box(ivory,x,y)
}
function shard(x,y,a,b,s,d){
 shift(x,y);
 poly(ink,-4,2,-4,-4,a,-b,4,-3,3,3,0,5);
 poly(s,-3,1,-3,-4,a,-b+2,3,-3,2,2,0,4);
 poly(d,-3,1,-3,-4,a,-b+2,0,0,0,3);
 line(ivory,-3,-4,a,-b+2);
 box(ivory,-1,-2);shift(-x,-y)
}
function feet(x,y,k,mid,hi,far=false){
 shift(x,y);
 poly(ink,-5,-8,2,-9,6,-4,9,-2,10,0,-6,0);
 poly(k,-5,-8,2,-8,6,-3,6,-1,-5,-1);
 box(mid,-4,-6,7,3);box(hi,-4,-6,3,1);
 for(let j=0;j<3;j++){
  let a=-1+j*3;
  poly(coal,a-1,-3,a+2,-4,a+4,0,a-1,0);
  poly(far?bone:pearl,a,-3,a+1,-3,a+3,-1,a,-1);
  box(far?pearl:ivory,a,-3,2,1)
 }
 shift(-x,-y)
}
// Heavy forequarters and paired incisors. Basalt scutes grow from the shoulders.
function diprotodon(){
 const dark='422135',hide='75383d',warm='ae5141',mid='d17446',sun='ffbc65';
 const slate='373048',rock='665269',rim='99807b',tip='e4b28b';
 const core=phase===1?'ff7828':phase===2?'ff3842':'f03193',lit=phase===1?'ffe84c':'fff07c';
 for(let k of [-1,1]){
  let x=k===1?16:-11;
  poly(dark,x-8,36,x+5,36,x+2,54,x-5,54);
  feet(x-k*gait,58-(gait*k>1?2:0),dark,hide,warm,true)
 }
 shift(0,-bob);
 oval(dark,-6,32,28,20);oval(hide,-7,29,27,19);
 poly(warm,-34,36,-35,30,-30,20,-17,13,2,15,12,28,-7,38,-19,32,-29,38,-27,35);
 poly(dark,-18,38,-9,42,8,36,16,43,-1,51,-12,49,-16,46,-10,47);
 for(let j=0;j<3;j++)line(mid,-32+j*4,27-j*2,-29+j*4,24-j*2,-26+j*4,24-j*2);
 for(let i=0;i<4;i++){
  const x=-28+i*10,y=[22,16,13,15][i];
  shift(x,y);
  poly(ink,-8,6,-6,-3,-12,-10,-2,-8,6,-4,10,5,6,11,-3,15,-1,9);
  poly(slate,-7,4,-5,-4,-10,-9,-2,-7,5,-3,9,5,5,10,-2,13,0,7);
  poly(rock,-5,3,-4,-3,-10,-9,0,-6,4,-2,4,4,-1,8);
  poly(rim,-9,-8,0,-6,3,-2,-2,-4,-4,0,-4,-3);
  line(tip,-9,-9,0,-7,4,-4);
  line(core,-4,1,0,3,-1,6,4,5,5,8);box(lit,-1,3,2);
  if(phase>=2&&i%2===1)shard(0,-5,-2,9,core,lit);
  shift(-x,-y)
 }
 for(const d of [-1,1]){
  let x=d===1?7:-24,y=60-(d*gait<0?2:0);
  shift(x,0);
  poly(ink,-8,33,0,29,9,37,7,47,4+d*gait,56,-6+d*gait,56,-8,42);
  poly(hide,-7,33,0,30,8,37,6,45,3+d*gait,54,-5+d*gait,54,-7,42);
  oval(warm,-1,38,6,7);line(mid,-6,36,-4,33,0,32,3,34);
  for(let j=0;j<3;j++)line(hide,-6+j*4,38,-4+j*4,42);
  poly(slate,-7,44,5,46,5,51,-1,54,-7,50);
  line(tip,-7,44,5,46);line(core,-6,47,-1,49,4,48);box(lit,-1,49,2);
  feet(d*gait,y+bob,slate,rock,rim);
  shift(-x,0)
 }
 shift(attack?4:0,attack?4:0);
 // Round ears and strong sloping muzzle.
 oval(ink,28,15,6,7);oval(mid,28,15,5,6);oval(dark,28,16,3,4);
 poly(dark,7,16,18,11,29,15,34,25,40,29,42,39,35,45,21,46,15,49,14,45,5,44,8,40,0,40,4,32,0,30);
 poly(warm,7,17,19,12,29,16,33,25,36,30,33,40,25,44,16,44,10,42,12,38,3,39,6,32,1,30);
 poly(mid,10,18,18,12,28,16,24,18,31,21,19,20,13,24,9,23,8,31,4,29);
 oval(ink,6,17,8,8);oval(mid,6,17,7,7);oval(hide,6,18,5,5);oval(dark,7,19,3,4);
 line(sun,1,13,4,10,8,10,12,13);
 poly(dark,10,28,12,22,21,23,27,27,19,33,11,34,14,31);
 poly(ink,12,24,24,27,22,31,17,31);
 poly(core,14,25,23,28,21,30,17,29);line(lit,17,27,21,28);box(ivory,20,28,2);
 poly(warm,11,23,17,22,25,27,25,28,18,25);
 line(sun,13,22,17,21,25,26);
 poly(ink,29,26,33,24,34,30,31,31);line(lit,31,28,33,26);
 poly(mid,21,34,25,29,31,30,37,30,42,35,40,40,30,43,22,39);
 poly(bone,19,35,25,30,29,33,29,39,36,40,28,43,22,40);
 oval(leather,34,33,9,6);oval(ink,35,33,8,5);oval(slate,34,31,7,4);
 line(rim,28,30,31,28,36,28);oval(ink,32,33,2,2);oval(ink,40,33,1,2);
 line(ink,24,38,29,40,39,38);
 for(let i=0;i<2;i++){
  let x=28+i*6;
  poly(ink,x,39,x+6,38,x+6,48,x+3,51,x,49);
  poly(bone,x+1,40,x+5,39,x+5,47,x+2,49,x+1,47);
  line(ivory,x+2,40,x+2,47,x+4,46)
 }
 shard(25,18,0,attack?13:10,core,lit);
 if(phase>=2||attack)star(lit,25,15,3)
}
function flame(x,y,dir,length,hue,warm,tip,i){
 let n=round(sin(i+frame*.8)*2),u=dir*(2+n);
 shift(x,y);
 poly(hue,-4,0,-5,-5,-2,-3,-2,-length+4,u,-length-1,1,-7,5,-10,4,-3,2,1);
 poly(warm,-3,0,-3,-4,-1,-3,0,-length+3,2,-5,3,-6,2,0);
 poly(tip,-1,0,0,-5,1,-2,2,0);
 if((i+frame)%3===0)box(tip,u+2,-length-4);shift(-x,-y)
}
function reptileFoot(x,y,d,low,mid,hi,rim){
 shift(x,y);
 poly(ink,-6,0,-6,-4,2,-8,7,-7,11,-5,7,-4,10,-2,6,-2,7,0);
 poly(low,-5,-1,-5,-4,1,-7,6,-6,7,-5,2,-4,4,-2);
 line(hi,-4,-4,1,-7,5,-7);box(mid,-2,-4,4,2);
 for(let j=0;j<3;j++){
  let a=2+j*2,b=-1-j*2;
  line(rim,a-1,b-2,a+1,b-2,a+3,b);
  box(ivory,a,b-2,2)
 }
 shift(-x,-y)
}
function megalania(){
 const coalrock='382335',drake='592a38',brown='9b3538',red='da342f',flameRed='f1481e',orange='ff9224',yellow='fff474';
 const hot=phase>1?'fff9ac':yellow, hotrim=phase===3?'fffdf1':orange;
 // Whip tail with raised flaming tip.
 let ys=4*sway;
 poly(ink,-16,27,-36,37,-46,31,-47,21+ys,-40,16+ys,-50,17+ys,-55,27+ys,-53,38,-43,46,-22,49,-11,39);
 poly(drake,-16,30,-36,38,-47,32,-48,21+ys,-43,17+ys,-50,19+ys,-54,27+ys,-52,37,-42,45,-22,48,-11,39);
 line(orange,-17,34,-34,41,-46,37,-50,32,-50,22+ys,-47,19+ys);
 line(red,-20,39,-35,44,-44,41,-52,34);
 flame(-46,19+ys,-1,12+phase,red,orange,hot,4);
 for(let j=0;j<2;j++){
  let x=-13+31*j;
  poly(drake,x-6,39,x+4,35,x-gait+4,51,x-gait,56,x-gait-5,54);
  reptileFoot(x-gait,57,j,coalrock,drake,brown,bone)
 }
 shift(0,-bob);
 for(let i=0;i<6;i++){
  let x=-28+8*i,y=32-round(sin(i*.56)*11),f=round(2*sin(frame*.78+i));
  poly(drake,x,y+3,x-7,y-10-f,x+2,y-6,x+7,y+3);
  poly(red,x,y,x-5,y-9-f,x+2,y-5,x+5,y);
  line(orange,x-5,y-9-f,x+1,y-6,x+5,y);
  if(i%2===1||phase>1)flame(x+1,y-4,-1,8+f+phase,flameRed,orange,hot,i)
 }
 poly(ink,-34,38,-25,29,-13,22,-1,19,11,22,23,16,33,26,24,40,9,49,-7,50,-24,45);
 poly(drake,-31,38,-25,30,-13,23,-1,20,11,23,24,17,32,26,23,39,9,48,-7,49,-24,44);
 poly(coalrock,-28,37,-14,25,-3,21,9,23,12,34,4,42,-13,43,-20,39);
 poly(red,-9,44,6,41,25,26,26,33,19,44,8,48,-5,48);
 for(let j=0;j<5;j++){
  let x=j*5-4,y=45-round(j*j*.35);
  line(orange,x,y,x+2,y+2,x+4,y+1);
 }
 for(let i=0;i<5;i++){
  let x=-22+i*7,y=29-round(sin(i*.7)*5);
  poly(ink,x-4,y+4,x-6,y-1,x,y-2,x+6,y+2,x+5,y+8);
  poly(drake,x-3,y+3,x-5,y,x,y-1,x+5,y+2,x+5,y+6);
  line(brown,x-5,y-1,x,y-2,x+5,y+1);box(red,x,y-1,3);
  line(flameRed,x,y+3,x+4,y+6,x+1,y+9,x+5,y+12);box(hotrim,x+2,y+7,2,2);box(hot,x+3,y+7)
 }
 // Low, splayed sprint.
 for(let d of [-1,1]){
  let x=d<0?-18:9;
  shift(x,0);
  oval(ink,-1,41,9,8);oval(drake,-1,41,8,7);oval(brown,-2,39,6,4);
  line(red,-6,38,-3,36,1,36,4,38);line(orange,-3,36,0,36);
  poly(ink,-9,42,-4,40,6+gait*d,54,-1+gait*d,57,-10,47);
  poly(coalrock,-8,42,-4,41,5+gait*d,53,gait*d,56,-9,47);
  line(red,-7,45,-2,47,1+gait*d,52);
  line(orange,-6,45,-3,46,-1,49);
  reptileFoot(gait*d+2,59+bob-(gait*d<0?3:0),d,coalrock,drake,brown,pearl);
  shift(-x,0)
 }
 shift(attack?4:0,attack?-3:0);
 // Eye stripe, long monitor snout and forked tongue.
 let jaw=attack?9:2;
 poly(ink,15,19,13,12,23,14,32,12,45,17,47,23,44,25,34,24+jaw,26,28+jaw,21,28,12,34,15,28,7,26);
 poly(brown,16,21,16,14,23,16,32,13,44,18,46,23,30,23,24,27,15,30,17,26,10,25);
 poly(drake,11,25,19,22,27,23,24,27,16,29,18,26);
 poly(flameRed,16,16,31,13,45,18,39,18,29,16,22,18);
 line(orange,20,15,31,13,43,17);
 poly(ink,18,16,23,17,30,21,22,22);
 poly(orange,21,17,28,20,23,20);box(hot,24,19,3);
 box(ink,41,19,3,2);box(orange,42,18,2);
 poly(ink,27,22,44,23,41,24+jaw,29,27);
 poly(red,28,23,42,24,40,23+jaw,31,25);line(orange,32,25,39,23+jaw);
 poly(drake,25,26,31,25,42,23+jaw,42,25+jaw,31,28+jaw,23,28);
 line(orange,27,28,33,27+jaw,42,24+jaw);
 for(let j=0;j<4;j++)poly(pearl,31+j*4,22,33+j*4,22,32+j*4,24+(j%2));
 if(attack){
  line('ff6271',36,27,45,26,50,28,53,26);line('ff9d90',50,28,53,30);
  star(hot,25,19,3)
 }else line('ff5477',43,25,49,26+sway,51,26+sway)
}
function leviathan(){
 const dusk='143043',deep='135059',jade='178579',mint='46ce9e',aqua='9effdf';
 const prism=phase>1?'83d6ff':mint,light=phase>2?'f5cbff':aqua;
 const toxic=phase===1?'f3fb56':phase===2?'f9a84b':'ff725a';
 // Long plated tail breaching the surface.
 let v=3*sway;
 poly(ink,-24,43,-43,41,-54,34,-57,23+v,-49,14+v,-39,14+v,-48,20+v,-48,28+v,-38,31,-25,27);
 poly(deep,-24,42,-42,40,-53,33,-56,24+v,-49,15+v,-41,14+v,-49,20+v,-49,28+v,-38,32,-25,28);
 line(mint,-42,14+v,-50,17+v,-54,22+v,-53,29+v,-47,34,-33,34);
 for(let j=0;j<3;j++)line(jade,-50+j*4,30+j,-51+j*4,35+j);
 for(let j=0;j<2;j++){
  let x=-19+j*34;
  oval(dusk,x,44,9,8);reptileFoot(x-gait,55,1,dusk,deep,jade,bone)
 }
 shift(0,-bob);
 oval(ink,-10,34,31,16);oval(deep,-10,34,30,15);
 oval(jade,-8,31,28,12);
 poly(dusk,-37,32,-23,39,2,37,18,30,16,40,4,47,-18,46,-30,43);
 for(let j=0;j<4;j++)line(mint,-12+j*5,42,-9+j*5,45,-5+j*5,44);
 for(let i=0;i<7;i++){
  let x=-35+7*i,y=30-round(8*sin(i*.47));
  poly(dusk,x-4,y,x-7,y-8,x,y-6,x+4,y,x+3,y+5,x-3,y+6);
  poly(jade,x-4,y,x-6,y-7,x,y-5,x+3,y,x,y+3);
  line(prism,x-6,y-7,x,y-5,x+3,y);box(light,x-4,y-6,2);
  if(i%2===0){
   shard(x+2,y-3,-3,8+phase*2,jade,prism);
   if(phase>1)star(light,x-1,y-7,2)
  }
  for(let j=0;j<2;j++){
   let u=x+3*j-2,z=y+3+j*5;
   poly(deep,u-3,z,u,z-2,u+3,z,u+1,z+3,u-2,z+2);
   line(mint,u-3,z,u,z-2,u+2,z-1)
  }
 }
 for(let d of [-1,1]){
  let x=d<0?-26:5;
  shift(x,0);
  poly(ink,4,36,-6,36,-12,45,-11,49,-2+d*gait,57,5+d*gait,54,1,46,6,41);
  poly(deep,4,37,-5,37,-11,45,-10,49,-1+d*gait,56,4+d*gait,54,0,46,5,41);
  oval(jade,-3,41,6,5);line(mint,-8,40,-5,37,0,36,3,39);box(aqua,-6,38,3);
  for(let i=0;i<3;i++)line(dusk,-7+i*3,42,-6+i*3,44,-4+i*3,43);
  line(mint,-9,47,-5,49,0+d*gait,53);
  reptileFoot(d*gait+2,59+bob-(d*gait<0?3:0),d,dusk,deep,jade,ivory);
  shift(-x,0)
 }
 // A broken reed crown and serrated jaw.
 shift(attack?2:0,attack?-3:0);
 oval(ink,15,25,14,15);oval(jade,15,25,13,14);
 poly(dusk,7,16,5,8,12,11,17,3,20,11,26,7,24,17);
 poly('c57d37',8,16,6,10,13,13,17,5,20,13,25,9,23,16);
 line('ffe693',6,10,13,13,17,5,20,13,25,9);line('ffd05d',8,15,16,17,23,15);
 star(light,17,12);
 let jaw=attack?12:3+(sway>0?1:0);
 poly(ink,7,26,25,23,48,26,50,31,46,33+jaw,35,34+jaw,20,40,9,38);
 poly('681c4d',10,26,48,27,46,31+jaw,34,32+jaw,16,36);
 poly('ce3d63',16,31,40,27+jaw,45,31+jaw,22,36);
 poly(dusk,6,33,35,30+jaw,48,29+jaw,46,35+jaw,27,37+jaw,11,38);
 poly(jade,8,34,35,31+jaw,47,30+jaw,45,33+jaw,30,35+jaw,12,37);
 line(mint,11,35,34,32+jaw,46,31+jaw);
 for(let j=0;j<5;j++){
  let x=25+j*5,y=34+jaw-j;
  poly(ivory,x,y,x+2,y-5-(j%2),x+3,y);line(bone,x+2,y-2,x+3,y)
 }
 poly(ink,5,18,13,13,22,14,25,19,39,22,42,19,49,20,53,24,52,30,44,31,36,29,17,32,8,28,3,30);
 poly(jade,5,18,13,14,21,15,24,20,40,23,43,20,49,21,52,25,51,29,44,30,36,28,17,31,8,27,4,29);
 poly(mint,6,18,12,14,20,15,22,19,15,17,9,19);
 line(light,22,19,34,22,40,23,44,20,49,21);
 poly(dusk,9,20,22,22,19,26,14,26);poly(toxic,11,20,21,22,18,25,15,24);
 box(ink,16,21,2,4);box(ivory,15,21);box(dusk,45,22,4,2);
 for(let i=0;i<6;i++){
  let x=18+i*5,y=i%2===0?30:29;
  poly(bone,x,y,x+4,y-1,x+2,y+5+i%3);
  line(ivory,x,y,x+1,y+3)
 }
 line(dusk,8,27,17,30,33,28,44,30,51,29);
 for(let j=0;j<5;j++)box(j%2?deep:mint,24+j*4,24+j%2,2);
 if(attack)star(toxic,19,22,3)
}
function gumking(){
 const bark='552a49',root='34203c',wood='854366',pink='c37085',rose='ffa799';
 const frond='1f3250',leaf='245461',jade='348475',lime='80c29c';
 const hex=phase===1?'a43aff':phase===2?'ed37f6':'ff477a',soul=phase===3?'ffba72':'f6a3ff';
 // Crown of gum boughs, flickering sap, open hands of twisted branches.
 shift(0,-bob);
 for(let d of [-1,1]){
  let a=sway*d;
  poly(root,7*d,24,13*d,20,18*d,8,15*d,3,20*d,5,21*d,12,30*d,7,35*d,-1,35*d,7,26*d,15,18*d,17,13*d,23);
  line(pink,11*d,21,17*d,14,22*d,14,29*d,10,34*d,3);line(wood,20*d,12,19*d,6,16*d,4);
  for(let j=0;j<5;j++){
   let x=(15+6*j)*d,y=[3,5,1,-1,4][j]+a;
   oval(root,x,y,7,5);oval(frond,x,y-1,6,4);
   oval(leaf,x-1,y-3,6,3);oval(jade,x-2,y-4,4,2);
   line(lime,x-5,y-4,x-3,y-6,x,y-6);
   for(let i=0;i<2;i++){
    let z=x+d*(i*4-1);
    poly(j%2?jade:leaf,z,y,z+2*d,y+6+i*2,z-2*d,y+4);
    box(i?jade:lime,z,y+4)
   }
  }
  let up=attack?12:0;
  poly(root,d*8,24,d*23,17,d*31,21,d*37,32-up,d*39,43-up,d*32,46-up,d*22,35,d*13,34);
  poly(wood,d*12,24,d*23,18,d*31,22,d*34,34-up,d*30,38-up,d*22,31,d*13,32);
  line(rose,d*17,22,d*23,19,d*28,21,d*31,26-up);
  line(root,d*18,27,d*23,24,d*27,28,d*28,33);
  shift(d*32,39-up+a);
  oval(ink,0,0,10,9);oval(bark,0,-1,9,8);oval(wood,-2,-3,6,4);
  for(let j=0;j<3;j++){
   let x=d*(j*7-6),y=attack?3:6;
   poly(root,x-3,-1,x+3,-2,x+4,y+3,x+1,y+8,x-3,y+3);
   poly(wood,x-2,-1,x+2,-2,x+2,y+2,x,y+5,x-2,y+3);
   line(pink,x-2,0,x-1,y+2,x,y+4)
  }
  if(attack||phase>1)shard(0,0,0,7,hex,soul);
  shift(-d*32,-39+up-a)
 }
 // Bifurcating root grafts.
 for(let d of [-1,1]){
  let v=d*gait;
  for(let j=0;j<3;j++){
   let x=(4+8*j)*d,y=56+(j%2)*3+bob-(v>0?2:0);
   poly(ink,0,36,d*14,32,x+5*d,47,x+11*d+v,51,x+13*d+v,y-2,x+18*d+v,y,x+6*d+v,y,x+1*d+v,y-4,0,46);
   poly(bark,d,37,d*13,34,x+4*d,48,x+10*d+v,52,x+12*d+v,y-2,x+15*d+v,y-1,x+7*d+v,y-1,x+2*d+v,y-5,0,45);
   line(wood,d*10,36,x+1*d,47,x+8*d+v,52,x+12*d+v,y-2);
   line(pink,d*11,38,x+3*d,47,x+9*d+v,51);box(rose,x+9*d+v,51,2)
  }
 }
 poly(ink,-17,13,-6,8,1,11,15,10,20,22,14,41,8,47,4,54,0,51,-5,54,-9,46,-17,44,-15,36,-21,25);
 poly(wood,-16,14,-5,9,1,12,15,11,19,23,13,41,7,46,4,52,0,50,-5,52,-8,45,-16,43,-14,36,-20,25);
 for(let d of [-1,1]){
  poly(bark,d*16,15,d*13,26,d*17,25,d*11,41,d*4,48,d*7,36,0,28);
  line(pink,d*18,22,d*15,29,d*13,37,d*9,41);
  line(root,d*14,28,d*10,39,d*6,42);
  line(rose,d*17,20,d*15,27);
  poly(ink,d*3,26,d*16,19,d*14,27,d*8,32,d*4,31);
  poly(hex,d*4,27,d*15,21,d*12,27,d*7,30);
  line(soul,d*5,27,d*13,23,d*9,28,d*6,28);
  line(ivory,d*7,27,d*11,25);
  poly(wood,d,24,d*4,15,d*13,13,d*17,16,d*9,18,d*14,18,d*3,26);
  line(rose,d*3,23,d*11,17,d*16,16);
  line(bark,d*5,20,d*9,16,d*13,15);
  if(attack||phase>1)star(soul,d*8,26,phase+1)
 }
 poly(ink,-8,36,-5,37,0,34,4,37,9,35,5,42,2,41,0,46,-4,41,-6,42);
 line(hex,-6,38,-3,39,0,37,3,39,7,37);box(soul,-1,39,3,2);
 line(root,0,13,-2,23,0,26,-2,32,1,34,3,29);line(pink,1,24,1,29,-1,32);
 poly(root,-12,11,-16,0,-7,6,0,-9,6,5,16,-1,12,11,0,15);
 poly('bd6032',-11,10,-14,1,-6,7,0,-7,6,7,14,1,11,10,0,14);
 line('ffe080',-14,1,-6,7,0,-7,6,7,14,1);line('ffc562',-11,9,0,12,11,9);
 shard(0,8,0,11,hex,soul);star(soul,0,5,2+phase)
}
const models={shade:diprotodon,scorpion:megalania,serpent:leviathan,stag:gumking};
function lastStand(m){
 const glow=m===gumking?'ff3da5':m===leviathan?'66f0ff':m===megalania?'ff993e':'fc6090';
 let x=m===leviathan?-10:m===megalania?-12:m===diprotodon?-10:0;
 for(let j=0;j<6;j++){
   let a=frame*.76+j,rx=round(x+sin(j*2.23+a*.14)*27),ry=round(6+cos(j*2.23+a*.14)*6)-((j+frame)%6);
   if(m===gumking)rx+=rx<0?-12:12;
   if((frame+j)%3===0)star(glow,rx,ry,2);else box(glow,rx,ry,1,2)
 }
}
function bake(ctx,m,X,Y){
 let data=ctx.createImageData(w,h),buffer=new Uint32Array(data.data.buffer);
 px=new Uint32Array(w*h);dx=cx;dy=gy-60;
 gait=run?[-3,-2,0,2,3,2,0,-2][frame]:0;
 bob=run?[0,1,2,1,0,1,2,1][frame]:frame>2&&frame<7?1:0;
 sway=[0,1,1,1,0,-1,-1,-1][frame];if(phase===3)lastStand(m);m();
 for(let j=w;j<w*(h-1);j++){
  if(px[j])buffer[j]=px[j];
  else if(px[j+1]||px[j-1]||px[j+w]||px[j-w])buffer[j]=rgb(ink)
 }
 ctx.putImageData(data,X,Y);px=null
}
window.drawColossus=function(c,key,x,y,size,t=0,walking=false,dir=1,attacking=false,stage=1){
 const m=models[key];if(!m||!(size>0))return;
 phase=min(3,max(1,round(stage)||1));run=!!walking;attack=!!attacking;
 frame=floor(abs(t)*(attack?14:run?9:5))%8;
 // Keep tiny idle sheets for the journal, then a single active two-row sheet.
 // There is at most one live boss. Retire its sheet on death or phase change.
 const id=run||attack||phase>1?'active':key;
 if(id==='active'&&activePose!==key+phase+Number(run)){
  if(sheets.active){sheets.active.canvas.width=1;sheets.active=null}
  activePose=key+phase+Number(run)
 }
 let sheet=sheets[id];
 if(!sheet){
  let canvas=document.createElement('canvas');canvas.width=w*8;canvas.height=h*(id==='active'?2:1);
  sheet=sheets[id]={canvas,ctx:canvas.getContext('2d'),ready:[]}
 }
 const row=attack?1:0,index=row*8+frame,X=w*frame,Y=h*row;
 if(!sheet.ready[index]){bake(sheet.ctx,m,X,Y);sheet.ready[index]=true}
 let z=size/60;
 c.save();c.imageSmoothingEnabled=false;c.translate(round(x),round(y));if(dir<0)c.scale(-1,1);
 c.drawImage(sheet.canvas,X,Y,w,h,round(-cx*z),round(-gy*z),round(w*z),round(h*z));c.restore()
};
// Native flora. Baked using the same integer-grid brush as the creatures.
// Small grasses cast a feathered shadow while their blades catch the light.
function grassStem(seed){
 let k=seed%2,shade='422833',old='824437',base='5f552a',mid='958232',sun='e7bb4b',dry='ffe8a1';
 poly(shade,-6,59,-4,37,4,37,5,46,5,56,8,59);
 poly(old,-4,57,-3,37,3,37,0,54,-2,58);
 for(let j=0;j<6;j++)line('bc7737',-3,44+j*2,-1,43+j*2,0,44+j*2);
 box(shade,-1,14,3,25);box(dry,-1,15,1,17);
 oval(shade,0,12,2,11);box('b5592d',-1,2,3,19);
 for(let n=2;n<16;n+=2){box(n<8?'e9902a':sun,-2,n,3);box(dry,-2,n)}
 for(let j=0;j<29;j++){
  let d=j%2?1:-1,dy=31+round(j/5),a=d*(7+(j*9+seed*3)%21),b=dy+floor(j/2)-5;
  let c=j<8?shade:j<16?base:j<23?mid:sun;
  line(shade,0,40,a*.5,dy,a,b+1);
  line(c,0,39,a*.5,dy-2,a,b);
  if(j%4===k)line(dry,a*.45,dy-2,a*.8,b-2)
 }
 for(let j=-9;j<10;j+=3)line(j%2?base:mid,j,42,j*1.5,53-abs(j));
}
function banksia(seed,wattle){
 const stalk='284634',mid='4a8b46',sage='99b95a',lite='d4dc76',gold='ffcb30';
 const s=seed%2?-1:1;
 for(let i=-1;i<2;i++){
  let x=s*i*14,y=[24,11,19][i+1]+(seed+i*3)%4;
  line(stalk,0,59,x*.64,39,x,y);line(sage,2,58,x*.64+1,39,x+1,y);
  for(let j=0;j<5;j++){
   let a=round(x*.75),b=y+6+j*6,d=j%2?-1:1,v=10+((j*7+seed)%7);
   poly(stalk,a,b+4,a+d*(v-6),b-8,a+d*v,b-11,a+d*(v-2),b-3);
   poly(mid,a,b+3,a+d*(v-6),b-8,a+d*v,b-11,a+d*(v-4),b-4);
   line(j%3?sage:lite,a,b+2,a+d*v,b-11);
   for(let n=2;n<9;n+=3)box(sage,a+d*n,b-n-1,2)
  }
  if(wattle){
   for(let j=0;j<10;j++){
    let a=x+round(sin(j*4.9+seed)*7),b=y+j*2;
    oval('bd7027',a,b,3,3);oval(gold,a,b-1,3,2);box('fff897',a-2,b-3,3,2);
    box('ff9020',a+1,b)
   }
  }else{
   oval('773d2a',x,y,5,10);oval('de5628',x,y-1,5,9);
   for(let j=-8;j<9;j+=3){
    let tone=j<0?'ffcf61':'ff8929';
    line(tone,x-6,y+j-2,x-2,y+j,x+4,y+j,x+7,y+j-2);
    box('fff695',x-4,y+j-2,2)
   }
   line('ffea80',x-4,y-9,x-2,y-11,x+3,y-11,x+5,y-9)
  }
 }
 for(let j=-3;j<=3;j++)line(j%2?mid:stalk,1,59,j*6,54-((j+seed)%4));
}
function reeds(seed,night){
 const shadow=night?'181b40':'0b2f40',base=night?'384770':'186261',tip=night?'8172a7':'48a575',shine=night?'b6a6e3':'b1db91';
 for(let j=0;j<19;j++){
  let x=(j*17+seed*19)%46-23,v=round(x*.43),a=58-(j*7)%4,y=16+(j*13+seed*7)%37;
  poly(shadow,v,a,x,y,x-2,y+12,v-3,a);
  line(j%2?base:tip,x,y,v,a);
  line(j%2?tip:shine,x,y,x-1,y+5)
 }
 for(let j=0;j<3;j++){
  let x=(j-1)*8,y=7+(j*9+seed*8)%17;
  line(shadow,x+4,59,x,y);line(tip,x+5,59,x+1,y);
  oval(night?'683e7b':'8c4f46',x,y,2,6);
  box(night?'bc739f':'e3835f',x-1,y-5,2,9);box(night?'ffc2ef':'ffd68b',x-1,y-5,2,3);
  box(shine,x-1,y-8,1,3)
 }
}
let floraSheet;
function nativePlant(c,k,x,y,size,variant){
 const n=(variant%4+4)%4;
 if(!floraSheet){
  let canvas=document.createElement('canvas');canvas.width=320;canvas.height=320;
  floraSheet={canvas,ctx:canvas.getContext('2d'),ready:[]}
 }
 const sheet=floraSheet,id=k*4+n;
 if(!sheet.ready[id]){
  px=new Uint32Array(w*h);dx=cx;dy=gy-60;
  if(k===0)grassStem(n);else if(k<3)banksia(n,k===2);else reeds(n,k===4);
  const im=sheet.ctx.createImageData(80,64),arr=new Uint32Array(im.data.buffer);
  for(let j=0;j<64;j++){
   let a=(gy-64+j)*w+cx-40;
   arr.set(px.subarray(a,a+80),j*80)
  }
  sheet.ctx.putImageData(im,n*80,k*64);sheet.ready[id]=true;px=null
 }
 const width=round(size*1.25);
 c.fillStyle='#130e2880';c.fillRect(round(x-size*.27),round(y)-1,round(size*.52),2);
 c.drawImage(sheet.canvas,n*80,k*64,80,64,round(x-width/2),round(y-size),width,round(size))
}
window.grassTree=function(c,x,y,size){
 c.save();c.imageSmoothingEnabled=false;nativePlant(c,0,x,y,size,round(x-y));c.restore()
};
const bloom=[];
function glimmer(c,id,x,y,s){
 if(!bloom[id]){
  const color=['#fff776','#ffbe51','#92fcec','#9dc2ff'][id];
  const tile=document.createElement('canvas');tile.width=tile.height=64;
  const g=tile.getContext('2d'),gradient=g.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,color+'f9');gradient.addColorStop(.28,color+'88');gradient.addColorStop(.7,color+'28');gradient.addColorStop(1,color+'00');
  g.fillStyle=gradient;g.fillRect(0,0,64,64);bloom[id]=tile
 }
 c.drawImage(bloom[id],round(x-s),round(y-s),round(s*2),round(s*2))
}
function undergrowth(c,region,cam,vw,vh,t,q){
 const visible=(x,y)=>x>cam.x-30&&y>cam.y-3&&x<cam.x+vw+30&&y<cam.y+vh+54;
 const n=[1,0,3,4][region];
 for(let j=0;j<52;j++){
  let side=j%4,off=(j*67)%27,u=floor(j/4);
  let x=side===0?43+off:side===1?775-off:56+u*57+(j*43)%33;
  let y=side===2?62+off:side===3?602-off:(u*40+73+(j*23)%23);
  if(!visible(x,y))continue;
  let s=27+(j*19)%22;
  if(region===1&&j%3===1)continue;
  nativePlant(c,region===0&&j%3!==1?2:n,x,y,s,j%4)
 }
 if(!q)return;
 // Flecks of shaded vegetation break up a long arena traversal without
 // obscuring targets, the inlaid seal or the playable hazard markers.
 c.globalAlpha=.83;
 for(let j=0;j<17;j++){
  let a=j*PI*2/17,r=223+35*sin(j*7.3);
  let x=round(410+r*cos(a)),y=round(315+r*.83*sin(a));
  if(visible(x,y))nativePlant(c,region===0&&j%2?2:n,x,y,13+(j*11)%7,j%4)
 }
 c.globalAlpha=1;
}
function leafLight(c,region,t){
  // Pools of shifting light catch individual luminous tips as they flicker.
  for(let j=0;j<5;j++){
   let x=410+290*cos(j*2.38+t*.05),y=320+205*sin(j*2.38+t*.07);
   c.globalAlpha=.075+.034*sin(t*.9+j);
   glimmer(c,region,x,y,134)
  }
}
function pollen(c,r,cam,vw,vh,t,q){
 let n=q===2?21:q===1?12:5;
 for(let j=0;j<n;j++){
  let v=j*4.2+t*(1+j%3*.36),s=cos(v);
  const x=round((73+j*359+sin(v*.36)*25+936)%936)-58;
  const y=round((83+j*163+cos(v*.42)*24+690)%690)-30;
  if(x<cam.x-15||x>cam.x+vw+15||y<cam.y-15||y>cam.y+vh+15)continue;
  const pulse=.55+.38*s;
  c.globalAlpha=pulse*.56;
  if(q>0)glimmer(c,r,x,y,r===3?10:6);
  c.fillStyle=r===0?'#fff79b':'#adfcff';c.globalAlpha=pulse;
  c.fillRect(x-1,y,3,1);c.fillRect(x,y-1,1,3);
  if(s>.5)c.fillRect(x-1,y-1,2,2)
 }
}
function gust(c,r,cam,vw,vh,t,q){
 const rain=r===2,sand=r===1;
 const count=(q===0?.3:q===1?.64:1)*(rain?146:sand?52:r===0?24:16);
 for(let i=0;i<count;i++){
  const speed=rain?220+i%7*18:sand?62+i%4*27:9+i%9;
  let x=round((i*351.31+t*speed*(rain?-.28:sand?1:.35)+sin(t+i*11)*(rain?1:sand?4:13)+960000)%960-70);
  let y=round((i*227.3+t*speed*(sand?.14:1)+sin(t*.5+i)*(rain?1:6)+760)%760-60);
  if(x<cam.x-16||y<cam.y-16||x>cam.x+vw+16||y>cam.y+vh+16)continue;
  c.globalAlpha=(rain?.12:sand?.18:.29)+.09*sin(i+t);
  if(rain){
   c.fillStyle='#c0f8ff';
   for(let j=0;j<(i%2?2:3);j++)c.fillRect(x-j,y+j*3,1,3)
  }else if(sand){
   c.fillStyle='#ffce7d';c.fillRect(x,y,5+i%9,1);c.fillRect(x-4,y+1,5,1)
  }else{
   const width=2+round(cos(4*t+i)*2);
   c.fillStyle=r===0?'#e4d776':'#cb9eed';c.fillRect(x,y,1+width,1);c.fillRect(x-1,y+1,1+width,1)
  }
 }
}
window.biomeLife=function(c,region,cam,vw,vh,t,quality=1,front=false,planted=false){
 c.save();c.imageSmoothingEnabled=false;
 if(front){
  gust(c,region,cam,vw,vh,t,quality);
  if(region===0||region===3)pollen(c,region,cam,vw,vh,t,quality)
 }else{
  if(!planted)undergrowth(c,region,cam,vw,vh,t,quality);
  if(quality>1)leafLight(c,region,t)
 }
 c.restore()
};
})();
