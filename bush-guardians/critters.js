/* Ronin Lab • native-resolution sprite sheets, painted on first use.
   Each character owns an 8 x 8 sheet. Rows encode idle/run and action strength. */
(function () {
  'use strict';
  const W=80,H=64,base=55,side=40;
  const palettes = {
    ink:'21182d', coffee:'392438', umber:'5c3242', rust:'963f35', cinnamon:'c45a33',
    redgum:'ea7937', mango:'ffad4d', apricot:'ffcb78', butter:'fff1b0', white:'fffff0',
    bark:'6b4040', brown:'8e5140', tan:'b8734b', fawn:'da955e', milk:'ffd491',
    red:'c62641', wine:'8a2344', rose:'f34d42', tomato:'ff8564',
    pine:'0b4556', jade:'097777', sea:'00b1a1', mint:'55e7bc', aqua:'b9ffcf',
    ash:'594964', slate:'786981', lilac:'a799ae', mist:'d9ccce', pearl:'fff3d7',
    marigold:'ed8521', yellow:'ffcd23', light:'ffff6d', cloud:'abc8d1', ice:'def3ee',
    void:'191337', deep:'27174c', storm:'3a2361', night:'56317c', violet:'8650ac',
    orchid:'bb69d9', neon:'fb47bf', blush:'ff9ce1', flash:'ffebf0', vein:'a31670'
  };
  const colors={};
  Object.keys(palettes).forEach(k=>{
    const n=parseInt(palettes[k],16);
    colors[k]=[n>>16,(n>>8)&255,n&255,255];
  });
  const sheets=Object.create(null);
  let pixels, ox, oy;

  // Raster primitives use integer centres and inclusive endpoints, with no subpixel seams.
  function dot(c,x,y) {
    const i=(y+oy)*W+x+ox;
    pixels[i]=colors[c];
  }
  function box(c,x,y,w,h) {
    for(let j=0;j<h;j++) {
      const i=(y+j+oy)*W+x+ox;
      pixels.fill(colors[c],i,i+w);
    }
  }
  function oval(c,x,y,rx,ry) {
    for(let j=-ry;j<=ry;j++) {
      const dx=Math.floor((rx+.37)*Math.sqrt(1-(j/(ry+.33))**2));
      box(c,x-dx,y+j,2*dx+1,1);
    }
  }
  function line(c,...a) {
    let x=a[0], y=a[1];
    dot(c,x,y);
    for(let j=2;j<a.length;j+=2) {
      const ex=a[j],ey=a[j+1],dx=Math.abs(ex-x),dy=-Math.abs(ey-y);
      let e=dx+dy;
      while(x!==ex||y!==ey) {
        const e2=2*e;
        if(e2>=dy){e+=dy;x+=Math.sign(ex-x);}
        if(e2<=dx){e+=dx;y+=Math.sign(ey-y);}
        dot(c,x,y);
      }
    }
  }
  function poly(c,...a) {
    let top=100,bottom=-100;
    for(let j=1;j<a.length;j+=2){top=Math.min(top,a[j]);bottom=Math.max(bottom,a[j]);}
    for(let y=top;y<bottom;y++) {
      const cut=[];
      for(let i=0,j=a.length-2;i<a.length;j=i,i+=2) {
        const a0=a[i+1],a1=a[j+1];
        if((a0>y)!==(a1>y))cut.push(Math.round(a[i]+(y-a0)*(a[j]-a[i])/(a1-a0)));
      }
      cut.sort((a,b)=>a-b);
      for(let i=0;i<cut.length;i+=2)box(c,cut[i],y,cut[i+1]-cut[i]+1,1);
    }
    line(c,...a,a[0],a[1]);
  }
  function shift(x,y){ox+=x;oy+=y;}
  function eye(x,y,closed) {
    if(closed){line('ink',x-1,y+1,x+1,y);return;}
    box('coffee',x-1,y-1,3,3);box('ink',x,y-1,2,3);
    box('ink',x,y+2,1,1);dot('white',x,y-1);
  }

  function roo(f,run,s,blink) {
    const hop=run?[0,1,3,4,4,3,1,0][f]:0;
    const breathe=!run&&f>=2&&f<=4?1:0;
    const lean=run?2:0;
    const stride=run?[-2,0,2,3,3,2,1,0][f]:0;
    const lift=hop+s;
    const flutter=(run?2:1)*[0,-1,-1,0,1,1,0,0][f];

    shift(0,-lift);
    // Tapered balancing tail
    const ty=30+flutter+Math.floor(lift/2);
    poly('rust',17,23,11,26,6,ty-1,1,ty,4,ty+2,10,31,17,30);
    poly('redgum',16,24,8,ty,2,ty,6,ty+1,13,29,18,28);
    line('mango',1,ty,6,ty-1,9,ty-2);
    // Distant foot
    shift(-stride,-s);
    poly('umber',20,27,25,27,24,31,29,32,30,34,21,34,20,32);
    line('cinnamon',24,31,28,32);
    shift(stride,s);
    // Body and bib
    poly('rust',14,30,13,25,17,21,20+lean,16,25+lean,16,26,25,24,29,20,31);
    poly('redgum',14,26,20+lean,16,24+lean,17,23,27,20,30);
    poly('apricot',19,28,23+lean,19,26+lean,20,26,26,24,29,21,30);
    poly('butter',23+lean,20,25+lean,20,25,25,23,27,22,26);
    // Far arm
    poly('umber',25+lean,20,29+lean,22,30+lean,24,28+lean,25,25+lean,23);
    line('cinnamon',26+lean,20,29+lean,22);
    // Long folded foot or a sweeping kick
    const k=s*3+stride;
    poly('coffee',15,29,20,28,20+k,31-s,24+k,32-s,25+k,34-s,16+k,34-s,15,31);
    poly('cinnamon',15,29,18,29,19+k,31-s,22+k,32-s,17+k,33-s,15,31);
    line('redgum',17+k,32-s,22+k,32-s);
    dot('mango',23+k,32-s);
    oval('rust',17,27,5,5);oval('cinnamon',17,26,5,4);
    oval('redgum',17,26,4,3);line('mango',13,26,15,23,18,23);
    line('umber',21,27,21,29,19,31);
    shift(lean,-breathe);
    // Scarf, including split silk tails
    poly('pine',21,17,17,17,12,18+flutter,8,16+flutter,10,19+flutter,8,20+flutter,14,21+flutter,19,19);
    poly('sea',20,17,14,18+flutter,9,17+flutter,12,19+flutter,16,19+flutter);
    line('mint',9,16+flutter,12,17+flutter,15,17+flutter);
    poly('jade',20,17,16,19,14,23+flutter,17,21+flutter,19,22);
    poly('pine',18,16,25,16,27,19,24,22,18,20,17,18);
    poly('sea',18,17,26,18,25,20,23,20,18,19);
    line('mint',18,18,23,19,26,18);
    // Upright ears
    const sweep=(run?3:0)+s;
    poly('coffee',23,9,23,6,25-sweep,1,27-sweep,1,28-sweep,4,26,10);
    poly('cinnamon',24,8,25-sweep,2,27-sweep,2,26,8);
    line('mango',24,7,25-sweep,2);
    poly('coffee',18,11,15-sweep,6,14-sweep,1,17-sweep,1,20,4,22,10);
    poly('redgum',18,9,15-sweep,5,15-sweep,2,18-sweep,3,21,7);
    poly('rust',19,9,16-sweep,4,18-sweep,5,20,8);
    line('apricot',15-sweep,1,17-sweep,1,19-sweep,3);
    // Face
    poly('umber',17,10,21,7,26,7,29,10,29,12,33,13,31,16,27,18,21,18,17,16,16,13,17,13);
    poly('cinnamon',17,10,21,7,26,7,29,10,29,13,31,14,28,17,21,17,17,15,18,13);
    poly('redgum',18,10,22,7,26,7,28,9,29,13,25,15,20,14);
    line('mango',18,10,21,8,25,8);line('apricot',20,8,24,7);
    poly('apricot',19,15,23,15,26,13,31,13,31,15,28,17,23,17);
    poly('butter',23,16,28,13,31,14,29,16);
    box('coffee',30,12,3,2);box('ink',31,13,2,2);dot('fawn',31,12);
    line('brown',27,16,29,16,30,15);
    eye(25,11,blink);line('butter',23,9,25,9);
    line('mango',20,12,21,12);dot('rust',22,14);dot('rust',20,14);
    // Forearm
    shift(-Math.floor(lean/2),breathe);
    const reach=s+Math.max(0,-stride);
    poly('umber',19,21,22,22,22+reach,23,25+reach,23,25+reach,25,23+reach,26,20,25,19,24);
    poly('redgum',19,21,21,21,22+reach,23,24+reach,23,22+reach,25,19,24);
    line('mango',19,21,21,21,22+reach,23);
    box('coffee',24+reach,24,2,2);dot('coffee',23+reach,25);
  }

  function wombat(f,run,s,blink) {
    const bob=run?[0,1,1,0,0,1,1,0][f]:0;
    const stride=run?[-2,-1,0,2,2,1,0,-2][f]:0;
    const wiggle=[0,1,1,0,-1,-1,0,0][f];
    const lift=run?Math.max(0,wiggle)*2:0;
    function paw(x,y,far){
      oval('coffee',x,y-2,3,2);box('coffee',x-3,y-3,7,4);
      box(far?'umber':'brown',x-3,y-4,6,3);
      if(!far){box('tan',x-3,y-3,2,2);dot('milk',x+1,y);dot('milk',x+3,y);}
    }
    paw(12-stride,24-lift,true);paw(25+stride,24-lift,true);
    shift(0,-bob);
    oval('coffee',14,15,13,8);
    oval('umber',14,14,13,8);oval('brown',13,13,12,7);
    poly('tan',2,14,4,10,8,7,16,6,21,8,14,10,9,10,10,11,7,11,5,14);
    line('fawn',4,10,7,8,12,7,16,7);
    line('milk',6,9,9,8,11,8);
    line('tan',3,15,6,13);dot('fawn',8,13);
    paw(7+stride,24+bob-(run?2-lift:0),false);
    paw(19-stride,24+bob-(run?2-lift:0),false);
    oval('brown',6,18,4,3);line('tan',3,16,5,15,7,15);
    line('umber',11,18,10,21);
    shift(s,Math.min(2,s)+(!run&&f>1&&f<5?-1:0));
    // Neckerchief
    poly('wine',16,15,24,17,28,19,24,23,18,22,13,18,12,15);
    poly('red',13,16,27,18,24,22,18,21,14,18);
    line('rose',14,17,18,20,24,21);
    poly('wine',16,16,12,15,7,17+wiggle,11,18+wiggle,9,21+wiggle,14,20,16,18);
    poly('rose',15,16,11,16,8,17+wiggle,13,18,11,20+wiggle,15,18);
    box('red',14,16,3,3);box('tomato',14,16,2,1);
    // Fuzzy ears
    oval('coffee',27,4,3,3);oval('tan',27,4,2,2);oval('umber',27,5,1,2);
    oval('coffee',14,5,4,4);oval('fawn',14,5,3,3);oval('umber',14,6,2,3);
    box('milk',12,2,3,1);
    // Broad face
    oval('coffee',22,12,11,8);oval('brown',22,11,11,8);
    poly('tan',12,11,15,6,18,4,23,3,28,5,32,9,28,8,25,10,23,9,21,10,18,8,15,9);
    line('fawn',15,7,18,5,23,4,26,5);line('milk',18,4,22,3);
    dot('fawn',22,6);line('fawn',20,7,21,8);
    oval('umber',18,12,3,3);oval('umber',30,11,2,3);
    oval('bark',18,12,3,2);oval('bark',30,12,2,2);
    line('fawn',16,9,18,9);line('fawn',29,8,30,8);
    oval('tan',18,12,2,2);oval('tan',30,11,2,2);
    eye(18,12,blink);eye(30,11,blink);
    if(!blink){dot('white',19,11);dot('white',31,10);}
    line('tan',13,14,16,15);box('fawn',15,14,2,1);
    oval('tan',25,15,6,4);oval('fawn',25,15,5,3);
    oval('milk',25,16,4,2);
    line('umber',22,16,23,17,25,16,27,17,28,16);
    poly('coffee',21,12,23,10,27,10,29,12,28,14,25,16,22,14);
    poly('ink',22,13,24,11,27,11,28,13,25,15);
    box('slate',23,11,3,1);dot('cloud',23,11);
    dot('brown',20,15);dot('brown',21,17);dot('brown',30,15);
  }

  function platypus(f,run,s,blink) {
    const bob=run?[0,1,2,1,0,1,2,1][f]:0;
    const stride=run?[-2,-1,0,2,2,1,0,-2][f]:0;
    const wiggle=[-1,-1,0,1,1,1,0,-1][f];
    function foot(x,y) {
      poly('rust',x-3,y-3,x,y-4,x+5,y-1,x+5,y,x-3,y);
      poly('marigold',x-3,y-3,x,y-3,x+4,y-1,x-2,y-1);
      dot('mango',x+1,y-1);dot('ink',x+3,y);dot('ink',x,y);
    }
    foot(24-stride,23-Math.max(0,stride));foot(15+stride,23+Math.min(0,stride));
    shift(0,-bob);
    // Broad flattened tail
    const u=wiggle*(run?2:1)-s;
    poly('coffee',16,15,10,15+u,6,12+u,2,13+u,1,16+u,3,20+u,8,22+u,14,21,18,20);
    poly('bark',15,16,9,16+u,5,13+u,2,14+u,3,18+u,8,20+u,15,20);
    line('tan',2,15+u,3,13+u,6,13+u,10,16+u);
    line('umber',4,18+u,6,16+u);line('umber',7,19+u,9,17+u);
    oval('coffee',19,16,10,6);oval('bark',19,15,10,6);
    oval('umber',21,17,8,5);oval('brown',18,14,8,4);
    line('tan',10,15,13,12,17,11);line('fawn',11,14,13,13);
    oval('tan',24,18,5,3);oval('milk',25,18,4,2);
    foot(11-stride,24+bob-Math.max(0,stride));
    foot(20+stride,24+bob+Math.min(0,stride));
    oval('bark',13,19,4,2);line('tan',10,19,12,17,14,17);
    shift(s,s+(!run&&f>=2&&f<=4?-1:0));
    // Head and tied bandana
    oval('coffee',24,10,9,8);oval('umber',24,9,9,8);
    oval('bark',24,8,8,7);oval('brown',23,5,7,4);
    line('fawn',18,4,21,2,25,2);
    poly('pine',17,8,11,6+wiggle,9,4+wiggle,8,7+wiggle,11,10+wiggle,17,11);
    poly('sea',17,9,12,7+wiggle,9,6+wiggle,11,9+wiggle);
    line('mint',10,6+wiggle,13,7+wiggle);
    poly('jade',17,9,12,10,10,12+wiggle,14,12+wiggle,17,11);
    poly('pine',14,7,20,5,31,4,33,7,31,8,22,8,15,11);
    poly('sea',14,7,21,5,31,4,32,6,22,7,15,10);
    line('mint',15,7,21,5,30,4);box('aqua',25,5,3,1);
    box('jade',14,8,4,3);box('mint',14,8,3,1);dot('sea',15,10);
    oval('tan',24,11,3,3);oval('milk',24,11,2,2);
    eye(25,11,blink);line('brown',18,12,21,14);
    dot('fawn',21,13);dot('fawn',22,14);
    // Oversized flexible bill
    poly('coffee',26,14,30,10,32,10,34,12,39,13,40,15,38,17,32,18,28,17);
    poly('rust',27,14,31,11,35,13,39,14,38,16,32,17,28,16);
    poly('marigold',27,14,31,11,33,12,38,13,39,15,33,15,30,14,29,15);
    poly('mango',28,13,31,11,34,13,38,13,38,14,34,14);
    line('milk',29,12,31,11,32,11);dot('brown',33,13);dot('apricot',36,13);
    line('mango',32,17,36,16);
    // Forepaw
    poly('coffee',18,16,21,17,22,19,23,20,22,21,18,21,16,18);
    poly('brown',17,16,20,16,21,18,18,19);
    poly('marigold',18,19,21,18,23,20,19,20);dot('mango',21,19);
  }

  function cockatoo(f,run,s,blink) {
    const flying=run||s>0;
    const flap=[-1,-2,-1,0,1,2,1,0][f];
    const spread=flying?flap:0;
    const lift=flying?4+flap+(s>0?2:0):0;
    shift(0,-lift);
    if(flying) {
      // Far wing
      const tip=13+spread*6;
      poly('slate',20,19,29,15,37,tip,37,tip+4,34,tip+9,31,tip+10,31,tip+12,24,tip+13,19,23);
      poly('cloud',21,20,29,16,36,tip+2,34,tip+7,27,tip+11,22,22);
      line('white',27,17,34,tip+5,36,tip+1);
    }
    // Fan tail
    poly('slate',14,21,9,25,2,28,3,29,8,29,8,30,15,29,19,26);
    poly('ice',14,21,11,25,4,28,12,27,17,25);
    line('yellow',9,29,15,27);
    // Toes
    for(const x of [17,23]){
      const y=flying?27:30;
      box('ink',x-1,25,3,y-24);box('ink',x-2,y-1,6,2);
      box('slate',x-1,y-1,4,1);dot('cloud',x+1,y-1);
    }
    oval('slate',19,21,8,7);oval('cloud',19,20,8,7);
    oval('ice',21,20,6,6);oval('white',22,19,5,5);
    shift(0,(!flying&&f>=2&&f<=4?-1:0));
    // Golden crest
    const crest=(flying?2:0)-Math.min(s,1);
    poly('marigold',14,12,14,9,11,8,6,4+crest,10,4+crest,15,5+crest,11,1+crest,16,1+crest,22,5,24,8);
    poly('yellow',15,10,9,5+crest,15,6+crest,20,8,15,4+crest,12,1+crest,17,2+crest,21,5,22,9);
    line('light',8,5+crest,13,6+crest,16,7+crest);
    line('light',13,1+crest,17,2+crest,21,5);
    // Face and hooked bill
    oval('cloud',21,13,8,7);oval('ice',21,12,8,6);oval('white',22,12,7,6);
    poly('ice',16,12,12,15,14,15,12,17,17,17);
    poly('yellow',16,13,20,15,19,17,15,16);line('light',16,14,18,15);
    poly('ink',27,11,30,11,33,14,33,17,31,19,31,16,28,15,27,17,25,15);
    poly('ash',28,11,30,12,32,14,31,15,28,14);
    line('slate',28,12,30,12,31,13);dot('mist',29,12);dot('slate',27,15);
    oval('cloud',23,11,3,3);oval('ice',23,11,2,2);eye(23,11,blink);
    // Near wing, articulated at shoulder
    if(flying){
      const ty=14+spread*6;
      poly('slate',19,18,16,15,10,15,1,ty,-3,ty-1,-2,ty+2,1,ty+5,-1,ty+5,3,ty+9,6,ty+10,5,ty+11,11,ty+12,17,24,20,21);
      poly('cloud',18,18,13,15,7,15,-2,ty,3,ty+6,1,ty+6,6,ty+9,10,ty+9,8,ty+11,13,ty+10,18,22);
      poly('white',18,18,12,15,7,15,-1,ty+1,4,ty+5,10,17,5,ty+7,11,18,9,ty+8,15,21,18,20);
      line('yellow',6,ty+9,10,ty+9,13,ty+7);line('ice',3,ty+4,10,17);
    } else {
      poly('slate',18,17,12,17,8,23,5,25,7,26,13,26,18,23,20,20);
      poly('cloud',18,17,12,18,7,25,14,24,18,22);
      poly('white',16,17,12,18,9,23,14,21,12,23,17,21,18,19);
      line('ice',9,24,13,22);
    }
  }

  function wisp(f,run,s,blink) {
    const sway=[-1,-2,-1,0,1,2,1,0][f];
    shift(0,sway-1);
    poly('storm',6,19,3,14,4,8,6,11,9,6,9,2,13,5,15,10,19,7,19,13,17,19);
    poly('violet',6,16,5,11,8,12,10,8,10,4,13,7,14,11,18,9,17,14);
    line('orchid',9,8,10,5,10,3);dot('blush',10,3);
    poly('night',6,17,3,20,6,20,4,23-sway,10,21,10,23-sway,16,19);
    oval('night',11,15,8,6);oval('deep',11,15,7,6);
    oval('void',12,15,6,4);line('violet',4,13,6,11,8,11);
    line('orchid',17,11,19,13);line('violet',16,19,14,20);
    for(const x of [10,16]){
      oval('vein',x,15,2,2);box('neon',x-1,14,3,3);
      box('flash',x,14,1,3);
    }
    dot('neon',2,9-sway);dot('orchid',16,4+sway);
    if(s)line('blush',6,13,11,15);
  }

  function thorn(f,run,s,blink) {
    const bob=[0,1,2,1,0,1,2,1][f],r=[-2,-1,0,1,2,1,0,-1][f];
    // Stomping, rooted feet
    for(const x of [8,22]){
      const d=x===8?r:-r;
      poly('void',x-3,18,x+3,18,x+3+d,23,x+5+d,25,x-4+d,25);
      poly('night',x-2,19,x,19,x-1+d,23,x-3+d,24);
      line('violet',x-1+d,25,x+1+d,23);dot('orchid',x+3+d,25);
    }
    shift(0,-bob);
    oval('void',15,16,12,8);
    // Back spines
    for(const a of [[8,18,1,12],[9,14,4,6],[13,11,10,2],[17,10,19,1],[21,12,27,4],[24,16,31,11]]){
      const [x,y,u,v]=a;
      poly('storm',x-4,y+2,u,v,x+3,y);
      poly('night',x-3,y,u,v,x,y);line('orchid',x-3,y,u,v);dot('neon',u,v);
    }
    poly('deep',5,16,9,11,17,8,23,10,27,15,24,21,17,24,10,21);
    poly('night',7,14,12,10,18,8,24,10,27,15,23,12,19,14,16,12,12,14,9,14);
    line('violet',9,13,14,10,18,9,23,10);
    poly('void',10,15,17,16,19,17,26,14,25,18,20,22,15,20);
    poly('neon',12,15,18,17,17,19,14,18);poly('neon',21,17,26,14,24,18,22,19);
    line('flash',14,17,17,18);line('flash',22,18,24,16);
    line('violet',16,20,20,22,23,20);
    // Vine fists
    for(const x of [6,27]){
      const y=x===6?18+r+s:18-r+s;
      oval('void',x,y,5,5);oval('night',x-1,y-1,4,4);
      poly('deep',x-4,y-2,x+1,y+1,x+3,y-2,x+3,y+1,x,y+3,x-3,y+1);
      line('violet',x-4,y,x-3,y-3,x,y-4,x+2,y-3);
      line('orchid',x-3,y-2,x-5,y-5);dot('neon',x-5,y-5);
      line('storm',x,y+2,x+2,y);dot('neon',x-2,y+2);
    }
  }

  function bat(f,run,s,blink) {
    const flap=[-1,-2,-1,0,1,2,1,0][f];
    shift(0,-2-flap);
    function wing(d) {
      const a=15+d*5,b=15+d*12,c=15+d*15,tip=10+flap*3;
      poly('void',a,12,b,tip,c,tip-2,c-d,tip+8,b,tip+6,b-d*2,tip+10,b-d*4,tip+9,a,18);
      poly('night',a,13,b,tip+1,c-d,tip,c-d*2,tip+6,b,tip+4,b-d*2,tip+8,a,16);
      line('violet',a,12,b,tip,c,tip-2);
      line('storm',b,tip+1,b-d*2,tip+7);
      dot('orchid',c,tip-2);dot('neon',b,tip+1);
    }
    wing(1);wing(-1);
    poly('storm',11,12,9,4,14,8,18,8,22,4,21,13,19,18,15,21,11,16);
    poly('neon',11,9,10,6,13,9);poly('neon',19,9,21,6,20,10);
    oval('night',15,13,6,5);oval('deep',16,14,6,5);
    line('violet',10,12,13,9,17,9);
    for(const x of [14,19]){box('neon',x-1,12,3,3);dot('flash',x,13);}
    dot('white',15,16);dot('white',18,16);
  }

  function stag(f,run,s,blink) {
    const bob=(run?[0,1,2,1,0,1,2,1][f]:[0,0,1,1,1,0,0,0][f]);
    const r=run?[-3,-2,0,2,3,2,0,-2][f]:0;
    function hoof(x,t,front) {
      const v=front?'night':'storm', k=front?'orchid':'violet';
      poly('void',x-3,32,x+4,32,x+t,39,x+t+1,44,x+t+3,46,x+t-3,46,x+t-3,42,x-4,37);
      poly(v,x-3,34,x,33,x-1+t,39,x+t-2,42);
      line(k,x-3,35,x+t-2,39,x+t-2,42);box(v,x+t-2,44,4,1);
      line(k,x+t,46,x+t+3,46);
    }
    hoof(15,-r,false);hoof(31,r,false);hoof(9,r,true);hoof(25,-r,true);
    shift(0,-bob);
    // Wind-torn mane and haunch
    poly('storm',9,31,3,27,1,19,6,23,5,19,12,24,18,21,15,17,23,23,29,24,30,33,19,37,7,35);
    poly('violet',3,24,1,19,6,25,10,26,6,26);
    poly('night',6,27,5,20,8,24,13,24,18,22,15,18,22,22,21,29);
    oval('deep',17,30,13,7);oval('storm',13,29,9,6);
    line('violet',6,27,11,24,16,24);line('orchid',9,25,11,24);
    poly('deep',5,30,10,28,16,28,11,30,14,32,9,31,6,35);
    line('violet',6,33,9,30,11,30);
    poly('void',16,25,24,22,33,24,35,34,32,32,30,39,27,37,25,41,22,36,19,37,19,34,15,35,16,32,13,30);
    poly('night',17,26,24,25,32,25,31,32,28,29,25,35,23,32,20,34,21,30,18,31);
    poly('violet',20,28,26,32,30,28,26,36);
    poly('neon',23,31,26,33,29,31,26,38);line('flash',26,34,26,36);
    line('orchid',14,30,17,32,18,32);line('violet',31,34,33,29);
    shift(1+s,s);
    // Branching neon antlers
    function rack(d) {
      const x=n=>25+n*d;
      poly('night',x(4),18,x(7),11,x(6),4,x(9),7,x(10),10,x(15),8,x(15),1,x(18),4,x(18),7,x(22),5,x(24),1,x(23),7,x(17),12,x(11),14,x(7),19);
      poly('neon',x(4),17,x(8),11,x(6),4,x(9),8,x(9),11,x(16),9,x(15),2,x(17),6,x(17),9,x(22),6,x(24),2,x(22),7,x(16),11,x(10),13);
      line('flash',x(5),16,x(9),12,x(16),10,x(21),7);
      line('blush',x(17),9,x(15),2);line('blush',x(9),11,x(6),4);
      line('neon',x(12),10,x(10),6,x(10),3);
      dot('flash',x(15),1);dot('flash',x(24),1);dot('blush',x(20),3);
      // Ears
      poly('deep',x(4),17,x(12),14,x(16),14,x(12),19,x(6),21);
      poly('violet',x(6),17,x(14),15,x(9),19,x(6),19);
      line('neon',x(6),18,x(11),16);
    }
    rack(-1);rack(1);
    // Bone mask with sunken eye sockets
    poly('storm',17,16,21,13,25,14,29,13,33,16,34,22,31,24,28,30,23,30,20,24,16,22);
    poly('violet',17,17,22,13,25,15,29,13,33,16,30,17,27,23,25,27,21,18);
    poly('lilac',19,16,21,14,25,16,29,14,32,16,27,20,25,24,23,19);
    line('mist',20,15,22,15,24,17);line('orchid',30,15,27,17);
    poly('void',16,18,22,19,24,23,21,24,17,22);poly('void',28,20,34,18,33,22,29,24,27,23);
    poly('neon',17,19,22,20,23,22,20,22);poly('neon',28,21,33,19,31,22,28,22);
    line('flash',19,20,22,21);line('flash',29,21,31,20);
    poly('night',20,23,24,25,27,25,31,23,28,29,24,29);
    poly('storm',24,22,26,21,28,25,27,28,23,27);
    poly('void',23,27,28,27,28,29,26,30,24,29);
    line('orchid',24,27,27,27);line('neon',25,15,25,19);dot('flash',25,17);
  }

  const models={
    roo:[20,36,roo],wombat:[17,26,wombat],platypus:[20,26,platypus],cockatoo:[19,32,cockatoo],
    wisp:[11,26,wisp],thorn:[16,27,thorn],bat:[15,24,bat],stag:[23,48,stag]
  };
  function bake(sheet,model,f,run,s,blink,x,y){
    pixels=new Array(W*H);
    ox=side-model[0];oy=base-model[1];
    model[2](f,run,s,blink);
    const data=sheet.ctx.createImageData(W,H);
    const ink=colors.ink;
    let left=W,right=0,top=H,bottom=0;
    for(let i=0;i<W*H;i++){
      const c=pixels[i]||((pixels[i-1]||pixels[i+1]||pixels[i+W]||pixels[i-W])&&ink);
      if(c) {
        data.data.set(c,i*4);
        const u=i%W,v=(i/W)|0;
        left=Math.min(u,left);right=Math.max(u,right);
        top=Math.min(v,top);bottom=Math.max(v,bottom);
      }
    }
    pixels=null;
    sheet.ctx.putImageData(data,x,y);
    return {left,top,w:right-left+1,h:bottom-top+1};
  }
  window.critter=function(ctx,kind,x,y,size,time=0,moving=false,facing=1,action=0) {
    const model=models[kind];
    if(!model||!(size>0)||!Number.isFinite(time))return;
    if(!sheets[kind]){
      const canvas=document.createElement('canvas');
      canvas.width=W*8;canvas.height=H*8;
      sheets[kind]={canvas,ctx:canvas.getContext('2d'),done:[]};
    }
    const sheet=sheets[kind];
    const stage=Math.min(3,Math.max(0,Math.round(action*3)||0));
    const active=moving||kind==='bat'||kind==='wisp'||(kind==='cockatoo'&&stage>0);
    const clock=time*3;
    const blink=!active&&clock%10>=9.67;
    const f=active?(Math.floor(time*13)&7):blink?7:Math.abs(Math.floor(clock))%7;
    const row=stage*2+(active?1:0),id=f+8*row;
    const sx=W*f,sy=H*row;
    if(!sheet.done[id]){
      sheet.done[id]=bake(sheet,model,f,active,stage,!active&&f===7,sx,sy);
    }
    const z=size/model[1],b=sheet.done[id];
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate(Math.round(x),Math.round(y));
    if(facing<0)ctx.scale(-1,1);
    ctx.drawImage(sheet.canvas,sx+b.left,sy+b.top,b.w,b.h,(b.left-side)*z,(b.top-base)*z,b.w*z,b.h*z);
    ctx.restore();
  };
})();
