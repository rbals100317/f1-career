"use strict";
// All development, agent and media events are fictional. No changes to the 2023 reference grid.
globalThis.Orders=(()=>{
 const points=i=>Grid.points[i-1]||0;
 function offer(s,again=false){
  const o=s.order;if(!o)return;
  o.status='offered';s.radio.proposal={type:'order'};
  Comms.say(s,(again?'다시 제안 · ':'')+(o.attacker===s.me.id?'앞으로 가.':'팀메이트를 보내 줘.')+' 3랩 안에 '+o.target+' 추월 실패 시 반환 · 7 수락 8 거절 9 유예');
 }
 function begin(s,a,b,target){
  if(!target)return;
  Notebook.save(s,'팀 오더');
  s.order={attacker:b.id,defender:a.id,target:target.id,status:'offered',from:b.lap,score:points(a.rank)+points(b.rank),safe:false};
  offer(s);
 }
 function reply(s,yes){
  const o=s.order;if(!o)return;
  if(yes){o.status='swap';o.yield=o.defender;Comms.say(s,'안전한 직선에서 양보 · 가속을 잠깐 줄여 줘')}
  else end(s,'declined','요청 거절');
 }
 function end(s,status,why){
  const o=s.order,pair=s.cars.filter(c=>c.team===s.me.team);
  o.status=status;o.why=why;o.lap=s.me.lap;o.delta=pair.reduce((v,c)=>v+points(c.rank),0)-o.score;
  o.safe=false;
  s.teamLog.push({...o});s.orderDone=true;s.radio.proposal=null;s.radio.defer=null;
  Comms.say(s,why+' · 현재 팀 득점 변화 '+(o.delta>0?'+':'')+o.delta,true);
 }
 function lane(s,c,h,line,aim){
  const o=s.order;
  if(o?.safe&&c.id===o.yield)return [h.half-1.75,aim*.76];
  if(o?.safe&&(c.id===o.attacker||c.id===o.defender))line=-2.05;
  return [line,aim];
 }
 function tick(s){
  if(s.orderDone||!s.opts.career||s.time<(s.orderAt||0))return;
  s.orderAt=s.time+.22;
  const me=s.me,m=s.cars.find(c=>c!==me&&c.team===me.team);if(!m)return;
  const [a,b]=me.d>m.d?[me,m]:[m,me],target=s.sorted[a.rank-2];
  const o=s.order;
  if(!o){
   if(s.flag==='green'&&s.laps-b.lap>=4&&b.lap>=2&&a.rank+1===b.rank&&target&&target.d-a.d<390&&a.d-b.d<63&&
    !a.pit&&!b.pit&&!a.out&&!b.out&&(Strategy.pace(s,a)-Strategy.pace(s,b)+(b.tread-a.tread)*3+(s.opts.title?.rank===1&&b===me?.38:0))>.25)begin(s,a,b,target);
   return;
  }
  const x=s.cars.find(c=>c.id===o.attacker),y=x===me?m:me,t=s.cars.find(c=>c.id===o.target);
  if(a.out||b.out||a.pit||b.pit||a.local==='orange'||b.local==='orange'||s.flag==='red'||!t||t.out||t.pit)return end(s,'void','피트·고장·중단으로 조건 취소');
  if(s.flag==='sc'||s.flag==='vsc'){
   if(!o.held){o.held=x.lap;o.safe=false;Comms.say(s,'중립화 · 약속 기한 연장',true)}
   return;
  }
  if(o.held){const add=Math.max(1,x.lap-o.held);if(o.deadline)o.deadline+=add;o.from+=add;o.held=0;Comms.say(s,'교환 약속 유지 · '+add+'랩 연장')}
  o.safe=['swap','return'].includes(o.status)&&s.flag==='green'&&Math.abs(s.t.at(me.d).bend)<.0018&&Math.abs(s.t.at(me.d+60).bend)<.0035&&a.d-b.d<90;
  if(o.status==='offered'&&x.lap>o.from+1&&!s.radio.defer)return end(s,'void','제안 종료');
  if(o.status==='swap'){
   if(x.d>y.d+5){o.deadline=x.lap+3;o.status='try';o.safe=false;Comms.say(s,'교환 완료 · L'+o.deadline+'까지 '+t.code+' 추월')}
   else if(x.lap>o.from+2)return end(s,'void','안전한 교환 불가');
  }else if(o.status==='try'){
   if(x.d>t.d+4)return end(s,'won','목표 추월 성공 · 반환 해제');
   if(x.lap>=o.deadline){o.status='return';o.yield=x.id;Comms.say(s,'추월 실패 · 안전한 직선에서 순위 반환',true)}
  }else if(o.status==='return'){
   if(y.d>x.d+4)end(s,'kept','반환 약속 이행');
   else if(x.lap>o.deadline+1||x.finish)end(s,'broken','반환 기한 경과');
  }
 }
 return {tick,lane,offer,begin,reply,end};
})();
globalThis.Workshop=(()=>{
 const mean=(a,key)=>a.reduce((x,b)=>x+b[key],0)/Math.max(1,a.length);
 function feedback(s,type,phase){
  const c=s.me,b=c.body,entry={type,phase,lap:c.lap,d:Math.round(Grid.wrap(c.d,s.t.length)),speed:Math.round(c.v*3.6),steer:c.steer,yaw:b.yawRate,
   temp:mean(c.wheels,'surface'),ride:b.front*1000,bottom:b.bottom,spin:Math.max(c.wheels[2].slip,c.wheels[3].slip),kit:!!c.specNew};
  const possible=['앞 타이어 온도·조향 포화','바닥 접촉·후방 하중','좌우 브레이크 온도차','구동력 포화'];
  const evidence=[Math.abs(c.steer)>.4&&Math.abs(b.yawRate)<.16,b.bottom>180||Math.abs(b.yawRate)>.3,Math.abs(c.wheels[0].disc-c.wheels[1].disc)>38,entry.spin>.11];
  entry.cause=possible[type];entry.counter=evidence[type]?'신호 관측 · 단일 표본, 다른 원인도 가능':'현재 표본은 가설과 불일치';
  s.session.reports.push(entry);return entry;
 }
 function compare(rows){
  const available=rows.filter(a=>!a.reason),old=available.filter(a=>!a.kit),fresh=available.filter(a=>a.kit);
  let pair=null;for(const a of old)for(const b of fresh){
   const diff=Math.abs(a.fuel-b.fuel)/4+Math.abs(a.startWear-b.startWear)*14+Number(a.setup!==b.setup)*3+Number(a.tyre!==b.tyre)*4;
   if(!pair||diff<pair.diff)pair={diff,delta:b.time-a.time,old:a.key,fresh:b.key};
  }
  return pair;
 }
 function allocate(g){
  if(Career.lock(g)||!g.week.kit)return false;
  const w=g.week,change=compare(w.samples||[]),mate=Career.teamMate(g),other=compare(w.mateData||[]);
  const agree=w.vote??!!(change&&change.diff<2&&change.delta<0);
  const a=agree?1-(change?.delta||0):0,b=other&&other.diff<2?-other.delta:.1;
  w.kit.owner=a>b?'me':mate.code;
  w.kit.reason=(agree?'장착 찬성':'보류')+' · '+mate.code+' '+(other?other.delta.toFixed(3)+'초':'비교 부족')+' · '+(a>b?'드라이버 평가 우선':'팀메이트 검증 우선');
  return true;
 }
 return {feedback,compare,allocate};
})();
globalThis.Season=(()=>{
 const {points,teams,clamp}=Grid;
 function data(g){
  const d=g.diary??={events:[],terms:[],reviews:[],links:{},spoken:{},moves:[],opening:teams.map(t=>t.drivers.map(d=>d.code))};
  return d;
 }
 function event(g,type,lap,who,what,act=''){
  const d=data(g),id=g.year+'-'+g.round+'-'+(d.serial=(d.serial||0)+1);
  const e={id,year:g.year,round:g.round,track:Career.circuit(g).code,type,lap,who,what,act};
  d.events.push(e);if(d.events.length>96)d.events.shift();
  d.links[who]=(d.links[who]||0)+(type==='접촉'?-2:type==='공방'?1:act==='kept'?3:act==='broken'?-4:0);
  return e;
 }
 function question(g){
  const d=data(g),events=d.events.filter(e=>!e.answer&&e.year===g.year&&e.round===g.round);
  const e=events.find(e=>e.type==='팀 오더')||events.find(e=>e.type==='접촉')||events.at(-1);
  if(!e)return null;
  const prev=d.spoken[e.type],ref=prev&&prev.id!==e.id?'지난 '+prev.track+'에서 “'+prev.answer+'”라고 했지요. ':'';
  return {e,line:ref+e.track+' L'+e.lap+' · '+e.who+' 관련 '+e.what+'. '+(e.act==='broken'?'순위를 돌려주지 못한 이유는요?':e.act==='kept'?'약속을 지킨 결정은 어땠나요?':'당시 판단은 어땠나요?'),
   options:[e.type==='팀 오더'?'조건대로 자리를 돌려주겠습니다.':'관측한 사실만 설명하겠습니다.','팀과 함께 내린 결정입니다.','제 판단을 돌아보겠습니다.','추가 확인이 필요합니다.']};
 }
 function reply(g,n){
  const q=question(g);if(!q||!q.options[n])return;
  const d=data(g),e=q.e;e.answer=q.options[n];d.spoken[e.type]=e;
  e.remember=(n===1?'팀 대표 · 팀 보호':n===2?e.who+' · 책임 인정':'기자 · 후속 확인');if(n===1)g.trust=Math.min(100,g.trust+1);
  if(n===2)d.links[e.who]=(d.links[e.who]||0)+1;
 }
 function revise(g,id,official){
  const e=data(g).events.find(x=>x.id===id);if(e){e.correction=official;e.what='판정 정정 · '+official}
 }
 function review(g,s){
  const c=s.me,m=s.cars.find(x=>x!==c&&x.team===c.team),w=g.week,d=data(g);
  if(!m||c.reserve)return;
  const q=w.qual||[],me=q.find(x=>x.id==='me'),mate=q.find(x=>x.id===m.id);
  const fault=c.stewards.some(p=>/접촉 유발|밀어냄/.test(p.reason)),spec=!!c.specNew!==!!m.specNew,neutral=c.out&&!fault&&!c.dsq;
  if(d.contract&&d.contract.team===g.team&&d.contract.until>=g.year&&!neutral){
   d.contract.miss=c.rank>teams[g.team].goal||c.out?d.contract.miss+1:0;
   if(d.contract.miss===4){d.contract.early=true;event(g,'계약',c.lap,c.code,'4경기 연속 목표 미달 · 재협상 가능')}
  }
  d.reviews.push({year:g.year,round:g.round,car:100-c.power,qual:me&&mate&&me.time<999&&mate.time<999?clamp((mate.time-me.time)*(spec?.5:1),-2,2):0,
   finish:neutral?null:+!c.out,wear:clamp(c.tread+(c.lap-c.stint)/Math.max(1,s.laps),0,1),fault:+fault,
   feedback:w.feedback?.length||0,reason:neutral?'무과실 또는 책임 미확정 DNF 제외':spec?'사양 차이 · 예선 가중치 50%':'동일 기준'});
  for(const a of s.teamLog){
   event(g,'팀 오더',a.lap,m.code,a.why,a.status);
   const trust=a.status==='broken'?(a.attacker==='me'?-7:0):a.status==='kept'?5:a.status==='declined'?-1:0;
   g.trust=clamp(g.trust+trust,0,100);
  }
  for(const e of (s.book?.clips||[]).filter(v=>v.kind==='접촉'&&[v.a,v.b].includes(c.id)).slice(-2))event(g,'접촉',e.lap,e.a===c.id?e.b:e.a,e.judge?.id?'조치 대상 '+e.judge.id:'책임 미확정');
  if(s.passed)event(g,'공방',s.passed.lap,s.passed.id,'트랙에서 추월');
  if(s.pitReport?.actual>s.pitReport?.rank+1)event(g,'전략',c.lap,m.code,'예측보다 늦은 피트 복귀');
  if(!g.earned&&c.rank<=10&&!c.out)event(g,'첫 포인트',c.lap,c.code,'첫 득점권 완주');
  if(g.results.at(-1)?.grid.some(x=>x.reserve))event(g,'복귀',1,c.code,'복귀전 출발');
  offers(g);
 }
 function offers(g){
  const d=data(g),rows=d.reviews.filter(e=>e.year===g.year);
  const avg=k=>{let a=rows.filter(e=>e[k]!=null);return a.reduce((n,b)=>n+b[k],0)/Math.max(1,a.length)};
  const mark=51+avg('car')*.82+avg('qual')*9+avg('finish')*9+avg('wear')*6-avg('fault')*36+Math.min(5,avg('feedback')*2)+(g.trust-50)*.16;
  d.rating=Math.round(mark);
  d.terms=teams.map((t,i)=>{
   const old=d.terms.find(x=>x.team===i&&x.year===g.year);
   const home=i===g.team,need=['개발 피드백','예선','사고 관리'][i%3],fit=[avg('feedback')*2,avg('qual')*2,-avg('fault')*6][i%3];
   const locked=d.contract?.until>g.year&&!d.contract.early;
   const deadline=old?.offered||old?.filled?old.until:g.round+2+(i%3),filled=!home&&d.bid!==i&&!!(old?.filled||g.round>deadline||((g.seed+i+g.year)%7===1));
   const ok=home||!locked&&!filled&&rows.length>=2&&mark+fit>=t.power*1.08-20;
   return {team:i,year:g.year,offered:ok,until:deadline,filled,goal:t.goal,years:mark>82?2:1,need,
    reason:home?(locked?'계약 유지':'현 소속팀 협상권'):locked?'기존 계약 유효':filled?'시트 마감':ok?need+' 평가 통과':need+' 또는 표본 부족',clause:'목표 4회 연속 미달 시 재협상'};
  });
  return d.terms;
 }
 function standing(g){
  const b=Career.board(g);
  return {rank:b.rank,final:g.round===g.calendar.length-1,rows:b.rows.map(v=>({id:v.id,team:v.team,score:v.score,places:v.places.slice()}))};
 }
 function project(s,move=0,force=0,raw=false){
  const base=s.opts.title;if(!base)return;
  const positions=s.cars.filter(c=>!c.dsq&&!c.out).slice().sort((a,b)=>((b.finish?0:b.d)-(a.finish?0:a.d))||a.rank-b.rank);
  const stamp=c=>c.finish?c.finish-(raw?c.penalty:0):s.time+(s.sorted[0].d-c.d)/55+(raw?0:c.penalty);
  positions.sort((a,b)=>a.finish&&b.finish?b.completed-a.completed||stamp(a)-stamp(b):a.finish?-1:b.finish?1:stamp(a)-stamp(b));
  const rival=base.rows.find(a=>a.id!=='me'),j=positions.findIndex(c=>c.id===rival?.id);
  if(move&&j>0)positions.splice(j-1,0,...positions.splice(j,1));
  if(force&&positions.includes(s.me))positions.splice(force-1,0,...positions.splice(positions.indexOf(s.me),1));
  const fastest=positions.filter(a=>a.best>0).sort((a,b)=>a.best-b.best)[0];
  const rows=base.rows.map(r=>({...r,places:r.places.slice()}));
  const ts=teams.map(t=>({id:t.id,score:0,places:Array(20).fill(0)}));
  for(const c of positions){
   const i=positions.indexOf(c),id=c.reserve||c.id;
   let r=rows.find(x=>x.id===id);if(!r)rows.push(r={id,team:c.team,score:0,places:Array(20).fill(0)});
   const sprint=s.opts.mode==='sprint',short=s.shortened||s.noResume||!!s.settled&&s.sorted[0].completed<s.laps;
   const table=short?Officials.scale(s):sprint?[8,7,6,5,4,3,2,1]:points;
   r.score+=(table[i]||0)+Number(!sprint&&c===fastest&&i<10&&(!short||s.sorted[0].completed>=s.laps*.5&&table.length>0));if(!sprint)r.places[i]++;
  }
  for(const r of rows){const t=ts[r.team];t.score+=r.score;r.places.forEach((v,i)=>t.places[i]+=v)}
  const sort=(a,b)=>{let n=b.score-a.score;for(let i=0;!n&&i<20;i++)n=b.places[i]-a.places[i];return n};
  rows.sort(sort);ts.sort(sort);
  return {rows,teams:ts,me:rows.find(r=>r.id==='me'),rival:rival?.id,order:positions.map(a=>a.id),winner:sort(rows[0],rows[1])?rows[0].id:'FIA 재량'};
 }
 function needed(s,move=0){
  for(let n=11;n>0;n--)if(project(s,move,n).winner==='me')return n;
  return 0;
 }
 return {data,event,question,reply,revise,review,offers,standing,project,needed};
})();

