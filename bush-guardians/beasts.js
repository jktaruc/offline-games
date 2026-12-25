/* Ronin Lab · Bush Guardians. Original additional wildlife and shadow beasts.
 * Pixel artists' coordinates run from the top of each character down to its feet.
 * A lazily baked atlas keeps rendering down to a single drawImage per actor. */
(function(){
'use strict';
const palette={
 ink:'19142c', tar:'151227', iron:'31233f', lead:'48334f', slate:'685873', grey:'93879c', silver:'b7b7cc', silk:'dddada', white:'fffdec',
 plum:'3c1c4e', night:'2d1b4d', ether:'573174', violet:'8650b2', lilac:'c58bf8', spark:'f7d3ff', pink:'ff4e9d',
 wine:'711e42', brick:'a02c3f', red:'de363a', coral:'ff6852', pinkear:'f79790', peach:'ffd6ad',
 brown:'5a2e3a', chestnut:'864136', rust:'b04f2b', copper:'e07431', apricot:'f69a47', sand:'fac774', yellow:'ffcc30', gold:'ff9f15', light:'fff17b',
 deep:'102d53', ocean:'174e96', blue:'1c82de', sky:'4eb7fa', cyan:'88ebff', mist:'d3ffff',
 pine:'10404b', jade:'166364', green:'15877a', aqua:'22b999', mint:'56f4ce', lime:'a4dc4c', leaf:'559830', grass:'25623e', sun:'eeff92'
};
const rgba={};
for(const k in palette){const v=parseInt(palette[k],16);rgba[k]=[v>>>16,(v>>>8)&255,v&255,255]}
let W,H,ox,oy,pixels,f,run,attack,blink,step,bob,idle,wag;
function dot(c,x,y){pixels[(y+oy)*W+x+ox]=rgba[c]}
function box(c,x,y,w,h){for(let j=0;j<h;j++){let i=(y+j+oy)*W+x+ox;pixels.fill(rgba[c],i,i+w)}}
function oval(c,x,y,rx,ry){for(let j=-ry;j<=ry;j++){let d=Math.floor((rx+.38)*Math.sqrt(1-(j/(ry+.34))**2));box(c,x-d,y+j,2*d+1,1)}}
function line(c,...xy){
 let x=xy[0],y=xy[1];dot(c,x,y);
 for(let j=2;j<xy.length;j+=2){
  let a=xy[j],b=xy[j+1],dx=Math.abs(a-x),dy=Math.abs(b-y),n=Math.max(dx,dy);
  for(let i=1;i<=n;i++)dot(c,x+Math.round((a-x)*i/n),y+Math.round((b-y)*i/n));
  x=a;y=b;
 }
}
function poly(c,...xy){
 let t=99,b=-99;
 for(let i=1;i<xy.length;i+=2){t=Math.min(t,xy[i]);b=Math.max(b,xy[i])}
 for(let j=t;j<b;j++){
  const cuts=[];
  for(let a=0,z=xy.length-2;a<xy.length;z=a,a+=2){
   const y=xy[a+1],u=xy[z+1];
   if((y>j)!==(u>j))cuts.push(Math.round(xy[a]+(j-y)*(xy[z]-xy[a])/(u-y)))
  }
  cuts.sort((a,b)=>a-b);
  for(let i=0;i<cuts.length;i+=2)box(c,cuts[i],j,cuts[i+1]-cuts[i]+1,1)
 }
 line(c,...xy,xy[0],xy[1]);
}
function shift(x,y){ox+=x;oy+=y}
function eye(x,y){
 if(blink){line('ink',x-1,y+1,x,y,x+2,y+1);return}
 oval('ink',x,y,1,2);box('tar',x,y-1,2,3);dot('white',x,y-1)
}
function foot(x,y,col,hi){
 oval('ink',x,y-1,3,1);box(col,x-3,y-4,5,4);box(col,x+1,y-2,2,2);line(hi,x-2,y-2,x-1,y-2);dot(hi,x+1,y-1)
}
function star(x,y,c){line(c,x-2,y,x+2,y);line(c,x,y-2,x,y+2);dot('white',x,y)}
function leaf(x,y,d,l){
 poly('grass',x,y,x+2*d,y-4,x+7*d,y-6,x+6*d,y-2,x+3*d,y);
 poly('leaf',x+d,y-1,x+2*d,y-4,x+7*d,y-6,x+4*d,y-2);
 line('lime',x+d,y-1,x+3*d,y-4,x+7*d,y-6);if(l)dot('sun',x+5*d,y-5)
}
function twig(x,y,gem){
 poly('brown',x-2,y+19,x,y+6,x-2,y+3,x-4,y,x-1,y+1,x+1,y+4,x+4,y+2,x+4,y-2,x+6,y,x+5,y+4,x+2,y+6,x,y+19);
 line('apricot',x-1,y+17,x+1,y+6,x+4,y+3);line('gold',x-2,y+1,x+1,y+4);
 poly('ink',x+1,y-5,x+4,y-1,x+1,y+3,x-2,y-1);
 poly(gem,x+1,y-4,x+3,y-1,x+1,y+2,x-1,y-1);
 box('white',x,y-2,2,2);
 if(attack||f===3)star(x+5,y-5-attack,gem)
}
// Two forms of the bush's silver-furred keeper.
function koala(shade){
 let dry=shade?'night':'slate',mid=shade?'ether':'grey',hi=shade?'violet':'silver',rim=shade?'lilac':'silk';
 let s=attack;
 for(let d of [-1,1])foot(d*4+step*d,30-(run&&wag*d>0?2:0),dry,hi);
 shift(0,-bob);
 if(shade){
  for(let d of [-1,1]){
   let x=d*(10+s);
   poly('night',x,20,x+4*d,16,x+3*d,22,x+7*d,19,x+6*d,25,x+4*d,28,x,27);
   line('violet',x+4*d,16,x+3*d,22,x+7*d,19);
   line('red',x+d,21,x+2*d,23,x+4*d,23);
   for(let i=0;i<3;i++)line('pinkear',x+i*2*d,26,x+(1+i*2)*d,28-i%2)
  }
 }else{
  poly('pine',-5,16,-10,21,-16,25+wag,-12,25+wag,-14,28+wag,-6,27,5,23);
  poly('green',-5,17,-11,23,-15,25+wag,-9,24+wag,-10,26,-5,24);
  line('mint',-12,23+wag,-8,21,-4,17);
  twig(20+s,8-s*2,'mint');
  leaf(20+s,14-s,1,false)
 }
 oval('iron',0,23,8,6);oval(mid,0,22,8,5);oval(rim,3,24,4,3);
 if(shade){
  poly('plum',-8,19,8,19,5,24,2,28,-2,24,-6,26);
  line('red',-6,22,-1,23,2,27,4,22,8,21);line('coral',1,24,3,24)
 }else{
  poly('pine',-8,17,8,17,7,22,2,26,-8,23);
  poly('green',-8,19,7,18,6,22,2,24,-6,22);
  line('mint',-6,21,2,24,7,21);oval('brown',2,23,2,2);oval('yellow',2,23,1,1);dot('white',2,22);
  poly('pine',6,18,17+s,17-s,17+s,22-s,8,24);
  poly('green',6,18,15+s,18-s,14+s,21-s,9,22);
  line('mint',10,19,15+s,18-s);
  oval('iron',18+s,20-s,3,3);oval('grey',18+s,19-s,3,2);line('silver',16+s,18-s,18+s,18-s,19+s,19-s);dot('silk',20+s,20-s)
 }
 oval('iron',-6,23,4,4);oval(mid,-6,22,3,3);line(hi,-9,23,-8,21,-6,20);dot('silk',-6,25);
 shift(s,idle+(shade?s:0));
 for(let d of [-1,1]){
  let x=d*10,y=8+wag*d;
  oval('iron',x,y,6,6);oval(mid,x,y-1,6,5);
  poly(hi,x-5*d,y-1,x-3*d,y-5,x,y-5,x+3*d,y-7,x+3*d,y-5,x+6*d,y-4,x+5*d,y-3,x+7*d,y-1,x+5*d,y+1,x+6*d,y+3,x+3*d,y+3);
  oval(rim,x,y,4,4);oval(shade?'wine':'pinkear',x,y+1,3,3);line(shade?'red':'peach',x+d,y-2,x+3*d,y,x+3*d,y+2);
  if(shade){poly('night',x-d,y+1,x+3*d,y-2,x+5*d,y-8,x+d,y-5,x-3*d,y);line('pink',x+d,y-4,x+5*d,y-8)}
 }
 oval(dry,0,12,11,8);oval(mid,0,11,11,8);oval(hi,0,10,10,7);
 if(shade){
  poly('night',-11,12,-9,6,-7,7,-5,2,0,6,5,2,9,7,11,12,8,16,5,15,3,18,-6,17,-8,16,-11,18);
  poly('ether',-8,6,-2,8,1,10,4,8,9,6,6,11,0,12,-5,10);
  line('violet',-9,8,-4,8,-1,10,3,10,7,7);
  poly('red',-8,10,-3,11,-1,14,-6,14);poly('red',4,14,5,11,9,10,8,13);
  line('peach',-6,12,-3,13);line('peach',5,13,8,11);
  line('red',1,4,-1,7,2,7,1,10);dot('white',1,7);
  for(let i of [-3,5])poly('white',i-1,17,i+1,17,i,20)
 }else{
  poly('silver',-8,6,-7,2,-4,4,-4,1,1,4,3,3,6,5);
  line('silk',-8,7,-6,5,-4,5,-4,2,-1,4,3,4);
  line('white',-6,7,-4,6);line('white',6,7,8,8);
  eye(-5,11);eye(7,11);box('pinkear',-8,14,3,1);box('pinkear',8,14,2,1);
  oval('silk',1,16,5,3);line('iron',-1,17,1,18,3,17)
 }
 oval('ink',1,13,3,4);oval('tar',2,14,2,2);box(shade?'violet':'slate',0,10,3,2);dot(rim,0,10)
}
function quokka(){
 let s=attack,a=run?-Math.abs(step):0;
 foot(-4+step,28-(run&&wag>0?2:0),'chestnut','sand');
 foot(5-step,28-(run&&wag<0?2:0),'brown','apricot');
 shift(0,a-s);
 poly('brown',-4,24,-8,26,-13,26,-16,24+wag,-17,20+wag,-15,20+wag,-13,24,-9,24,-5,21);
 line('copper',-16,21+wag,-14,24+wag,-11,25,-8,25);
 oval('chestnut',0,21,8,6);oval('copper',0,20,7,6);oval('peach',3,22,4,4);
 poly('pine',-8,16,-2,16,8,18,7,20,2,23,-6,21);
 poly('grass',-9,16,6,17,5,20,0,20,-8,19);
 line('lime',-7,19,-4,20,1,20,5,18);oval('gold',3,21,2,2);box('light',2,20,2,2);
 let j=18-s*2;
 oval('brown',9+s,j+1,3,3);oval('apricot',9+s,j,3,2);line('peach',8+s,j-1,10+s,j-1);
 oval('chestnut',-5,22,4,3);oval('apricot',-5,21,3,3);line('sand',-7,20,-5,19,-4,19);
 box('brown',-4,22,2,2);dot('peach',-4,21);
 shift(0,idle);
 for(let d of [-1,1]){
  oval('brown',d*8,7,3,4);oval('copper',d*8,7,2,3);oval('pinkear',d*8,8,1,2);
  dot('peach',d*8,4)
 }
 oval('chestnut',0,12,10,7);oval('copper',0,11,10,7);oval('apricot',1,11,9,7);
 line('sand',-7,9,-4,6,2,5,5,7);
 oval('peach',2,15,6,4);oval('white',2,14,4,2);
 eye(-4,11);eye(7,11);
 box('coral',-7,14,3,1);box('coral',8,14,2,1);
 oval('brown',2,13,2,1);dot('ink',2,14);dot('pinkear',1,12);
 line('ink',-3,14,-1,16,4,16,6,14);
 box('wine',0,16,4,2);line('coral',1,17,3,17);
 // A living leaf circlet and a warm spirit light.
 for(let d of [-1,1]){leaf(d,7,d,true);leaf(d*5,9,d,false)}
 oval('rust',0,5,2,2);oval('yellow',0,4,2,2);dot('white',0,4);
 let x=13+s*2,y=12-s*2+wag;
 oval('rust',x,y,3,3);oval('yellow',x,y,2,2);star(x,y,'white');
 if(s)star(x+3,y-5,'yellow')
}
function echidna(){
 let s=attack;
 for(let x of [-8,5])foot(x+(x<0?-step:step),29-(x<0&&run?1:0),'chestnut','sand');
 shift(0,-bob);
 oval('brown',-3,19,13,8);
 // Staggered ranks of bicolour quills fan out from the shoulder.
 for(let j=0;j<3;j++)for(let i=0;i<6;i++){
  let x=7-i*4+j,y=[13,11,11,12,14,18][i]+j*4;
  let a=x+4-i*2-s*(i>2?1:0),b=y-[9,10,9,9,8,5][i]+j-s;
  poly('brown',x-4,y+1,a,b,x+3,y,x+1,y+5);
  poly(j===2?'rust':'copper',x-3,y,a,b,x+1,y,x,y+2);
  poly('yellow',x-2,y-2,a,b,x+1,y-3);
  line('light',a,b,x-2,y-3);dot('white',a,b)
 }
 foot(-9+step,30+bob-(run&&wag<0?2:0),'rust','sand');
 line('peach',-11+step,28, -10+step,27);
 shift(s,idle+s);
 // Blue steel helm, nose guard and long, delicate black beak.
 oval('brown',7,17,8,7);oval('copper',8,16,7,6);
 poly('apricot',5,15,13,14,16,18,12,20,9,20,4,19);
 poly('ink',12,17,15,17,23,22,23,24,20,24,11,21);
 line('slate',15,18,21,22);line('grey',14,18,17,20);
 eye(11,16);
 poly('iron',0,15,1,10,5,7,11,7,15,10,16,13,8,14,7,18,3,20);
 poly('ocean',1,13,3,10,6,8,10,8,14,10,14,12,7,13,6,17,3,17);
 line('sky',2,13,4,10,7,9,10,9);line('silver',4,10,7,8);
 line('gold',16,13,7,14,5,18);line('light',16,12,12,12,7,13);box('yellow',3,13,2,2);
 if(!blink){dot('white',11,15);dot('white',12,15)}
 poly('wine',6,8,4,4,1,2,-3,3,0,4,-3,5,2,6,4,8);
 poly('red',6,7,4,3,1,2,-2,3,2,4,3,6);line('coral',-2,3,2,2,4,4);
 // Kite shield with a gold central ridge.
 shift(-1+s,0);
 poly('ink',-6,18,0,15,6,18,5,24,0,29,-5,25);
 poly('gold',-5,18,0,16,5,18,4,24,0,28,-4,24);
 poly('deep',-4,19,0,17,4,19,3,24,0,26,-3,24);
 poly('blue',-4,19,0,17,0,26,-3,24);
 line('sky',-3,19,0,18,3,19);line('light',-5,18,0,16,4,18);star(0,22,'yellow')
}
function devil(){
 let s=attack,r=run?step:0;
 for(let d of [-1,1]){foot(-7-r*d,25-(d>0?1:0),'lead','silver');foot(7+r*d,25-(d<0?1:0),'iron','silk')}
 shift(0,-bob);
 poly('ink',-10,19,-15,19,-19,15+wag,-21,10+wag,-24,8+wag,-20,8+wag,-17,10+wag,-12,14,-7,13);
 line('slate',-22,8+wag,-18,10+wag,-14,14,-11,14);
 oval('ink',-3,15,12,8);oval('iron',-4,14,11,7);
 poly('lead',-14,14,-10,9,-5,7,1,8,-5,10,-6,12,-10,12,-13,17);
 line('slate',-12,10,-8,8,-4,8);
 poly('silk',-10,9,-8,8,-7,10,-8,13,-9,12,-11,16,-12,13);
 poly('white',-2,13,1,12,5,18,12,17,9,20,4,22,1,20);
 oval('lead',-8,19,4,3);line('slate',-11,19,-9,17,-8,17);
 shift(s,idle+s);
 for(let d of [-1,1]){
  let x=8+d*7;
  oval('ink',x,5,4,4);oval('brick',x,5,3,3);oval('coral',x,4,2,2);
  line('pinkear',x-2,3,x,2,x+1,2)
 }
 oval('ink',8,12,10,8);oval('iron',8,11,10,7);
 poly('lead',-1,10,2,6,6,5,5,2,10,5,13,3,12,6,17,9,12,8,9,10,4,8);
 line('slate',0,8,5,5,8,5);
 for(let d of [-1,1]){
  let x=10+d*5;
  box('wine',x-2,10,5,3);
  if(!blink){box('yellow',x-1,10,3,2);dot('ink',x,11);dot('white',x-1,10)}
  line('ink',x+2*d,8,x-2*d,10);
  line('coral',x+2*d,7,x-d,8)
 }
 oval('tar',11,16,7,3+s);oval('wine',11,17,5,1+s);
 line('red',9,17+s,13,17+s);line('coral',10,17+s,12,17+s);
 for(let x of [6,15])poly('white',x-1,15,x+1,15,x,17+s);
 oval('slate',11,14,4,2);oval('ink',11,13,3,1);box('grey',10,12,2,1);
 // Binding and claws.
 poly('wine',-1,10,-5,10,-9,7+wag,-8,11,-12,11+wag,-7,14,-2,14);
 line('red',-8,9+wag,-6,11,-2,11);line('coral',-10,11+wag,-6,12);
 oval('brick',0,14,2,3);dot('gold',0,13);
 if(s){for(let j=0;j<3;j++)line('coral',18+j*2,18-s,23+j,14-s,24+j,12-s)}
}
function cassowary(){
 let s=attack;
 for(let d of [1,-1]){
  let x=3*d+step*d+(d===1?s*4:0),y=34-(run&&wag*d>0?3:0)-(d===1?s*4:0);
  poly('ink',d*3-2,20,d*3+2,21,x+1,y-2,x+6,y-1,x+7,y,x-2,y);
  line(d===1?'slate':'grey',d*3,22,x-1,y-6,x,y-2,x+4,y-1);dot('silver',x+5,y-1);line('silk',x+5,y-1,x+7,y)
 }
 shift(0,-bob);
 poly('ink',0,13,-8,14,-13,18,-16,23,-12,21,-13,24,-7,23,-6,26,2,25,7,20,7,15);
 poly('iron',-12,18,-7,15,0,14,5,17,4,21,-2,24,-2,22,-7,24,-6,21,-11,23,-9,20,-13,21);
 line('slate',-13,19,-7,15,-2,14,2,15);line('lead',-10,19,-5,17,-2,17);line('lead',-6,20,-1,18,2,18);
 line('blue',-11,18,-8,16);dot('grey',-5,15);
 shift(s,idle+s);
 poly('deep',0,15,3,11,2,7,8,5,10,9,9,14,7,19,4,18);
 poly('ocean',1,14,4,11,3,7,9,7,8,15,7,18,4,17);
 poly('blue',4,16,5,10,4,7,8,6,9,11,7,15,6,17);
 line('sky',6,15,7,10,8,8);line('cyan',7,13,8,11);
 poly('red',1,15,2,10,1,8,0,12);line('coral',1,12,2,9);
 for(let i of [0,3]){
  let x=6+i;
  poly('wine',x,14,x+2,14,x+2+wag,20-i,x+wag,22-i,x-1,20-i);
  line('red',x,15,x+wag,20-i);dot('coral',x,16)
 }
 oval('blue',7,8,5,4);oval('sky',8,8,4,3);
 poly('ink',10,9,13,8,17,12,10,11);line('slate',12,9,15,11);
 poly('brown',3,6,1,2,3,1,8,2,11,5,11,7,8,6);
 poly('copper',3,5,2,2,4,1,8,3,10,5,6,4);line('sand',2,2,4,1,8,3);
 line('rust',5,3,5,5);line('ink',5,7,9,7,11,8);
 if(!blink){box('ink',8,7,3,3);dot('yellow',9,8)}
}
function moth(){
 let flap=[0,-1,-2,-1,0,1,2,1][f],h=attack;
 shift(0,-2-flap);
 for(let d of [-1,1]){
  let tip=7+flap*3-h,bottom=19+flap;
  poly('plum',d*2,16,d*12,14,d*14,bottom,d*10,bottom+3,d*10,bottom+6,d*5,bottom+3);
  poly('violet',d*3,16,d*12,15,d*12,bottom,d*9,bottom+4,d*6,bottom+1);
  line('pink',d*4,17,d*10,bottom,d*9,bottom+3);
  poly('night',d,15,d*8,tip+1,d*16,tip-2,d*19,tip,d*18,tip+6,d*15,tip+8,d*9,tip+9,d*4,18);
  poly('violet',d*2,15,d*8,tip+2,d*16,tip,d*17,tip+4,d*13,tip+7,d*8,tip+7,d*4,17);
  line('lilac',d*2,14,d*9,tip+1,d*16,tip-1,d*18,tip);line('pink',d*16,tip+5,d*10,tip+7,d*5,16);
  oval('plum',d*12,tip+3,3,3);oval('pink',d*12,tip+3,2,2);dot('spark',d*12,tip+3);
  dot('white',d*10,tip+2);line('night',d*2,11,d*5,7,d*5,4);box('pink',d*5,5,2,2)
 }
 oval('plum',0,15,4,7);oval('ether',0,13,5,5);oval('night',0,14,4,4);
 line('lilac',-3,9,0,11,3,9);line('pink',-2,19,0,20,2,19);
 for(let d of [-1,1]){box('pink',d*2-1,13,3,2);box('spark',d*2,13,1,2)}
 if(h)star(0,16,'white')
}
function snapper(){
 let s=attack;
 for(let d of [1,-1]){
  foot(-9+d*step,19-(d===1?2:0),'pine','mint');
  foot(6-d*step,19-(d===1?2:0),'pine','mint')
 }
 shift(0,-bob);
 poly('night',10,15,6,17,-8,17,-19,14,-25,8+wag,-25,4+wag,-21,9+wag,-17,10,-9,8,-5,6,3,6,10,8);
 poly('jade',6,8,7,14,-8,16,-18,13,-23,8+wag,-17,10,-10,9,-4,7);
 for(let i=0;i<6;i++){
  let x=-18+i*4,y=12-Math.min(i,3);
  poly('pine',x-2,y,x-3,y-5,x+3,y-1,x+2,y+1);
  line('mint',x-3,y-5,x+2,y-1);dot('lime',x-2,y-4);
  line('green',x,y+2,x+1,y+1)
 }
 shift(s,idle-s);
 oval('pine',8,10,8,6);oval('jade',8,9,7,6);
 poly('night',8,10,21,11,21,14+s*2,18,16+s*2,9,16+s,6,13);
 poly('wine',9,13,19,13,20,14+s*2,10,15+s);
 poly('green',7,12,11,17+s,19,17+s*2,22,14+s*2,18,15+s*2,11,15+s);
 poly('jade',8,12,12,8,19,8,20,6,22,7,23,11,20,13,12,12);
 poly('aqua',10,10,13,8,20,8,21,7,22,10,14,10);
 line('mint',13,8,19,8,21,7);dot('iron',20,9);
 for(let x of [11,15,20])poly('sun',x-1,12,x+1,12,x,14);
 for(let x of [13,18])poly('silk',x-1,15+s,x+1,15+s,x,13+s);
 oval('night',8,8,4,3);line('mint',4,5,9,6,13,8);
 box('yellow',7,8,4,2);box('white',9,8,1,2);line('pine',5,6,10,7)
}
function scorpion(){
 let s=attack;
 for(let d of [-1,1]){
  for(let i=0;i<3;i++){
   let x=d*(30-i*4+step*(i===1?-1:1)),b=36+i*4,t=b+8-(run&&(i===1?wag:-wag)*d>0?2:0);
   poly('night',d*7,b-3,x,b-6,x+d*4,t,x+d,b+2,d*8,b+4);
   line('violet',d*10,b-2,x,b-6,x+d*3,t-2);
   line('copper',d*10,b-2,x,b-3,x+d*2,b+3);dot('gold',x,b-5);line('apricot',x+d*2,b+2,x+d*4,t-1)
  }
 }
 shift(0,-bob);
 // Curved segmented tail with a forward pointing stinger.
 let k=wag+s;
 for(let p of [[-8,30],[-14,26],[-18,20],[-18+k,14],[-14+k,9],[-8+k,6],[-1+k,5],[6+k,6+s]]){
  let [x,y]=p;oval('night',x,y,5,5);oval('ether',x,y-1,4,4);
  poly('rust',x-4,y-1,x-3,y-4,x+1,y-4,x+4,y-2,x+2,y+1,x,y-1,x-3,y);
  line('apricot',x-4,y-1,x-2,y-4,x+2,y-4,x+4,y-2);line('light',x-2,y-4,x,y-4);
  line('violet',x-3,y+2,x,y+3,x+3,y+1)
 }
 shift(k,s);
 poly('wine',7,5,13,3,19,8,20,13,18,18+s,16,13,10,12,6,10);
 poly('red',8,6,13,4,17,7,19,11,18,16,16,11,12,10);
 line('gold',11,5,14,5,17,8,18,12);line('light',12,5,15,6);dot('pink',18,17+s);
 shift(-k,-s);
 // Overlapping carapace plates.
 oval('night',0,34,16,12);oval('ether',-1,31,14,10);
 for(let i=0;i<3;i++){
  let y=20+i*4,w=9+i*3;
  poly('brown',-w,y+6,-w+3,y,0,y-2,w-3,y,w,y+6,0,y+3);
  poly('rust',-w+1,y+4,-w+3,y,0,y-2,w-4,y,w-1,y+4,0,y+1);
  line('apricot',-w,y+4,-w+3,y,0,y-2,w-4,y,w,y+4);line('light',-w+4,y,-2,y-2)
 }
 poly('night',-14,33,-7,30,0,32,7,30,14,33,9,42,3,45,-3,45,-9,42);
 poly('plum',-13,33,0,36,13,33,10,39,0,43,-8,40);
 poly('violet',-9,30,-4,29,0,32,4,29,9,30,5,34,0,38,-5,34);
 line('lilac',-7,30,0,34,7,30);star(0,30,'pink');
 for(let d of [-1,1]){
  poly('ink',d*2,38,d*12,34,d*9,40,d*4,41);
  poly('red',d*3,38,d*11,35,d*8,39,d*4,40);line('light',d*4,38,d*9,36);
  box('gold',d*11,32,2,2);dot('light',d*11,32);
  poly('ink',d*8,40,d*7,45,d*3,49,d*3,45,d,42);
  line('coral',d*7,41,d*6,45,d*3,48);
  line('light',d*5,46,d*3,48);
  // Pincers close and lift during a strike.
  let x=d*(23-s*2),y=31+wag*d-3*s;
  poly('night',d*9,37,d*15,39,x,y+6,x+d*2,y+10,d*14,44,d*8,41);
  line('violet',d*12,39,d*15,41,x,y+7);
  shift(x,y);
  poly('brown',-6*d,4,-7*d,-4,-4*d,-9,-2*d,-10,0,-5,4*d,-6,7*d,-4,10*d,1,10*d,6,7*d,12,2*d,15,3*d,10,0,8,-4*d,12,-9*d,11,-12*d,5,-10*d,0,-7*d,5);
  poly('copper',-6*d,1,-6*d,-5,-3*d,-9,-d,-3,4*d,-5,8*d,-1,9*d,5,7*d,10,3*d,14,5*d,7,d,4,-4*d,5);
  poly('rust',-4*d,2,0,-1,5*d,-1,8*d,2,7*d,8,3*d,13,5*d,6,d,4,-3*d,5);
  poly('apricot',-5*d,1,-4*d,-5,-2*d,-2,2*d,-4,5*d,-2,0,-1,-2*d,2);
  line('light',-5*d,-4,-3*d,-9,-d,-3,4*d,-5,7*d,-2);
  line('gold',8*d,2,8*d,7,3*d,13);
  poly('red',-11*d,5,-10*d,3,-7*d,7,-4*d,6,-d,8,-6*d,11,-9*d,9);
  line('apricot',-10*d,2,-10*d,6,-7*d,8,-4*d,7);
  line('yellow',-4*d,-3,-3*d,-5);dot('white',3*d,-5);
  shift(-x,-y)
 }
}
function serpent(){
 let s=attack,k=wag+step;
 // Curled tail tip and three overlapping coils.
 poly('pine',-16,45,-23,43,-28,38,-30,31,-28,24+k,-26,31,-21,36,-12,37);
 line('mint',-28,24+k,-27,32,-23,36,-15,38);
 for(let i=0;i<3;i++){
  let x=(i===1?4:-3)+k*(2-i),y=36+i*5,r=18+i*2;
  oval('ink',x,y,r+1,6);oval('pine',x,y,r,5);oval('jade',x,y-1,r-1,4);
  line('aqua',x-r+2,y-1,x-r+6,y-4,x+r-7,y-4,x+r-2,y-1);
  line('cyan',x-r+6,y-4,x-4,y-4);
  for(let j=-2;j<=2;j++){
   let u=x+j*7,v=y+Math.abs(j);
   poly('deep',u-3,v-3,u,v-1,u+3,v-3,u,v+1);dot('aqua',u,v)
  }
 }
 shift(k, idle-s);
 for(let d of [-1,1]){
  // Spectacle hood flaring as it strikes.
  let w=20+s;
  poly('deep',d*3,8,d*13,6,d*w,12,d*(w+2),20,d*w,27,d*14,34,d*6,38,0,24);
  poly('ocean',d*6,9,d*13,7,d*(w-1),12,d*(w+1),20,d*(w-1),26,d*8,35,0,24);
  line('aqua',d*8,8,d*13,6,d*w,12,d*(w+2),20,d*w,27,d*14,34,d*7,37);
  line('cyan',d*13,7,d*(w-1),13,d*(w+1),19);
  poly('deep',d*10,11,d*15,11,d*(w-2),16,d*17,25,d*12,29,d*8,24);
  line('sky',d*12,11,d*16,14,d*(w-2),19,d*15,26,d*11,29);
  poly('aqua',d*11,16,d*15,14,d*17,19,d*14,24,d*11,21);
  poly('pine',d*12,16,d*15,16,d*16,19,d*14,23,d*12,20);line('mint',d*14,17,d*14,20);
  line('aqua',d*11,29,d*14,32);line('mint',d*16,28,d*17,29)
 }
 poly('pine',-8,20,9,20,7,34,11,39,16,41,13,44,1,45,-7,42,-9,38,-7,31);
 poly('green',-7,22,8,22,5,34,8,39,14,42,6,44,-2,42,-7,38,-6,31);
 poly('sky',-4,23,6,23,3,34,5,40,10,43,2,42,-4,38,-5,32);
 for(let j=0;j<5;j++){
  let y=25+j*3,x=j===4?2:0;
  line('deep',x-4,y,x,y+2,x+4,y);line('cyan',x-3,y,x,y+1,x+3,y)
 }
 shift(s*2,s*2);
 poly('night',-11,10,-7,6,0,5,7,6,11,10,12,16,8,23,4,26,-5,26,-10,21,-12,15);
 poly('green',-11,12,-7,7,0,5,7,7,11,12,9,17,6,20,-6,20,-10,16);
 poly('aqua',-8,10,-7,7,0,5,7,7,10,11,5,10,0,15,-4,10);
 line('mint',-9,9,-6,6,0,5,7,7);line('white',-5,6,-1,5);
 for(let d of [-1,1]){
  poly('ink',d*2,16,d*4,13,d*11,10,d*10,16,d*6,18,d*3,17);
  poly('pink',d*4,16,d*5,14,d*10,12,d*8,16,d*6,17);
  line('spark',d*6,15,d*8,14);
  line('deep',d*8,9,d*12,5,d*11,9,d*9,11)
 }
 poly('deep',-6,18,0,13,6,18,7,20,2,22,-3,22,-7,20);
 poly('green',-5,18,0,14,5,18,3,20,-4,20);line('mint',-2,17,0,15,2,17);
 dot('ink',-3,18);dot('ink',3,18);
 poly('wine',-6,21,6,21,4,25+s,-3,25+s);
 line('pink',-3,24+s,3,24+s);
 for(let d of [-1,1])poly('white',d*4,20,d*7,20,d*5,25+s);
 line('red',0,23,1,27+s*2,-1,30+s*2);line('coral',1,26+s*2,4,29+s*2);
 // Ancient three-point crown.
 poly('rust',-6,7,-7,2,-3,4,0,0,3,4,7,2,6,7,0,10);
 poly('gold',-6,6,-7,2,-3,5,0,0,3,5,7,2,5,6,0,9);
 line('light',-5,6,0,8,5,6);line('light',-2,4,0,0,2,4);star(0,6,'pink')
}
const models={
 koala:[32,64,()=>koala(false)],shade:[32,52,()=>koala(true)],quokka:[30,52,quokka],
 devil:[27,64,devil],echidna:[32,64,echidna],cassowary:[36,54,cassowary],
 snapper:[21,64,snapper],moth:[28,48,moth],scorpion:[54,80,scorpion],serpent:[54,80,serpent]
};
const atlas=Object.create(null);
function bake(sheet,model,frame,running,stage,x,y){
 W=sheet.width;H=sheet.height;ox=W/2;oy=H-8-model[0];pixels=new Array(W*H);
 f=frame;run=running;attack=stage;blink=!run&&f===7;idle=!run&&f>1&&f<=4?-1:0;
 step=run?[-2,-1,0,1,2,1,0,-1][f]:0;bob=run?[0,1,2,1,0,1,2,1][f]:0;wag=[0,1,1,0,-1,-1,0,0][f];
 model[2]();
 let data=sheet.ctx.createImageData(W,H),left=W,right=0,top=H,bottom=0;
 for(let i=0;i<W*H;i++){
  let color=pixels[i]||((pixels[i-1]||pixels[i+1]||pixels[i+W]||pixels[i-W])&&rgba.ink);
  if(!color)continue;
  data.data.set(color,i*4);const a=i%W,b=(i/W)|0;
  left=Math.min(left,a);right=Math.max(right,a);top=Math.min(top,b);bottom=Math.max(bottom,b)
 }
 sheet.ctx.putImageData(data,x,y);pixels=null;
 return {left,top,w:right-left+1,h:bottom-top+1}
}
window.beasts=function(ctx,kind,x,y,size,time=0,moving=false,facing=1,action=0){
 let model=models[kind];
 if(!Array.isArray(model)||!(size>0)||!Number.isFinite(time))return;
 if(!atlas[kind]){
  let canvas=document.createElement('canvas'),width=model[1],height=model[0]+21;
  canvas.width=width*8;canvas.height=height*6;
  atlas[kind]={canvas,width,height,ctx:canvas.getContext('2d'),frames:[]}
 }
 const sheet=atlas[kind],s=Math.min(2,Math.max(0,Math.round(action*2)||0));
 const running=!!moving||kind==='moth',t=Math.abs(time),speed=(kind==='serpent'||kind==='scorpion')?8:13;
 const frame=running?Math.floor(t*speed)%8:((t*3)%10>=9.65?7:Math.floor(t*3)%7);
 const row=s*2+(running?1:0),index=frame+row*8,X=frame*sheet.width,Y=row*sheet.height;
 const b=sheet.frames[index]||(sheet.frames[index]=bake(sheet,model,frame,running,s,X,Y));
 let z=size/model[0];ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.translate(Math.round(x),Math.round(y));if(facing<0)ctx.scale(-1,1);
 ctx.drawImage(sheet.canvas,X+b.left,Y+b.top,b.w,b.h,(b.left-sheet.width/2)*z,(b.top-sheet.height+8)*z,b.w*z,b.h*z);ctx.restore()
}
})();
