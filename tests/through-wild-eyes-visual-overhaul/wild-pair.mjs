import {game} from './wild-game.mjs';
import {Pair} from '../../through-wild-eyes-visual-overhaul/js/companions.js';
import {Ecology} from '../../through-wild-eyes-visual-overhaul/js/ecology.js';
export function setup(sp) {
  const g=game(sp);
  g.pair=new Pair(g);g.env.col={resolve(){}};
  g.started=true;g.life={people:[]};g.eco.env=g.env;
  for (const key of ['shelterSite','shaded','sheltered','threatNear']) g.eco[key]=Ecology.prototype[key];
  g.voices.burst=()=>{};g.voices.screech=()=>{};g.voices.chatter=()=>{};g.hud.showMarks=()=>{};
  g.discovery.observe=()=>{};
  return g;
}
