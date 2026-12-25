"use strict";
// Timed practice / qualifying share the race vehicle, surface and driver path. All clocks in seconds.
globalThis.Sessions=(()=>{
 const {clamp,wrap,tires}=Grid, goals=['원랩 페이스','롱런','연료 절약','타이어 관리'];
 const duration=(mode,q)=>60*(mode==='practice'?60:(mode==='shootout'?[12,10,8]:[18,15,12])[q-1]);
 const mean=(rows,f)=>rows.reduce((n,r)=>n+f(r),0)/Math.max(1,rows.length);
 function estimate(rows,i,t,laps){
  const valid=rows.filter(r=>r.tyre===i&&!r.reason&&r.wear>0),n=valid.length;
  const weight=n/(n+2),base=.022*tires[i][4],rate=mean(valid,r=>r.wear);
  const dist=laps>=.2*t.laps?1.31/laps:.149,adj=(weight*rate+(1-weight)*base)*dist/.022;
  const life=Math.max(1,.81/adj),spread=Math.min(.55,.34/Math.sqrt(1+n)+Math.sqrt(mean(valid,r=>(r.wear-rate)**2))/Math.max(.01,rate));
  const reference=mean(t.path.filter((p,i)=>i%10===0),p=>1/Math.max(12,p.limit))*t.length;
  // Remove the fuel contribution before regressing time on cumulative wear.
  const x=mean(valid,r=>r.startWear),fuelSlope=.031*t.length/5400;
  const norm=r=>r.time-r.fuel*fuelSlope;
  const avg=mean(valid,norm),den=mean(valid,r=>(r.startWear-x)**2);
  const slope=den>.00002?clamp(mean(valid,r=>(r.startWear-x)*(norm(r)-avg))/den,0,8):3.5;
  const pace=(n?avg-slope*x:reference/tires[i][3])+fuelSlope*Math.min(110,laps*t.length*.00035);
  return {i,n,life,lo:Math.max(1,life*(1-spread)),hi:life*(1+spread),pace,loss:adj*slope,
   fuelGain:fuelSlope*(n?mean(valid,r=>r.burn):t.length*.00035),laps:valid.map(r=>r.key)};
 }
 function setup(g,opt){
  let w=g.week,m=opt.mode,q=Career.stage(g,m),runs=m==='shootout'?w.sqRuns:w.qRuns;
  if(m!=='practice'&&runs.length){
   const ids=runs.at(-1).slice(0,20-5*runs.length).map(x=>x.id);
   opt.grid=opt.grid.filter(c=>ids.includes(c.id));
  }
  opt.timed={q,fp:(w.fp?.length||0)+1,duration:duration(m,q),goal:w.program??0,bank:structuredClone(w.tyres.sets),
   fixed:opt.sky==='dry'&&(m==='shootout'||m==='qual'&&w.tyres.alt),wet:opt.sky==='wet',
   fuel:w.runFuel??(m==='practice'?24:9),kit:w.kit?{...w.kit}:null};
  return opt;
 }
 function init(s){
  const o=s.opts.timed;
  s.timeLimit=o.duration+440;s.lights=0;
  s.session={...structuredClone(o),end:o.duration,exit:0,queue:[],next:0,records:[],reports:[],goal:o.goal,choice:s.opts.tire,index:-1};
  for(const [i,c] of s.cars.entries()){
   c.d=0;c.x=s.t.width+2;c.v=0;c.run='garage';c.outAt=i*1.74+2;
   c.sets=structuredClone(o.bank);c.runNo=0;c.mileage=0;c.rows=[];c.lap=1;c.orderTime=1e6;
   c.lapKm=0;c.wants=0;c.baseGrip=c.grip;
  }
 }
 function remaining(s){return s.session.end-s.time}
 function safe(s,c){
  const z=s.session,t=s.t,idx=z.queue.indexOf(c.id),q=idx<0?z.queue.length:idx;
  const temp=c.wheels[0].core,prep=clamp((98-temp)*.145,0,9)+(z.choice===2?3:0);
  const near=s.cars.filter(a=>a!==c&&a.run!=='garage'&&a.run!=='queue'&&!a.out&&wrap(a.d,t.length)<320);
  return Math.max(0,z.exit-s.time)+q*2.1+Math.max(0,3-near.reduce((a,b)=>Math.min(a,b.v?wrap(b.d,t.length)/b.v:0),5))+
   (c.outTime||z.nominal||(z.nominal=t.path.reduce((v,p)=>v+t.step/Math.max(12,Math.min(78,p.limit*.93)),0)+4))+prep+2.5;
 }
 function queue(s,c){
  let z=s.session;if(c.run!=='garage'||remaining(s)<=0||c.out||s.flag==='red')return false;
  const tyre=z.fixed?s.opts.tire:c.player?z.choice:z.wet?3:s.opts.mode==='practice'?(c.runNo+c.start)%3:0;
  const slots=c.sets[tyre],sq=s.opts.mode==='shootout'&&z.fixed;
  let index=c.player&&z.index>=0?z.index:slots.indexOf(Math.min(...slots));
  if(sq)index=c.sqSet??slots.indexOf(0);
  if(index<0||slots[index]==null){if(c.player)Racing.tell(s,'지정 새 세트가 남아 있지 않아','warn');return false}
  if(sq)c.sqSet=index;
  c.fit=[tyre,index];c.run='queue';z.queue.push(c.id);return true;
 }
 function release(s,c){
  const z=s.session;
  c.run='out';c.runNo++;c.sent=s.time;c.d=145;c.v=s.t.pitLimit/3.6;c.x=s.t.at(145).half-1.7;c.lateral=0;
  c.tire=c.fit[0];c.runSet=c.fit[1];c.tread=clamp(1-c.sets[c.tire][c.runSet]*.022*tires[c.tire][4],.15,1);
  c.fuel=c.startFuel=c.player?z.fuel:s.opts.mode==='practice'?24:10;
  c.ers=98;c.hot=0;c.cut=0;c.invalid=false;c.wants=0;c.mark='';c.dispensed=c.harvested=0;
  c.flies=0;if(s.book)delete s.book.traces[c.id];c.goal=c.player?z.goal:s.opts.mode==='practice'?1:0;
  c.cfg.fw=clamp(c.cfg.fw+(c.flapDelta||0),10,34);c.flapDelta=0;
  if(z.kit&&c.team===s.me.team&&s.opts.mode==='practice'){
   for(const other of s.cars)if(other.team===c.team&&other!==c&&other.run==='garage')other.specNew=z.kit.owner===other.id;
   c.specNew=z.kit.owner===c.id;c.grip=c.baseGrip*(c.specNew?1.006:1);
  }
  TirePhysics.mount(c);
  for(const w of c.wheels)w.core=w.inner=w.middle=w.outer=w.surface=71;
 }
 function park(s,c){
  c.run='garage';c.v=0;c.x=s.t.width+2;c.d=0;c.wants=0;
  c.outAt=s.time+(s.opts.mode==='practice'?35:48);
  if(c.player)s.session.bank=structuredClone(c.sets);
 }
 function request(s,c=s.me){
  if(c.run==='garage')return queue(s,c);
  if(c.run==='queue'){s.session.queue=s.session.queue.filter(id=>id!==c.id);park(s,c);return}
  if(c.run==='fly'){c.wants=+!c.wants;Racing.tell(s,c.wants?'기록 랩 뒤 인랩':'계속 기록 랩')}
  else c.run='in';
 }
 function mark(c,reason){if(!c.mark)c.mark=reason}
 function cross(s,c,stamp){
  const z=s.session,flying=c.run==='fly',canStart=stamp<z.end-1e-8;
  if(c.run==='out')c.outTime=stamp-c.sent;
  c.sets[c.tire][c.runSet]++;
  if(flying){
   const time=stamp-c.lapStart,reason=c.invalid?'기록 삭제':c.mark||'';
   const row={key:'FP'+z.fp+'-'+(c.rows.length+1),time,goal:c.goal,tyre:c.tire,fuel:c.fuelAt,burn:c.fuelAt-c.fuel,
    set:c.runSet,wear:Math.max(0,1-c.tread-c.wearAt),startWear:c.wearAt,reason,kit:!!c.specNew,stamp,
    setup:[c.cfg.fw,c.cfg.rw,c.cfg.front,c.cfg.rear].join('/')};
   c.rows.push(row);c.last=time;c.flies++;c.completed++;c.splits.push(time);
   if(c.player)z.records.push(row);
   if(!c.invalid&&(!c.best||time<c.best)){c.best=time;c.orderTime=stamp}
   if(c.player)Racing.tell(s,(c.invalid?'삭제 · ':'기록 · ')+Racing.fmt(time)+(reason?' / '+reason:''),c.invalid?'warn':'good');
   if(globalThis.Notebook)Notebook.lap(s,c,!c.invalid);
  }
  c.run=!canStart?'done':c.wants||c.fuel<s.t.length*.00072||(!c.player&&c.flies>=(s.opts.mode==='practice'?4:1))?'in':
   flying&&s.opts.mode!=='practice'?'cool':'fly';
  if(c.run==='done'){c.v=0;c.finish=stamp}
  c.lapStart=stamp;c.fuelAt=c.fuel;c.wearAt=1-c.tread;c.invalid=!!c.invalidateNext;c.invalidateNext=false;
  c.lap=c.completed+1;c.dispensed=c.harvested=0;c.mark='';c.goal=c.player?z.goal:c.goal;
  return {credited:flying&&!!c.best&&c.best===c.last,canStart:canStart&&c.run==='fly'};
 }
 function choose(s,c){
  if(c.run!=='garage'||c.out||s.time<c.outAt)return;
  const left=remaining(s),est=safe(s,c);
  if(left<est-3||s.opts.mode==='shootout'&&s.session.fixed&&c.runNo)return;
  const cut=20-5*s.session.q,target=s.session.q===3?3:cut;
  const delta=(s.sorted[target-1]?.best||999)-(c.best||999),gain=.08+Math.min(.55,left*.00065);
  if(!c.best||s.opts.mode==='practice'||left<est+27&&c.runNo<3&&(c.rank>=target-2||delta<gain))queue(s,c);
  else c.outAt=s.time+2;
 }
 function caution(s,c,flag){
  if(s.flag==='red'||s.flag==='double'&&flag==='yellow')return;
  s.flag=flag;s.flagTime=flag==='red'?65:flag==='double'?14:7;
  s.control.at=c.d;s.lastIncident=s.time;
  Racing.tell(s,flag==='red'?'적기 · 세션 중단':flag==='double'?'더블 황기 · 기록 포기':'황기 · 감속','warn');
 }
 function tick(s,dt,input,drive){
  const z=s.session;
  if(s.flag==='red'){
   if(!z.stopped){z.stopped=true;z.queue=[];for(const c of s.cars)if(!c.out&&c.run!=='done'){c.invalid=true;park(s,c)}}
   if(s.opts.mode==='practice'){s.time+=dt;if(remaining(s)<=0)s.done=true}
   if((s.flagTime-=dt)<=0){s.flag='green';z.stopped=false}
   return;
  }
  if(s.flag!=='green'&&(s.flagTime-=dt)<=0)s.flag='green';
  s.time+=dt;TrackSurface.update(s,dt);
  if(z.next<=s.time){
   z.next=s.time+.5;
   for(const c of s.cars)if(!c.player||input.result)choose(s,c);
  }
  if(z.queue.length&&s.time>=z.exit&&remaining(s)>0){
   const id=z.queue.shift(),c=s.cars.find(v=>v.id===id);if(c)release(s,c);z.exit=s.time+2.1;
  }
  for(const c of s.cars){
   if(c.out||c.run==='done'||c.run==='queue'||c.run==='garage')continue;
   if(c.run==='in'&&c.d>=s.t.length-185){c.sets[c.tire][c.runSet]++;park(s,c);continue}
   const d=c.d;
   drive(s,c,dt,input);
   c.mileage+=Math.max(0,c.d-d);
   if(c.out&&s.flag!=='red')caution(s,c,Math.abs(c.x)<s.t.at(c.d).half?'red':'double');
   if(s.flag==='red')break;
   if(c.local==='yellow'||c.local==='double'){mark(c,'황기');if(c.local==='double'&&s.opts.mode!=='practice')c.invalid=true}
   if(c.off>.2||c.flash>.05)mark(c,'이탈·실수');
   if(c.d>=s.t.length){
    const stamp=s.time-dt*(c.d-s.t.length)/Math.max(.001,c.d-d);
    cross(s,c,stamp);c.d-=s.t.length;
   }
  }
  s.sorted.sort((a,b)=>(a.best||999)-(b.best||999)||a.orderTime-b.orderTime);s.sorted.forEach((c,i)=>c.rank=i+1);
  s.done=remaining(s)<=0&&s.cars.every(c=>c.out||c.run!=='fly')||remaining(s)<-260;
 }
 function commit(g,s){
  const m=s.opts.mode,w=g.week,z=s.session,c=s.me;
  w.tyres.sets=structuredClone(c.sets);
  for(const a of s.cars)Operations.use(g,a,a.mileage/1000);
  const rows=s.sorted.map(v=>({id:v.id,team:v.team,code:v.code,name:v.name,time:v.best||999,stage:z.q,kmOnly:true}));
  Operations.session(g,m,m==='practice'?z.fp:z.q,rows,null);
  if(m==='practice'){
   w.fp??=[];w.samples=(w.samples||[]).concat(z.records);
   w.feedback=(w.feedback||[]).concat(z.reports);
   const mate=s.cars.find(a=>a.team===c.team&&a!==c);
   w.mateData=(w.mateData||[]).concat(mate?.rows||[]);
   const lap=c.best||999,target=(mate?.best||c.best||100)*1.045,rp=!c.best?0:w.fp.length?(lap<=target?24:12):lap<=target?95:55;
   w.practice={lap,target,rp};w.fp.push(w.practice);g.rp+=rp;
   if(w.kit)Workshop.allocate(g);
   return;
  }
  const runs=m==='shootout'?w.sqRuns:w.qRuns;
  if(z.q===1)for(const d of rows.slice(15))if(d.time>=999||(s.opts.sky==='dry'&&d.time>rows[0].time*1.07)){d.unclassified=true;d.permission=true}
  runs.push(rows);
  if(z.q<3){
   const rank=rows.findIndex(a=>a.id==='me')+1;
   if(rank<=20-z.q*5)return {stage:z.q,rank,time:c.best||999};
   Career.timeTrial(g,m);return;
  }
  w[m]=[...rows,...runs[1].slice(10),...runs[0].slice(15)];
  if(m==='qual'){g.bonus=0;if(rows[0].id==='me')g.poles++}
 }
 return {init,tick,caution,setup,safe,remaining,queue,request,cross,commit,estimate,goals,duration,mark};
})();

