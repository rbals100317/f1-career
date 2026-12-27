// APEX SHIFT  •  career.js
"use strict";
globalThis.Career=(()=>{
 const {teams,circuits,clamp,seeded,points}=Grid;
 const weather={dry:'맑음',wet:'폭우',rain:'후반 비',drying:'후반 맑음'};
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
 const seats=(g,i)=>g?.seats9?.[i]||teams[i].drivers;
 const teamMate=g=>seats(g,g.team)[g.mate];
 // Career phases, prospects and future retirements are fictional. Keep the 2023 roster immutable.
 function succession(g){
  const rnd=seeded(yearSeed(g)+8421),ranking=board(g).rows;
  let serial=g.academy9||0;
  const phases=[[4,0],[5,8],[8,12],[5,16],[4,1],[19,6],[9,11],[2,1],[5,6],[10,1]];
  const prospects=['한서준','루카 코스타','하루 미야자키','아민 로셰','마테오 실바','알렉스 권','닉 케슬러','알바 로시','유나 모리','레오 마틴','가브리엘 디아스','카이 아들러','이안 노박','자밀 라만','소피아 바르가','라울 베가'];
  const changes=[];
  const grid=teams.map((t,i)=>seats(g,i).map((d,j)=>{
   const years=(d.years??phases[i][j])+1;
   const place=ranking.findIndex(a=>a.id===d.code)+1;
   const merit=place?clamp((t.goal-place)*.066,-.43,.54):0;
   const trend=years<5?1.45:years<10?.57:years<14?0:years<18?-.61:-1.55;
   const change=Math.round((trend+merit+(rnd()-.5)*1.35)*10)/10;
   if(years>=21||years>=16&&rnd()<clamp(.06+(years-16)*.10-merit*.15,0,.7)){
    const n=serial++,code='J'+n.toString(36).padStart(2,'0').toUpperCase();
    const name=prospects[n%prospects.length]+(n>=prospects.length?' '+(1+Math.floor(n/prospects.length)):'');
    changes.push({year:g.year+1,team:i,from:d.name,to:name});
    return {name,code,skill:76+Math.floor(rnd()*9),years:0,rookie:true}
   }
   return {code:d.code,name:d.name,years,skill:clamp(Math.round((d.skill+change)*10)/10,68,99)}
  }));
  return {grid,serial,changes}
 }
 const circuit=g=>circuits[g.calendar[Math.min(g.round,g.calendar.length-1)]];
 const reputationNeed=i=>[58,69,81,73,24,52,0,20,36,14][i];
 const eligible=(g,i)=>i===g.team||(!(g.diary?.contract?.until>g.year&&!g.diary.contract.early)&&(g.diary?.terms?.length?g.diary.terms.some(a=>a.team===i&&a.offered&&!a.filled):g.rep>=reputationNeed(i)));
 const playerCode=g=>g.code||'YOU';
 const yearSeed=g=>(g.seed+g.year*3021+g.round*831)>>>0;
 const oldTracks=[2,15,0,5,7,9,11,13,14,19,20,21];
 const lastSeats=[['NOR','PIA'],['LEC','HAM'],['VER','TSU'],['RUS','ANT'],['ALB','SAI'],['ALO','STR'],['OCO','BEA'],['LAW','HAD'],['GAS','COL'],['HUL','BOR']];
 // Preserve completed weekends in old six- and twelve-round saves. Align rivals by seat.
 function migrate(g){
  if(g?.works)g.works=Works.map(g.works);
  if(!g||g.version!==1)return g;
  for(const event of [...g.results,{grid:g.week.qual||[]}]){
   if(event.track!=null)event.track=oldTracks[event.track];
   for(const d of event.grid)if(d.id!=='me'){
    const seat=lastSeats[d.team].indexOf(d.id);
    if(seat>=0){const driver=teams[d.team].drivers[seat];d.id=d.code=driver.code;d.name=driver.name}
   }
  }
  if(g.report)g.report=g.results.at(-1);
  g.calendar=g.calendar.map(n=>oldTracks[n]);g.percent=0;g.shortLaps=g.laps;
  g.version=2;g.legacy=true;g.teamPower=teams.map(t=>t.power);
  g.week.qRuns=[];g.week.sqRuns=[];g.week.sprintLaps=0;return g;
 }
 const lock=g=>!!(g.week.qual||g.week.qRuns?.length||g.checkpoint);
 const distanceFor=(n,pct)=>Math.ceil(n*pct/100);
 const lapsFor=(g,t)=>g.percent?distanceFor(t.laps,g.percent):g.shortLaps;
 const sessionLaps=(g,mode)=>mode==='race'?g.laps:mode==='sprint'?g.week.sprintLaps:1;
 const totalDistance=(t,laps)=>((laps*t.length-t.offset)/1000).toFixed(3);
 const stage=(g,mode)=>Math.min(3,1+(mode==='shootout'?g.week.sqRuns:g.week.qRuns).length);
 const activeSprint=g=>g.week.sprintLaps>0&&!g.week.sprint;
 function begin(config={}){
  let g={version:2,name:config.name||'Rookie',code:config.code||'YOU',number:config.number||27,team:config.team??4,
   paint:config.paint||0,mate:config.mate||0,trait:config.trait??1,stats:traits[config.trait??1][2].slice(),year:1,
   round:0,calendar:config.rounds===6?[0,5,9,11,15,21]:config.rounds===12?[0,2,3,5,7,9,11,13,14,15,19,21]:circuits.map(t=>t.i),percent:config.percent??(config.laps?0:100),shortLaps:config.laps||3,ai:config.ai??1,
   seed:config.seed??(Math.random()*4294967295>>>0),rp:160,rep:35,trust:50,parts:[0,0,0,0],results:[],history:[],report:null,
   wins:0,podiums:0,titles:0,teamTitles:0,poles:0,starts:0,earned:0,garageWins:0,bonus:0,training:false,champ:false,
   teamPower:teams.map(t=>t.power),story:null};
  if(config.works)g.works=Works.map(config.works);
  Season.data(g);weekend(g);return g;
 }
 function weekend(g,forecast){
  const t=circuit(g),draw=seeded(yearSeed(g))();
  let sky=forecast??(['BHR','KSA','AZE','QAT','UAE','LVG','MEX'].includes(t.code)?'dry':draw<.045?'wet':draw<.19?'rain':draw<.29?'drying':'dry');
  g.laps=lapsFor(g,t);g.checkpoint=null;
  const wet=sky==='wet',drying=sky==='drying',sprintLaps=g.single||g.legacy||!t.sprint?0:g.percent?distanceFor(t.sprint,g.percent):Math.max(1,Math.ceil(g.laps/3));
  g.week={sky,practice:null,qual:null,shootout:null,sprint:null,qRuns:[],sqRuns:[],sprintLaps,
   setup:Engineering.circuitPack(t),tire:wet?4:drying?3:1,nextTire:sky==='rain'?3:drying?1:wet?4:2,
   boxLap:Math.min(Racing.stintLimit(t,'race',g.laps),Math.max(1,Math.floor(g.laps*.43))),autoPit:g.laps>=5&&!wet,
   challenge:(g.round+g.year)%challenges.length};
  // Keep driver preferences with the garage. Rebase the relative changes for the new circuit.
  const pref=g.preferences?.['t'+g.team];
  if(pref&&Number.isInteger(pref.mode)&&pref.mode>=-1&&pref.mode<=5&&pref.offsets){
   const ref=Works.recommend(g.team,t,g.week.setup,sky,Works.effects(g,g.team),pref.mode);
   g.week.tune={...Works.tune(ref,pref.offsets),mode:pref.mode}
  }
  g.training=false;g.report=null;Operations.ensure(g);
 }
 function distanceUnlocked(g){
  return !g.champ&&!g.single&&g.phase!=='report'&&!g.checkpoint&&!g.week.sprint&&!g.week.shootout;
 }
 function distance(g,percent){
  if(!distanceUnlocked(g)||![25,50,100].includes(percent)||g.percent===percent)return false;
  const t=circuit(g),w=g.week;
  g.percent=percent;g.legacy=false;g.laps=lapsFor(g,t);
  w.sprintLaps=t.sprint?distanceFor(t.sprint,g.percent):0;
  w.boxLap=Math.min(Racing.stintLimit(t,'race',g.laps),Math.max(1,Math.floor(g.laps*.43)));
  w.autoPit=w.sky!=='wet';if(w.nextTire===w.tire&&w.tire<3)w.nextTire=w.tire===2?1:2;
  return true;
 }
 function roster(g,mode='race'){
  const warm=g.week.practice?1:0;
  let grid=[];
  for(let t of teams)for(let i=0;i<2;i++){
   const d=seats(g,t.id)[i],me=t.id===g.team&&i!==g.mate;
   const skill=['qual','shootout'].includes(mode)?g.stats[0]*.73+g.stats[2]*.27+g.bonus:g.stats[1]*.61+g.stats[2]*.24+g.stats[3]*.15;
   const parts=me?g.parts.slice():[0,0,0,0];
   const kit=g.week.kit,identifier=me?'me':d.code;
   if(kit&&t.id===g.team)parts[1]=Math.max(0,g.parts[1]-1)+Number(kit.owner===identifier);
   const fittedParts=parts.slice(),kitBase=kit&&t.id===g.team?Math.max(0,g.parts[1]-1):null;
   if(me)parts[2]+=(g.stats[3]-80)/6;
   grid.push({team:t.id,id:me?'me':d.code,name:me?g.name:d.name,code:me?playerCode(g):d.code,skill:me?skill+warm:d.skill,
    power:g.teamPower[t.id],parts,fittedParts,kitBase,specNew:!!kit&&kit.owner===identifier});
  }
  return grid;
 }
 function options(g,mode,settings={}){
  let grid=roster(g,mode),w=g.week,t=circuit(g),r=Racing.field(mode),sprint=mode==='sprint';
  const order=sprint?w.shootout:w.qual;
  if(r&&order)grid.sort((a,b)=>order.findIndex(v=>v.id===a.id)-order.findIndex(v=>v.id===b.id));
  let sky=mode==='time'?'dry':r?w.sky:w.sky==='wet'||w.sky==='drying'?'wet':'dry';
  const index=stage(g,mode)-1;
  const compound=mode==='practice'?[2,1,0][w.fp?.length||0]:mode==='shootout'?[1,1,0][index]:mode==='qual'&&['HUN','ITA'].includes(t.code)?[2,1,0][index]:0;
  if(mode!=='time')Operations.allocate(g,grid,mode);
  return {grid,mode,facilities:Works.all(g),bay:g.works?Works.home(g):null,stock:r?w.tyres?.sets:null,formation:+w.formation||0,controls:settings.controls,clutch:settings.controls?!settings.controls.clutch:!!w.clutch,
   compress:w.compress!==0,manualDRS:!!settings.manualDRS,radio:settings.radio??1,career:!g.single,
   title:r&&!g.single?Season.standing(g):null,estimate:r?Sessions.estimate(w.samples||[],w.tire,Grid.course(t.i),g.laps):null,ai:g.ai,tune:w.tune,setup:w.setup,sky,track:t.i,laps:sessionLaps(g,mode),tire:r?w.tire:sky==='wet'?3:compound??0,
   nextTire:w.nextTire,autoPit:sprint?false:w.autoPit,boxLap:sprint?0:w.boxLap,seed:yearSeed(g)+34+(sprint?300:mode==='shootout'?200:0),
   paint:g.paint,assist:settings.assist??1};
 }
 function timeTrial(g,mode,playerTime=null){
  const w=g.week;w.fp??=w.practice?[w.practice]:[];
  if(mode==='practice'?(w.fp.length>=(w.sprintLaps?1:3)||lock(g)):w[mode])return;
  const opts=options(g,mode),round=stage(g,mode),rand=seeded(opts.seed+7+round*943),grid=opts.grid;
  function timed(d){
   let s=Racing.create({...opts,grid:[{...d,id:'me'}],setup:d.id==='me'?opts.setup:0,tune:d.id==='me'?opts.tune:null});
   Racing.simulate(s,2);return s.me.last||s.time;
  }
  if(mode==='practice'){
   let lap=playerTime??timed(grid.find(d=>d.id==='me'))+.46;
   let target=timed(grid.find(d=>d.id===teamMate(g).code))*1.045;
   Operations.session(g,mode,w.fp.length+1,grid,opts.tire);
   w.practice={lap,target,rp:w.fp.length?(lap<=target?24:12):lap<=target?95:55};w.fp.push(w.practice);g.rp+=w.practice.rp;return;
  }
  const runs=mode==='shootout'?w.sqRuns:w.qRuns;
  const eligible=runs.length?runs.at(-1).slice(0,20-5*runs.length).map(d=>d.id):null;
  const results=grid.filter(d=>!eligible||eligible.includes(d.id)).map(d=>{
   let me=d.id==='me',varied=(rand()-.36)*(me?(108-g.stats[2])*.022:.69);
   let time=me&&playerTime!=null?playerTime:timed(d)*(me?1:[1.048,1.011,1,.990][g.ai])+varied;
   return {id:d.id,name:d.name,code:d.code,team:d.team,time,stage:round};
  }).sort((a,b)=>a.time-b.time);
  Operations.session(g,mode,round,results,opts.tire);if(round===1)for(const d of results.slice(15)){
   if(d.time>=999||(opts.sky==='dry'&&d.time>results[0].time*1.07)){d.unclassified=true;d.permission=true}
  }
  runs.push(results);
  if(round<3){
   const survives=results.slice(0,20-5*round).some(d=>d.id==='me');
   if(playerTime===null||!survives)return timeTrial(g,mode);
   return {stage:round,rank:results.findIndex(c=>c.id==='me')+1,time:playerTime};
  }
  w[mode]=[...runs[2],...runs[1].slice(10),...runs[0].slice(15)];
  if(mode==='qual'){g.bonus=0;if(w.qual[0].id==='me')g.poles++}
 }
 function scoreSort(a,b){
  let delta=b.score-a.score;
  if(!delta)for(let i=0;i<20&&!delta;i++)delta=b.places[i]-a.places[i];
  return delta;
 }
 function board(g){
  let rows=roster(g).map(d=>({...d,score:0,wins:0,podiums:0,places:Array(20).fill(0)}));
  for(const event of [...g.results,...g.results.map(e=>e.sprint),g.week.sprint])for(const d of event?.grid||[]){
   if(d.reserve&&!rows.some(a=>a.id===d.reserve))rows.push({...d,id:d.reserve,score:0,wins:0,podiums:0,places:Array(20).fill(0)});
  }
  const teamsRows=teams.map(t=>({...t,team:t.id,score:0,wins:0,podiums:0,places:Array(20).fill(0)}));
  for(let race of g.results)for(let c of race.grid){
   let row=rows.find(d=>d.id===(c.reserve||c.id));
   for(let v of [row,teamsRows[c.team]]){
    if(!v||c.out&&!c.classified)continue;
    v.score+=c.pts;v.wins+=+(c.rank===1);v.podiums+=+(c.rank<=3);v.places[c.rank-1]++;
   }
  }
  const sprints=g.results.map(e=>e.sprint).filter(Boolean);
  if(g.week.sprint&&g.results.length===g.round)sprints.push(g.week.sprint);
  for(const sprint of sprints)for(const d of sprint.grid){
   const row=rows.find(r=>r.id===(d.reserve||d.id));if(!row)continue;
   row.score+=d.pts;teamsRows[d.team].score+=d.pts;
  }
  rows.sort(scoreSort);teamsRows.sort(scoreSort);
  return {rows,teams:teamsRows,unresolved:!scoreSort(rows[0],rows[1]),teamUnresolved:!scoreSort(teamsRows[0],teamsRows[1]),me:rows.find(d=>d.id==='me'),rank:rows.findIndex(d=>d.id==='me')+1,teamRank:teamsRows.findIndex(d=>d.id===g.team)+1};
 }
 function raceResult(g,s){
  const sprint=s.opts.mode==='sprint';
  if(g.results.length>g.round||sprint&&g.week.sprint)return;
  const me=s.me,mate=s.cars.find(c=>c.id===teamMate(g).code);
  const fastest=s.sorted.filter(c=>c.best&&!c.dsq).sort((a,b)=>a.best-b.best)[0];
  const scale=Officials.scale(s),awards=Sport.points(s);
  const grid=s.sorted.map(c=>{
   let bonus=+(c===fastest&&c.rank<=10&&(c.classified??!c.out)&&!sprint&&scale.length&&s.sorted[0].completed>=s.laps*.5);
   const pts=(c.classified??!c.out)?(awards[c.rank-1]||0)+bonus:0;
   return {id:c.id,reserve:c.reserve||null,code:c.code,name:c.name,team:c.team,start:c.start,rank:c.rank,pts,bonus,
    best:c.best,time:c.finish,out:c.out,dsq:c.dsq,classified:c.classified,checks:c.checks,points:c.points,served:c.served,pen:c.penalty,stops:c.stops,completed:c.completed};
  });
  Operations.complete(g,s);
  const pts=me.reserve?0:grid.find(c=>c.id==='me').pts,beat=!me.reserve&&!me.out&&me.rank<mate.rank;
  g.checkpoint=null;
  if(sprint){
   const rep={round:g.round,track:circuit(g).i,grid,pts,rank:me.rank,out:me.out,start:me.start,splits:me.splits.slice(),isSprint:true};
   g.week.sprint=rep;g.earned+=pts;g.phase='hub';return rep;
  }
  Season.review(g,s);
  const hit=!me.reserve&&!me.out&&me.rank<=teams[g.team].goal;
  const extra=!me.reserve&&challenges[g.week.challenge][2](me,mate);
  const excused=!!(me.out&&!me.dsq&&(me.victimAt!=null&&me.lastHit&&Math.abs(me.lastHit.time-me.victimAt)<1||me.powertrain?.coolant>170||me.health?.ice<.09||me.health?.gearbox<.08));
  const trust=me.reserve||excused?0:(hit?5:-2)+(beat?2:-1),rep=me.reserve||excused?0:(me.out?-3:hit?4:1)+(beat?2:0)+(me.rank<=3&&!me.out?3:0);
  let rp=80+(hit?40:0)+(beat?35:0)+(extra?60:0)+pts;
  const prevRep=g.rep,prevTrust=g.trust;
  g.rp+=rp;g.rep=clamp(g.rep+rep,0,100);g.trust=clamp(g.trust+trust,0,100);g.earned+=pts;if(!me.reserve)g.starts++;
  if(beat)g.garageWins++;
  if(!me.out&&!me.reserve){
   g.podiums+=+(me.rank<=3);g.wins+=+(me.rank===1);
   g.stats[1]=Math.min(99,g.stats[1]+(me.rank===1?.8:me.rank<=3?.52:.26));
   g.stats[2]=Math.min(99,g.stats[2]+(me.penalty?0:.32));
   g.stats[0]=Math.min(99,g.stats[0]+(me.start<=5?.42:.15));
   g.stats[3]=Math.min(99,g.stats[3]+.2);
  }
  let report={excused,stats9:{car:Engineering.teams[g.team][0],tire:me.tire,left:me.tread,kmh:Math.round((me.topSpeed9||0)*3.6),fuel:me.fuel,pass:s.book?.overtakes||0},orders:s.teamLog,pit:s.pitReport,launch:me.launch,provisional:s.provisional,finalReason:me.checks?.join(' · ')|| (me.penalty?'시간 페널티 적용':'검차 완료'),sprint:g.week.sprint,round:g.round,track:circuit(g).i,grid,pts,hit,beat,extra,trust:g.trust-prevTrust,rep:g.rep-prevRep,rp,rank:me.rank,out:me.out,start:me.start,splits:me.splits.slice(),penalty:me.penalty,damage:me.damage,mate:mate.rank};
  g.report=report;g.results.push(report);g.phase='report';
  return report;
 }
 function advance(g){
  if(g.phase!=='report')return;
  g.round++;g.report=null;
  if(g.round>=g.calendar.length){
   const b=board(g);
   if(g.ops)b.teams.forEach((t,i)=>g.ops.teams[t.team].finalRank=i+1);
   g.titles+=+(b.rank===1&&!b.unresolved);g.teamTitles+=+(b.teamRank===1&&!b.teamUnresolved);g.champ=true;g.phase='final';
   g.history.push({year:g.year,team:g.team,rank:b.rank,teamRank:b.teamRank,score:b.me.score,wins:b.me.wins,unresolved:b.unresolved,champion:b.unresolved?'FIA 결정 대기':b.rows[0].name,teamWinner:b.teamUnresolved?'FIA 결정 대기':b.teams[0].name,podiums:b.me.podiums});
   if(b.rank===1&&!b.unresolved){g.rep=Math.min(100,g.rep+12);g.rp+=260}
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
  const log=Season.data(g),term=log.terms.find(t=>t.team===i);
  const market=succession(g);
  if(g.history.at(-1)?.year===g.year)g.history.at(-1).lineup=roster(g).map(a=>a.code);
  g.seats9=market.grid;g.academy9=market.serial;g.changes9=[...(g.changes9||[]),...market.changes].slice(-48);
  log.moves.push({year:g.year+1,from:g.team,to:i,seat:1-mate,years:term?.years??1});
  log.terms=[];delete log.bid;
  if(!log.contract||log.contract.until<=g.year||log.contract.early)log.contract={team:i,until:g.year+(term?.years||1),miss:0};
  let stay=g.team===i,rand=seeded(yearSeed(g)+25);
  g.trust=stay?Math.min(100,g.trust+6):50;g.rp+=stay?140:60;
  g.parts=g.parts.map(n=>Math.max(0,n-(stay?1:2)));
  g.team=i;g.mate=mate;g.year++;g.round=0;g.results=[];g.champ=false;g.garageWins=0;g.phase='hub';
  g.teamPower=g.teamPower.map((v,j)=>clamp(v+Math.floor(rand()*7)-3+(v<81?1:0),73,97));
  weekend(g);return true;
 }
 const cost=(g,i)=>Math.max(90,Math.round((145+g.parts[i]*80-Math.floor((g.trust-50)*.8))*(1-.08*(Works.effects(g,g.team)?.rd||0))));
 const dueRound=(g,i)=>g.round+Math.max(1,(i===1?2:1)+(Works.effects(g,g.team)?.delay||0));
 function install(g,i){
  if(lock(g)||g.parts[i]>=5||cost(g,i)>g.rp||g.champ)return false;
  const a=Operations.ensure(g).teams[g.team],due=dueRound(g,i);
  if(due>=g.calendar.length||!Operations.fund(a,i,due))return false;
  g.rp-=cost(g,i);return true;
 }
 function train(g,i){
  if(g.training||lock(g)||g.champ||g.stats[i]>=99)return false;
  g.stats[i]=Math.min(99,g.stats[i]+1.2+.12*(Works.effects(g,g.team)?.train||0));g.training=true;return true;
 }
 return {seats,succession,weekend,migrate,distanceUnlocked,distance,lock,sessionLaps,totalDistance,activeSprint,stage,lapsFor,skills,traits,weather,challenges,conversations,begin,ovr,teamMate,circuit,options,roster,timeTrial,board,raceResult,advance,answer,next,eligible,reputationNeed,cost,dueRound,install,train};
})();


// Season accounting. Dollars in millions. Dates mirror the completed 2023 calendar.
globalThis.Operations=(()=>{
 const keys=['ICE','TC','K','H','ES','CE','EX','CASE','G'];
 const names=['엔진','터보','MGU-K','MGU-H','배터리','제어 전자계','배기 세트','케이스','기어 트레인'];
 const lives=[2550,2550,2450,2540,4850,4900,1320,2790,2630];
 const day=[64,78,92,120,127,148,155,169,183,190,204,211,239,246,260,267,281,295,302,309,322,330];
 const rank22=[5,2,1,3,10,7,8,9,4,6];
 function team(rank){
  return {rank,spent:87,excluded:12,cap:136.8,repair:0,spares:5,delay:0,queue:[],atr:-1,runs:0,cfd:0,air:0,ma:0,infra:0};
 }
 function ensure(g){
  if(!g.ops||g.ops.year!==g.year){
   const old=g.ops;
   g.ops={year:g.year,fleet:{},teams:rank22.map((r,i)=>team(old?.teams[i]?.finalRank||r)),licenses:old?.licenses||{},log:[],at:-1};
  }
  const o=g.ops;
  if(o.at!==g.round){
   const t=Career.circuit(g),r=t.i,period=[0,0,1,1,1,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,5,5][r];
   const rows=period>=3&&o.teams[0].atr<3&&g.results.length?Career.board(g).teams:null;
   o.teams.forEach((a,i)=>{
    if(rows)a.rank=rows.findIndex(v=>v.team===i)+1;
    if(a.atr!==period){a.atr=period;a.runs=a.cfd=a.air=a.ma=0}
    if(a.delay&&a.delay<=g.round){a.spares+=3;a.delay=0}
    for(const q of a.queue.filter(q=>q.due<=g.round)){
     if(i===g.team){g.parts[q.idx]=Math.min(5,g.parts[q.idx]+1);
      if(q.idx===1)g.week.kit={serial:g.year+'-'+g.round,count:1,owner:'me',reason:'신형 플로어 1세트 · 비교 대기'};}
     else g.teamPower[i]=Math.min(99,g.teamPower[i]+.22);
    }
    a.queue=a.queue.filter(q=>q.due>g.round);
   });
   o.at=g.round;
   const date=365*(g.year-1)+day[r];
   for(const rec of Object.values(o.licenses))rec.hits=rec.hits.filter(a=>date-a.date<365);
   for(const unit of Object.values(o.fleet)){
    if(unit.banUntil!=null&&unit.banUntil<g.round)unit.banUntil=null;
    for(const k of keys){const p=unit[k];if(p.stock[p.use].wear>.8){
     const spare=p.stock.findIndex(x=>x.wear<.6);
     if(spare>=0)p.use=spare;
     else if(unit.id!=='me')swap(g,unit.id,k,true);
    }}
   }
  }
  if(!g.week.tyres){
   const t=Career.circuit(g),alt=['ITA','HUN'].includes(t.code),sp=!!t.sprint;
   const supply=alt?[4,4,3,4,3]:sp?[6,4,2,4,3]:[8,3,2,4,3];
   g.week.tyres={supply,remain:supply.slice(),returns:[],sets:supply.map(n=>Array.from({length:n},()=>0)),alt,sp};
  }
  return o;
 }
 function pool(g,id='me'){
  const o=ensure(g);
  if(!o.fleet[id]){
   const a=o.fleet[id]={id,pending:0,banUntil:null};
   for(const k of keys)a[k]={use:0,stock:[{km:0,wear:0,first:g.round}]};
  }
  return o.fleet[id];
 }
 function limits(g){const n=Career.circuit(g).i<3?3:4;return [n,n,n,n,2,2,8,4,4]}
 function swap(g,id,key,fresh){
  if(!keys.includes(key)||g.champ||g.checkpoint||g.phase==='report')return false;
  const a=pool(g,id),p=a[key],w=g.week;
  if(fresh){
   if(p.stock.length>25||p.stock.at(-1).first===g.round&&p.stock.length>1)return false;
   const n=p.stock.push({km:0,wear:0,first:g.round}),limit=limits(g)[keys.indexOf(key)];
   p.use=n-1;
   if(n>limit){
    const gear=key==='G'||key==='CASE';
    const cost=gear?a.gearRound===g.round?0:5:n===limit+1?10:5;
    if(gear)a.gearRound=g.round;
    a.pending+=cost;
   }
  }else{
   if(p.stock.length<2)return false;
   p.use=(p.use+1)%p.stock.length;
  }
  return true;
 }
 function allocate(g,grid,mode){
  ensure(g);
  for(const d of grid){
   const a=pool(g,d.id);d.puWear={};
   for(const k of keys)d.puWear[k]=a[k].stock[a[k].use].wear;
   d.gridDrop=mode==='race'?a.pending:0;
   d.pitStart=!!(d.id==='me'&&g.week.pitStart&&mode==='race');
   d.banned=a.banUntil===g.round;
   if(d.banned){d.reserve='R'+d.team+(d.id==='me'?'P':d.code);d.name='리저브 '+d.reserve;d.code=d.reserve;d.skill=76;d.banned=false}
   d.engineLoss=1-.035*d.puWear.ICE**2;
  }
  if(mode!=='race')return;
  // Reserve the provisional slots first, then pack unpenalised entries into gaps.
  const slots=[],tail=[];
  grid.forEach((d,i)=>{
   if(d.gridDrop>15||d.pitStart)tail.push(d);
   else if(d.gridDrop){let k=i+d.gridDrop;while(slots[k])k--;slots[k]=d}
  });
  for(const d of grid.filter(d=>!d.gridDrop&&!d.pitStart)){
   let j=0;while(slots[j])j++;slots[j]=d;
  }
  grid.splice(0,grid.length,...slots.filter(Boolean),...tail.sort((a,b)=>+a.pitStart- +b.pitStart));
 }
 function use(g,c,km){
  const a=pool(g,c.id);
  const h=c.health||{},hits=[h.ice,h.turbo,h.k,h.h,h.es,h.ce,h.ex,h.crushR,h.gearbox];
  keys.forEach((k,i)=>{
   const p=a[k],x=p.stock[p.use];x.km+=km;
   const loss=Math.max(0,1-(hits[i]??1)-(c.puWear?.[k]||0)*.22);
   x.wear=Grid.clamp(x.wear+km/lives[i]+loss,0,1);
  });
 }
 function session(g,mode,stage,arr,compound){
  const o=ensure(g),w=g.week,t=w.tyres,track=Career.circuit(g);
  for(const c of arr)if(!c.kmOnly)use(g,c,track.length/1000);
  const give=(tag,n,prefer=0)=>{
   for(let j=0;j<n;j++){
    const id=[prefer,0,1,2].find(i=>t.remain[i]>(i===0?1:1));
    if(id==null)break;
    t.remain[id]--;const sets=t.sets[id];sets.splice(sets.indexOf(Math.max(...sets)),1);t.returns.push({tag,id});
   }
  };
  if(mode==='practice'||(mode==='qual'&&stage===1)){
   const returns=t.sp?[1]:t.alt?[1,1,2]:[2,2,2];
   returns.forEach((n,i)=>{
    const tag='FP'+(i+1);
    if((mode!=='practice'||i+1===stage)&&!t.returns.some(r=>r.tag===tag))give(tag,n,i===0?2:i===1?1:0)
   });
  }
  if(!t.sp&&mode==='qual'&&stage===3&&arr.some(c=>c.id==='me'))give('Q3',1);
  if(mode==='sprint')give('SPR',1,compound);
  if(compound!=null&&arr.some(a=>a.id==='me')){
   const set=t.sets[compound],idx=set.indexOf(Math.min(...set));set[idx]++;
  }
 }
 function atr(a){const factor=.65+.05*a.rank;return [320,2000,80,6].map(n=>Math.round(n*factor*10)/10)}
 function fund(a,idx,due){
  const cost=[3.15,2.25,1.42,1.85][idx],usage=idx===1?[106,652,22,1.84]:[32,110,7,.35],lim=atr(a);
  const fields=['runs','cfd','air','ma'];
  if(a.spent+cost>a.cap||a.queue.some(q=>q.idx===idx)||fields.some((k,i)=>a[k]+usage[i]>lim[i]))return false;
  fields.forEach((k,i)=>a[k]+=usage[i]);a.spent+=cost;a.queue.push({idx,due});return true;
 }
 function complete(g,s){
  const o=ensure(g),sprint=s.opts.mode==='sprint',t=Career.circuit(g);
  if(sprint){
   const stints=s.me.tyreLog||[];
   const longest=stints.slice().sort((a,b)=>b.distance-a.distance)[0];
   if(s.me.rack)g.week.tyres.sets=s.me.rack.map(a=>a.slice());
   session(g,'sprint',0,[],longest?.compound??s.me.tire)
  }
  for(const c of s.cars){
   const a=pool(g,c.id),team=o.teams[c.team];
   use(g,c,Math.max(0,c.d)/1000);
   if(!sprint)a.pending=0;
   a.pending+=c.gridNext||0;
   const cost=c.damage*.012+(c.wingsUsed||0)*.124+(c.out&&!c.dsq?.22:0);
   team.spent+=cost;team.repair+=cost;
   team.spares=Math.max(0,team.spares-(c.wingsUsed||0)-Number(c.health.wingC<.5));
   if(team.spares<=1&&!team.delay){team.delay=g.round+1+Math.max(0,Works.effects(g,c.team)?.delay||0);team.spent+=.372}
   const lic=o.licenses[c.id]??={hits:[]};
   if(c.points)lic.hits.push({date:365*(g.year-1)+day[t.i],points:c.points});
   if(lic.hits.reduce((n,v)=>n+v.points,0)>=12){lic.hits=[];a.banUntil=g.round+1}
   if(c.dsq===4)team.infra++;
  }
  if(!sprint)o.teams.forEach((team,i)=>{
   if(i!==g.team&&g.round%3===1)fund(team,(i+g.round)%4,g.round+1);
   if(team.spent>team.cap){team.infra++;team.queue=[]}
  });
  o.log.push({round:g.round,mode:s.opts.mode,flags:s.control.history,decisions:s.control.pen.slice(0,15),fuel:s.me.fuel,plank:s.me.plank,checks:s.me.checks||[],repair:o.teams[g.team].repair});
 }
 return {ensure,pool,limits,swap,allocate,session,complete,atr,keys,names,fund,use};
})();



