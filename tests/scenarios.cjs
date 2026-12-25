'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
for(const f of ['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career','ui','paddock','telemetry','console'])require('../'+f);
const R=Racing,C=Career;
const cp=a=>JSON.parse(JSON.stringify(a)),rnd=x=>+x.toFixed(3);
function start(track=21,n=20,laps=8,extra={},seed=222){
 const g=C.begin({seed,team:2,laps,ai:2});g.round=track;C.weekend(g,'dry');
 const o=C.options(g,'race');o.grid=[o.grid.find(a=>a.id==='me'),...o.grid.filter(a=>a.id!=='me')].slice(0,n);
 const s=R.create({...o,...extra});s.lights=0;
 return {s,c:s.me,g,t:s.t};
}
function advance(s,sec,inp={auto:true,result:true}){const hz=inp.result?18:120;for(let k=0;k<Math.round(sec*hz)&&!s.done;k++)R.step(s,1/hz,inp)}

const log=[],name=process.argv[2];
function test(id,f){if(name&&Number(name)!==id)return;try{const data=f();log.push({id,data});console.log(id,'PASS',JSON.stringify(data))}
catch(e){console.error(id,'FAILED',e.stack);process.exitCode=1}}
test(31,()=>{
 const g=C.begin({team:2,seed:99,laps:57});
 let opt=Sessions.setup(g,C.options(g,'practice'));
 opt.grid=opt.grid.filter(x=>x.id==='me');
 const s=R.create(opt),z=s.session,c=s.me;z.choice=0;z.goal=0;
 Sessions.queue(s,c);advance(s,6);
 while(!c.completed&&s.time<380)advance(s,.5);
 const initial=Sessions.estimate(z.records,1,s.t,57);c.run='in';
 while(c.run!=='garage'&&s.time<580)advance(s,.5);
 z.choice=1;z.goal=1;Sessions.queue(s,c);
 while(c.completed<7&&s.time<1500)advance(s,.5);
 const last=Sessions.estimate(z.records,1,s.t,57);
 assert(initial.n===0&&last.n>=4&&last.hi-last.lo<initial.hi-initial.lo);
 Sessions.commit(g,s);assert.equal(C.options(g,'race').estimate.n,last.n);
 return {before:initial,after:last,medium:z.records.slice(1).map(r=>[rnd(r.time),rnd(r.fuel),rnd(r.wear)])};
});
test(32,()=>{
 const {g}=start(13);const s=R.create(Sessions.setup(g,C.options(g,'qual'))),[a,b]=s.cars;
 assert.equal(s.session.end,1080);advance(s,10);assert(s.cars.filter(c=>c.run==='out').length>=3);
 for(const c of [a,b]){c.run='out';c.runSet=0;c.sent=978;c.tire=2}
 const first=Sessions.cross(s,a,1079.8),late=Sessions.cross(s,b,1080.2);
 const finish=Sessions.cross(s,a,1164.2);
 assert(first.canStart&&!late.canStart&&finish.credited&&!finish.canStart);
 const x=s.cars[2];x.run='fly';x.runSet=0;x.invalid=true;x.lapStart=1000;Sessions.cross(s,x,1080.2);assert(!x.best);
 s.flag='red';s.flagTime=9;const t=s.time;advance(s,2);assert.equal(s.time,t);
 return {early:first.canStart,late:late.canStart,lap:rnd(a.best),invalid:x.best,redClock:s.time,queue:s.session.queue.length};
});
test(33,()=>{
 let {s,c}=start();s.time=34;c.brake=.9;
 const old=Strategy.call(s,3);Comms.ask(s,3);s.time+=.6;Comms.tick(s);assert.equal(s.radio.history.length,0);
 Officials.incident(s,c,2);c.brake=0;s.time+=3.4;Comms.tick(s);
 const updated=s.radio.history[0].line;assert(updated.includes('SC')&&old!==updated);
 return {old,updated};
});
test(34,()=>{
 const {s,c,t}=start(13,5,20);
 const [me,f,...traffic]=s.cars;c.d=t.length-248;c.rank=2;c.tread=.83;
 for(const a of s.cars){a.v=60;a.last=t.length/60;a.d=c.d-1800}
 c.d=t.length-248;f.d=c.d+1.8*60;f.rank=1;f.tread=.48;s.sorted=[f,c,...traffic];
 const free=Strategy.compare(s),v=free.options[0],future=(248-196+346)/60+v.loss;
 traffic.forEach((a,i)=>{a.last=t.length/56;a.d=c.d-v.loss*60+4*future+(i*.58+.7)*60;a.tread=.3});
 const stack=Strategy.compare(s);
 const format=x=>x.options.map(a=>[a.wait,a.rank,rnd(a.traffic),rnd(a.cost)]);
 assert(stack.options[0].rank>v.rank&&stack.best.wait!==free.best.wait);
 return {free:format(free),busy:format(stack),recommend:[free.best.wait,stack.best.wait],loss:v.split};
});
test(35,()=>{
 const {s,c,t}=start(21,2),f=s.cars[1];c.d=1750;c.v=85;f.v=83;f.d=c.d+13;
 let b=45;while(b<240&&Math.abs(t.at(c.d+b).bend)<.004)b+=15;
 f.x=Math.sign(t.at(c.d+b).bend||t.at(c.d).bend||.01)*(Math.min(t.at(c.d).half,t.at(c.d+b).half)-1.6);
 const picks=[false,true].map(k=>Duel.pick(s,c,f,13,t.at(c.d),k));assert.notEqual(picks[0].choice,picks[1].choice);
 return picks.map(p=>[p.choice,p.why]);
});
test(36,()=>{
 let rows=['away','cross'].map(cell=>{
  const {s,c}=start(11,2,8,{cell});
  const samples=[];for(let i=0;i<256;i++){s.time+=.5;Radar.update(s);TrackSurface.update(s,.5);if([49,189,249].includes(i)){let r=Radar.read(s);samples.push([r.now.map(rnd),r.tyre,r.sums.map(rnd)])}}
  return samples;
 });
 assert.deepEqual(rows[0][0],rows[1][0]);assert.notEqual(rows[0][1][1],rows[1][1][1]);return rows;
});
test(37,()=>{
 const run=temp=>{
  const {s,c}=start(21,1,5,{clutch:true});c.launch.rpm=10500;c.launch.held=2;
  for(const w of c.wheels)w.core=w.surface=w.inner=w.outer=w.middle=temp;
  advance(s,14,{gas:true,auto:false});const l=c.launch;
  assert(l.hundred&&l.entry);return [temp,...[l.reaction,l.spin,l.hundred,l.entry].map(rnd)];
 };
 const values=[run(54),run(97)];assert(values[0][3]>values[1][3]);return values;
});
test(38,()=>{
 const {s,c,t}=start(21,6,12);const L=t.length;
 s.cars.forEach((a,i)=>{a.d=L*3+700-i*12-(i===2||i===4?L:0);a.lap=Math.floor(a.d/L)+1;a.v=31});s.time=310;
 Officials.incident(s,c,2);const r=s.control;c.pit=1;r.sc.phase='인도';r.sc.d=s.cars[1].d+25;r.rescue.elapsed=8;s.flagTime=0;
 Neutral.update(s,.05);assert(r.sc&&s.flagTime>0);
 r.rescue.elapsed=14;Neutral.update(s,.05);const before=cp(r.sc),train=r.train.slice();
 assert.equal(before.leader,s.cars[1].id);assert.equal(before.unlaps.length,2);
 r.sc.d=r.sc.target-2;for(let i=0;i<10&&r.sc;i++){Neutral.update(s,.05);Officials.director(s,.05)}
 const lead=s.cars[1];assert(lead.holdLine>lead.d);
 const line=lead.holdLine;lead.d=line+.1;Neutral.limit(s,lead,null,0,100,.05,t.at(line));
 assert.equal(lead.holdLine,0);assert.equal(s.control.pen.length,0);
 return {newLeader:before.leader,train,unlap:before.unlaps,line,drs:lead.drsFrom,pen:s.control.pen.length};
});
test(39,()=>{
 const {s,c,t}=start(21,2,8,{manualDRS:true,record:true}),f=s.cars[1];
 c.d=180;c.x=0;c.v=67;f.x=-2;f.v=78;f.d=c.d-14;
 const seen=PitWall.rear(s,-1).length;f.d=c.d-1;const side=PitWall.rear(s,-1).length;
 f.d=c.d-88;c.d=t.drs[0][1]+22;c.lap=3;c.drsRequest=true;c.eligible=0xffff;
 R.step(s,1/120,{gas:true});const open=[c.drs,rnd(c.drag),rnd(c.load),PitWall.wheel(s).includes('DRS OPEN')];
 R.step(s,1/120,{brake:true});const shut=[c.drs,rnd(c.drag),rnd(c.load),PitWall.wheel(s).includes('DRS OPEN')];
 assert(seen&&!side&&open[0]&&!shut[0]&&shut[1]>open[1]);return {seen,side,open,shut};
});
test(40,()=>{
 const {s,c}=start(21,2,3);const states=[];
 for(const n of [0,.5,1]){s.time=n*260;c.d=n*s.laps*s.t.length;Radar.update(s);WeatherSystem.update(s);states.push([rnd(s.night),rnd(s.asphalt)])}
 assert(states[0][1]>states.at(-1)[1]);return states;
});
test(41,()=>{
 return ['win','fail','sc'].map(x=>{
  const {s,c,g}=start(21,20,12),m=s.cars.find(v=>v.team===c.team&&v!==c),f=s.cars[2];c.rank=6;m.rank=5;f.rank=4;
  c.lap=m.lap=3;c.d=1210;m.d=1218;f.d=1310;
  Orders.begin(s,m,c,f);Comms.ask(s,7);c.d=1230;c.rank=5;m.rank=6;s.time=3;Orders.tick(s);
  if(x==='sc'){s.flag='sc';s.time++;Orders.tick(s);s.flag='green';c.lap++;s.time++;Orders.tick(s)}
  c.lap=6;if(x==='win'){c.d=1350;c.rank=4} s.time++;Orders.tick(s);
  const status=s.order.status;
  if(x==='fail'){m.d=c.d+10;c.rank=6;m.rank=5;s.time++;Orders.tick(s)}
  assert.equal(status,x==='win'?'won':x==='fail'?'return':'try');
  return [status,s.order.deadline,s.order.why||'연장'];
 });
});
test(42,()=>{
 const {g}=start(0);g.rp=500;assert(C.install(g,1));g.round=2;C.weekend(g);const w=g.week;assert(w.kit);
 w.samples=[{key:'A',time:92,fuel:13,startWear:.03,tyre:1,kit:false},{key:'B',time:91.6,fuel:13.3,startWear:.035,tyre:1,kit:true}];
 w.mateData=[{...w.samples[0],kit:true},{...w.samples[1],kit:false}];
 Workshop.allocate(g);const owners=C.roster(g).filter(v=>v.specNew);assert.equal(owners.length,1);
 w.qRuns=[[]];assert(!Workshop.allocate(g));return {owner:owners[0].id,kit:w.kit,compare:Workshop.compare(w.samples)};
});
test(43,()=>{
 const result=[];
 for(const weak of [true,false]){
  const g=C.begin({team:weak?6:2,laps:3,seed:91}),d=Season.data(g);
  d.reviews=Array.from({length:6},(_,i)=>({year:1,round:i,car:weak?24:3,qual:weak?.64:-.3,finish:weak?1:0,wear:.7,feedback:1,fault:weak?0:1}));
  g.round=7;const a=Season.offers(g);g.champ=true;const team=a.find(a=>a.offered).team;assert(C.next(g,team,0));
  const ids=C.roster(g).map(c=>c.id);assert.equal(new Set(ids).size,20);
  result.push({rating:d.rating,offers:a.filter(v=>v.offered).map(v=>[v.team,v.years,v.goal]),no:a.filter(v=>!v.offered).slice(0,2).map(v=>v.reason),seats:ids.length});
 }
 assert(result[0].offers.length>result[1].offers.length);return result;
});
test(44,()=>{
 const {g}=start(0);assert(!Season.question(g));
 Season.event(g,'팀 오더',3,'VER','반환 요청','kept');Season.reply(g,0);
 const out=['kept','broken'].map((v,i)=>{const a=cp(g);a.round++;Season.event(a,'팀 오더',6,'VER',i?'기한 경과':'반환 완료',v);return Season.question(a).line});
 assert(out[0]!==out[1]&&out[0].includes('BHR'));return out;
});

test(45,()=>{
 const g=C.begin({name:'Final Test',team:2,seed:303,laps:5,ai:2});g.phase='hub';
 for(let i=0;i<21;i++){
  const roster=C.roster(g),me=roster.find(x=>x.id==='me'),op=roster.find(x=>x.id==='LEC'),grid=roster.filter(x=>x!==me&&x!==op);
  if(i===20){grid.splice(0,0,grid.pop());grid.splice(1,0,me);grid.splice(4,0,op)}
  else grid.unshift(...(i%2?[me,op]:[op,me]));
  const results=grid.map((v,j)=>({...v,rank:j+1,start:j+1,time:456+j*3,completed:5,pts:Grid.points[j]||0,classified:true,out:0}));
  g.results.push({round:i,track:i,grid:results,rank:results.find(a=>a.id==='me').rank,start:1,pts:results.find(a=>a.id==='me').pts,splits:[],mate:9,rep:0,rp:0,trust:0});
 }
 g.round=21;C.weekend(g,'dry');let grid=C.roster(g),drivers=grid.filter(c=>!['me','LEC'].includes(c.id));
 drivers.splice(1,0,grid.find(c=>c.id==='LEC'));drivers.splice(4,0,grid.find(c=>c.id==='me'));
 g.week.qual=drivers.map((v,i)=>({...v,time:87+.1*i,stage:i<10?3:i<15?2:1}));g.week.qRuns=[g.week.qual,g.week.qual.slice(0,15),g.week.qual.slice(0,10)];
 const s=R.create(C.options(g,'race'));s.time=211;
 s.cars.forEach((a,i)=>{
  a.d=2*s.t.length+400-i*18;a.lap=3;a.completed=2;a.v=55;
  a.lapStart=s.time-(400-i*18)/55;a.splits=[103+i*.16,a.lapStart-103-i*.16];a.last=a.splits[1];
  a.fuel=Math.max(6,a.fuel-3.1);a.lapFuel=a.fuel;a.tread=.932;
  a.plan=3;a.launch=null;
 });
 const b=C.board(g);assert.equal(b.me.score-b.rows.find(c=>c.id==='LEC').score,8);
 let x=Season.project(s),tied=x.rows[0].score===x.rows[1].score;
 assert(tied);
 const opponent=s.cars[1],r=s.opts.title.rows.find(x=>x.id==='LEC');
 r.places[0]++;const wins=Season.project(s).winner;r.places[0]--;
 opponent.best=84;const fast=Season.project(s).winner;opponent.best=0;
 opponent.penalty=5;const pen=Season.project(s).winner;opponent.penalty=0;
 assert(wins==='LEC'&&fast==='LEC'&&pen==='me');
 g.checkpoint={...R.capture(s),auto:true,rewinds:3,lap:3};s.lights=0;g.checkpoint.lights=0;
 g.starts=21;g.earned=b.me.score;g.wins=b.me.wins;g.podiums=b.me.podiums;
 if(process.env.FINAL_SAVE)fs.writeFileSync(process.env.FINAL_SAVE,JSON.stringify(g));
 return {before:b.rows.slice(0,2).map(a=>a.score),finish:x.rows.slice(0,2).map(a=>a.score),base:x.winner,wins,fast,pen};
});
test(46,()=>{
 const verdict=[false,true].map(swap=>{
  const {s,c}=start(13,2,5,{record:true}),b=s.cars[1];s.time=54;c.d=776;b.d=780;c.prevV=79;b.prevV=64;c.target=63;c.throttle=1;
  c.player=!swap;b.player=swap;
  Officials.contact(s,c,b,true,15,4);
  const q=s.book.clips[0],f=q.frames[q.idx];assert.equal(f.t,q.at);assert.equal(f.cars[0].d,c.d);
  return [q.judge.id,q.judge.action,q.at,q.judge.detail];
 });assert.deepEqual(verdict[0],verdict[1]);return verdict;
});
test(47,()=>{
 const runs=[true,false].map(late=>({tire:1,fuel:20,tread:.98,rows:Array.from({length:71},(_,i)=>{
  const d=i*10;return [d,d/53+(late?(d<300?-.28*d/300:-.28+(d-300)*.002):0),d<300?60:d<360?23:d<470&&late?34:51,
   d>(late?230:190)&&d<300?1:0,.24,d>(late?400:340)?1:0,late?.19:.07]
 })}));
 const r=Notebook.lesson(runs[0],runs[1],300,700,0);
 assert(r.entry<0&&r.total>0);return r;
});
test(48,()=>{
 const {s,g,c}=start(11,6,3,{record:true,cell:'cross',cellStart:5});c.d=s.t.length-287;c.v=58;c.sector=2;s.time=3;
 for(let a of s.cars.slice(1)){a.d=c.d-a.start*21;a.v=57;a.sector=2}
 const original=JSON.stringify([g,R.capture(s)]);Notebook.save(s,'강수 직전');
 const vals=['extend','inter'].map(cmd=>{const x=Notebook.fork(s,0,cmd);R.simulate(x);return Notebook.summary(x)});
 assert.equal(JSON.stringify([g,R.capture(s)]),original);assert.notDeepEqual(vals[0],vals[1]);return vals;
});
test(49,()=>{
 return ['hold','service','train'].map(phase=>{
  const {s,c,t}=start(5,5,5);
  if(phase==='train'){Officials.incident(s,c,2);advance(s,4)}
  else{
   c.pit=1;c.pitTire=2;c.pitEnd=t.length+150;c.penalty=5;c.d=t.length-32;c.v=0;c.sector=2;
   advance(s,phase==='hold'?2:6);
  }
  const q=cp(R.capture(s)),b=R.create(cp(s.opts));assert(R.restore(b,q));assert.equal(c.pitClock,b.me.pitClock);
  advance(s,13);advance(b,13);
  const states=x=>[x.me.stops,x.me.served,rnd(x.me.d),rnd(x.me.v),x.rand.state(),x.sorted.map(c=>c.id).join(','),rnd(x.flagTime),x.me.penalty];
  assert.deepEqual(states(s),states(b));if(phase!=='train')assert(c.stops===1&&c.served===5);
  return [phase,rnd(q.cars[0].pitClock),states(s)];
 });
});
test(50,()=>{
 const a=[false,true].map(result=>{
  const {s,c}=start(5,3,5);s.cars[1].team=c.team;
  const b=s.cars[1];for(const v of [c,b]){v.pit=1;v.pitTire=2;v.d=s.t.length-32;v.pitEnd=s.t.length+150;v.sector=2}
  Officials.issue(s,c,'시험',5);advance(s,15,{auto:true,result});
  assert(b.stack>5);return [c.stops,c.served,b.stops,c.penalty,s.t.pitLimit,Officials.scale(s).length];
 });assert.deepEqual(a[0],a[1]);return a;
});
if(!name)fs.writeFileSync(__dirname+'/scenarios.json',JSON.stringify(log,null,2));

