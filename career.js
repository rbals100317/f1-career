// APEX SHIFT  •  career.js
"use strict";
globalThis.Career=(()=>{
 const {teams,circuits,clamp,seeded,points}=Grid;
 const weather={dry:'맑음',wet:'비',rain:'후반 비',drying:'후반 맑음'};
 const skills=['예선 페이스','레이스 감각','일관성','타이어 관리'];
 const traits=[['공격형','예선과 추월 속도에 강점',[88,85,75,72]],['균형형','모든 세션에서 안정적인 페이스',[81,81,81,81]],['관리형','마모가 적고 장거리에서 유리',[76,79,86,88]]];
 const challenges=[
  ['추월의 기술','출발보다 3계단 이상 상승',c=>!c.out&&c.start-c.rank>=3],
  ['클린 레이스','손상 5% 미만 · 시간 페널티 없이 완주',c=>!c.out&&c.damage<5&&!c.penalty],
  ['한계 주행','팀메이트보다 빠른 베스트 랩',(c,m)=>!c.out&&c.best>0&&(!m.best||c.best<m.best)],
  ['집중력','출발 순위 이상 · 트랙 이탈 없이 완주',c=>!c.out&&!c.warnings&&c.rank<=c.start]
 ];
 const conversations=[
  ['팀 라디오','엔지니어가 다음 라운드의 우선순위를 물어왔다.','이번에는 한 랩 기록에 집중하자.','다음 예선 능력 +5','주행 데이터를 더 수집할게.','개발 포인트 +65'],
  ['미디어 인터뷰','팀 안의 경쟁을 어떻게 보고 계신가요?','다음 레이스에서도 앞서고 싶어요.','평판 +4 · 팀 신뢰 −2','더 좋은 차를 함께 만들고 있어요.','팀 신뢰 +5'],
  ['시뮬레이터 일정','주말 전에 반나절이 남았다. 어떤 훈련을 할까?','타이어 관리 훈련을 예약한다.','타이어 관리 +1','고속 코너 진입을 반복한다.','레이스 감각 +1'],
  ['에이전트 메시지','새 시즌에 대비해 다른 팀들이 성적을 살피고 있어.','관심 있는 팀과 접촉해 줘.','평판 +5 · 팀 신뢰 −3','지금 팀의 기술 회의에 참석할게.','개발 포인트 +50 · 팀 신뢰 +3']
 ];
 const ovr=g=>Math.round(g.stats.reduce((a,v)=>a+v,0)/4);
 const teamMate=g=>teams[g.team].drivers[g.mate];
 const circuit=g=>circuits[g.calendar[Math.min(g.round,g.calendar.length-1)]];
 const reputationNeed=i=>[78,74,73,68,48,42,34,31,18,0][i];
 const eligible=(g,i)=>i===g.team||g.rep>=reputationNeed(i);
 const playerCode=g=>g.code||'YOU';
 const yearSeed=g=>(g.seed+g.year*3021+g.round*831)>>>0;
 function begin(config){
  let g={version:1,name:config.name||'Rookie',code:config.code||'YOU',number:config.number||27,team:config.team??4,
   paint:config.paint||0,mate:config.mate||0,trait:config.trait??1,stats:traits[config.trait??1][2].slice(),year:1,
   round:0,calendar:config.rounds===6?[0,1,3,6,7,11]:circuits.map(t=>t.i),laps:config.laps||3,ai:config.ai??1,
   seed:config.seed??(Math.random()*4294967295>>>0),rp:160,rep:35,trust:50,parts:[0,0,0,0],results:[],history:[],report:null,
   wins:0,podiums:0,titles:0,teamTitles:0,poles:0,starts:0,earned:0,garageWins:0,bonus:0,training:false,champ:false,
   teamPower:teams.map(t=>t.power),story:null};
  weekend(g);return g;
 }
 function weekend(g){
  const t=circuit(g),rand=seeded(yearSeed(g)),draw=rand();
  let sky='dry';
  if(![0,2,7,10,11].includes(t.i)){
   sky=draw<.13?'wet':draw<.33?'rain':draw<.46?'drying':'dry';
  }
  if(t.i===6&&sky==='dry')sky='rain';
  g.week={sky,practice:null,qual:null,setup:0,tire:sky==='wet'||sky==='drying'?3:1,nextTire:sky==='rain'?3:sky==='drying'?1:sky==='wet'?3:g.laps>5?2:0,boxLap:Math.floor(g.laps/2),autoPit:g.laps>=5,
   challenge:(g.round+1+g.year-1)%challenges.length};
  g.training=false;g.report=null;
 }
 function roster(g,mode='race'){
  const warm=g.week.practice?1:0;
  let grid=[];
  for(let t of teams)for(let i=0;i<2;i++){
   const d=t.drivers[i],me=t.id===g.team&&i!==g.mate;
   const skill=mode==='qual'?g.stats[0]*.73+g.stats[2]*.27+g.bonus:g.stats[1]*.61+g.stats[2]*.24+g.stats[3]*.15;
   const parts=me?g.parts.slice():[0,0,0,0];
   if(me)parts[2]+=(g.stats[3]-80)/6;
   grid.push({team:t.id,id:me?'me':d.code,name:me?g.name:d.name,code:me?playerCode(g):d.code,skill:me?skill+warm:d.skill,
    power:g.teamPower[t.id],parts});
  }
  return grid;
 }
 function options(g,mode,settings={}){
  let grid=roster(g,mode),w=g.week;
  if(mode==='race'&&w.qual)grid.sort((a,b)=>w.qual.findIndex(v=>v.id===a.id)-w.qual.findIndex(v=>v.id===b.id));
  let sky=mode==='race'?w.sky:('wet'===w.sky||'drying'===w.sky?'wet':'dry');
  return {grid,mode,ai:g.ai,setup:w.setup,sky,track:circuit(g).i,laps:g.laps,tire:mode==='race'?w.tire:sky==='wet'?3:0,
   nextTire:w.nextTire,autoPit:w.autoPit,boxLap:w.boxLap,seed:yearSeed(g)+34,paint:g.paint,assist:settings.assist??2};
 }
 function timeTrial(g,mode,playerTime=null){
  if(mode==='practice'&&g.week.practice||mode==='qual'&&g.week.qual)return;
  const opts=options(g,mode),rand=seeded(opts.seed+7),grid=opts.grid;
  function timed(d){
   let s=Racing.create({...opts,grid:[{...d,id:'me'}],setup:d.id==='me'?opts.setup:0});
   Racing.simulate(s,2);
   return s.me.last||s.time;
  }
  if(mode==='practice'){
   let lap=playerTime??timed(grid.find(d=>d.id==='me'))+.46;
   let target=timed(grid.find(d=>d.id===teamMate(g).code))*1.045;
   const success=lap<=target;
   g.week.practice={lap,target,rp:success?95:55};g.rp+=g.week.practice.rp;return;
  }
  let ranks=grid.map(d=>{
   let me=d.id==='me',varied=(rand()-.34)*(me?(108-g.stats[2])*.016:.57);
   let time=me&&playerTime!=null?playerTime:timed(d)*(me?1:[1.042,1.009,1,.987][g.ai])+varied;
   return {id:d.id,name:d.name,code:d.code,team:d.team,time};
  }).sort((a,b)=>a.time-b.time);
  g.week.qual=ranks;g.bonus=0;
  if(ranks[0].id==='me')g.poles++;
 }
 function scoreSort(a,b){
  let delta=b.score-a.score;
  if(!delta)for(let i=0;i<20&&!delta;i++)delta=b.places[i]-a.places[i];
  return delta;
 }
 function board(g){
  let rows=roster(g).map(d=>({...d,score:0,wins:0,podiums:0,places:Array(20).fill(0)}));
  const teamsRows=teams.map(t=>({...t,team:t.id,score:0,wins:0,podiums:0,places:Array(20).fill(0)}));
  for(let race of g.results)for(let c of race.grid){
   let row=rows.find(d=>d.id===c.id);
   for(let v of [row,teamsRows[c.team]]){
    if(!v||c.out)continue;
    v.score+=c.pts;v.wins+=+(c.rank===1);v.podiums+=+(c.rank<=3);v.places[c.rank-1]++;
   }
  }
  rows.sort(scoreSort);teamsRows.sort(scoreSort);
  return {rows,teams:teamsRows,me:rows.find(d=>d.id==='me'),rank:rows.findIndex(d=>d.id==='me')+1,teamRank:teamsRows.findIndex(d=>d.id===g.team)+1};
 }
 function raceResult(g,s){
  if(g.results.length>g.round)return;
  const me=s.me,mate=s.cars.find(c=>c.id===teamMate(g).code);
  const grid=s.sorted.map(c=>({id:c.id,code:c.code,name:c.name,team:c.team,start:c.start,rank:c.rank,pts:c.out?0:points[c.rank-1]||0,best:c.best,time:c.finish,out:c.out,pen:c.penalty,stops:c.stops}));
  const pts=grid.find(c=>c.id==='me').pts,beat=!me.out&&me.rank<mate.rank;
  const hit=!me.out&&me.rank<=teams[g.team].goal;
  const extra=challenges[g.week.challenge][2](me,mate);
  const trust=(hit?5:-2)+(beat?2:-1),rep=(me.out?-3:hit?4:1)+(beat?2:0)+(me.rank<=3&&!me.out?3:0);
  let rp=80+(hit?40:0)+(beat?35:0)+(extra?60:0)+pts;
  const prevRep=g.rep,prevTrust=g.trust;
  g.rp+=rp;g.rep=clamp(g.rep+rep,0,100);g.trust=clamp(g.trust+trust,0,100);g.earned+=pts;g.starts++;
  if(beat)g.garageWins++;
  if(!me.out){
   g.podiums+=+(me.rank<=3);g.wins+=+(me.rank===1);
   g.stats[1]=Math.min(99,g.stats[1]+(me.rank===1?.8:me.rank<=3?.52:.26));
   g.stats[2]=Math.min(99,g.stats[2]+(me.penalty?0:.32));
   g.stats[0]=Math.min(99,g.stats[0]+(me.start<=5?.42:.15));
   g.stats[3]=Math.min(99,g.stats[3]+.2);
  }
  let report={round:g.round,track:circuit(g).i,grid,pts,hit,beat,extra,trust:g.trust-prevTrust,rep:g.rep-prevRep,rp,rank:me.rank,out:me.out,start:me.start,splits:me.splits.slice(),penalty:me.penalty,damage:me.damage,mate:mate.rank};
  g.report=report;g.results.push(report);g.phase='report';
  return report;
 }
 function advance(g){
  if(g.phase!=='report')return;
  g.round++;g.report=null;
  if(g.round>=g.calendar.length){
   const b=board(g);
   g.titles+=+(b.rank===1);g.teamTitles+=+(b.teamRank===1);g.champ=true;g.phase='final';
   g.history.push({year:g.year,team:g.team,rank:b.rank,teamRank:b.teamRank,score:b.me.score,wins:b.me.wins,champion:b.rows[0].name,teamWinner:b.teams[0].name,podiums:b.me.podiums});
   if(b.rank===1){g.rep=Math.min(100,g.rep+12);g.rp+=260}
   return;
  }
  weekend(g);
  g.story=(g.round-1)%conversations.length;g.phase='story';
 }
 function answer(g,key){
  if(g.phase!=='story')return;
  switch(g.story){
   case 0:if(key===0)g.bonus=5;else g.rp+=65;break;
   case 1:if(key===0){g.rep+=4;g.trust-=2}else g.trust+=5;break;
   case 2:g.stats[key===0?3:1]=Math.min(99,g.stats[key===0?3:1]+1);break;
   case 3:if(key===0){g.rep+=5;g.trust-=3}else{g.rp+=50;g.trust+=3}break;
  }
  g.rep=clamp(g.rep,0,100);g.trust=clamp(g.trust,0,100);g.phase='hub';g.story=null;
 }
 function next(g,i,mate=0){
  if(!g.champ||!eligible(g,i))return false;
  let stay=g.team===i,rand=seeded(yearSeed(g)+25);
  g.trust=stay?Math.min(100,g.trust+6):50;g.rp+=stay?140:60;
  g.parts=g.parts.map(n=>Math.max(0,n-(stay?1:2)));
  g.team=i;g.mate=mate;g.year++;g.round=0;g.results=[];g.champ=false;g.garageWins=0;g.phase='hub';
  g.teamPower=g.teamPower.map((v,j)=>clamp(v+Math.floor(rand()*7)-3+(v<81?1:0),73,97));
  weekend(g);return true;
 }
 const cost=(g,i)=>Math.max(90,145+g.parts[i]*80-Math.floor((g.trust-50)*.8));
 function install(g,i){
  if(g.week.qual||g.parts[i]>=5||cost(g,i)>g.rp||g.champ)return false;
  g.rp-=cost(g,i);g.parts[i]++;return true;
 }
 function train(g,i){
  if(g.training||g.week.qual||g.champ||g.stats[i]>=99)return false;
  g.stats[i]=Math.min(99,g.stats[i]+1.2);g.training=true;return true;
 }
 return {skills,traits,weather,challenges,conversations,begin,ovr,teamMate,circuit,options,roster,timeTrial,board,raceResult,advance,answer,next,eligible,reputationNeed,cost,install,train};
})();

