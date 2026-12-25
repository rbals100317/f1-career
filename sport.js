"use strict";
// Solo events use their own career object. No write path back to the career or the GP resume slot.
globalThis.Sport=(()=>{
 const {clamp,wrap}=Grid;
 const challenges=[
  ['선두를 지켜라','야스 마리나 · 5랩 동안 선두로 완주',21,5,1,'dry',1],
  ['마지막 한 번','몬자 · 2위에서 출발해 마지막 랩에 추월하고 우승',13,1,2,'dry',1],
  ['역전의 출발','스파 · 최하위에서 출발해 10위 이내',11,5,20,'dry',10],
  ['부서진 윙','실버스톤 · 앞날개 손상 상태에서 10위 이내',9,3,7,'dry',10],
  ['스콜','스즈카 · 후반 강우 속 6위 이내',15,4,5,'rain',6],
  ['리프트 앤 코스트','바레인 · 연료를 아껴 1.3 kg 이상 남기고 완주',0,3,11,'dry',20],
  ['그린 플래그','야스 마리나 · SC 해제 후 포디움',21,3,4,'dry',3],
  ['더블 포인트','몬자 · 동료와 함께 10위 이내',13,4,8,'dry',10],
  ['버티는 레이스','헝가로링 · 마모된 타이어로 정차 없이 5위 이내',10,3,3,'dry',5],
  ['챔피언의 밤','야스 마리나 · 선두와 6점 차, 5랩으로 타이틀 획득',21,5,4,'dry',20]
 ];
 const setup=(id,ai,team)=>{let a=challenges[id];return {scenario:id,ai,team,track:a[2],laps:a[3],percent:0,position:a[4],sky:a[5],seed:903014+id,field:20}};
 function configure(opts,d){
  if(!d||opts.mode!=='race')return opts;
  const id=d.scenario,entry=opts.grid.find(x=>x.id==='me'),other=opts.grid.filter(x=>x!==entry);
  const mate=other.find(x=>x.team===entry.team),count=clamp(d.field||20,2,20);
  if(id!=null){other.sort((a,b)=>b.skill+b.power-a.skill-a.power);opts.formation=0;opts.scenario=id}
  const grid=other.slice(0,count-1);
  if(!grid.includes(mate))grid[count-2]=mate;
  if(id===7)grid.splice(5,0,...grid.splice(grid.indexOf(mate),1));
  grid.splice(clamp((d.position||opts.grid.indexOf(entry)+1)-1,0,count-1),0,entry);
  if(id===9){
   const rival=grid.find(x=>x.team!==entry.team);
   opts.title={final:true,rank:2,rows:[rival,entry,...grid.filter(x=>x!==rival&&x!==entry)].map(x=>({id:x.id,team:x.team,score:x===entry?342:x===rival?348:200,places:Array(20).fill(0)}))};
  }
  opts.grid=grid;return opts
 }
 function initialize(s){
  const id=s.opts.scenario;if(id==null)return;
  const c=s.me;
  if(id===3)DamageSystem.hit(s,c,-1,1,19);
  if(id===5)c.fuel=c.startFuel=Math.min(c.fuel,1.65+s.t.length*s.laps*.000344);
  if(id===6)Officials.incident(s,{d:s.t.offset+420,x:0},2)
  if(id===8){c.tread=.38;for(const w of c.wheels)w.wear=.62}
 }
 function evaluate(s){
  const id=s.opts.scenario,a=challenges[id],c=s.me,mate=s.cars.find(b=>b!==c&&b.team===c.team);
  const championship=id===9?Season.project(s):null;
  const extra=id===0?!(c.lostP1):id===1?!!s.passed:id===5?c.fuel>=1.3:id===7?mate.classified&&mate.rank<=10:id===8?!c.stops:id===9?championship.winner==='me':true;
  const valid=!!c.finish&&!c.dsq&&!c.out&&!s.usedAuto;
  return {win:!!(valid&&extra&&c.rank<=a[6]),text:s.usedAuto?'자동 주행 사용 · 평가 제외':c.dsq?'실격':c.out?'리타이어':'P'+c.rank+'　·　'+Racing.fmt(c.finish)+'　·　'+(id===7?'동료 P'+mate.rank:id===5?'연료 '+c.fuel.toFixed(2)+' kg':id===9?'챔피언 '+(championship.winner==='me'?'플레이어':championship.winner||'동점'):id===0?c.lostP1?'선두 이탈':'선두 유지':c.stops+'회 정차')}
 }
 // Stable individual tendencies are game estimates. No multipliers on power, tyre forces or mass.
 function profile(c,level){
  let n=c.team*193+41;for(const char of c.id)n=(Math.imul(n,31)+char.charCodeAt(0))>>>0;
  const random=Grid.seeded(n),f=()=>random(),skill=clamp((c.skill-70)/30,0,1);
  return {reaction:.31-.036*level-.074*skill+.054*f(),attack:.24+.51*f()+.18*skill,defend:.34+.57*f(),wet:.42*skill+.56*f(),care:.32+.64*f(),precision:.47*skill+.37*f()+.05*level,patience:.4+.6*f()}
 }
 function judgment(s,c,h,front,gap,line,aim,dt){
  const profile9=c.mind??=profile(c,s.opts.ai??1);
  const lane=c.plan9??={next:0,bias:0,speed:1,action:'유지',behind:0,until:0,slow:0};
  if(s.flag!=='green'||c.pitTire>=0||c.pit||s.time<3||c.local==='blue'||c.underSC||s.order?.yield===c.id)return [line,aim];
  if(s.time>=lane.next){
   lane.next=s.time+profile9.reaction;
   let behind=100,tail=null,hazard=null,nearest=90;
   for(const b of s.cars){
    if(b===c||b.pit||b.finish)continue;
    const range=Racing.delta(b.d,c.d,s.t.length);
    if(!b.out&&range<0&&range>-behind){behind=-range;tail=b}
    if(range<5||range>nearest||b.out&&s.time-(b.lastHit?.time??-100)>7)continue;
    if(b.out||b.body.spinRate||b.v<4&&c.v>10){hazard=b;nearest=range}
   }
   const next=s.t.at(c.d+clamp(c.v*1.55,18,115)),attack=gap<31&&front&&front.v<c.v+4;
   const pressure=tail&&behind<21&&tail.v>=c.v-2;
   const wear=Math.max(0,.51-c.tread),wet=c.moist||0;
   const fatigue=clamp(s.time/5700,0,1);
   const mistake=(1-profile9.precision)*((pressure?.007:0)+wet*.014+wear*.017+fatigue*.005);
   lane.speed=1-(1-profile9.wet)*wet*.027-(1-profile9.precision)*.006-Math.max(0,Math.sin(s.time*1.16+c.noise)-.6)*mistake;
   lane.bias=0;lane.action='유지';lane.cap=120;
   if(hazard){
    const dir=Math.sign(c.x-hazard.x)||-Math.sign(hazard.x)||c.side;
    const side=dir*hazard.x+3.25<h.half-1.4?dir:-dir;
    lane.bias=clamp(hazard.x+side*3.25,-h.half+1.45,h.half-1.45)-line;
    if(Math.abs(hazard.x-c.x)<2.6)lane.cap=Math.sqrt(Math.max(0,nearest-6)*28+4);
    lane.action='사고 회피';
   }else if(attack&&c.margin>.13&&c.ers>16){
    lane.action='추월 준비';lane.speed+=Math.min(1-lane.speed,.005*profile9.attack);
   }else if(pressure&&behind>7&&gap>32&&Math.abs(h.bend)<.0028&&Math.abs(next.bend)>.0035&&profile9.defend>.52&&!lane.locked){
    lane.side=Math.sign(next.bend);lane.until=s.time+1.05;lane.locked=true;
   }else if(!pressure){lane.locked=false}
   if(lane.action==='유지'&&s.time<lane.until&&behind>6){lane.action='안쪽 방어';lane.bias=lane.side*1.68}
   if(!attack&&!pressure&&!hazard&&wear>.09&&s.laps>c.lap){lane.speed-=.022*wear*profile9.care;lane.action='타이어 관리'}
   if(c.v<.85&&c.d>s.t.offset+80&&!c.out&&c.fuel>.1&&c.engine>.15){
    lane.slow+=profile9.reaction;
    if(lane.slow>3&&gap>6.4&&!hazard){lane.action='저속 복귀';lane.cap=10;lane.bias=clamp(-c.x,-2,2);lane.recoveries??=[];if(lane.slow<=3+profile9.reaction)lane.recoveries.push([s.time,c.d,gap]);if(lane.recoveries.length>4)lane.recoveries.shift()}
   }else lane.slow=0;
  }
  if(lane.action==='저속 복귀')aim=Math.max(aim,5);
  if(lane.action==='안쪽 방어'&&gap<15)lane.bias=0;
  lane.steer=Grid.mix(lane.steer||0,lane.bias,1-Math.exp(-dt*6));
  return [clamp(line+lane.steer,1.2-h.half,h.half-1.2),Math.min(lane.cap||120,aim*lane.speed)]
 }
 // Classify official equal times together for points. Count only the finishing positions in the main race for countback.
 function points(s){
  const scale=Officials.scale(s),rows=s.sorted,values=rows.map((c,i)=>(c.classified??!c.out)&&!c.dsq?(scale[i]||0):0);
  for(let i=0;i<rows.length;){
   let j=i+1;
   const a=rows[i];
   if(a.finish&&!a.dsq&&(a.classified??!a.out))while(j<rows.length&&rows[j].finish===a.finish&&rows[j].completed===a.completed&&!rows[j].dsq&&(rows[j].classified??!rows[j].out))j++;
   if(j>i+1)values.fill(values.slice(i,j).reduce((x,y)=>x+y,0)/(j-i),i,j);
   i=j;
  }
  return values
 }
 // Local maxima in the actual driving surface. Their indices are not official corner numbers.
 function bends(index){
  const t=Grid.course(index),a=[];
  const points=t.path.filter((p,i)=>p.d>58&&p.d<t.length-76&&Math.abs(p.bend)>.0026&&
   Math.abs(p.bend)>=Math.abs(t.path[i-1].bend)&&Math.abs(p.bend)>Math.abs(t.path[i+1].bend));
  points.sort((p,q)=>Math.abs(q.bend)-Math.abs(p.bend));
  for(const p of points)if(!a.some(q=>Math.abs(p.d-q.d)<145)&&a.length<t.turns)a.push(p);
  return a.sort((p,q)=>p.d-q.d).map(p=>({d:Math.round(p.d),kind:p.cap<28?'저속':p.cap<55?'중속':'고속'}))
 }
 function sample(s,old,dt){
  const c=s.me,k=s.segment,apex=s.opts.drill;
  if(!k)return;
  k.min=Math.min(k.min,c.v);
  if(c.brake>.16&&k.brake==null&&c.d<apex)k.brake=apex-c.d;
  const stamp=d=>s.time-dt*clamp((c.d-d)/Math.max(1e-6,c.d-old),0,1);
  if(!k.split&&c.d>=apex)k.split=stamp(apex);
  if(c.d>=k.end){k.exit=c.v;c.finish=c.last=stamp(k.end);c.badLap=c.invalid}
 }
 return {bends,sample,challenges,setup,configure,initialize,evaluate,judgment,profile,points}
})();
