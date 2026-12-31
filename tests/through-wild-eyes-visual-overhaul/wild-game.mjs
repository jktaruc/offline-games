// Run actual mode entry, chapter setups, persistence and results. Stub only external surfaces.
import {fixture} from './wild-fixture.mjs';
const elements=new Map();
const element=id=>{
  if(!elements.has(id))elements.set(id,{classList:{add(){},remove(){},toggle(){}},style:{},dataset:{}});
  return elements.get(id);
};
globalThis.window={TWE:{}};
globalThis.document={body:element('body'),getElementById:element};
export const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const {Game}=await import('../../through-wild-eyes-visual-overhaul/js/game.js');
export function game(sp,preset) {
  const g=fixture(sp,preset);
  Object.setPrototypeOf(g,Game.prototype);
  for (const key of ['persist','applyMods','addXP']) delete g[key];
  Object.assign(g,{pair:{clear(){}},lab:{stop(){}},discovery:{show(){}},dropCatch(){},timeCard(){},stageMods:{},
    senseReady:0,lastBlossomTree:null,lastDrinkT:-1,blackout:false});
  g.hud.tipClose=()=>{};
  return g;
}
