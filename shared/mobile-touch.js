/* Ronin Lab mobile touch protection. No input emulation on normal gestures.
   Opt into surfaces/controls, never the whole document or a scrollable menu. */
(() => {
  'use strict';
  if (window.RoninTouch) return;
  const native = '[data-ronin-native],input,textarea,select,option,[contenteditable]:not([contenteditable="false"]),[role="textbox"]';
  const gestures = ['gesturestart','gesturechange','gestureend'];
  function install({surfaces='[data-ronin-play]',tap='[data-ronin-tap]',hold='',freePage=false,onReset}={}) {
    const style=document.createElement('style'),rules=[];
    style.dataset.roninTouch='1';
    if(freePage)rules.push('html,body{touch-action:auto!important;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto}');
    if(surfaces)rules.push(`:is(${surfaces}){touch-action:none!important;overscroll-behavior:contain;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-user-drag:none}`,
      `:is(${surfaces}) img,:is(${surfaces}) svg{-webkit-user-drag:none}`);
    if(tap)rules.push(`:is(${tap}):not(:is(${native})){touch-action:manipulation;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}`);
    rules.push(`:is(${native}){-webkit-touch-callout:default;-webkit-user-select:text;user-select:text}`);
    style.textContent=rules.join('\n');
    document.head.append(style);

    const pointers=new Map(),touches=new Map(),listeners=[];
    let handlingReset=false,lastTouch=null;
    const cssNone=window.CSS?.supports?.('touch-action','none')===true;
    const supportsPointer=typeof PointerEvent==='function';
    const from=(n,s)=>!!s&&n instanceof Element?n.closest(s):null;
    function kind(target){
      if(from(target,native))return 0;
      return from(target,surfaces)?2:from(target,tap)?1:0;
    }
    function listen(target,type,fn,opts=true){
      target.addEventListener(type,fn,opts);
      listeners.push(()=>target.removeEventListener(type,fn,opts));
    }
    function prevent(e){if(e.cancelable)e.preventDefault();}
    // Only known hold-only legacy inputs may translate a cancel to a release.
    // A normal tap, button, editor, attack, joystick or camera never gets a fake click.
    function legacyRelease(rec){
      if(!hold||!from(rec.target,hold))return;
      rec.target.dispatchEvent(new PointerEvent('pointerup',{
        ...rec.init,bubbles:true,composed:true,buttons:0,button:0
      }));
    }
    function pointerFinish(e,cancel=false){
      const rec=pointers.get(e.pointerId);
      if(!rec)return;
      pointers.delete(e.pointerId);
      if(cancel)legacyRelease(rec);
    }
    if(supportsPointer){
      listen(document,'pointerdown',e=>{
        const k=kind(e.target);
        if(!k)return;
        const init={pointerId:e.pointerId,pointerType:e.pointerType,isPrimary:e.isPrimary,clientX:e.clientX,clientY:e.clientY,screenX:e.screenX,screenY:e.screenY};
        pointers.set(e.pointerId,{target:e.target,init});
        if(e.pointerType==='touch')lastTouch={target:e.target,time:performance.now()};
      });
      listen(document,'pointerup',e=>pointerFinish(e));
      listen(document,'pointercancel',e=>pointerFinish(e,true));
      listen(document,'lostpointercapture',e=>pointerFinish(e,true));
    }
    // Track actual touch identifiers independently. Supports engines like Phaser
    // which listen to touchcancel instead of pointercancel.
    listen(document,'touchstart',e=>{
      for(const t of e.changedTouches){
        const k=kind(t.target);if(!k)continue;
        touches.set(t.identifier,{t,k});lastTouch={target:t.target,time:performance.now()};
      }
    },{capture:true,passive:true});
    for(const type of ['touchend','touchcancel'])
      listen(document,type,e=>{for(const t of e.changedTouches)touches.delete(t.identifier);},{capture:true,passive:true});
    const onlyGameTouches=e=>e.touches?.length>0&&Array.from(e.touches).every(t=>touches.get(t.identifier)?.k===2);
    if(!cssNone)listen(document,'touchmove',e=>{
      if(onlyGameTouches(e))prevent(e);
    },{capture:true,passive:false});
    // Safari can send native GestureEvents in addition to the ordinary input
    // stream. Cancel its viewport zoom but never cancel touch/pointer delivery.
    for(const type of gestures)listen(document,type,e=>{
      const k=kind(e.target);
      if(k===2||(!k&&touches.size>=2&&Array.from(touches.values()).every(q=>q.k===2)))prevent(e);
    },{capture:true,passive:false});
    listen(document,'contextmenu',e=>{
      const k=kind(e.target);
      if(!k)return;
      const recent=lastTouch&&performance.now()-lastTouch.time<1600&&
        (lastTouch.target===e.target||lastTouch.target.contains?.(e.target)||e.target.contains?.(lastTouch.target));
      if(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||(!e.pointerType&&recent))prevent(e);
    });
    for(const type of ['dragstart','selectstart'])listen(document,type,e=>{if(kind(e.target))prevent(e);});

    function release(reason='explicit'){
      if(handlingReset)return;
      handlingReset=true;
      try{
        for(const [id,rec] of [...pointers]){
          const target=rec.target.isConnected?rec.target:document;
          target.dispatchEvent(new PointerEvent('pointercancel',{...rec.init,bubbles:true,composed:true,buttons:0,button:-1}));
          // A disconnected target may not have bubbled through this adapter.
          pointers.delete(id);
          if(rec.target.hasPointerCapture?.(id)){
            try{rec.target.releasePointerCapture(id);}catch{/* already released by browser */}
          }
        }
        if(typeof TouchEvent==='function'){
          const byTarget=new Map();
          for(const {t} of touches.values()){
            const target=t.target.isConnected?t.target:document;
            if(!byTarget.has(target))byTarget.set(target,[]);
            byTarget.get(target).push(t);
          }
          for(const [target,changedTouches] of byTarget){
            try{target.dispatchEvent(new TouchEvent('touchcancel',{bubbles:true,composed:true,changedTouches,touches:[],targetTouches:[]}));}
            catch{/* some versions cannot construct TouchEvent; use the reset hook */}
          }
        }
        touches.clear();lastTouch=null;
        if(typeof onReset==='function')onReset(reason);
        document.dispatchEvent(new CustomEvent('ronin:input-reset',{detail:{reason}}));
      }finally{handlingReset=false;}
    }
    listen(window,'blur',()=>release('blur'));
    listen(window,'pagehide',()=>release('pagehide'));
    listen(document,'visibilitychange',()=>{if(document.hidden)release('hidden');});
    listen(window,'orientationchange',()=>release('orientation'));
    return {release,destroy(){release('destroy');for(const remove of listeners)remove();style.remove();}};
  }
  window.RoninTouch=Object.freeze({install});
  const config=document.getElementById('ronin-touch-config');
  if(config)install(JSON.parse(config.textContent));
})();
