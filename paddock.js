// APEX SHIFT  •  paddock.js
"use strict";
globalThis.Paddock=(()=>{
 const {icon,esc,pad,sign,button,ib,section,meter,stat,top,field,seg,tyre,tirePick,numbers,map,entry,teamLabel}=UI;
 const {teams,circuits,upgrade,tires}=Grid,{fmt}=Racing,C=Career;
 const navItems=[['hub','패독','home'],['rnd','차량 개발','wrench'],['driver','드라이버','person'],['standings','순위','chart'],['calendar','일정','calendar']];
 const subhead=(name,value)=>`<div class="line"><span>${name}</span><b>${value}</b></div>`;
 const badge=(label,cl='')=>`<span class="badge ${cl}">${label}</span>`;
 const gridRow=(row,i,detail,extra='')=>`<div style="--team:${teams[row.team].color}" class="listrow ${row.id==='me'?'me':''}"><b class="rank">${pad(i+1)}</b><i></i><span class="drivername">${esc(row.name)} ${row.id==='me'?'<small>나</small>':''}</span><span class="squad">${teams[row.team].en}</span>${extra}<b class="end">${detail}</b></div>`;
 function standings(v){
  const g=v.g,b=C.board(g),team=v.teamBoard;
  return `<div class="pane sheet">${section('챔피언십 순위',seg('board',['드라이버','컨스트럭터'],team?1:0))}
   <div class="listrow head"><span>순위</span><i></i><span>${team?'팀':'드라이버'}</span><span class="squad">${team?'차량 성능':'팀'}</span><span class="col">우승</span><span class="col">포디움</span><span class="end">포인트</span></div>
   ${(team?b.teams:b.rows).map((r,i)=>gridRow(team?{...r,id:r.id===g.team?'me':r.id}:r,i,`${r.score}`,`<span class="col">${r.wins}</span><span class="col">${r.podiums}</span>`).replace(team?`<span class="squad">${r.en}</span>`:'{{none}}',`<span class="squad">${g.teamPower[r.team]}</span>`)).join('')}</div>`;
 }
 function sessions(v,b){
  const g=v.g,w=g.week,t=C.circuit(g),mate=C.teamMate(g),q=w.qual?.findIndex(c=>c.id==='me')+1,p=w.practice;
  const phase=w.qual?2:p?1:0,done=g.results.length,challenge=C.challenges[w.challenge];
  return `<div class="dashboard">
  <section class="nextgp pane"><div class="gpIntro"><div><div class="kicker"><i></i> ROUND ${pad(g.round+1)} <em>/ ${pad(g.calendar.length)}</em></div>
  <h1>${t.country} <span>그랑프리</span></h1><p>${t.city} &nbsp; · &nbsp; ${t.en}</p></div><div class="gpMap">${map(t.i)}</div>
  <div class="stripStats">${stat('주말 예보',`${icon(w.sky==='dry'?'sun':'rain',16)} ${C.weather[w.sky]}`)}${stat('코스 길이',(t.length/1000).toFixed(2)+' km')}${stat('레이스',g.laps+' LAPS')}</div></div>
  <div class="sessionlist">${section('레이스 주말',`<small>${numbers[g.ai]} AI</small>`)}
  ${[['practice','연습 주행','FP',p?fmt(p.lap)+' &nbsp; +'+p.rp+' RP':w.qual?'건너뜀':'1랩 · 개발 포인트 획득'],['qual','예선','Q',q?'그리드 P'+q:'플라잉 랩 · 출발 순위 결정'],['race','결승','GP',w.qual?`P${q} 출발 · ${g.laps}랩`:'예선 이후 진행']].map(([m,title,sym,sub],i)=>{
   const completed=i===0?(p||w.qual):i===1?w.qual:false,lock=i===2&&!w.qual;
   return `<div class="session ${phase===i?'next':''} ${completed?'complete':''}"><div class="sessionid">${completed?icon('check',18):sym}</div>
   <div class="sessiontitle"><b>${title}</b><small>${sub}</small></div>
   ${completed?(i===1?button('qualResult','결과 보기',null,'sm subtle'):''):lock?'<small class="locked">대기 중</small>':`<div class="sessionbtn">${button('sim:'+m,'시뮬레이션',null,'sm subtle')}${button('brief:'+m,i===2?'전략 설정':'직접 주행','arrow','sm '+(phase===i?'primary':'secondary'))}</div>`}</div>`;
  }).join('')}</div></section>
  <aside class="sideStack"><div class="driverbox photo"><div class="driverTag"><small>${teams[g.team].en} &nbsp; / &nbsp; #${pad(g.number)}</small><h2>${esc(g.name)}</h2></div>
  <div class="stripStats">${stat('드라이버',done?'P'+b.rank:'—')}${stat('시즌 포인트',b.me.score)}${stat('OVR',C.ovr(g))}</div></div>
  <section class="pane objectives">${section('이번 주말 목표',icon('flag',18))}
  <div class="mission"><strong>결승 P${teams[g.team].goal} 이내</strong><b>+40 RP</b></div>
  <div class="mission"><strong>${mate.name}보다 앞서 완주</strong><b>+35 RP</b></div>
  <div class="mission"><strong>${challenge[1]}</strong><b>+60 RP</b></div></section>
  <button class="pane development" data-act="page:rnd"><span>${icon('wrench',19)} 차량 개발</span><b>${g.rp} RP ${icon('arrow',16)}</b></button>
  </aside></div>`;
 }
 function rnd(g){
  return `<div class="split splitR"><section class="pane">${section('차량 개발',badge(g.rp+' RP','bright'))}
   ${upgrade.map(([l,sub],i)=>`<div class="uprow"><div><h3>${l}</h3><small>${sub}</small><div class="levels">${[0,1,2,3,4].map(k=>`<i class="${g.parts[i]>k?'on':''}"></i>`).join('')}<b>Lv. ${g.parts[i]}</b></div></div>${button('install:'+i,g.parts[i]>=5?'최고 단계':C.cost(g,i)+' RP','plus','sm secondary',g.champ||g.parts[i]>=5||g.rp<C.cost(g,i)||g.week.qual)}</div>`).join('')}
   <p class="dim">${g.week.qual?'예선이 끝나서 이번 주말의 개발이 마감됐어.':'예선 전까지 개발할 수 있어. 팀 신뢰도가 높을수록 비용이 낮아져.'}</p>
   </section><div class="pane teamview"><div class="showroom"><div class="showname"><span class="en">SEASON ${pad(g.year)} &nbsp; / &nbsp; ${esc(g.code)}</span><h2>${teams[g.team].en}</h2></div><canvas id="showcar" aria-label="차량 미리보기"></canvas></div>
   <div class="stripStats">${stat('기본 성능',g.teamPower[g.team])}${stat('팀 신뢰',g.trust+'%')}${stat('누적 개발',g.parts.reduce((a,b)=>a+b,0)+' / 20')}</div>
   ${field('윙 세팅',seg('week:setup',[[-1,'최고 속도'],[0,'균형'],[1,'다운포스']],g.week.setup))}
   <p class="dim">${['직선 속도가 올라가지만 코너에서 더 일찍 감속해야 해.','직선과 코너에서 고르게 성능을 내는 기본 세팅이야.','최고 속도가 줄어드는 대신 코너를 빠르게 돌아.'][g.week.setup+1]}</p>
   </div></div>`;
 }
 function driver(g){
  const m=C.teamMate(g);
  return `<div class="split"><section class="pane">${section('드라이버 훈련',badge('OVR '+C.ovr(g),'bright'))}
  ${C.skills.map((l,i)=>`<div class="training"><div>${subhead(l,Math.floor(g.stats[i]))}${meter(g.stats[i],'var(--team)')}</div>${button('train:'+i,'훈련','plus','sm secondary',g.training||g.week.qual||g.champ||g.stats[i]>=99)}</div>`).join('')}
  <p class="dim">${g.training?'이번 주말 훈련을 마쳤어.':g.week.qual?'다음 주말에 훈련할 수 있어.':'라운드마다 예선 전 한 번, 원하는 능력치를 1.2 올릴 수 있어.'}</p>
  ${section('팀메이트 대결',badge(m.name))}${subhead('결승 상대 전적',`${g.garageWins} 승 &nbsp; ${g.results.length-g.garageWins} 패`)}${meter(g.results.length?g.garageWins/g.results.length*100:50,'var(--team)')}
  ${subhead('팀 신뢰도',g.trust+' / 100')}${meter(g.trust)}
  ${subhead('드라이버 평판',g.rep+' / 100')}${meter(g.rep)}</section>
  <section class="pane"><div class="driverbox photo"><div class="driverTag"><small>${teams[g.team].en} / #${pad(g.number)}</small><h2>${esc(g.name)}</h2></div></div>
  <div class="stripStats">${stat('출전',g.starts)}${stat('우승',g.wins)}${stat('포디움',g.podiums)}${stat('폴',g.poles)}</div>
  <div class="stripStats">${stat('누적 점수',g.earned)}${stat('드라이버 챔피언',g.titles)}${stat('팀 챔피언',g.teamTitles)}</div>
  ${section('계약 전망')}${subhead('현재 계약',`${teams[g.team].name} · 시즌 ${g.year} 종료까지`)}
  <p class="dim">지금 평판으로 계약 가능한 팀은 ${teams.filter(t=>C.eligible(g,t.id)).map(t=>t.name).join(', ')}. 시즌 종료 후 계약을 선택할 수 있어.</p>
  ${g.history.map(h=>subhead('S'+pad(h.year)+' · '+teams[h.team].name,`P${h.rank} &nbsp; ${h.score} PTS`)).join('')}</section></div>`;
 }
 function calendar(g){
  return `<div class="calendar">${g.calendar.map((n,i)=>{
   const c=circuits[n],done=g.results[i],now=g.round===i;
   return `<button class="pane cal ${now?'today':''}" data-act="${done?'archive:'+i:now?'page:hub':'preview:'+n}"><div class="line"><small class="en">R${pad(i+1)}</small>${done?badge(done.out?'DNF':`P${done.rank} · ${done.pts} PT`,'good'):now?badge('진행 중','bright'):badge(c.code)}</div>${map(n)}<div class="line"><b>${c.city}</b><small>${(c.length/1000).toFixed(2)} km</small></div></button>`;
  }).join('')}</div>`;
 }
 function hub(v){
  const g=v.g,b=C.board(g);
  return `<div class="shell" style="--team:${teams[g.team].color}">${top(v,`드라이버 커리어 &nbsp; <em>/</em> &nbsp; SEASON ${pad(g.year)}`)}
  <div class="wrap"><nav>${navItems.map(([id,l,ic])=>`<button data-act="page:${id}" class="${v.page===id?'active':''}">${icon(ic,17)}${l}</button>`).join('')}<div class="spacer"></div>${g.champ?button('final','시즌 결산','arrow','sm primary'):`<span class="muted">${icon('save',14)} 자동 저장</span>`}</nav>
  ${v.page==='rnd'?rnd(g):v.page==='calendar'?calendar(g):v.page==='standings'?standings(v):v.page==='driver'?driver(g):g.champ?standings(v):sessions(v,b)}
  </div></div>`;
 }
 function briefing(v){
  const g=v.g,w=g.week,t=C.circuit(g),r=v.mode==='race',q=v.mode==='qual',sky=r?w.sky:C.options(g,v.mode).sky;
  return `<div class="shell">${top(v,'레이스 주말')}<div class="wrap">
  ${entry(v.quick?'quick':'page:hub',`${t.code} &nbsp; / &nbsp; ${r?'RACE STRATEGY':q?'QUALIFYING':'FREE PRACTICE'}`,r?'결승 전략':q?'예선 브리핑':'연습 주행')}
  <div class="split"><div class="pane">${section('차량 세팅',teamLabel(g.team))}
  ${field('윙 밸런스',seg('week:setup',[[-1,'최고 속도'],[0,'균형'],[1,'다운포스']],w.setup))}
  ${r?field('출발 타이어',tirePick('week:tire',w.tire),C.weather[sky])+`<p class="dim">소프트는 단거리, 하드는 장거리에 유리해. 비가 오면 인터미디엇으로 교체해.</p>`+
  (g.laps>1?field('교체 타이어',tirePick('week:nextTire',w.nextTire))+field('피트 예약',seg('box',[[0,'수동'],...Array.from({length:g.laps-1},(_,i)=>[i+1,`${i+1}랩`])],w.autoPit?w.boxLap:0),g.laps>=5?'무정차 시 15초 가산':'선택 사항'):''):`<div class="stripStats">${stat('랩 수','1 LAP')}${stat('출발 타이어',tyre(sky==='wet'?3:0)+' '+(sky==='wet'?'인터미디엇':'소프트'))}${stat('예보',C.weather[sky])}</div><p class="dim">${q?'플라잉 랩 한 번으로 출발 순위를 정해. 기록에 트랙 이탈 페널티가 더해져.':'팀메이트 기준 기록에 도전해. 완료하면 55 RP, 목표 달성 시 총 95 RP를 받아.'}</p>`}
  ${field('주행 보조',seg('assist',['수동','약하게','강하게'],v.pref.assist))}
  <div class="buttonrow">${button('launch','직접 주행','wheel','primary')}${button('simulate','시뮬레이션','skip','secondary')}</div>
  </div><div class="pane trackcard">${section(`${t.country} · ${t.city}`,badge(r?`P${w.qual.findIndex(d=>d.id==='me')+1} 출발`:'플라잉 랩','bright'))}${map(t.i)}
  <p class="tip">${icon('info',18)}${t.tip}</p><div class="keygrid">${keys(true)}</div></div></div></div></div>`;
 }
 function keys(short=false){
  return [['W / ↑','가속'],['S / ↓','브레이크'],['A D / ← →','좌우 조향'],['Shift','ERS 추월'],['P','피트 요청 · 취소'],['T','다음 타이어'],['C','시점 전환'],['Esc','일시 정지'],['R','후방 보기'],['F','자동 주행 전환'],['V','주행선 표시'],['M','음향 켜기 · 끄기']].slice(0,short?8:12).map(([k,l])=>`<div><kbd>${k}</kbd><span>${l}</span></div>`).join('');
 }
 function results(v){
  const g=v.g,rep=v.archive??g.report,t=circuits[rep?.track??C.circuit(g).i],q=v.page==='qualResult',rows=q?g.week.qual:rep.grid,me=rows.find(c=>c.id==='me'),pos=rows.indexOf(me)+1;
  const title=q?'예선 결과':me.out?'리타이어':pos===1?'그랑프리 우승':pos<=3?'포디움 피니시':'결승 결과';
  let best=q?rows[0].time:Math.min(...rows.map(c=>c.best||Infinity));
  return `<div class="shell">${top(v,`${t.country} 그랑프리`)}<div class="wrap finish">
  <div class="resultTop"><div class="flagStrip"></div><div class="finishPos">${me.out?'DNF':'P'+pos}</div><div><small class="en">${t.en} &nbsp; / &nbsp; ${q?'QUALIFYING':'RACE'}</small><h1>${title}</h1></div><div class="spacer"></div>${button(v.archive?'page:calendar':q?'page:hub':v.quick?'quick':'advance',v.archive?'일정으로':q?'패독으로':v.quick?'그랑프리로':'계속하기','arrow','primary')}</div>
  <div class="split finishSplit"><div class="pane sheet"><div class="listrow head"><span>순위</span><i></i><span>드라이버</span><span class="squad">팀</span>${q?'':'<span class="col">점수</span>'}<span class="end">${q?'랩 타임':'격차'}</span></div>
  ${rows.map((c,i)=>gridRow(c,i,c.out?'DNF':q||i===0?fmt(c.time):'+'+Math.max(0,c.time-rows[0].time).toFixed(3),q?'':`<span class="col">${c.pts}</span>`)).join('')}</div>
  <div class="sideStack"><div class="pane">${section('세션 요약',icon(q?'clock':'flag'))}
  ${q?`${subhead('나의 기록',fmt(me.time))}${subhead('폴 포지션',fmt(best))}${subhead('선두와 격차','+'+(me.time-best).toFixed(3))}`:
  `${subhead('출발 위치','P'+me.start)}${subhead('포인트','+'+me.pts)}${subhead('베스트 랩',fmt(me.best))}${subhead('전체 최고 기록',fmt(best))}${subhead('피트 스톱',me.stops+'회')}${subhead('시간 페널티',me.pen+'초')}`}
  </div>${!q&&!v.quick?`<div class="pane">${section('팀 평가',badge('+'+rep.rp+' RP','good'))}
  ${subhead('팀메이트',`P${rep.mate} · ${rep.beat?'승리':'패배'}`)}${subhead('팀 목표',rep.hit?'달성':'미달성')}${subhead('보너스 목표',rep.extra?'달성':'미달성')}${subhead('팀 신뢰',sign(rep.trust))}${subhead('평판',sign(rep.rep))}</div>`:''}
  ${!q&&rep.splits.length?`<div class="pane">${section('랩 기록')}${rep.splits.map((lap,i)=>subhead('LAP '+pad(i+1),fmt(lap))).join('')}</div>`:''}</div></div></div></div>`;
 }
 function story(v){
  const g=v.g,a=C.conversations[g.story];
  return `<div class="titleScreen story"><div class="heroImage"></div>${top(v,'패독 소식')}<div class="titleMain"><div class="eyebrow"><i></i>ROUND ${pad(g.round+1)} &nbsp; / &nbsp; ${C.circuit(g).city}</div>
  <h1>${a[0]}</h1><p>${a[1]}</p>${[0,1].map(i=>`<button class="reply" data-act="reply:${i}"><span>${a[2+i*2]}<small>${a[3+i*2]}</small></span>${icon('arrow')}</button>`).join('')}</div></div>`;
 }
 function final(v){
  const g=v.g,h=g.history.at(-1);
  return `<div class="titleScreen story"><div class="heroImage"></div>${top(v,'시즌 결산')}<div class="titleMain">
   <div class="eyebrow"><i></i> SEASON ${pad(g.year)} &nbsp; / &nbsp; COMPLETE</div>
   <h1>${h.rank===1?'월드 챔피언':`드라이버 ${h.rank}위`}</h1>
   <div class="stripStats">${stat('시즌 포인트',h.score)}${stat('우승',h.wins)}${stat('포디움',h.podiums)}${stat('팀 순위','P'+h.teamRank)}</div>
   <p>드라이버 챔피언 &nbsp; ${esc(h.champion)}<br>컨스트럭터 챔피언 &nbsp; ${h.teamWinner}</p>
   <div class="actions">${button('transfer','다음 시즌 계약')}${button('page:standings','최종 순위','chart','glass')}${button('home','메인 메뉴','home','glass')}</div>
  </div></div>`;
 }
 return {hub,briefing,results,story,final,keys,gridRow};
})();

