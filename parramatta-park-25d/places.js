// East/south metres in the same frame as Parramatta Park v2 and v3.
// Widths and heights are deliberately exaggerated for the illustrated view.
export const places = [
  {name:'George Street Gatehouse',short:'Gatehouse',x:480,z:305,art:0,width:53,
    note:'Follow the old George Street line from the brick arch to the house on the hill.'},
  {name:'Rumsey Rose Garden',short:'Rose garden',x:218,z:483,
    note:'Look for the rows of pink and crimson roses beside the winding path.'},
  {name:'Old Government House',short:'Old Government House',x:220,z:236,art:1,width:101,
    note:'Two low wings frame the central doorway. The long avenue leads back to the gate.'},
  {name:'The Bath House',short:'Bath House',x:0,z:224,art:2,width:40,
    note:'Light shines through the open arches of this old bath house, now a pavilion.'},
  {name:'The Crescent',short:'The Crescent',x:76,z:101,
    note:'The slope curves around the open lawn like the seats of an amphitheatre.'},
  {name:'Parramatta River',short:'River crossing',x:224,z:98,
    note:'Look down through the trees for the footbridge and ripples from the ducks.'},
  {name:'Dairy Cottage',short:'Dairy Cottage',x:164,z:-375,art:3,width:54,
    note:'A shaded verandah catches the last stretch of the flight beside the northern bend.'}
];
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,u)=>a+(b-a)*u;
export const smooth=u=>u*u*(3-2*u);
export const depth=.63;
