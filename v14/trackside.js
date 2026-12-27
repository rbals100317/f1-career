"use strict";
// Weather physics owns the true rain cell. Teams only receive observations.
globalThis.Radar=(()=>{
 const {wrap,clamp}=Grid;
 const region=(t,d)=>{d=wrap(d,t.length);return d<t.sectors[0]?0:d<t.sectors[1]?1:2};
 function init(s){
  const path=s.opts.cell??(s.t.code==='BEL'&&s.opts.sky==='rain'?(s.opts.seed%2?'cross':'away'):'');
  s.skyState={path,start:s.opts.cellStart??(s.opts.cell?0:.25*s.laps*s.t.length/55),last:-10,obs:[s.wet,s.wet,s.wet],previous:[s.wet,s.wet,s.wet],rates:[s.wet,s.wet,s.wet],at:0};
 }
 function update(s){
  const u=s.skyState;if(!u)return;
  const a=s.t.code==='UAE',day=s.opts.compress===false&&s.time<5200?s.time/5200:Math.max(s.time/5600,clamp(s.sorted[0].d/(s.t.length*s.laps),0,1));
  s.night=a?clamp((day-.1)/.73,0,1):+(s.t.scene==='night');
  if(a)s.night=s.night*s.night*(3-2*s.night);
  if(s.time-u.at<.48&&u.last>=0){s.wet=u.rates[region(s.t,s.me.d)];return}
  u.at=s.time;let rates=[s.wet,s.wet,s.wet];
  if(u.path){
   const age=s.time-u.start,phase=Math.max(0,(age-32)/75);
   const r=clamp((age+1)*.3,0,1);
   rates=[u.path==='cross'?r*clamp(1-Math.abs(phase-1)*1.36,0,1):0,r*clamp(1-phase*1.12,0,1),0];
  }
  u.rates=rates;s.wet=rates[region(s.t,s.me.d)];
  if(s.time-u.last>=5){
   u.previous=u.obs.slice();u.last=s.time;
   u.obs=rates.map((v,j)=>clamp(v*.65+u.obs[j]*.35,0,1));
  }
 }
 function read(s,c=s.me,horizon=60){
  const u=s.skyState||{obs:[s.wet,s.wet,s.wet],previous:[s.wet,s.wet,s.wet]};
  const offset=.042*Math.sin(8*c.team+s.opts.seed+Math.floor(s.time/23)),spread=6+horizon*.32;
  const now=u.obs.map(v=>clamp(v+offset,0,1)),f=now.map((v,i)=>clamp(v+(u.obs[i]-u.previous[i])*Math.min(3,horizon/10),0,1));
  const lengths=[s.t.sectors[0],s.t.sectors[1]-s.t.sectors[0],s.t.length-s.t.sectors[1]];
  const costs=[0,3,4].map(k=>f.map((v,i)=>lengths[i]/56*(k===0?.47*v**1.45:k===3?.079+.13*v+.22*Math.max(0,v-.78):.207+.018*v)));
  const sums=costs.map(arr=>arr.reduce((x,y)=>x+y,0)),best=sums.indexOf(Math.min(...sums));
  let arrival=now[0]>.15?0:now[1]>.17?Math.max(18,58-s.windX*2):null;
  return {now,f,costs,sums,tyre:[1,3,4][best],span:spread,eta:arrival===null?'접근 미확인':arrival===0?'피트 구역 강수':Math.floor(Math.max(0,arrival-spread))+'–'+Math.ceil(arrival+spread)+'초 내 가능'};
 }
 function tyre(s,c){
  const r=read(s,c,40),p=(c.side>0?1:-1)*(.45+.4*Math.sin(c.noise));
  const diff=r.sums[0]-r.sums[1]+p;
  return r.sums[2]+p<Math.min(r.sums[1],r.sums[0])?4:diff>(c.tire<3?1.3:-.8)?3:1;
 }
 return {init,update,read,region,tyre};
})();
globalThis.Strategy=(()=>{
 const {clamp,wrap,tires}=Grid;
 const pace=(s,c)=>c.last>35&&c.last<s.t.length/32?c.last:c.best>35?c.best:s.t.length/(54*c.pace);
 function predict(s,c=s.me,wait=0){
  const L=s.t.length,t=s.t,rain=Radar.read(s,c),p=PitLane.plan(s,c),limit=t.pitLimit/3.6;
  const base=pace(s,c),speed=L/base,road=s.flag==='sc'?29:s.flag==='vsc'?39:speed*(1-.23*s.wet);
  const mate=s.cars.find(v=>v.team===c.team&&v!==c),mark=(Math.floor(c.d/L)+wait+1)*L;
  const offset=Math.max(0,(mark-196-c.d)/Math.max(12,road)),target=c.pitTire<0?s.pitTarget:c.pitTire;
  const stack=mate&&(mate.pit===2||mate.pitTire>=0&&!wait||mate.pit===1)&&mate.d>=c.d?
   Math.max(0,(mate.pit===2?mate.pitClock:PitLane.plan(s,mate).time+mate.penalty)-(mate.d-c.d)/road):0;
  const service=c.service?.[0]?.kind;
  const split={entry:clamp((road-limit)*.031,.2,2),lane:Math.max(0,346/limit-346/road),
   work:service?0:p.time,pen:service==='SG'?10:service?0:Math.min(10,c.penalty),
   exit:clamp((road-limit)*.039,.15,2),stack,warm:service?0:[.55,1.17,1.83,1.1,1.4][target]+s.wet*.58};
  // Extra transit between the timing mark and the uphill T2 merge.
  const underpass=t.code==='UAE'?(YasExit.merge-150)/road:0;
  if(underpass)split.exit+=Math.max(0,14.2-underpass);
  const uncertainty=c.crew?(.35-.245*c.crew.data):0;
  const loss=Object.values(split).reduce((x,y)=>x+y)-split.warm+uncertainty*Math.sin(c.lap*2+c.noise);
  const future=offset+346/road+loss+underpass,own=c.d+(future-loss)*road;
  // Advance the entire visible field to one wall-clock instant. Other stops are hypotheses.
  const cars=s.cars.filter(a=>a!==c&&!a.out).map(a=>{
   const v=s.flag==='sc'||s.flag==='vsc'?road:clamp(L/pace(s,a),road*.8,road*1.2);
   const lead=(a.d+v*future-(a.pit?Math.max(0,a.pitClock||0)*v:0)-own)/road;
   return {id:a.id,code:a.code,gap:lead,tyre:a.tire,pace:pace(s,a),slower:pace(s,a)>base+.24||a.tread<.38};
  }).sort((a,b)=>a.gap-b.gap);
  const front=cars.filter(a=>a.gap>=0),near=front.filter(a=>a.gap<4.8);
  const traffic=near.reduce((x,y)=>x+(y.slower?1.63:.36)*clamp((5-y.gap)/3,.35,1),0);
  const rank=1+front.length,op=s.sorted[s.sorted.indexOf(c)-1];
  const gap=op?(op.d-c.d)/speed:0;
  const wear=(1-c.tread)*2.1,rate=s.opts.estimate?.loss??.16;
  const diff=op?pace(s,op)-base+(1-op.tread)*2.5:0;
  function after(response){
   const gain=diff*Math.min(2,response)+Math.max(0,response-wait)*(1.65+(op?1-op.tread:0))-
    Math.max(0,wait-response)*(1.4+wear)-split.warm-traffic-stack-split.pen-Math.max(0,split.work-2.45);
   return {gap:gap-gain,rank:Math.max(1,rank-(op&&front.some(v=>v.id===op.id)&&gain>gap?1:0))};
  }
  const early=after(1),late=after(4);
  return {wait,split,loss,rank,ahead:front[0],behind:cars.filter(a=>a.gap<0).at(-1),near,traffic,early,late,rain,
   cost:loss+split.warm+traffic+wait*(wear+.45-diff*.17)+rate*wait*wait*.5+(target<3&&rain.tyre>=3?6:0)};
 }
 function compare(s,c=s.me){
  let options=[0,1,3].map(i=>predict(s,c,i));
  const valid=options.filter(x=>c.lap+x.wait<s.laps&&c.lap-c.stint+x.wait<=s.maxStint);
  return {options,best:valid.sort((a,b)=>a.cost-b.cost)[0]||options[0]};
 }
 function call(s,n){
  const c=s.me,i=s.sorted.indexOf(c),a=s.sorted[i-1],b=s.sorted[i+1],m=s.cars.find(x=>x!==c&&x.team===c.team);
  if(n===1)return a?(a.best&&c.best?a.code+' 최근 랩 '+(Math.abs(pace(s,a)-pace(s,c))).toFixed(2)+'초 '+(pace(s,c)>pace(s,a)?'느려':'빨라'):'앞차 페이스 표본 부족'):'선두야.';
  if(n===2)return b?b.code+' · '+tires[b.tire][1]+' 약 '+(b.lap-b.stint)+'랩 사용':'뒤차 없어.';
  if(n===3){let v=predict(s);return '예상 P'+v.rank+' · '+(s.flag==='sc'?'SC ':s.flag==='vsc'?'VSC ':'')+'피트 손실 약 '+v.loss.toFixed(1)+'초. '+(v.near.length?v.near.slice(0,3).map(x=>x.code+' '+tires[x.tyre][0]).join(' / ')+' 근접':'출구 여유')}
  if(n===4){
   const r=Radar.read(s),k=[1,3,4].indexOf(r.tyre),loss=r.costs[0].map((x,i)=>x-r.costs[k][i]);
   return r.eta+' · '+tires[r.tyre][1]+' 예상. S1–3 슬릭 대비 이득 '+loss.map(x=>x.toFixed(1)).join(' / ')+'초';
  }
  if(n===5)return c.damage>.5?'손상 '+Math.round(c.damage)+'% · M 도면 확인':c.fuelMap<.85?'완주 연료 부족':'이상 신호 없음 · 냉각수 '+Math.round(c.powertrain.coolant)+'°';
  if(n===6)return m?m.code+' '+tires[m.tire][1]+' · '+(m.pit?'피트 작업 중':m.pitTire>=0?'이번 랩 정차 요청':'정차 미확정'):'팀메이트 정보 없음';
  const b1=compare(s).best;
  return (b1.wait?b1.wait+'랩 연장':'이번 랩 박스')+' 제안 · 예상 P'+b1.rank+' / 7 수락 8 거절 9 유예';
 }
 return {compare,predict,pace,call};
})();
globalThis.Comms=(()=>{
 function init(s){s.radio={history:[],pending:[],level:s.opts.radio??1,last:-5};s.teamLog=[]}
 function say(s,line,urgent=false){
  const r=s.radio;
  if(!r||r.history.some(q=>q.line===line&&s.time-q.at<(urgent?3:14)))return;
  r.history.unshift({at:s.time,lap:s.me.lap,line,urgent});r.history.length=Math.min(14,r.history.length);
  r.last=s.time;if(urgent)r.urgent=s.time+3;
  Racing.tell(s,line,urgent?'warn':'info',urgent?4:5);
 }
 function ask(s,n){
  const r=s.radio;
  if(n===7||n===8||n===9){
   const a=r.proposal;if(!a)return;
   if(n===9){r.defer={lap:s.me.lap+1,type:a.type};say(s,'한 랩 뒤 재검토')}
   else if(a.type==='order')Orders.reply(s,n===7);
   else if(n===7){
    const v=Strategy.compare(s).best,c=s.me,wet=v.rain.tyre;
    c.plan=0;if(wet>=3)s.pitTarget=wet;
    if(v.wait)c.plan=c.lap+v.wait;else c.pitTire=s.pitTarget;
    say(s,v.wait?'L'+c.plan+' 정차 예정':'이번 랩 박스');
   }else say(s,'기존 전략 유지');
   r.proposal=null;return;
  }
  r.pending=[{n,at:s.time+.42}];
 }
 function tick(s){
  const r=s.radio,c=s.me;
  if(!r||(!s.race&&!s.session))return;
  if(s.session){
   if(r.pending[0]?.at<=s.time&&c.brake<=.42&&!s.cars.some(v=>v!==c&&v.v>0&&Math.abs(Racing.delta(v.d,c.d,s.t.length))<5.6)){
    const q=r.pending.shift();
    say(s,[0,3].includes(q.n)?'출차 여유 '+(Sessions.remaining(s)-Sessions.safe(s,c)).toFixed(1)+'초 · 아웃랩과 대기열 추정 반영':Strategy.call(s,q.n));
   }
   return;
  }
  if(c.local==='orange'&&!c.alerted){c.alerted=true;say(s,'긴급 · 타이어와 기계 손상, 피트로 복귀해',true)}
  if(s.time<r.urgent||c.brake>.42||s.cars.some(v=>v!==c&&!v.pit&&!v.out&&Math.abs(Racing.delta(v.d,c.d,s.t.length))<5.6))return;
  if(r.defer&&c.lap>=r.defer.lap){if(r.defer.type==='order')Orders.offer(s,true);else ask(s,0);r.defer=null}
  if(r.pending[0]?.at<=s.time){
   const q=r.pending.shift();if(!q.n){if(s.order?.status==='offered')return Orders.offer(s,true);r.proposal={type:'pit'}}
   say(s,Strategy.call(s,q.n));
  }else if(r.level&&c.lap<s.laps&&c.plan===c.lap&&r.asked!==c.lap&&!r.proposal&&!r.defer&&s.time-r.last>6){
   r.asked=c.lap;ask(s,0);
  }else if(r.level===2&&s.time-r.last>42)say(s,Strategy.call(s,1));
 }
 return {init,say,ask,tick};
})();

globalThis.Duel=(()=>{
 const {clamp}=Grid;
 function pick(s,c,f,g,h=s.t.at(c.d),exitBlocked=null){
  let b=45;while(b<240&&Math.abs(s.t.at(c.d+b).bend)<.004)b+=15;
  let turn=s.t.at(c.d+b),next=s.t.at(c.d+b+145);
  const dir=Math.sign(turn.bend||h.bend||.01),width=Math.min(h.half,turn.half);
  const overlap=clamp(1-g/5.45,0,1),speed=c.v-f.v,defend=dir*f.x>width-2.45;
  const outer=clamp(f.x-dir*3,-width+1.18,width-1.18);
  const blocked=exitBlocked??s.cars.some(a=>a!==c&&a!==f&&!a.pit&&!a.out&&Math.abs(Racing.delta(a.d,f.d,s.t.length))<13&&Math.abs(a.x-outer)<2.45);
  const hot=c.margin<.065&&c.moist>.35||c.wheels.some(w=>w.disc>1020||w.surface>123)||c.ers<11;
  const risk=clamp(.49+.22*((c.margin??.5)-.5)-.18*(c.moist||0)+.26*Math.sin(c.noise*2)+(c.skill-84)*.008,.12,.95);
  const error=Math.sin(c.noise+s.time*.72)*(.46-.12*(s.opts.ai||0))*(1.35-risk);
  let paths=[
   ['안쪽',width-f.x*dir<3.28?-9:1.84+risk+overlap,dir*2.9],
   ['바깥쪽',blocked||width+f.x*dir<3.28?-9:1.62+(defend?1.35:0)+speed*.07+(next.bend*dir<0?.36:0),-dir*2.9],
   ['늦은 정점',1.03+Math.max(0,turn.limit-next.limit)*.012,-dir*1.85],
   ['크로스백',1.18+(defend?.87:0)+(blocked?.94:0)+clamp((next.limit-turn.limit)/50,0,.4),-dir*1.12],
   ['회복',hot&&c.follow>4||speed<-6||g>34?6:.85-risk,0]
  ];
  const chosen=paths.sort((x,y)=>y[1]-x[1])[0];
  return {id:f.id,at:s.time,choice:chosen[0],line:clamp((chosen[0]==='회복'?h.line:f.x+chosen[2])+error,1.12-width,width-1.12),
   rejected:paths.slice(1).map(x=>x[0]).join('·'),why:(blocked?'출구 점유':defend?'안쪽 봉쇄':hot?'온도·에너지':'가용 폭 '+(width*2).toFixed(1)+'m')+' / Δv '+speed.toFixed(1)+' / 겹침 '+Math.round(overlap*100)+'%',phase:0};
 }
 function steer(s,c,f,g,h,line,aim,dt){
  c.follow=g<31?(c.follow||0)+dt:Math.max(0,(c.follow||0)-dt);
  if(!f||g>44||s.flag!=='green'||s.time<4)return [line,aim];
  let d=c.duel;
  if(!d||d.id!==f.id||s.time-d.at>(d.choice==='크로스백'?3.8:1.45))d=c.duel=pick(s,c,f,g,h);
  if(d.choice==='회복')aim=Math.min(aim,f.v+(g-24)*.28);
  else if(d.choice==='크로스백'||d.choice==='늦은 정점'){
   d.phase=+(s.time-d.at>1.3);
   if(!d.phase)aim*=.954;else d.line=clamp(h.line*.2-2.6*(d.crossSign??=Math.sign(d.line||1)),-h.half+1.2,h.half-1.2);
  }
  if(g>7.5&&g<31)line=Grid.mix(line,d.line,.7);
  return [line,aim];
 }
 return {pick,steer};
})();
globalThis.Neutral=(()=>{
 const {wrap,clamp}=Grid;
 function start(s){
  const r=s.control;
  r.rescue={elapsed:0,d:r.at-88,x:s.t.at(r.at).half+1.3,clear:false,phase:'접근',at:r.at};
  if(s.flag==='sc'){
   const lead=s.sorted.find(a=>!a.pit&&!a.out&&!a.finish)||s.me,L=s.t.length;
   r.sc={d:Math.floor(lead.d/L)*L+95,phase:'출차',x:s.t.width+1.6,v:20,leader:lead.id,clock:0,passed:[]};
   if(r.sc.d<lead.d+18)r.sc.d+=L;
  }else r.sc=null;
  for(const c of s.cars){c.noPass=null;c.underSC=false;c.vscD=c.d;c.vscDelta=0;c.vscTime=0;c.flagPen=-6;c.holdLine=0}
  if(s.radio)Comms.say(s,s.flag==='red'?'적기 · 경기 중단':s.flag==='sc'?'세이프티카 출동 · 추월 금지':'VSC · 기준 시간 준수',true);
 }
 function work(s,dt){
  const r=s.control,a=r.rescue;
  if(!a)return false;
  a.elapsed+=dt;let x=a.elapsed;
  a.phase=x<4?'접근':x<8?'수거':x<11?'철수':'완료';a.d=a.at-88+Math.min(88,x*22)+Math.max(0,x-8)*24;
  if(x>=8)s.debris=s.debris.filter(d=>!d.major||Math.abs(Racing.delta(d.d,a.at,s.t.length))>200&&d.age<10);
  a.clear=x>=11&&!s.debris.some(d=>d.major&&Math.abs(d.x)<s.t.at(d.d).half+1);
  return !a.clear;
 }
 function update(s,dt){
  const r=s.control,blocked=work(s,dt),a=r.sc,L=s.t.length;
  if(blocked&&s.flagTime<=dt)s.flagTime=dt+.01;
  if(!a||s.flag!=='sc')return;
  const cars=s.sorted.filter(c=>!c.pit&&!c.finish&&!c.out),lead=cars[0];
  if(!lead)return;
  a.clock+=dt;a.leader=lead.id;
  if(a.clock<5)a.x=Math.max(0,a.x-dt*2.3);
  let gap=wrap(a.d-lead.d,L);
  if(a.phase==='출차'){
   if(gap<80||a.clock>Math.max(32,L/19)){
    a.phase='인도';
    if(gap>100)a.d=lead.d+58;
   }else for(const c of cars)if(c!==lead&&wrap(a.d-c.d,L)<25&&!a.passed.includes(c.id))a.passed.push(c.id);
  }
  const train=cars.slice().sort((x,y)=>wrap(lead.d-x.d,L)-wrap(lead.d-y.d,L));
  r.train=train.map(c=>c.id);train.forEach((c,i)=>c.order=i);
  a.v=a.phase==='출차'?17:a.phase==='복귀'?51:clamp(32-(gap-22)*.16,18,38);
  a.d+=dt*a.v;
  if(!blocked&&a.phase==='인도'&&!r.unlap&&s.flagTime<12){
   r.unlap=true;a.unlaps=[];
   for(const c of cars)if(lead.d-c.d>=L){c.unlap=true;a.unlaps.push(c.id)}
   a.target=(Math.floor(a.d/L)+1+Number(!!a.unlaps.length))*L-154;
   if(a.target<a.d+280)a.target+=L;
   if(a.unlaps.length)Comms.say(s,'랩다운 통과 허용 · '+a.unlaps.join(' '),true);
  }
  if(a.target&&a.d>=a.target-520&&!blocked&&a.phase==='인도'){
   a.phase='복귀';Comms.say(s,'SC 이번 랩 복귀 · 선 통과 전 추월 금지',true);
  }
  if(a.phase==='복귀'&&a.d>a.target-120)a.x=Math.min(9,a.x+dt*4.2);
  if(!blocked&&a.target&&a.d>=a.target){
   for(const c of cars){c.holdLine=(Math.floor(c.d/L)+1)*L;c.noPass=null}
   s.flagTime=0;r.returned=a;r.sc=null;
  }else s.flagTime=Math.max(s.flagTime,1);
 }
 function limit(s,c,front,gap,cap,dt,here){
  const a=s.control.sc;
  if(s.flag==='vsc'){
   const ref=Math.min(52,here.limit*.72);
   c.vscTime=(c.vscTime||0)+dt;c.vscDelta=(c.vscDelta||0)+dt*(1-c.v/ref);
   if(c.vscDelta<-.15)cap=Math.min(cap,ref*.86);
  }
  if(s.flag==='sc'&&a&&!c.pit){
   if(c.unlap){if(wrap(c.d-a.d,s.t.length)<45){c.unlap=false;c.noPass=null;c.rejoin=true}return 57}
   if(a.phase==='출차')return Math.min(here.limit*.87,cap<33?cap:56);
   if(a.phase==='복귀')return front&&gap<35?Math.min(here.limit,Math.max(6,front.v+.34*(gap-9))):here.limit;
   if(a.leader===c.id)cap=Math.min(cap,clamp(a.v+(wrap(a.d-c.d,s.t.length)-16)*.45,9,41));
   else if(gap>48)cap=Math.min(here.limit*.89,54);
  }
  if(c.holdLine){
   if(c.d>=c.holdLine){c.holdLine=0;c.noPass=null}
   else if(front&&gap<25)cap=Math.min(cap,Math.max(2,front.v+.4*(gap-9)));
  }
  return cap;
 }
 return {start,update,limit,work};
})();
globalThis.StartGrid=(()=>{
 const {clamp}=Grid;
 function init(s){
  if(!s.race)return;
  s.startMode=+s.opts.formation||0;
  for(const c of s.cars){
   c.gridD=c.d;c.gridX=c.x;c.launch={spin:0,reaction:null,hundred:null,entry:null,rpm:5100,bite:.42,held:0};
   if(s.startMode&&!c.pitStart){c.d-=s.startMode===2?46:s.t.length;c.v=s.startMode===2?9:25}
  }
  if(s.startMode)s.control.formation=s.control.formTime=s.startMode===2?18:s.t.length/35+24;
  s.firstCorner=s.t.path.findIndex((p,i)=>i*s.t.step>s.t.offset+95&&Math.abs(p.bend)>.006)*s.t.step;
  if(s.firstCorner<=0)s.firstCorner=300;
 }
 function wait(c,s,dt){
  for(const w of c.wheels){
   for(const k of ['surface','core','inner','middle','outer'])w[k]+=(s.ambient-w[k])*dt*(k==='core'?.001:.002);
   w.disc+=(s.ambient-w.disc)*dt*.014;
  }
 }
 function formation(s,dt,input){
  let all=true;
  for(const c of s.cars){
   if(c.pitStart||c.out||c.aligned&&s.control.formation<=0)continue;
   const remaining=c.gridD-c.d,manual=c.player&&!input.auto&&s.startMode>1;
   if(c.aligned){wait(c,s,dt);continue}
   all=false;
   const h=s.t.at(c.d),target=Math.min(38,h.limit*.76,Math.sqrt(Math.max(0,remaining)*5));
   c.throttle=manual?+!!input.gas:clamp((target-c.v)*.3,0,1);
   c.brake=manual?+!!input.brake:clamp((c.v-target)*.21,0,1);
   const want=manual?(+!!input.right- +!!input.left)*4.5:clamp((remaining<80?c.gridX:h.line)-c.x,-4,4);
   c.steer=want/5;
   VehicleDynamics.tick(s,c,dt,h,0,false,want,true,!!input.result);
   c.v=Math.min(c.v,manual?57:target+.8);c.d+=c.v*dt;c.x=clamp(c.x,-h.half,h.half);
   if(remaining<.3||remaining<1.4&&c.v<.32||s.control.formation<dt){
    c.gridError=[c.d-c.gridD,c.x-c.gridX];c.aligned=true;c.v=c.lateral=0;c.d=c.gridD;c.x=c.gridX;
   }
  }
  s.control.formation=all?0:Math.max(.00001,s.control.formation-dt);
 }
 function lights(s,input,dt){
  for(const c of s.cars){
   wait(c,s,dt);const l=c.launch;if(!l)continue;
   const man=c.player&&!input.auto&&s.opts.clutch;
   l.held+=dt*(man?+!!(input.clutch||input.padClutch):1);l.rpm=man?input.gas||input.trigger>.08?clamp(6000+l.held*1500,6100,11900):4200:10000;
   c.powertrain.rpm=l.rpm;
  }
 }
 function engage(s,c,input,dt,gas){
  const l=c.launch;
  if(!s.race||!l||c.pitStart||s.time>9||c.d>s.t.offset+120)return gas;
  const manual=c.player&&s.opts.clutch&&!input.auto;
  l.released=(l.released||0)+dt;
  if(manual&&(input.clutch||input.padClutch))l.released=0;
  const release=manual&&Number.isFinite(input.engage)?input.engage:clamp(l.released*(manual?2.9+Math.min(1,l.held)*.5:4.8),0,1);
  const grip=clamp((c.wheels[2].core+c.wheels[3].core)/185,.48,1);
  const factor=clamp((release-l.bite)*1.84,0,1)*clamp(.56+l.rpm/21000,.61,1.06);
  c.launchFactor=factor;
  if(l.reaction==null&&gas*factor*grip>.12)l.reaction=s.time;
  if(c.v<27.8&&gas*factor>.75&&c.wheels[2].slip>.105)l.spin+=dt;
  return gas*clamp(factor*grip+.01,0,1);
 }
 function log(s,c){
  const l=c.launch;if(!l||!s.race)return;
  if(!l.hundred&&c.v>=100/3.6)l.hundred=s.time;
  if(!l.entry&&c.d>=s.firstCorner)l.entry=c.v*3.6;
 }
 return {init,lights,formation,engage,log};
})();

