"use strict";
// Bounded read-only race telemetry. Snapshots and clips never point back to live objects.
globalThis.Notebook=(()=>{
 const {wrap,clamp}=Grid;
 function init(s){s.book={clips:[],ring:[],traces:{},points:[],last:-1,nextSave:0,changes:[],lines:[],active:!!s.opts.record}}
 function car(c,s){return {specNew:!!c.specNew,tread:c.tread,servicePose:c.pit===2&&c.job?{
    job:{...c.job},pitClock:c.pitClock,pitTire:c.pitTire,boxD:c.boxD,pitEnd:c.pitEnd,
    refitTread:PitLane.nextSet(s,c,c.pitTire>=0?c.pitTire:c.tire).tread
  }:null,pose:[c.body.h,c.body.pitch,c.body.roll,c.body.yaw,c.body.spin||0,c.roadAngle||0,c.airborne.y,c.airborne.roll,c.airborne.pitch],
  corners:c.wheels.map(w=>[w.travel,w.flex,w.spin,w.camber,w.steerAngle||0,w.arm,w.pressure,+w.puncture,w.fx,w.fy,w.load,w.wear,w.grain,w.blister,w.flat,w.pickup,w.disc]),
  hit:c.damage?{health:{...c.health},lastHit:c.lastHit,damage:c.damage}:null,id:c.id,team:c.team,d:c.d,x:c.x,v:c.v,brake:c.brake,brakeD:c.brakeD,steer:c.steer,gas:c.throttle,gear:c.powertrain.gear,
  rpm:c.powertrain.rpm,ers:c.ers,fuel:c.fuel,tire:c.tire,lap:c.lap,rank:c.rank,bias:c.cfg.bias,pit:c.pit,drs:!!c.drs,can:!!c.canDRS,drag:c.drag,load:c.load,duel:c.duel?{...c.duel}:null}}
 function frame(s){return {t:s.time,cars:s.cars.map(c=>car(c,s)),flag:s.flag,wet:s.wet,night:s.night}}
 function event(s,kind,a,b,judge){
  const k=s.book;if(!k?.active||!a)return;
  if(!b)b=s.cars.filter(c=>c!==a&&!c.out).sort((x,y)=>Math.abs(x.d-a.d)-Math.abs(y.d-a.d))[0];
  if(k.clips.length>=10){
   const index=k.clips.findIndex(e=>e.a!=='me'&&e.b!=='me');if(index<0&&!a.player&&!b?.player)return;
   k.clips.splice(Math.max(0,index),1);
  }
  const item={at:s.time,lap:a.lap,kind,a:a.id,b:b?.id,judge:judge?{...judge}:null,frames:[...k.ring,frame(s)],idx:k.ring.length};
  k.clips.push(item);
 }
 function save(s,label){
  const k=s.book;if(!k?.active||!s.race||s.opts.branch||s.done)return;
  if(k.points.some(x=>x.label===label&&s.time-x.state.time<16))return;
  const state=label==='피트 요청'||!k.previous?Racing.capture(s):k.previous;
  k.points.push({label,state});if(k.points.length>6)k.points.shift();
 }
 function fork(s,i,choice){
  const snap=s.book.points[i].state,opts=structuredClone(s.opts);
  opts.branch=true;opts.record=false;
  const copy=Racing.create(opts);
  if(!Racing.restore(copy,snap))throw Error('복사본 초기화 실패');
  const c=copy.me;copy.opts.autoPit=false;c.plan=0;c.pitTire=-1;
  if(choice==='extend'){c.plan=c.lap+1;copy.pitTarget=3}
  else if(choice!=='drive'){copy.pitTarget=choice==='inter'?3:choice==='hard'?2:copy.pitTarget;c.pitTire=copy.pitTarget}
  return copy;
 }
 function summary(s){
  const c=s.me;
  return {rank:c.rank,time:c.finish||s.time,tire:c.tire,tread:c.tread,traffic:c.traffic||0,first:c.firstPit??null,out:c.out};
 }
 function lap(s,c,valid){
  const k=s.book;if(!k?.active)return;const a=k.traces[c.id];
  if(!a)return;
  if(valid&&a.rows.length>15){
   const saved={...a,time:c.last,lap:c.lap};k.lines.push(saved);
   if(k.lines.length>14)k.lines.shift();
   if(c.player&&(!k.best||k.best.time>c.last))k.best=saved;
  }
  delete k.traces[c.id];
 }
 function tick(s,dt,input){
  const k=s.book,c=s.me;
  c.topSpeed9=Math.max(c.topSpeed9||0,c.v);
  if(c.pit&&c.firstPit==null){c.firstPit=s.time;save(s,'피트 진입')}
  if(!k?.active||s.time<k.last+.096)return;
  k.last=s.time;
  const f=frame(s);k.ring.push(f);if(k.ring.length>35)k.ring.shift();
  for(const clip of k.clips)if(s.time>clip.at&&s.time<=clip.at+3.3)clip.frames.push(f);
  if(s.race){
   if(s.time>=k.nextSave){k.nextSave=s.time+4;k.previous=Racing.capture(s)}
   if(s.time>2&&!k.points.length)save(s,'출발');
   if(s.flag==='sc'&&s.flagSeen!=='sc')save(s,'SC 발동 직전');
   s.flagSeen=s.flag;
   if(!s.seenRain&&s.skyState.rates.some(v=>v>.04)){s.seenRain=true;save(s,'강수 직전')}
   if(s.lastRank>c.rank&&s.time>8&&!c.pit&&s.flag==='green'){
    let v=s.sorted[c.rank];if(v&&!v.pit&&!v.out&&Math.abs(c.d-v.d)<16){
     k.overtakes=(k.overtakes||0)+1;s.passed={lap:c.lap,id:v.id};save(s,'추월 직전');event(s,'추월',c,v);
    }
   }
   s.lastRank=c.rank;
   if(s.opts.title&&s.opts.mode==='race'&&s.time>2&&s.time>=(k.refresh||0)){
    k.refresh=s.time+2;k.board=Season.project(s);
    if(s.opts.title.final){
     let aim=Season.needed(s),r=Season.needed(s,1);k.need=aim;k.rivalNeed=r;
     if(s.lastGoal!==aim&&s.time-s.radio.last>5&&s.radio.level&&c.brake<.4){
      s.lastGoal=aim;Comms.say(s,(aim?'현재 P'+aim+' 필요':'현재 자력 우승 불가')+(r?' · 상대 한 계단 상승 시 P'+r:''));
     }
    }
   }
  }
  for(const v of s.cars){
   if(v.team!==c.team||v.pit||v.out||v.finish||s.session&&v.run!=='fly')continue;
   let d=wrap(v.d,s.t.length);
   const tr=k.traces[v.id]??={id:v.id,rows:[],fuel:v.fuel,tire:v.tire,tread:v.tread};
   if(d<(tr.rows.at(-1)?.[0]||0))tr.rows=[];
   tr.rows.push([d,s.time-v.lapStart,v.v,v.brake,v.steer,v.throttle,v.wheels[2].slip,v.body.yawRate,v.wheels[0].surface,v.body.front,v.body.bottom]);
  }
 }
 function at(a,d){
  const rows=a.rows;let j=rows.findIndex(v=>v[0]>=d);
  if(j===0)return rows[0];if(j<0)return rows.at(-1);
  const x=rows[j-1],y=rows[j],f=(d-x[0])/Math.max(.001,y[0]-x[0]);
  return y.map((v,i)=>x[i]+(v-x[i])*f);
 }
 function lesson(a,b,apex,end,start=Math.max(0,apex-180)){
  const diff=d=>at(a,d)[1]-at(b,d)[1],entry=diff(apex)-diff(start),exit=diff(end)-diff(apex);
  function detail(x){
   const r=x.rows.filter(v=>v[0]>=start&&v[0]<=end);
   return {brake:r.find(v=>v[3]>.2)?.[0],gas:r.find(v=>v[0]>=apex&&v[5]>.6)?.[0],min:Math.min(...r.map(v=>v[2]))*3.6,
    steer:Math.max(...r.map(v=>Math.abs(v[4]))),spin:Math.max(...r.map(v=>v[6])),v:at(x,end)[2]*3.6};
  }
  return {apex,end,entry,exit,total:entry+exit,a:detail(a),b:detail(b),
   warn:a.tire!==b.tire||Math.abs(a.fuel-b.fuel)>5||Math.abs(a.tread-b.tread)>.1,
   tip:exit>Math.max(.04,-entry)?'제동을 조금 앞당겨 탈출 가속을 먼저 시작해.':entry>.04?'제동 압력을 더 부드럽게 풀어 봐.':'현재 진입선을 유지해.'};
 }
 function coach(s,mode=0){
  const k=s.book,own=k.lines.filter(x=>x.id==='me'),a=own.at(-1),b=mode===2?k.lines.filter(x=>x.id!=='me').at(-1):mode===1?own.at(-2):k.best===a?own.slice(0,-1).sort((x,y)=>x.time-y.time)[0]:k.best;
  if(!a||!b)return;
  let rows=[];
  for(let d=210;d<s.t.length-140;d+=15){
   if(Math.abs(s.t.at(d).bend)<.007)continue;
   let apex=d;for(let j=15;j<=105;j+=15)if(s.t.at(d+j).limit<s.t.at(apex).limit)apex=d+j;
   let end=apex+120;while(end<s.t.length-25&&end-apex<850&&Math.abs(s.t.at(end).bend)<.004)end+=15;
   rows.push(lesson(a,b,apex,end));d=apex+140;
  }
  const best=rows.sort((a,b)=>b.total-a.total)[0];
  if(best&&own.length>=3)best.previous=lesson(own.at(-2),b,best.apex,best.end).total;
  return best;
 }
 return {init,save,event,frame,summary,tick,fork,lap,coach,lesson,at};
})();

