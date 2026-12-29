// A small display alphabet on a seven-pixel grid.
const letters={
A:'0e1b1b1f1b1b1b',B:'1e1b1b1e1b1b1e',C:'0f1b1818181b0f',D:'1e1b1b1b1b1b1e',E:'1f18181e18181f',F:'1f18181e181818',G:'1f30303733331e',H:'1b1b1b1f1b1b1b',I:'0f06060606060f',J:'0f030303031b0e',K:'1b1b1e1c1e1b1b',L:'1818181818181f',M:'63777f6b636363',N:'333b3b3f373733',O:'0e1b1b1b1b1b0e',P:'1e1b1b1e181818',Q:'0e1b1b1b1b1f0e03',R:'1e1b1b1e1e1b1b',S:'0f18180e03031e',T:'3f0c0c0c0c0c0c',U:'1b1b1b1b1b1b0e',V:'33333333331e0c',W:'6363636b7f7736',X:'33331e0c1e3333',Y:'3333331e0c0c0c',Z:'1f0303060c181f',
a:'00001e030f1b0f',b:'18181e1b1b1b1e',c:'00000f1818180f',d:'03030f1b1b1b0f',e:'00000e1b1f180f',f:'070c0c1e0c0c0c',g:'00000f1b1b1b0f031e',h:'18181e1b1b1b1b',i:'03000303030303',j:'03000303030303030e',k:'18181b1e1c1e1b',l:'06060606060603',m:'0000766b6b6b6b',n:'00001e1b1b1b1b',o:'00000e1b1b1b0e',p:'00001e1b1b1b1e1818',q:'00000f1b1b1b0f0303',r:'00000b0e0c0c0c',s:'00000f180e031e',t:'0c0c1f0c0c0c07',u:'00001b1b1b1b0f',v:'00001b1b1b0e04',w:'000063636b7f36',x:'00001b1b0e1b1b',y:'00001b1b1b1b0f031e',z:'00001f030e181f',
0:'0e1b1b1b1b1b0e',1:'060e060606060f',2:'0e1b03060c181f',3:'1e03030e03031e',4:'060e1e161f0606',5:'1f18181e03031e',6:'0e18181e1b1b0e',7:'1f0303060c0c0c',8:'0e1b1b0e1b1b0e',9:'0e1b1b0f03030e','!':'03030303030003','?':'0e1b0306060006','-':'0000000f000000',' ':'00000000000000'
};
let glyphID=0;
function lettering(word){
  let x=0,d='',uid=++glyphID;
  for(let c of word){
    let b=(letters[c]||letters[' ']).match(/../g).map(v=>parseInt(v,16));
    let w=c===' '?3:Math.ceil(Math.log2(1+Math.max(...b)));
    b.forEach((row,y)=>{let i=0;while(i<w){let start=i;while(i<w&&(row&(1<<(w-1-i))))i++;if(i>start)d+='M'+(x+start)+' '+y+'h'+(i-start)+'v1h-'+(i-start)+'z';i++}});
    x+=w+1;
  }
  let a='ink'+uid,b='tone'+uid;
  return '<svg viewBox="0 0 '+(x-1)+' 7" width="'+(x-1)+'" height="7" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="'+b+'" x1="0" x2="0" y1="0" y2="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(1 7)"><stop stop-color="var(--high,#fffedf)"/><stop offset=".61" stop-color="var(--mid,#fff0ba)"/><stop offset=".62" stop-color="var(--low,#ffdb86)"/><stop offset="1" stop-color="var(--end,#ffca6c)"/></linearGradient><path id="'+a+'" fill-rule="nonzero" d="'+d+'"/></defs><use href="#'+a+'" transform="translate(0 .89)" fill="var(--shadow,#2b1728)" stroke="var(--edge,#20132a)" stroke-width="1.28"/><use href="#'+a+'" fill="var(--shadow,#a44c22)" stroke="var(--edge,#20132a)" stroke-width="1.2"/><use href="#'+a+'" transform="translate(0 .57)" fill="var(--shadow,#a44c22)"/><use href="#'+a+'" fill="url(#'+b+')"/></svg>';
}
const icons={
  play:'M4 1h2v1h2v2h2v1h2v2h2v2h-2v2h-2v1H8v2H6v1H4z',
  pause:'M3 2h4v12H3zm6 0h4v12H9z',
  sound:'M1 6h3V4h2V2h2v12H6v-2H4v-2H1zM10 5h2v6h-2zM12 2h2v2h-2zm2 2h2v8h-2zm-2 8h2v2h-2z',
  mute:'M1 6h3V4h2V2h2v12H6v-2H4v-2H1zM9 5h2v2H9zm4 0h2v2h-2zm-2 2h2v2h-2zM9 9h2v2H9zm4 0h2v2h-2z',
  expand:'M1 1h6v2H3v4H1zm8 0h6v6h-2V3H9zM1 9h2v4h4v2H1zm12 0h2v6H9v-2h4z',
  shrink:'M5 1h2v6H1V5h4zm4 0h2v4h4v2H9zm-8 8h6v6H5v-4H1zm8 0h6v2h-4v4H9z',
  close:'M2 3h2V2h1v2h2v2h2V4h2V2h1v1h2v2h-2v2h-2v2h2v2h2v2h-2v1h-1v-2H9v-2H7v2H5v2H4v-1H2v-2h2V9h2V7H4V5H2z',
  leaf:'M1 9h2V7h2V5h2V4h3V3h5v6h-2v2h-2v2H5v-2h3V9h2V7h2V6h-2v1H8v1H6v2H4v2H3v2H1v-2h2v-1H1z',
  compass:'M4 1h8v1h2v2h1v8h-1v2h-2v1H4v-1H2v-2H1V4h1V2h2zm0 2v1H3v8h1v1h8v-1h1V4h-1V3zm2 4h2V6h2V5h2v2h-1v2H9v1H7v1H5V9h1z',
  swords:'M1 1h3v1h1v1h1v1h1v1h1v1h1V5h1V4h1V3h1V2h1V1h3v3h-1v1h-1v1h-1v1h-1v1h-1v1h1v1h1V9h2v2h-1v1h1v1h1v2h-3v-1h-1v-1h-1v1H9v-2h1v-1H9v-1H7v1H6v1h1v2H5v-1H4v1H3v1H0v-2h1v-1h1v-1H1V9h2v1h1V9h1V8H4V7H3V6H2V5H1z',
  heart:'M1 4h2V2h4v2h2V2h4v2h2v5h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1z',
  gem:'M7 0h2v2h2v2h2v3h2v2h-2v3h-2v2H9v2H7v-2H5v-2H3V9H1V7h2V4h2V2h2zm0 4v3H5v2h2v3h2V9h2V7H9V4z',
  star:'M7 0h2v4h2v2h2v1h3v2h-3v1h-2v2H9v4H7v-4H5v-2H3V9H0V7h3V6h2V4h2z',
  bolt:'M8 0h5v2h-2v3H9v1h5v2h-2v2h-2v2H8v2H6v2H4v-4h1V9H2V7h2V5h2V3h2z',
  leap:'M3 9h3v-2h4v2h3v2H9v4H7v-4H3zM3 4h3V2h4v2h3v2H9V5H7v1H3z',
  dig:'M2 9h3v2h2V8h2v3h2V9h3v3h-2v2h-2v2H6v-2H4v-2H2zM7 0h2v2h2v2h2v2H3V4h2V2h2z',
  dive:'M1 6h3V5h3v2h3V5h3v1h2v3h-3V8h-1v2H6V8H4v1H1zm0 5h3v-1h3v2h3v-2h3v1h2v3h-3v-1h-1v2H6v-2H4v1H1zM6 0h4v3H6z',
  fly:'M0 2h3v1h3v2h1v2h2V5h1V3h3V2h3v5h-3v2h-2v2H9v3H7v-3H5V9H3V7H0z',
  swirl:'M3 1h10v2h2v10h-2v2H3v-2H1V6h2V4h8v2h2V3H3zm0 5v7h10v-2H6V9H5V6zm4 0v3h4V6z'
};
function ico(name){return '<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path fill-rule="evenodd" d="'+icons[name]+'"/></svg>'}
function decorate(root){
 root.querySelectorAll('.px:not([data-px])').forEach(el=>{let s=el.textContent;el.setAttribute('aria-label',s);el.dataset.px=s;el.innerHTML=lettering(s)});
 root.querySelectorAll('i[data-ico]').forEach(el=>el.innerHTML=ico(el.dataset.ico))
}
