// APEX SHIFT  •  tests/season.cjs
"use strict";
const assert=require('node:assert/strict');
for(const f of ['grid','race','career','model','world','ui','paddock'])require('../'+f);
const C=Career,R=Racing,T=Grid.teams;
function run(g){
 let w=g.week;
 if(g.round%2===0)C.timeTrial(g,'practice');
 const first=C.train(g,g.round%4);if(first){assert.equal(C.train(g,0),false)}else{assert(g.stats[g.round%4]>=99)}
 if(g.rp>=C.cost(g,g.round%4))C.install(g,g.round%4);
 C.timeTrial(g,'qual');
 assert.equal(w.qual.length,20);assert.ok(w.qual.every((c,i,a)=>!i||c.time>=a[i-1].time));
 assert.equal(C.install(g,0),false);
 const s=R.create(C.options(g,'race')),expect=w.qual.findIndex(c=>c.id==='me')+1;
 assert.equal(s.me.start,expect);
 R.simulate(s);
 assert(s.done);
 assert.equal(s.cars.length,20);
 assert.equal(new Set(s.cars.map(c=>c.id)).size,20);
 for(let c of s.cars){
  assert.ok(Number.isFinite(c.d)&&Number.isFinite(c.v)&&Number.isFinite(c.x)&&Number.isFinite(c.ers));
  assert(c.finish>0||c.out);assert(c.ers>=0&&c.ers<=100);assert(c.tread>=0&&c.tread<=1);
  if(!c.out)assert.equal(c.splits.length,s.laps);
  if(g.laps>=5&&!c.out)assert.ok(c.stops||c.penalty>=15);
 }
 assert.equal(new Set(s.sorted.map(c=>c.rank)).size,20);
 let reward=C.raceResult(g,s),before=JSON.stringify(g);
 assert.equal(reward.rank,s.me.rank);
 C.raceResult(g,s);assert.equal(before,JSON.stringify(g),'Duplicate settlement');
 const b=C.board(g);
 assert.equal(b.rows.reduce((v,r)=>v+r.score,0),g.results.length*101);
 assert.equal(b.teams.reduce((v,r)=>v+r.score,0),g.results.length*101);
 const v={g,pref:{},slots:[g],draft:{},page:'hub',teamBoard:0};
 for(let f of [Paddock.hub,Paddock.results,Paddock.briefing]){
  const html=f({...v,mode:'race'});assert.ok(!html.includes('undefined')&&!html.includes('NaN'));
 }
 for(let page of ['calendar','driver','rnd','standings'])assert(!Paddock.hub({...v,page}).includes('NaN'));
 C.advance(g);if(g.phase==='story'){assert(Paddock.story(v).length>50);C.answer(g,g.round%2)}
 return s.me;
}
let count=0,summary=[];
for(let [ai,team,laps,rounds]of [[0,9,3,6],[1,4,3,12],[2,2,5,12],[3,0,8,6]]){
 let g=C.begin({team,ai,seed:7024,name:'Test',code:'TST',number:47,laps,rounds});
 for(let y=1;y<=2;y++){
  for(let i=0;i<rounds;i++){g=JSON.parse(JSON.stringify(g));run(g);count++}
  assert(g.champ);assert.equal(g.history.length,y);
  assert(Paddock.final({g,pref:{}}).length>60);
  summary.push({ai,team:T[g.team].en,season:g.year,laps,rounds,rank:C.board(g).rank,points:C.board(g).me.score});
  const next=T.find(t=>t.id!==g.team&&C.eligible(g,t.id))||T[g.team];
  assert(C.next(g,next.id,1));assert.equal(g.results.length,0);assert.equal(g.round,0);
 }
}
for(let t of Grid.circuits){
 let tr=Grid.course(t.i);assert.ok(tr.path.every(p=>[p.x,p.y,p.z,p.line,p.limit,p.bend].every(Number.isFinite)));
 const start=tr.sample(0),end=tr.sample(tr.length);
 assert(Math.abs(start.x-end.x)<1e-5);
 let world=World.makeTrack(tr);
 for(let mesh of Object.values(world)){assert(mesh.data.length%36===0);assert(mesh.data.every(Number.isFinite))}
}
console.table(summary);
console.log('PASS',count,'races,',count*20,'driver finishes,',Grid.circuits.length,'environments');

