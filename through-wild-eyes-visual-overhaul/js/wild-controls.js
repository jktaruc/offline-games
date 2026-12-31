// Scoped to the two animals in the Visual Overhaul build. The existing
// controls keep their event handlers and their min/max hit areas.
export function installFlightLayout() {
  if (document.getElementById('wildControls')) return;
  const style=document.createElement('style');
  style.id='wildControls';
  style.textContent=`
#wildIndex{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 7px;margin:6px 0 12px}
#wildIndex label{grid-column:1/-1;font-weight:700;color:var(--sand)}
#wildIndex select,#wildIndex .btn{min-height:46px;min-width:0;margin:0;font-size:calc(14px * var(--ts,1))}
#wildIndex select{width:100%;text-overflow:ellipsis}
#wildIndex .btn{min-width:54px;padding:8px 11px;background:#bce3cb;color:#102d27}
#wildBody>[id]{scroll-margin-block-start:12px}
#wildBody>strong[id]{display:block}
#skyGuide{border:1px solid #8fcee46e;border-radius:15px;padding:0 13px;background:linear-gradient(145deg,#17394c,#132a33);margin:7px 0 10px;color:#f5f9fa}
#skyGuide summary{font-weight:750;font-size:calc(15px * var(--ts,1));color:#b3e7ff;min-height:46px;padding:13px 0;cursor:pointer}
#skyGuide[open]{padding-bottom:12px}
#skyGuide b{display:block;color:#ffda8f;margin:9px 0 3px}
#skyGuide label{display:flex;align-items:center;min-height:44px;gap:10px;cursor:pointer;font-weight:bold}
#skyGuide input{width:23px;height:23px;accent-color:#8fd8ff}
#skyGuide .btn{display:block;min-height:46px;width:100%;padding:10px 12px;margin:7px 0;white-space:normal}
#skyGuide .small{line-height:1.4;margin:5px 0 8px}
#skyLift{background:#ade4eb;color:#122b3a}
#obj.skyWarn{background:#3d2117ed;border-color:#ffa778;border-style:solid}
#obj.skyWarn #objHead{color:#ffc693}
#onePark{border:1px solid #a2e5d35c;border-radius:15px;padding:0 13px;background:linear-gradient(120deg,#19443e,#132a2c);margin:6px 0 14px;color:#edf9f4}
#onePark summary{font-weight:750;font-size:calc(15px * var(--ts,1));color:#a2efd4;min-height:46px;padding:13px 0;cursor:pointer}
#onePark[open]{padding-bottom:12px}
#onePark b{display:block;color:var(--sand);margin:9px 0 3px}
#onePark label{display:flex;align-items:center;min-height:46px;gap:10px;cursor:pointer;font-weight:bold}
#onePark input{width:23px;height:23px;accent-color:#8bdfbd}
#onePark .btn{display:block;min-height:46px;width:100%;padding:10px 12px;margin:7px 0;white-space:normal}
#onePark .small{line-height:1.45;margin:5px 0 8px}
.parkMemory{border-left:3px solid #a2efd4;padding-left:10px}
#spInfo[data-instinct]{color:#b2f3d1;font-weight:700;opacity:1}
#spInfo[data-instinct][data-bearing]::before{content:"";display:inline-block;width:.88em;height:.88em;vertical-align:-.04em;margin-right:.36em;background:currentColor;clip-path:polygon(50% 0,100% 65%,62% 50%,62% 100%,38% 100%,38% 50%,0 65%);transform:rotate(var(--cue-angle))}
#spInfo[data-instinct=scent]{color:#ffe3a4}
#spInfo[data-instinct=alarm]{color:#ffc2a7}
body.wildImmersive :is(#mapWrap,#marker,#marks,#fps,#place,#clock,#spState,#spInfo:not([data-instinct])){display:none}
body.wildImmersive #status{min-width:0}
body.wildImmersive #mapWrap+.tb{margin-top:0}
/* Moving between layouts should never animate the notice through controls. */
#toast{transition-property:opacity;transform:translateX(-50%)}
#toast.on{transform:translateX(-50%)}
/* Keep both altitude controls reachable in either handedness. */
body.updown:not(.lefty) #acts>#bDown{right:52px}
.sb{padding:0 2px;min-width:44px;width:auto}
#tb2 button{min-height:44px}
#loader{overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}
#loader .card{margin-block:auto}
#loader>.card{align-self:safe center}
#tip{max-height:calc(100dvh - 145px);overflow:auto;overscroll-behavior:contain}
@media(max-width:700px) and (min-height:501px){
 #mapWrap+.tb{margin-top:max(0px,calc(var(--statusH,100px) - 109px))}
 #obj{max-width:calc(100vw - 182px)}
 #objHead{letter-spacing:.1px;text-transform:none}
 #objText{line-height:1.22}
 #status{padding:7px 9px}
 body.updown #prompt{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 241px)}
}
@media(max-width:360px) and (min-height:501px){
 #stickBase:not(.on){left:calc(57px + env(safe-area-inset-left));transform:scale(.8)}
 body.lefty #stickBase:not(.on){left:calc(100% - 57px - env(safe-area-inset-right))}
 #acts{right:max(6px,env(safe-area-inset-right))}
 body.lefty #acts{left:max(6px,env(safe-area-inset-left))}
 #status{padding:5px 7px}
 .nd{font-size:8px;letter-spacing:0}
 #spName{font-size:calc(12px * var(--ts,1))}
 #obj{padding:6px 8px}
}
@media(max-height:500px) and (orientation:landscape){
 #status{max-width:calc(33vw - 6px);min-width:0;padding:5px 7px}
 #spName{font-size:calc(12px * var(--ts,1))}
 #obj{top:max(10px,env(safe-area-inset-top));left:calc(33vw + 12px);max-width:min(355px,calc(67vw - 251px));padding:6px 8px}
 #objHead{letter-spacing:0;text-transform:none}
 #objText{line-height:1.2}
 body.updown #acts>#bDown,body.updown #acts>#bUp{width:54px;height:54px}
 #prompt{max-width:calc(100vw - 415px)}
 #toast{max-width:clamp(120px,100vw - 452px,46vw);padding:5px 8px;border-radius:12px;font-size:13px}
 #tip{top:8px;max-height:calc(100vh - 16px)}
 #topR>.tb{max-width:190px}
 #mapWrap+.tb{flex-wrap:wrap}
}
@media(max-height:400px) and (orientation:landscape) {
 /* Clear the upper action row on the left, including a two-line place name. */
 body.lefty.updown #spName{display:none}
}
@media(max-height:680px) and (orientation:portrait) {
 #status{padding:5px 7px}
 #spState,#spInfo{display:inline}
 #spState{margin-right:4px}
 #obj{line-height:1.15;padding:6px 7px}
 #objNav{margin-top:1px}
 #objHead{letter-spacing:0}
 #prompt{width:max-content;max-width:96vw;padding:4px 8px;font-size:calc(12px * var(--ts,1));line-height:1.15}
 #toast{padding:4px 8px;line-height:1.15}
 #tip{top:10px;max-height:calc(100vh - 20px)}
}
@media(max-height:610px) and (orientation:portrait) {
 #mini{width:72px;height:72px}
 #topR{gap:4px}
 /* Give messages room without dropping a warning or the needs bars. */
 body:has(#toast.on,#prompt.on) #status :is(#spName,#clock){display:none}
 /* On the smallest displays keep the requested action and bearing in view. */
 body:has(#toast.on):has(#prompt.on) #obj.opt #objHead{display:none}
 #obj{padding:4px 6px}
 #objHead{font-size:calc(11px * var(--ts,1))}
}
@media(max-width:360px) and (orientation:portrait) {
 body:not(.touring) #topR{display:grid;grid-template-columns:repeat(2,56px);gap:4px}
 body:not(.touring) #topR>.tb{display:contents}
 #mapWrap{grid-column:span 2;justify-self:end}
 #topR .sb{font-size:calc(11px * var(--ts,1))}
 #status{max-width:calc(100vw - 148px)}
 #obj{max-width:calc(100vw - 148px)}
 .nd{letter-spacing:-.2px}
}
/* A small instrument cluster in flight. Keep Menu at the outer corner,
   the five buttons at least 44px wide, and the full needs/warning display. */
body.flightHud #topR{
 display:grid;grid-template-columns:repeat(3,48px);gap:4px;
 align-items:center;opacity:.76;transition:opacity .16s
}
body.flightHud #topR>.tb{display:contents}
body.flightHud #topR .sb{width:100%;padding-inline:1px;font-size:clamp(11px,calc(11px*var(--ts,1)),13px)}
body.flightHud #mapWrap{grid-column:1;grid-row:2;padding:1px;justify-self:center}
body.flightHud #mini{width:44px;height:44px}
body.flightHud #topR:focus-within,body.flightHud #topR:active{opacity:1}
@media(hover:hover){body.flightHud #topR:hover{opacity:1}}
body.flightHud #status{min-width:0;padding:5px 8px;background:#0c2029ce}
body.flightHud:not(.wildImmersive) #status :is(#spName,#place,#clock){display:none}
body.flightHud #spInfo{opacity:1}
@media(orientation:portrait),(min-height:501px){
 body.flightHud #status,body.flightHud #obj{max-width:min(330px,calc(100vw - 180px))}
}
@media(max-width:409px),(max-width:660px) and (max-height:500px){
 body.flightHud #needs{grid-template-columns:repeat(3,1fr)}
}
@media(max-width:360px){
 body.flightHud #topR{grid-template-columns:repeat(3,44px)}
 body.flightHud #mapWrap{padding:0;border:0}
 body.flightHud #status,body.flightHud #obj{max-width:calc(100vw - 168px)}
}
`;
  document.head.appendChild(style);
  window.addEventListener('resize',placeFlightNotice);
}

// A homecoming message outlives its route card. Measure the panels that
// still share its column, including the detached Vision row in landscape.
export function placeFlightNotice() {
  const notice=document.getElementById('toast');
  if (!notice.classList.contains('on')) return;
  const box=notice.getBoundingClientRect();
  let top=innerHeight<=500 && innerWidth>innerHeight ? 10 : 84;
  for (const id of ['status','obj','topR','tb2','tip']) {
    const panel=document.getElementById(id);
    if (panel.hidden || (id==='tip' && !panel.classList.contains('on'))) continue;
    const r=panel.getBoundingClientRect();
    if (r.width && r.right>box.left && r.left<box.right && r.top<top+box.height) {
      top=Math.max(top,Math.ceil(r.bottom)+5);
    }
  }
  const y=Math.max(10,Math.min(top,innerHeight-box.height-4))+'px';
  if (notice.style.top!==y) notice.style.top=y;
}
