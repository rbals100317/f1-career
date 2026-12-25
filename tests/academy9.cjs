'use strict';
const assert=require('node:assert/strict');
for(const f of ['venues','grid','engineering','works','road','power','suspension','tyres','controls','vehicle','collision','race','career','ui','paddock','telemetry','console'])require('../'+f);
let g=Career.begin({seed:802,team:4,rounds:6,laps:1});
const orig=JSON.stringify(Grid.teams),C=Career;
const log=[];
for(let i=0;i<25;i++){
 // Fast-forward the calendar explicitly, checking roster transitions separately from full-season simulation.
 g.champ=true;const preview=C.succession(g);assert(C.next(g,4,i%2));
 assert.deepEqual(preview.grid,g.seats9);
 const a=C.options(g,'race'),mate=C.teamMate(g);
 assert.equal(new Set(a.grid.map(c=>c.id)).size,20);
 assert(a.grid.some(c=>c.id===mate.code&&c.team===4));
 if([0,7,24].includes(i)){
  let s=Racing.create(a);s.lights=0;
  for(let k=0;k<300;k++)Racing.step(s,1/120,{auto:true});
  g.checkpoint=Racing.capture(s);let r=SaveCodec.decode(SaveCodec.encode(g));delete g.checkpoint;
  assert.deepEqual(r.seats9,g.seats9);assert.equal(r.checkpoint.time,s.time);
  const b=Racing.create(C.options(r,'race'));assert(Racing.restore(b,r.checkpoint));assert.deepEqual(b.cars.map(c=>c.d),s.cars.map(c=>c.d));
 }
 g=SaveCodec.decode(SaveCodec.encode(g));
 log.push({y:g.year,n:g.academy9,mate:mate.code,roster:a.grid.map(c=>c.code).join(' ')})
}
assert.equal(orig,JSON.stringify(Grid.teams));assert(g.academy9>=20);assert(g.changes9.length<=48);
console.log(log);console.log('PASS 25 offseason transitions, 3 in-race checkpoints, unique rosters, original 2023 unchanged');
