// Run with node tests/season.cjs. Pass --full to simulate every 2023 weekend at 100%.
"use strict";
const assert=require('node:assert/strict');
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career','model','world','ui','paddock'])require('../'+f);
const R=Racing,C=Career,full=process.argv.includes('--full');
const distances=[308238,308450,306124,306049,308326,260286,307236,305270,306452,306198,306630,308052,306587,306720,306143,307471,308611,308405,305354,305879,309958,306183];
const counts=[57,50,58,51,57,78,66,70,71,52,70,44,72,53,62,53,57,56,71,71,50,58];
assert.equal(Grid.circuits.length,22);
for(const t of Grid.circuits){
 const tr=Grid.course(t.i);
 assert.equal(t.laps,counts[t.i]);assert.equal(t.laps*t.length-t.offset,distances[t.i]);
 assert(t.sectors[0]>0&&t.sectors[0]<t.sectors[1]&&t.sectors[1]<t.length);
 assert(tr.path.every(p=>[p.x,p.y,p.z,p.line,p.limit,p.bend].every(Number.isFinite)));
 assert.deepEqual(tr.sample(0),tr.sample(tr.length));
 let road=tr.path.reduce((d,p,i,a)=>d+Math.hypot(p.x-a[(i+1)%a.length].x,p.z-a[(i+1)%a.length].z),0);
 assert(Math.abs(road-t.length)<3,t.code+' centreline '+road);
 t.drs.forEach(([u,v,w],index)=>{
  assert([u,v,w].every(x=>x>=0&&x<t.length));
  assert.equal(tr.at(v+6).zone,index);assert.equal(tr.at(w-6).zone,index);
 });
 if(!full)for(const m of Object.values(World.makeTrack(tr))){assert(m.data.length%36===0);assert(m.data.every(Number.isFinite))}
}
let g=C.begin({seed:2638,team:2,ai:2,works:Works.map(),...(full?{}:{laps:5})}),total=0,races=0,sprints=0;
g.works.teams[2].paint='#0a93ef';
function race(mode){
 const opt=C.options(g,mode),s=R.create(opt),t=s.t;
 assert.equal(s.me.start,(mode==='race'?g.week.qual:g.week.shootout).findIndex(d=>d.id==='me')+1);
 if(full)assert.equal(s.laps,mode==='race'?t.laps:t.sprint);
 R.simulate(s);
 const winner=s.sorted[0];assert.equal(s.sorted.length,20);
 assert.equal(new Set(s.sorted.map(c=>c.rank)).size,20);
 assert(winner.completed===s.laps||winner.finish>=s.timeLimit);
 for(const c of s.sorted){
  assert(c.finish>0||c.out);assert(c.ers>=0&&c.ers<=100);assert(c.tread>=0&&c.tread<=1);
  assert(Number.isFinite(c.d)&&Number.isFinite(c.v)&&Number.isFinite(c.x));
  assert.equal(c.splits.length,c.completed);
  assert(c.dispensed<=4&&c.harvested<=2);
  if(!c.out){assert(c.completed<=winner.completed);assert(R.legal(s,c))}
  if(full&&mode==='race'&&t.code==='QAT'&&!c.out&&c.completed>54)assert(c.stops>=3);
 }
 assert(!s.me.dsq,'unexpected DSQ '+t.code);assert(!s.sorted.some(c=>c.dsq&&!c.player),'AI DSQ '+t.code);
 const rep=C.raceResult(g,s),serialized=JSON.stringify(g);
 C.raceResult(g,s);assert.equal(serialized,JSON.stringify(g));
 const points=rep.grid.reduce((a,c)=>a+c.pts,0);
 if(mode==='race'){assert([101,102].includes(points));races++}else{assert.equal(points,36);sprints++}
 total+=points;
 const b=C.board(g);
 for(let group of [b.rows,b.teams])assert.equal(group.reduce((n,d)=>n+d.score,0),total);
 console.log(t.code,mode,opt.sky,winner.completed+'/'+s.laps,R.fmt(winner.finish),points+'pt',s.me.stops+' stops');
}
for(let i=0;i<22;i++){
 g=JSON.parse(JSON.stringify(g));assert.equal(g.round,i);
 C.timeTrial(g,'practice');
 let skill=i%4;if(g.stats[skill]>=99){assert(!C.train(g,skill));skill=g.stats.findIndex(a=>a<99)}
 if(skill!==-1){assert(C.train(g,skill));assert(!C.train(g,0))}
 C.timeTrial(g,'qual');assert.deepEqual(g.week.qRuns.map(r=>r.length),[20,15,10]);
 const before=g.week.qual.map(c=>c.id);assert.equal(new Set(before).size,20);
 assert(!C.install(g,0));
 if(C.activeSprint(g)){
  C.timeTrial(g,'shootout');race('sprint');assert.deepEqual(g.week.qual.map(c=>c.id),before);
 }
 race('race');
 C.advance(g);if(g.phase==='story')C.answer(g,i%2);
}
assert(g.champ);assert.equal(races,22);assert.equal(sprints,6);assert.equal(g.history.length,1);
const candidate=Grid.teams.findIndex((t,i)=>i!==g.team&&C.eligible(g,i));
if(candidate>=0){
 const move=JSON.parse(JSON.stringify(g)),dest=Works.home({...g,team:candidate});
 assert(C.next(move,candidate));assert.equal(move.works.teams[2].paint,'#0a93ef');
 assert.deepEqual(Works.home(move),dest);console.log('Transfer after full calendar',g.team,candidate,move.year);
}
assert(C.next(g,2));assert.equal(g.year,2);assert.equal(g.results.length,0);assert.equal(C.board(g).me.score,0);
console.log('PASS',races,'races',sprints,'sprints',total,'points');
