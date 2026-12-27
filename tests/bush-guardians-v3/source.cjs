// Load the same gameplay modules as the browser for deterministic simulations.
const fs=require('node:fs');
module.exports=['data','shadows','wild','run','rivals','crossroads','talents','chronicle','missions','ui','living','recruit','legacy','fusion','transfer'].map(k=>fs.readFileSync('bush-guardians-v3/'+k+'.js','utf8')).join('\n');
