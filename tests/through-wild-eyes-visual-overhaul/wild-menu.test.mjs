import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './wild-game.mjs';
import {renderGuide,renderLife} from '../../through-wild-eyes-visual-overhaul/js/wild-menu.js';
import {LIFE} from '../../through-wild-eyes-visual-overhaul/js/life.js';
import {CAREER} from '../../through-wild-eyes-visual-overhaul/js/modes.js';
import {guideState} from '../../through-wild-eyes-visual-overhaul/js/wild-goals.js';

function mockElement(tag) {
  return {tag,children:[],style:{},textContent:'',
    appendChild(node){this.children.push(node);},
    replaceChildren(){this.children=[];},
    find(text){if(this.textContent===text) return this;for(const c of this.children){const hit=c.find(text);if(hit)return hit;}}
  };
}
document.createElement=mockElement;
const el=document.getElementById;
for (const id of ['wildBody','lifeBox']) Object.assign(el(id),mockElement('div'));
for (const sp of ['cockatoo','flyingfox']) {
  test(sp+' · menu, sense, feed, pause, resume and restart actions',()=>{
    const g=game(sp),a=g.animal,h=g.hud;
    Object.assign(h,{g,closeMenu(){},showMarks(){}});
    g.voices.burst=()=>{};g.life={people:[]};
    const refresh=()=>{renderGuide(h);renderLife(h,LIFE[sp],CAREER[sp]);};
    const tick=()=>{g.t+=.1;g.dyn.update(.1);};
    refresh();el('wildBody').find('Start route').onclick();tick();
    assert.equal(g.dyn.cur.stage,sp==='cockatoo'?'look':'sniff');
    g.t++;g.useSense();tick();tick();
    const n=g.dyn.target();
    if(sp==='cockatoo') a.placeOnGround(n.x,n.z,0);
    else a.placeOnSite(g.branches.siblings({tree:n.tree,id:-1}).find(s=>s.height>3 && s.r>=.012));
    g.feeding=g.res.at(a);assert.equal(g.feeding.id,n.id);
    g.t++;g.onEvent('fed',a.state);tick();tick();
    assert.equal(guideState(g).visited.length,1);
    refresh();el('wildBody').find('Pause route').onclick();
    assert.equal(g.dyn.cur,null);
    el('wildBody').find('Resume route').onclick();tick();
    assert.equal(g.dyn.cur.stage,sp==='cockatoo'?'call':'pollen');
    el('mLife').onclick();g.story.i=1;g.persist();refresh();
    el('mLife').onclick();assert.equal(g.story.i,1);
    refresh();el('lifeBox').find('Restart chapter').onclick();assert.equal(g.story.i,0);
  });
}

import {setup} from './wild-pair.mjs';
import {flightOptions} from '../../through-wild-eyes-visual-overhaul/js/wild-outing.js';
for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · family flight from the guide, pause, resume, dismiss and fly without a task',()=>{
    const g=setup(sp),h=g.hud,body=el('wildBody');
    Object.assign(h,{g,closeMenu(){}});
    const tap=label=>{
      renderGuide(h);
      const button=body.find(label);
      assert.ok(button,label);
      assert.equal(button.style.minHeight,'44px');
      button.onclick();g.t+=.2;g.dyn.update(.2);
    };
    const {node,label}=flightOptions(g)[0];
    tap(label);assert.equal(g.dyn.target(),node);
    tap('Pause family flight');assert.equal(g.pair.company.trip,null);
    tap('Resume family flight');assert.equal(g.dyn.target(),node);
    tap('Part company');assert.equal(g.pair.members,null);
    tap('Forget this flight');assert.ok(!g.rec().wild.family.trip);
    tap('Just fly together');assert.equal(g.pair.members.length,2);
    assert.ok(!g.dyn.cur?.family);
    tap('Part company');assert.equal(g.pair.members,null);
  });
}

import {mealMemory,nodeKey,warn} from '../../through-wild-eyes-visual-overhaul/js/wild-memory.js';
for(const sp of ['cockatoo','flyingfox']) {
  test(sp+' · the World memory menu guards stale buttons and keeps a paused flight intact',()=>{
    const g=setup(sp),body=el('wildBody'),h=g.hud,bird=sp==='cockatoo';
    let dismissed=0;
    Object.assign(h,{g,closeMenu(){dismissed++;}});
    const n=flightOptions(g)[0].node;
    g.res.consume(n);mealMemory(g,n,'finds','scout');warn(g,n,bird?'dog':'crew',true);
    const label='Revisit · '+(bird?'Grass seeds':'Blossom');
    renderGuide(h);
    assert.ok(body.find('Recent warnings'));assert.ok(body.find('Familiar animals'));
    const stale=body.find(label);assert.equal(stale.style.minHeight,'44px');
    const stock=n.uses;n.uses=0;stale.onclick();
    assert.equal(dismissed,0);assert.ok(!g.pair.company);
    assert.ok(!body.find(label));assert.ok(body.find('No food left · earlier warning about '+(bird?'dog':'tree work')));
    n.uses=stock;renderGuide(h);body.find(label).onclick();
    assert.equal(dismissed,1);assert.equal(g.rec().wild.family.trip.patch,nodeKey(n));
    g.dyn.update(.3);assert.equal(g.dyn.target(),n);
    renderGuide(h);body.find('Pause family flight').onclick();
    assert.ok(!body.find(label));assert.ok(body.find('Resume family flight'));
    assert.equal(g.rec().wild.family.trip.patch,nodeKey(n));
    g.mode='daily';renderGuide(h);assert.ok(!body.find(label));
  });
}
