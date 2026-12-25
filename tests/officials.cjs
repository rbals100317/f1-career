'use strict';
const a=require('node:assert/strict');
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career','telemetry'])require('../'+f);
const C=Career,O=Operations,R=Racing,F=Officials;
function round(track=0,laps=5){
 const g=C.begin({team:2,seed:500,laps});g.round=track;C.weekend(g,'dry');
 const opt=C.options(g,'race'),s=R.create(opt);return {g,s,c:s.me};
}
for(const i of [0,3,10,13]){
 const {g}=round(i),w=g.week,stock=w.tyres,sp=i===3,ata=i>=10;
 a.equal(stock.supply.slice(0,3).reduce((x,y)=>x+y),sp?12:ata?11:13);
 for(let f=0;f<3;f++)C.timeTrial(g,'practice',82);
 a.equal(w.fp.length,sp?1:3);a.equal(stock.returns.length,sp?1:ata?4:6);
 for(let j=0;j<3;j++){
  if(ata)a.equal(C.options(g,'qual').tire,[2,1,0][j]);
  C.timeTrial(g,'qual',55);
 }
 a(C.lock(g));a(!C.install(g,0));a(w.qual.length===20);
 if(sp)for(let j=0;j<3;j++){a.equal(C.options(g,'shootout').tire,[1,1,0][j]);C.timeTrial(g,'shootout',56)}
 w.pitStart=1;a(C.options(g,'race').grid.at(-1).pitStart);
}
console.log('PASS FP, Q, SQ, ATA, returns, parc ferme and pit start');
{
 const {g}=round(7);const u=O.pool(g),team=g.ops.teams[g.team];
 for(const id of ['CASE','G']){const p=u[id];while(p.stock.length<4)p.stock.push({km:0,wear:0,first:2});a(O.swap(g,'me',id,true))}
 a.equal(u.pending,5);
 a.deepEqual(O.atr(team),[224,1400,56,4.2]);team.runs=223;a(!O.fund(team,1,9));team.runs=0;team.spent=136.4;a(!O.fund(team,0,9));
}
console.log('PASS gearbox pair, wind tunnel and cost ceilings');
{
 const {s,c}=round(8);
 R.step(s,1/120,{jump:true});a.equal(c.service[0].kind,'DT');
 c.off=1.3;c.d=s.t.length-55;F.limits(s,c,.01);a(c.invalid&&c.invalidateNext);
 const before=c.stewards.length;
 F.contact(s,c,s.cars[0],false,4,1.5);a.equal(c.stewards.length,before);
 c.target=33;c.prevV=91;s.cars[0].prevV=33;
 F.contact(s,c,s.cars[0],true,13,4.8);a(c.penalty===10&&c.points===2);
 const ai=s.cars[1];ai.target=33;ai.prevV=91;
 F.contact(s,ai,s.cars[0],true,13,4.8);a.equal(ai.penalty,c.penalty);
 F.issue(s,c,'test','SG');a.equal(c.service[1].kind,'SG');
 c.pit=1;c.d=s.t.length-13;c.pitEnd=s.t.length+150;
 PitLane.tick(s,c,.1,s.t.at(c.d));a.equal(c.stops,0);a.equal(c.pit,3);
 c.pit=1;c.penalty=0;for(let i=0;i<103;i++)PitLane.tick(s,c,.1,s.t.at(c.d));
 a.equal(c.stops,0);a.equal(c.service.length,0);
}
console.log('PASS jump, next lap invalidation, same fault for AI/player, DT and SG without service');
{
 const {s,c}=round(1);
 c.x=0;F.incident(s,c,2.8);a.equal(s.flag,'red');
 for(let i=0;i<234;i++)F.director(s,.1);a.equal(s.flag,'green');a(s.lights>0&&c.drsFrom>=3);
 c.wheels[0].arm=1;DamageSystem.hit(s,c,1,1,1.3);a.equal(c.damage,0);
 c.airborne={v:3,y:.36,omega:5,roll:2.93,pitch:.3,spin:0};c.airborne.v=-2;
 DamageSystem.advance(s,c,.02);a(c.health.halo<1&&c.out);
}
console.log('PASS red restart, soft touch, roll contact');
{
 const {s,c}=round(0);c.v=22;c.throttle=1;
 for(let i=0;i<190;i++){PowerUnit.update(s,c,1/120,true);a(c.powertrain.flow*3600<=100.000001);a(c.powertrain.mguk<=120000.1)}
 c.v=66;c.body.bottom=19000;for(let i=0;i<120;i++)DamageSystem.advance(s,c,1/120);
 a(c.plank<10&&c.fx.spark>0);
 c.dryMass=797;c.fuel=2;c.completed=5;c.finish=300;c.used=3;F.inspect(s);a(c.dsq===4);
}
console.log('PASS PU ceiling, simulated scrape and mass disqualification');

