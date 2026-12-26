/* Ronin Lab mobile input. No input emulation on normal gestures.
   Opt into surfaces/controls, never the whole document or a scrollable menu. */
(() => {
  'use strict';
  if (window.RoninMobileInput) return;
  const native = '[data-ronin-native],input,textarea,select,option,[contenteditable]:not([contenteditable="false"]),[role="textbox"]';
  const clientResets=new Set();
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const settingsDefaults=Object.freeze({sensitivity:1,camera:1,hand:'left',size:'normal',stick:'dynamic',haptics:false,shake:true});
  function preferences(game){
    const key='ronin-mobile-input/v1/'+game;
    let session={};
    function get(){
      let v=session;try{const raw=JSON.parse(localStorage.getItem(key)||'null');if(raw&&typeof raw==='object')v={...raw,...session};}catch{/* storage blocked */}
      return {...settingsDefaults,
        sensitivity:Number.isFinite(v.sensitivity)?clamp(v.sensitivity,.65,1.45):1,
        camera:Number.isFinite(v.camera)?clamp(v.camera,.65,1.45):1,
        hand:v.hand==='right'?'right':'left',
        size:['small','normal','large'].includes(v.size)?v.size:'normal',
        stick:v.stick==='fixed'?'fixed':'dynamic',haptics:v.haptics===true,shake:v.shake!==false};
    }
    return {get,set(patch){session={...get(),...patch};const next=get();session=next;try{localStorage.setItem(key,JSON.stringify(next));}catch{/* storage blocked */}return next;}};
  }
  function buffer({ttl=125,limit=6,clock=()=>performance.now()}={}){
    const pending=new Map();
    ttl=clamp(ttl,30,200);limit=clamp(limit,1,12);
    const prune=()=>{const now=clock();for(const [k,expires] of pending)if(expires<=now)pending.delete(k);};
    return {offer(action){prune();pending.delete(action);if(pending.size>=limit)pending.delete(pending.keys().next().value);pending.set(action,clock()+ttl);},
      peek(action){prune();return pending.has(action);},take(action){prune();return pending.delete(action);},clear(){pending.clear();}};
  }
  function joystick(dx,dy,radius,sensitivity=1,dead=.12){
    const m=Math.hypot(dx,dy);if(!m||radius<=0)return {x:0,y:0};
    const strength=Math.max(0,(Math.min(1,m/radius)-dead)/(1-dead));
    const mag=Math.pow(strength,1/clamp(sensitivity,.65,1.45));
    return {x:dx/m*mag,y:dy/m*mag};
  }
  function onReset(fn){clientResets.add(fn);return ()=>clientResets.delete(fn);}
  function bindPointers(target,{down,move,up,cancel,capture=true}={}){
    const active=new Map();
    const finish=(e,reason)=>{const old=active.get(e.pointerId);if(!old)return;active.delete(e.pointerId);(reason?cancel:up)?.(e,reason);};
    const listeners={
      pointerdown:e=>{if(e.pointerType==='mouse'&&e.button!==0||active.has(e.pointerId))return;
        if(down?.(e)===false)return;
        active.set(e.pointerId,e);
        if(capture)try{target.setPointerCapture(e.pointerId);}catch{/* unsupported or synthetic */}},
      pointermove:e=>{if(active.has(e.pointerId))move?.(e);},
      pointerup:e=>finish(e),pointercancel:e=>finish(e,'cancel'),lostpointercapture:e=>finish(e,'capture-lost'),
    };
    for(const [k,v] of Object.entries(listeners))target.addEventListener(k,v);
    const reset=why=>{for(const e of [...active.values()]){finish(e,why);if(target.hasPointerCapture?.(e.pointerId))try{target.releasePointerCapture(e.pointerId);}catch{}}};
    const off=onReset(reset);
    return {get size(){return active.size;},reset,destroy(){off();reset('destroy');for(const [k,v] of Object.entries(listeners))target.removeEventListener(k,v);}};
  }
  function engineAdapter(type, options={}){
    if(!['vanilla','three','phaser','godot'].includes(type))throw new TypeError('Unknown Ronin input adapter');
    const off=typeof options.release==='function'?onReset(options.release):()=>{};
    const pointer=options.target&&options.pointer?bindPointers(options.target, options.pointer):null;
    const dispose=()=>{off();pointer?.destroy();optsEvents?.off?.('shutdown',dispose);};
    const optsEvents=type==='phaser'&&options.scene?.events;
    optsEvents?.once?.('shutdown',dispose);
    return {type,pointer,dispose};
  }
  function haptic(prefs,ms=16){
    if(!prefs?.haptics||document.hidden||typeof navigator.vibrate!=='function')return false;
    try{return navigator.vibrate(clamp(ms,6,35));}catch{return false;}
  }
  async function fullscreen(el=document.documentElement){
    try{
      if(document.fullscreenElement){await document.exitFullscreen();return true;}
      if(el.requestFullscreen){await el.requestFullscreen();return true;}
    }catch{/* policy or platform denied fullscreen */}
    return false;
  }
  function settingsPanel(host,prefs,fields,onChange,{offerFullscreen=false,title='Mobile input'}={}){
    if(!host)return null;
    const pane=document.createElement('details');
    pane.className='ronin-input-settings';
    pane.setAttribute('data-ronin-native','');
    const label=document.createElement('summary');label.textContent=title;pane.append(label);
    for(const field of fields){
      const [key,name,values]=field,label=document.createElement('label');
      label.textContent=name;
      const control=document.createElement(Array.isArray(values)?'select':'input');
      control.name=key;
      if(Array.isArray(values)){
        for(const [value,text] of values){const opt=document.createElement('option');opt.value=value;opt.textContent=text;control.append(opt);}
        control.value=prefs.get()[key];
      }else{
        control.type=values==='bool'?'checkbox':'range';
        if(control.type==='checkbox')control.checked=prefs.get()[key];
        else{control.min='.65';control.max='1.45';control.step='.05';control.value=prefs.get()[key];}
      }
      control.addEventListener('change',()=>{
        const value=control.type==='checkbox'?control.checked:control.type==='range'?+control.value:control.value;
        onChange?.(prefs.set({[key]:value}));
      });
      label.append(control);pane.append(label);
    }
    if(offerFullscreen&&document.fullscreenEnabled){
      const btn=document.createElement('button'),status=document.createElement('small');
      btn.type='button';btn.textContent='Toggle fullscreen';status.setAttribute('aria-live','polite');
      btn.addEventListener('click',async()=>{status.textContent=await fullscreen()?'':'Fullscreen is unavailable here.';});
      pane.append(btn,status);
    }
    host.append(pane);return pane;
  }
  const gestures = ['gesturestart','gesturechange','gestureend'];
  function install({surfaces='[data-ronin-play]',tap='[data-ronin-tap]',hold='',freePage=false,/* surface-gestures:start */protectSurfaceGestures=false,/* surface-gestures:end */onReset}={}) {
    const style=document.createElement('style'),rules=[];
    rules.push('html[data-ronin-gesture]{overscroll-behavior:none!important}',
      'button[data-ronin-down]:not(:disabled):not([aria-disabled="true"]){filter:brightness(.88)}',
      '.ronin-input-settings{text-align:start;margin:.45rem 0;font:inherit}.ronin-input-settings>summary{cursor:pointer;padding:.45rem 0}.ronin-input-settings>label{display:flex;justify-content:space-between;align-items:center;gap:.65rem;padding:.2rem 0}.ronin-input-settings :is(input,select){max-inline-size:52%}');
    style.dataset.roninTouch='1';
    if(freePage)rules.push('html,body{touch-action:auto!important;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto}');
    if(surfaces)rules.push(`:is(${surfaces}){touch-action:none!important;overscroll-behavior:contain;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-user-drag:none;-webkit-tap-highlight-color:transparent}`,
      `:is(${surfaces}) img,:is(${surfaces}) svg{-webkit-user-drag:none}`);
    if(tap)rules.push(`:is(${tap}):not(:is(${native})){touch-action:manipulation;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}`);
    rules.push(`:is(${native}){-webkit-touch-callout:default;-webkit-user-select:text;user-select:text}`);
    style.textContent=rules.join('\n');
    document.head.append(style);

    const pointers=new Map(),touches=new Map(),listeners=[];
    let handlingReset=false,lastTouch=null;
    const activity=()=>document.documentElement.toggleAttribute('data-ronin-gesture',
      Array.from(pointers.values()).some(p=>p.k===2&&p.init.pointerType==='touch')||
      Array.from(touches.values()).some(p=>p.k===2));
    function pressTarget(target){const b=from(target,'button,[role="button"]');return b&&!b.disabled&&b.getAttribute('aria-disabled')!=='true'?b:null;}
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
      if(rec.pressed&&!Array.from(pointers.values()).some(p=>p.pressed===rec.pressed))rec.pressed.removeAttribute('data-ronin-down');
      activity();
      if(cancel)legacyRelease(rec);
    }
    if(supportsPointer){
      listen(document,'pointerdown',e=>{
        const k=kind(e.target);
        if(!k)return;
        const init={pointerId:e.pointerId,pointerType:e.pointerType,isPrimary:e.isPrimary,clientX:e.clientX,clientY:e.clientY,screenX:e.screenX,screenY:e.screenY};
        const pressed=pressTarget(e.target);
        pressed?.setAttribute('data-ronin-down','');
        pointers.set(e.pointerId,{target:e.target,init,k,pressed});
        activity();
        if(e.pointerType==='touch')lastTouch={target:e.target,time:performance.now()};
      });
      listen(document,'pointerup',e=>pointerFinish(e));
      listen(document,'pointercancel',e=>pointerFinish(e,true));
      // Pointer capture may be deliberately released by a sliding pedal. Do not
      // end the contact here; game-specific binders handle actual capture loss.
      // The terminal event can arrive off the surface or on another control.
    }
    // Track actual touch identifiers independently. Supports engines like Phaser
    // which listen to touchcancel instead of pointercancel.
    listen(document,'touchstart',e=>{
      for(const t of e.changedTouches){
        const k=kind(t.target);if(!k)continue;
        touches.set(t.identifier,{t,k});lastTouch={target:t.target,time:performance.now()};
      }
      activity();
    },{capture:true,passive:true});
    for(const type of ['touchend','touchcancel'])
      listen(document,type,e=>{for(const t of e.changedTouches)touches.delete(t.identifier);activity();},{capture:true,passive:true});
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
    /* surface-gestures:start */
    // Opt in only for play surfaces with no native scrolling or wheel controls.
    // Keep the original pointer and click stream, including double-tap actions.
    if(protectSurfaceGestures){
      for(const type of ['wheel','dblclick'])listen(document,type,e=>{
        if(kind(e.target)===2)prevent(e);
      },{capture:true,passive:false});
    }
    /* surface-gestures:end */
    listen(document,'contextmenu',e=>{
      const k=kind(e.target);
      if(!k)return;
      /* surface-gestures:start */
      if(protectSurfaceGestures&&k===2)return prevent(e);
      /* surface-gestures:end */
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
          pointers.delete(id);rec.pressed?.removeAttribute('data-ronin-down');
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
        touches.clear();lastTouch=null;activity();
        for(const reset of clientResets)try{reset(reason);}catch(error){console.error('Ronin input reset failed',error);}
        if(typeof onReset==='function')onReset(reason);
        document.dispatchEvent(new CustomEvent('ronin:input-reset',{detail:{reason}}));
      }finally{handlingReset=false;}
    }
    listen(window,'blur',()=>release('blur'));
    listen(window,'pagehide',()=>release('pagehide'));
    listen(document,'visibilitychange',()=>{if(document.hidden)release('hidden');});
    listen(window,'orientationchange',()=>release('orientation'));
    return {release,get activePointers(){return pointers.size;},destroy(){release('destroy');for(const remove of listeners)remove();style.remove();}};
  }
  const config=document.getElementById('ronin-touch-config');
  const active=config?install(JSON.parse(config.textContent)):null;
  window.RoninMobileInput=Object.freeze({install,active,preferences,buffer,joystick,onReset,bindPointers,engineAdapter,haptic,fullscreen,settingsPanel});
  window.RoninTouch=window.RoninMobileInput;
})();
