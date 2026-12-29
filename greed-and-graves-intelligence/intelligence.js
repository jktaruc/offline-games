/* A battle observer only: no random draws, writes to combat state, or UI work during a tick. */
const GravesIntelligence = (() => {
  'use strict';
  class Ledger {
    constructor(d, wave, items, battle) {
      this.wave = wave;
      this.battle = battle;
      this.width = d.width;
      this.damage = new Uint32Array(d.tiles.length);
      this.visits = new Uint32Array(d.tiles.length);
      this.deaths = new Uint16Array(d.tiles.length);
      this.byTile = new Map();
      this.units = new WeakMap();
      this.events = new Array(384);
      this.count = 0;
      this.raiderDamage = this.guardDamage = this.coreDamage = this.healing = 0;
      this.unknownDamage = 0;
      this.stories = new Map();
      for (const [key, kind] of Object.entries(d.entities)) {
        const item = items[kind];
        if (!item || (!item.combat && !['Traps', 'Terrain'].includes(item.group) && kind !== 'door')) continue;
        const tile = Number(key);
        this.byTile.set(tile, {tile, kind, name:item.name, guard:!!item.combat,
          damage:0, absorbed:0, healing:0, hits:0, activations:0, disarmed:0, delay:0, control:0,
          defeated:0, deathAt:null, enemies:0});
      }
    }
    bind(unit, side, id) { this.units.set(unit,{side,id}); }
    event(time, kind, tile, source=null, target=null, amount=0) {
      this.events[this.count++ % this.events.length] = [time,kind,tile,source,target,amount];
    }
    visit(time,tile,raiders) {
      if(this.visits[tile] !== undefined) this.visits[tile] += raiders;
      this.event(time,'enter',tile,null,null,raiders);
    }
    hit(time, target, amount, tile, source, tag) {
      const actor = this.units.get(target);
      if (!amount || !actor) return;
      const active=this.battle, instigator=this.units.get(source?.summoned ?? source);
      const id = typeof source==='number' ? source : instigator?.side==='guard'?instigator.id:null;
      tile ??= actor.side==='core'?active.dungeon.core:actor.side==='guard'
        ? ([...active.guards].find(([,u])=>u===target)?.[0]??actor.id)
        : active.route[active.index];
      const p = typeof id === 'number' ? this.byTile.get(id) : undefined;
      const victim = actor.side==='guard' ? this.byTile.get(actor.id) : undefined;
      if(actor.side==='raider') {
        this.raiderDamage+=amount;
        if(this.damage[tile]!==undefined) this.damage[tile]+=amount;
        if(p) {
          p.damage+=amount; p.hits++; p.enemies |= 1 << actor.id;
          if (amount===target.hp) p.defeated++;
        } else this.unknownDamage+=amount;
      } else if(actor.side==='core') this.coreDamage+=amount;
      else { this.guardDamage+=amount; if(victim) victim.absorbed+=amount; }
      this.event(time, tag, tile, id??(instigator?'raider:'+instigator.id:null), actor.side+':'+actor.id, amount);
      if(amount===target.hp && actor.side!=='core') {
        if(this.deaths[tile]!==undefined) this.deaths[tile]++;
        if(victim && victim.deathAt===null) victim.deathAt=time;
        this.event(time,'defeat',tile,id,actor.side+':'+actor.id);
      }
    }
    heal(time,target,amount,tile,source) {
      const actor=this.units.get(target);
      if(!amount || !actor) return;
      tile ??= this.battle.route[this.battle.index];
      this.healing+=amount;
      const who=this.units.get(source);
      const id=typeof source==='number'?source:who?.side==='guard'?who.id:'raider:'+who?.id;
      const p=typeof id==='number'?this.byTile.get(id):null;
      if(p) p.healing+=amount;
      if(actor.side==='raider' && target.hp*3<=target.health) {
        const old=this.stories.get('heal');
        if(!old || amount>old.amount) this.stories.set('heal',{time,text:target.name+' recovered '+amount+' HP while below one-third health.',amount});
      }
      this.event(time,'heal',tile,id,actor.side+':'+actor.id,amount);
    }
    trigger(time,tile,kind) {
      const p=this.byTile.get(tile);
      if(p) kind==='disarm' ? p.disarmed++ : p.activations++;
      this.event(time,kind,tile,tile);
    }
    situation(b, token, tile, dt) {
      const p=b.homes.get(token);
      const piece=this.byTile.get(p);
      if(piece) piece.delay+=dt;
    }
    summary(b,d) {
      const placements=[...this.byTile.values()].map(p=>{
        const alive=p.guard && p.deathAt===null;
        const targets=p.enemies.toString(2).replace(/0/g,'').length;
        const status=p.disarmed&&!p.activations?'Disarmed':!p.guard&&!p.activations?'Not triggered':
          p.guard && p.deathAt!==null && p.deathAt<b.elapsed/3?'Fell early':
          p.delay>=500 && !p.damage?'Held the line':
          p.damage||p.absorbed||p.activations||p.healing?'Contributed':'No contact recorded';
        return {...p,alive,targets,status};
      });
      const ranked=placements.slice().sort((a,c)=>c.damage-a.damage||a.tile-c.tile);
      const top=ranked[0], unused=placements.filter(p=>!p.guard&&!p.activations&&!p.disarmed&&p.kind!=='door');
      const held=placements.filter(p=>p.delay>=500).sort((a,c)=>c.delay-a.delay)[0];
      const stories=[];
      if(top?.damage) stories.push({text:top.name+' at '+coord(top.tile,d.width)+' dealt '+top.damage+' HP'+(top.targets>1?' across '+top.targets+' raiders':'')+'.'});
      if(held) stories.push({text:held.name+' was the focus of fighting for '+seconds(held.delay)+' at '+coord(held.tile,d.width)+'.'});
      if(this.stories.has('heal')) stories.push(this.stories.get('heal'));
      const early=placements.find(p=>p.status==='Fell early');
      if(early) stories.push({text:early.name+' at '+coord(early.tile,d.width)+' fell at '+seconds(early.deathAt)+'.'});
      if(unused.length) stories.push({text:unused.length+' defence'+(unused.length===1?' was':'s were')+' never triggered.'});
      const idle=placements.find(p=>p.status==='No contact recorded'||p.status==='Not triggered');
      const busiest=this.visits.reduce((best,n,i,all)=>n>all[best] && d.tiles[i] && i!==d.core?i:best,d.entry);
      const experiment=idle&&this.visits[busiest]
        ? 'Try moving '+idle.name+' from '+coord(idle.tile,d.width)+(idle.guard?' beside ':' toward ')+coord(busiest,d.width)+', a busy tile. Compare against the same party.'
        : 'Try one placement change and compare it against the same party.';
      const dead=b.party.filter(p=>!p.hp).length, lost=placements.filter(p=>p.guard&&p.deathAt!==null).length;
      return {done:b.done&&!b.invalid,held:!!b.core.hp,result:b.result,dead,raiders:b.party.length,
        lost,guards:placements.filter(p=>p.guard).length,core:b.core.hp,
        tiles:Array.from(d.tiles,Boolean),width:d.width,height:d.height,entry:d.entry,coreTile:d.core,
        damage:this.damage.slice(),visits:this.visits.slice(),deaths:this.deaths.slice(),
        raiderDamage:this.raiderDamage,guardDamage:this.guardDamage,coreDamage:this.coreDamage,healing:this.healing,unknownDamage:this.unknownDamage,
        placements,stories:stories.slice(0,3),experiment,elapsed:b.elapsed,wave:this.wave,credits:this.credits??null};
    }
  }
  const seconds=ms=>(ms/1000).toFixed(1)+'s';
  const coord=(i,w)=>'('+(i%w+1)+', '+(Math.floor(i/w)+1)+')';
  function render(host,s,focus=null) {
    const el=(tag,text,parent=host)=>{const e=document.createElement(tag);if(text)e.textContent=text;parent.append(e);return e;};
    el('h3','What happened');
    el('p',s.dead+' of '+s.raiders+' raiders fell · '+s.lost+' of '+s.guards+' placed guards fell · Core '+s.core+'/90 HP'+(s.credits===null?'':' · '+s.credits+' cr next-wave bonus'));
    el('p',s.raiderDamage+' damage to raiders · '+s.guardDamage+' to guards · '+s.healing+' HP restored across both sides');
    if(s.stories.length){const list=el('ul');s.stories.forEach(a=>el('li',a.text,list));}
    else el('p','No notable placement events recorded.');
    if(s.done) el('p','One thing to try: '+s.experiment);
    const detail=el('details');detail.open=focus!==null;
    el('summary','Placements and heatmaps',detail);
    const toolbar=el('div',null,detail);toolbar.className='intel-tabs';
    const labels={visits:'Traffic',damage:'Damage to raiders',deaths:'Defeats'};
    const buttons=Object.entries(labels).map(([key,text])=>[key,el('button',text,toolbar)]);
    const legend=el('p',null,detail);legend.id='intel-legend';
    const map=el('canvas',null,detail);map.className='heatmap intel-map';
    map.setAttribute('aria-label','Battle heatmap; use the tile picker to inspect any floor tile.');map.setAttribute('aria-describedby','intel-legend');
    map.width=s.width*12;map.height=s.height*12;
    const tilePicker=el('label','Inspect tile ',detail), select=el('select',null,tilePicker);
    for(let i=0;i<s.tiles.length;i++) if(s.tiles[i]){
      const p=s.placements.find(p=>p.tile===i);
      const opt=el('option',coord(i,s.width)+(p?' · '+p.name:i===s.entry?' · Entrance':i===s.coreTile?' · Core':''),select);opt.value=i;
    }
    const inspector=el('div',null,detail);inspector.className='statline';inspector.id='intel-placement';inspector.setAttribute('aria-live','polite');
    let key='visits';
    select.value=String(s.tiles[focus]?focus:(s.placements[0]?.tile??s.entry));
    function redraw() {
      const selected=Number(select.value), data=s[key], max=Math.max(1,...data), ctx=map.getContext('2d');
      for(let i=0;i<s.tiles.length;i++){
        const x=i%s.width*12, y=Math.floor(i/s.width)*12, n=data[i];
        ctx.fillStyle=!s.tiles[i]?'#111019':n?'#d99050':'#51454e';
        ctx.globalAlpha=n ? .4+.6*n/max : 1;ctx.fillRect(x,y,11,11);ctx.globalAlpha=1;
        if(n){ctx.strokeStyle='#ffe1a0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+2,y+9);ctx.lineTo(x+2+7*n/max,y+9);ctx.stroke();}
        if(i===selected){ctx.strokeStyle='#fff3c2';ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,9,9);}
      }
      for(const [k,b] of buttons)b.setAttribute('aria-pressed',String(key===k));
      legend.textContent=labels[key]+' · grey is zero; a longer mark means more. Highest on one tile: '+Math.max(...data)+'.';
      const p=s.placements.find(p=>p.tile===selected);
      inspector.replaceChildren();
      el('b',coord(selected,s.width)+(p?' · '+p.name+' · '+p.status:''),inspector);
      el('p',s.visits[selected]+' raider entries · '+s.damage[selected]+' damage to raiders here · '+s.deaths[selected]+' defeats here',inspector);
      if(p)el('p',p.damage+' dealt by this placement · '+p.absorbed+' taken · '+p.healing+' restored · '+p.targets+' raiders damaged · '+p.defeated+' finishing hits'+(p.guard?' · '+seconds(p.delay)+' as combat focus'+(p.deathAt===null?'':' · Fell at '+seconds(p.deathAt)):' · '+p.activations+' activations · '+p.disarmed+' disarms · '+seconds(p.control)+' effective snare'),inspector);
    }
    for(const [k,b] of buttons)b.onclick=()=>{key=k;redraw();};
    select.onchange=redraw;
    map.onclick=e=>{
      const r=map.getBoundingClientRect();
      const i=Math.floor((e.clientY-r.top)*s.height/r.height)*s.width+Math.floor((e.clientX-r.left)*s.width/r.width);
      if(s.tiles[i]){select.value=i;redraw();}
    };
    redraw();
    return detail;
  }
  return {Ledger, render};
})();
if (typeof module!=='undefined') module.exports=GravesIntelligence;
