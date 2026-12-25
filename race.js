// APEX SHIFT  •  race.js
"use strict";
globalThis.Racing=(function(){
 const {course,teams,clamp,mix,wrap,seeded,tires}=Grid;
 
 const order=(a,b)=>(a.out-b.out)||(a.finish&&b.finish?a.finish-b.finish:b.d-a.d);
 const approach=(x,to,n)=>x+clamp(to-x,-n,n);
 const delta=(a,b,L)=>wrap(a-b+L/2,L)-L/2;
 const weatherAt=(sky,progress)=>sky==='wet'?1:sky==='rain'?clamp((progress-.33)*5,0,1):sky==='drying'?clamp(1-(progress-.31)*5,0,1):0;
 const gear=v=>v<22?1:v<32?2:v<42?3:v<51?4:v<62?5:v<73?6:v<85?7:8;
 function newCar(driver,i,opts,rand,track){
  const flying=opts.mode!=='race',player=driver.id==='me';
  const d=flying?0:-i*6.4-2;
  const level=driver.parts||[0,0,0,0],ai=opts.ai??1;
  const stat=(driver.skill*.45+driver.power*.55-86);
  const pace=1+stat*.0025+(player?0:[-.058,-.016,0,.019][ai]+(rand()-.5)*.018);
  const wet=weatherAt(opts.sky,0)>.5;
  const tire=player?opts.tire:wet?3:(opts.laps>=5?rand()<.42?0:1:rand()<.75?1:0);
  const setup=player?opts.setup:0;
  return {...driver,player,pace,start:i+1,rank:i+1,d,v:flying?Math.min(82,track.at(0).limit):0,
    x:flying?0:i%2?2.65:-2.65,lateral:0,steer:0,tire,tread:1,ers:flying?98:76,wear:0,boost:false,drs:false,canDRS:false,
    brake:0,throttle:0,damage:0,penalty:0,off:0,warnings:0,hot:0,canBox:true,
    lap:1,lapStart:0,splits:[],last:0,best:0,sector:0,sectorT:0,sectorTimes:[],pit:0,pitClock:0,pitTire:-1,stops:0,
    finish:0,out:0,cool:0,flash:0,clock:0,awake:player?0:.1+rand()*.38,
    engine:(1+level[0]*.008-setup*.014),grip:(1+level[1]*.008+setup*.023),durability:level[2],hybrid:level[3],noise:rand()*6,side:i%2?1:-1};
 }
 function create(opts){
  const t=course(opts.track),race=opts.mode==='race',rand=seeded(opts.seed||21);
  const roster=race?opts.grid:opts.grid.filter(d=>d.id==='me');
  const cars=roster.map((d,i)=>newCar(d,i,opts,rand,t)),me=cars.find(c=>c.player);
  const s={t,opts,race,rand,cars,me,time:0,lights:race?3.6+rand()*.54:1.45,wet:weatherAt(opts.sky,0),events:[],sorted:cars.slice(),winner:null,
   flag:'green',flagTime:0,lastIncident:-10,laps:race?opts.laps:1,done:false,fastest:null,collisions:0,notify:null,pitTarget:opts.nextTire??2};
  if(s.race&&s.laps>=5&&opts.autoPit!==false)me.plan=opts.boxLap||Math.floor(s.laps/2);
  return s;
 }
 function tell(s,text,kind='info',dur=3){
  if(s.silent)return;
  s.notify={text,kind,until:s.time+dur};s.events.unshift({text,time:s.time});if(s.events.length>12)s.events.pop();
 }
 function pitOrder(s,tire){
  const c=s.me;
  if(!s.race||c.pit||c.finish||c.out||c.lap>=s.laps)return;
  if(c.pitTire>=0){c.pitTire=-1;c.plan=0;tell(s,'피트 요청 취소 · 현재 타이어 유지');return}
  c.pitTire=tire;c.plan=0;tell(s,`BOX · 이번 랩 종료 시 ${tires[tire][1]} 장착`,'pit');
 }
 function checkPit(s,c,progress){
  if(!s.race||c.finish||c.out)return;
  const L=s.t.length,loc=wrap(c.d,L),last=c.lap>=s.laps,wet=s.wet>.53;
  if(!c.pit&&c.d>=0&&!last){
   if(!c.player&&c.pitTire<0){
    const change=wet!==(c.tire===3)&&progress<.86;
    const need=s.laps>=5&&!c.stops&&(c.lap>=(c.tire===0?Math.floor(s.laps*.38):Math.floor(s.laps*.55)));
    if(change||need||c.tread<.22)c.pitTire=wet?3:(s.laps-c.lap<=2?0:s.laps-c.lap>=4?2:1);
   }
   if(c.player&&c.plan&&c.lap>=c.plan&&c.pitTire===-1&&loc>L*.49){
    c.pitTire=s.pitTarget;c.plan=0;
    tell(s,`피트 예정 · ${tires[s.pitTarget][1]} 장착 / P로 취소`,'pit',4.4);
   }
   if(c.pitTire>=0&&loc>=L-123&&loc<L-10){
    c.pit=1;c.pitStart=c.d;c.pitEnd=c.lap*L+68;
    if(c.player)tell(s,'피트 레인 · 자동 속도 제한','pit');
   }
  }
 }
 function drive(s,c,dt,input){
  const {t,opts}=s,L=t.length,me=c.player,auto=!me||input.auto||c.finish||c.pit,loc=wrap(c.d,L);
  if(c.out||c.finish)return;
  if(s.time<c.awake)return;
  c.cool=Math.max(0,c.cool-dt);c.flash=Math.max(0,c.flash-dt);
  const here=t.at(c.d),onPit=c.pit>0;
  let line=here.line,gap=1e4,front=null;
  if(s.race&&!onPit){
   for(let k=0;k<s.cars.length;k++){
    const b=s.cars[k];if(b===c||b.pit||b.out||b.finish)continue;
    const dist=delta(b.d,c.d,L);
    if(dist>0&&dist<gap){front=b;gap=dist}
   }
  }
  let slip=front&&gap<57&&Math.abs(c.x-front.x)<3?1-gap/57:0;
  let compound=tires[c.tire],rubber=compound[3],rainCost=(c.tire===3?.095*(1-s.wet):.24*s.wet);
  const grip=(rubber-rainCost-(1-c.tread)**2*.064-Math.max(0,.18-c.tread)*.68-c.damage*.0016)*c.grip;
  const vmax=92*c.pace*c.engine*(1-c.damage*.0014);
  let straight=Math.abs(here.bend)<.0028&&Math.abs(t.at(c.d+42).bend)<.0055;
  c.canDRS=straight&&s.wet<.23&&s.flag==='green'&&(!s.race||(c.lap>1&&front&&gap<Math.max(32,c.v)));
  c.drs=!!(c.canDRS&&!onPit);
  let maxV=vmax+(c.drs?5.4:0)+slip*2.9;
  const target=Math.min(94,here.limit*c.pace*grip),corner=here.cap*c.pace*grip;
  c.target=target;c.line=line;
  let gas=0,brake=0,steer=0,boost=false;
  let outOfWay=false;
  if(onPit){
   c.x=approach(c.x,t.width+2.1,dt*10);c.lateral=0;
   if(c.pit===1){
    c.v=approach(c.v,22,dt*43);
    if(c.d>=c.lap*L-33){c.pit=2;c.v=0;c.pitClock=2.12+s.rand()*.72+c.damage*.036}
   }else if(c.pit===2){
    c.v=0;c.pitClock-=dt;
    if(c.pitClock<=0){
     c.pit=3;c.tire=c.pitTire;c.pitTire=-1;c.tread=1;c.stops++;c.damage=0;c.ers=Math.max(55,c.ers);
     if(me)tell(s,'교체 완료 · 피트 출구로 이동','pit');
    }
   }else{
    c.v=approach(c.v,22,dt*12);
    if(c.d>=c.pitEnd){c.pit=0;c.x=t.width-1.45;c.lateral=-2;c.cool=1;if(me)tell(s,'출구 통과 · 조작 복귀','good')}
   }
  }else{
   if(auto){
    let aim=Math.min(maxV,target)*(me?(.992+((input.pace??1)-1)*.012):.991+Math.sin(s.time*.6+c.noise)*.006);
    if(s.flag==='vsc')aim=Math.min(aim,42);
    if(c.pitTire>=0&&loc>L-180&&c.d>0)aim=Math.min(aim,52);
    if(c.d<45&&s.race)line=c.start%2?-2.45:2.45;
    if(front&&gap<30){
     let side=c.side;
     if(Math.abs(front.x)>2.2)side=front.x>0?-1:1;
     if(gap<15&&Math.abs(front.x-c.x)>2.1)side=c.x<front.x?-1:1;
     if(gap<22&&c.v>=front.v-2){
      const pass=clamp(front.x+side*3.25,-t.width+1.8,t.width-1.8);
      line=mix(line,pass,clamp((26-gap)/12,0,1));
      if(gap<9&&Math.abs(front.x-c.x)<2.05)aim=Math.min(aim,front.v+Math.max(-4,gap-7));
     }
    }
    if(s.race)for(let b of s.cars){
     if(b===c||b.pit||b.out||b.finish)continue;
     if(Math.abs(delta(b.d,c.d,L))<5.9&&Math.abs(c.x-b.x)<3.2){
      const side=c.x>b.x?1:-1;
      line=clamp(b.x+side*2.75,-t.width+.95,t.width-.95);
      outOfWay=true;
     }
    }
    gas=clamp((aim-c.v)*.75+.4,0,1);brake=clamp((c.v-aim)*.57,0,1);
    boost=straight&&gas>.5&&c.v>28&&c.ers>12&&((me&&input.boost)||!me||input.pace===2||gap<34||input.pace===1);
    c.lateral=approach(c.lateral,clamp((line-c.x)*(outOfWay?4.4:2.7),-7.4,7.4),dt*26);
    steer=clamp(c.lateral/8,-1,1);
   }else{
    steer=(input.right?1:0)-(input.left?1:0);
    gas=input.gas||input.cruise?1:0;brake=input.brake?1:0;
    boost=input.boost&&c.ers>0&&gas>0;
    const assist=opts.assist??1;
    if(assist&&gas&&c.v>target*(assist===2?.995:1.033)){
     brake=Math.max(brake,clamp((c.v-target*(assist===2?.981:1.017))*.45,0,1));
    }
    const angle=clamp(here.bend*45,-1,1),excess=Math.max(0,c.v/Math.max(12,corner)-.92);
    const slide=-angle*(excess*15+Math.min(1,c.v/55)*(assist===2?1.16:assist?3.1:4.2));
    const centering=steer?0:clamp((line-c.x)*(assist===2?1.5:assist?.33:.1),-5,5);
    let lateral=steer*(8.3+Math.min(c.v,78)*.051)+slide+centering;
    c.lateral=approach(c.lateral,clamp(lateral,-21,21),dt*(s.wet>.45?25:37));
    if(s.flag==='vsc'&&c.v>42)brake=1;
    if(c.v>corner*1.13&&Math.abs(here.bend)>.016)c.v-=dt*(c.v-corner)*.62;
   }
   c.x+=c.lateral*dt*clamp(c.v/17,0,1);
   c.off=Math.max(0,Math.abs(c.x)-t.width);
   if(c.off>.35){
    c.v=Math.max(0,c.v-dt*(9+c.v*.22));c.tread-=dt*.012;
    if(me&&c.off>1.15&&c.hot===0){c.hot=2;c.warnings++;if(c.warnings%3===0){c.penalty+=3;tell(s,'트랙 이탈 3회 · 3초 가산','warn')}else tell(s,`트랙 이탈 · 경고 ${c.warnings%3}/3`,'warn',1.4)}
   }
   c.hot=Math.max(0,c.hot-dt);
   const wall=t.width+(t.scene==='city'?1.3:4.2);
   if(Math.abs(c.x)>wall){
    c.x=Math.sign(c.x)*(wall-.25);c.lateral=-Math.sign(c.x)*4;
    if(c.cool<=0){c.damage=clamp(c.damage+(3+c.v*.115)*(1-.08*c.durability),0,100);c.v*=.78;c.cool=1;c.flash=.3;if(me)tell(s,'방벽 접촉 · 피트에서 수리 가능','warn')}
   }
   if(c.damage>=100){c.out=1;if(me)tell(s,'차량 손상 한계 · 리타이어','warn');return}
   if(brake>.01)gas=0;
   c.boost=!!(boost&&gas>.4&&s.flag==='green');
   if(c.boost)maxV+=4.5;
   const add=c.boost?4.4+c.hybrid*.43:0;
   c.ers=clamp(c.ers+dt*((brake*7.4+(!gas?1.35:.16))*(1+c.hybrid*.1)-(c.boost?8:0)),0,100);
   const acc=(14.8-9.8*(c.v/98)**1.18)*c.engine*c.pace+add+slip*1.9;
   let dv=acc*gas-1.19-.00035*c.v*c.v-brake*(27-3.7*s.wet)-here.slope*9;
   if(c.v>maxV)dv=Math.min(dv,-(c.v-maxV)*2.4);
   c.v=clamp(c.v+dv*dt,0,106);
   const wear=compound[4]*(1-.064*c.durability)*(c.tire===3&&s.wet<.3?1.75:1);
   c.tread=clamp(c.tread-dt*c.v/L*wear*.181*(.85+Math.abs(steer)*.17+(c.boost?.06:0)+Math.abs(here.bend)*14),0,1);
  }
  c.steer=mix(c.steer,steer,1-Math.exp(-dt*12));c.brake=brake;c.throttle=gas;
  const radiusBonus=clamp(c.x*here.bend*.44,-.038,.038);
  c.d+=c.v*dt*(1+(onPit?0:radiusBonus));
  if(c.d>=L*(c.lap-1+(c.sector+1)/3)){
   const stamp=s.time-(c.d-L*(c.lap-1+(c.sector+1)/3))/Math.max(.1,c.v);
   c.sectorTimes.push(stamp-c.sectorT);c.sectorT=stamp;c.sector++;
   if(c.sector===3){
    c.last=stamp-c.lapStart;c.lapStart=stamp;c.splits.push(c.last);c.sector=0;
    if(!c.best||c.best>c.last)c.best=c.last;
    if(!s.fastest||s.fastest.last>c.last)s.fastest={id:c.id,code:c.code,last:c.last};
    if(c.lap>=s.laps){
     if(s.laps>=5&&!c.stops)c.penalty+=15;
     c.finish=stamp+c.penalty;
     if(!s.winner)s.winner=c;
    }else{
     c.lap++;
     if(me)tell(s,`${c.lap===s.laps?'파이널 랩':`LAP ${c.lap}`}  ·  직전 ${fmt(c.last)}`,'good',2.4);
    }
   }
  }
 }
 function contact(s){
  const a=s.cars,L=s.t.length;
  for(let i=0;i<a.length;i++){
   let u=a[i];if(u.pit||u.finish||u.out)continue;
   for(let j=i+1;j<a.length;j++){
    let v=a[j];if(v.pit||v.finish||v.out||Math.abs(u.x-v.x)>2.08)continue;
    let g=delta(u.d,v.d,L);if(Math.abs(g)>4.86)continue;
    let lead=g>=0?u:v,back=lead===u?v:u;
    const side=u.x>v.x?1:-1,hit=Math.abs(u.v-v.v);
    if(Math.abs(g)>3.2&&Math.abs(u.x-v.x)<1.55){
     back.d-=4.89-Math.abs(g);back.v=Math.min(back.v,Math.max(1,lead.v-.8));
    }else{
     let push=(2.1-Math.abs(u.x-v.x))*.5;
     u.x+=side*push;v.x-=side*push;
     if(u.lateral*side<0)u.lateral*=.3;
     if(v.lateral*side>0)v.lateral*=.3;
    }
    if((u.player||v.player)&&!u.cool&&!v.cool&&hit>3.5){
     s.collisions++;for(let c of [u,v]){c.damage=clamp(c.damage+(.85+hit*.24)*(1-.08*c.durability),0,100);c.cool=1.25;c.flash=.24}
     s.me.v*=.96;tell(s,'차량 접촉 · 옆 공간을 확보해','warn',1.65);
     if(hit>27&&s.time>s.lastIncident+15){s.flag='vsc';s.flagTime=5;s.lastIncident=s.time;tell(s,'VSC · 5초간 자동 감속','warn',4)}
    }
   }
  }
 }
 function step(s,dt,input={}){
  if(s.done)return;
  if(s.lights>0){s.lights=Math.max(0,s.lights-dt);return}
  s.time+=dt;
  if(s.flagTime>0&&(s.flagTime-=dt)<=0){s.flag='green';tell(s,'GREEN · 레이스 재개','good')}
  let progress=clamp(s.sorted[0].d/(s.laps*s.t.length),0,1),wet=weatherAt(s.opts.sky,progress);
  if(s.wet<.35&&wet>=.35)tell(s,'비가 강해지고 있어 · 인터미디엇을 준비해','pit',4);
  if(s.wet>.6&&wet<=.6)tell(s,'노면이 마르고 있어 · 슬릭 타이어를 준비해','pit',4);
  s.wet=wet;
  for(let c of s.cars){checkPit(s,c,progress);drive(s,c,dt,input)}
  if(s.race)contact(s);
  s.sorted.sort(order);s.sorted.forEach((c,i)=>c.rank=i+1);
  s.done=s.closing?s.cars.every(c=>c.finish||c.out):!!(s.me.finish||s.me.out);
 }
 function settle(s){
  // Complete the field independently so time penalties can change the final order.
  s.silent=true;
  if(s.done&&s.race&&!s.closing){
   s.closing=true;s.done=false;const when=s.time;
   for(let i=0;i<24000&&!s.done;i++)step(s,.04,{auto:true,pace:1});
   s.time=when;
  }
  for(let c of s.cars){
   if(c.finish||c.out)continue;
   const pace=c.best||s.t.length/57;
   c.finish=s.time+Math.max(0,s.laps*s.t.length-c.d)/s.t.length*pace+c.penalty+(c.pit===2?Math.max(0,c.pitClock):0);
   if(s.laps>=5&&!c.stops&&!c.pit)c.finish+=15;
  }
  s.sorted.sort(order);s.sorted.forEach((c,i)=>c.rank=i+1);s.done=true;return s.sorted;
 }
 function simulate(s,style=1){
  s.lights=0;s.silent=true;
  const input={auto:true,pace:style};
  for(let n=0;n<48000&&!s.done;n++)step(s,1/25,input);
  return settle(s);
 }
 function fmt(x){
  if(!Number.isFinite(x)||x<=0)return '—';
  const ms=Math.round(x*1000);
  return `${Math.floor(ms/60000)}:${(ms%60000/1000).toFixed(3).padStart(6,'0')}`;
 }
 return {create,step,settle,simulate,tell,pitOrder,weatherAt,fmt,delta,gear};
})();

