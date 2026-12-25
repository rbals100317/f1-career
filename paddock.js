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
  const fp=w.fp?.length??(p?1:0),fpMax=w.sprintLaps?1:3;
  const done=g.results.length,challenge=C.challenges[w.challenge],cp=g.checkpoint;
  const rows=[
   ['practice','연습 주행 '+fp+' / '+fpMax,'FP'+Math.min(fpMax,fp+1),p?fmt(p.lap)+' · +'+p.rp+' RP':C.lock(g)?'건너뜀':w.timed?'시간제 · 60분':'한 랩 압축 / 시간제 선택',fp>=fpMax||C.lock(g),false],
   ['qual','예선','Q',q?'결승 그리드 P'+q:'Q'+C.stage(g,'qual')+' · 상위 15명 → 10명',!!q,false]
  ];
  if(w.sprintLaps){
   const sq=w.shootout?.findIndex(d=>d.id==='me')+1;
   rows.push(['shootout','스프린트 슛아웃','SQ',sq?'스프린트 P'+sq:'SQ'+C.stage(g,'shootout')+' · 별도 예선',!!sq,!q],
    ['sprint','스프린트','SPR',w.sprint?'P'+w.sprint.rank+' · +'+w.sprint.pts+' PT':w.sprintLaps+'랩 · 1~8위 득점',!!w.sprint,!sq]);
  }
  const start=q?C.options(g,'race').grid.findIndex(d=>d.id==='me')+1:0;
  rows.push(['race','결승','GP',q?(w.pitStart?'PIT':'P'+start)+' 출발 · '+g.laps+'랩':'예선 이후 진행',false,!q||C.activeSprint(g)]);
  const next=rows.findIndex(r=>!r[4]&&!r[5]);
  return `<div class="dashboard">
  <section class="nextgp pane"><div class="gpIntro"><div><div class="kicker"><i></i> 2023 &nbsp; / &nbsp; ROUND ${pad(g.round+1)} <em>/ ${pad(g.calendar.length)}</em></div>
  <h1>${t.country} <span>그랑프리</span></h1><p>${t.city} &nbsp; · &nbsp; ${t.en}</p></div><div class="gpMap">${map(t.i)}</div>
  <div class="stripStats">${stat('주말 예보',`${icon(w.sky==='dry'?'sun':'rain',16)} ${C.weather[w.sky]}`)}${stat('1랩 거리',(t.length/1000).toFixed(3)+' km')}${stat(g.percent===100?'정규 거리':'결승 거리',g.laps+'랩 · '+C.totalDistance(t,g.laps)+' km')}</div></div>
  <div class="sessionlist">${section(w.sprintLaps?'스프린트 주말':'레이스 주말',`<small>${numbers[g.ai]} AI</small>`)}
  ${rows.map(([m,title,sym,sub,completed,locked],i)=>{
   const resume=cp?.mode===m;
   const result=m==='qual'?'qualResult':m==='shootout'?'sqResult':m==='sprint'?'sprintResult':'';
   return `<div class="session ${next===i?'next':''} ${completed?'complete':''}"><div class="sessionid">${completed?icon('check',18):sym}</div>
   <div class="sessiontitle"><b>${title}</b><small>${resume?'저장됨 · '+cp.lap+'랩 · '+fmt(cp.time):sub}</small></div>
   ${completed?(result?button(result,'결과 보기',null,'sm subtle'):''):locked?'<small class="locked">대기 중</small>':`<div class="sessionbtn">${button('sim:'+m,'시뮬레이션',null,'sm subtle')}${button(resume?'resumeRun:'+m:'brief:'+m,resume?'이어 달리기':Racing.field(m)?'전략 설정':'직접 주행','arrow','sm '+(next===i?'primary':'secondary'))}</div>`}</div>`;
  }).join('')}</div></section>
  <aside class="sideStack"><div class="driverbox photo"><div class="driverTag"><small>${teams[g.team].en} &nbsp; / &nbsp; #${pad(g.number)}</small><h2>${esc(g.name)}</h2></div>
  <div class="stripStats">${stat('드라이버',done?'P'+b.rank:'—')}${stat('시즌 포인트',b.me.score)}${stat('OVR',C.ovr(g))}</div></div>
  <button class="visitBay" data-act="manageBay">${BayUI.canvas()}<span>팀 개러지 관리　↗</span></button>
  <section class="pane objectives">${section('이번 주말 목표',icon('flag',18))}
  <div class="mission"><strong>결승 P${teams[g.team].goal} 이내</strong><b>+40 RP</b></div>
  <div class="mission"><strong>${mate.name}보다 앞서 완주</strong><b>+35 RP</b></div>
  <div class="mission"><strong>${challenge[1]}</strong><b>+60 RP</b></div></section>
  <div class="buttonrow">${button('samples','연습 분석',null,'secondary')}${button('office','계약 · 관계',null,'secondary')}${v.lastRace?button('coach:0','랩 코치',null,'secondary'):''}</div>
  <button class="pane development" data-act="page:rnd"><span>${icon('wrench',19)} 차량 개발</span><b>${g.rp} RP ${icon('arrow',16)}</b></button>
  </aside></div>`;
 }
 function rnd(g){
  const a=Operations.ensure(g).teams[g.team],d=Engineering.profile(g.team,C.circuit(g),Engineering.setup(g.week.tune,g.week.setup));
  return `<div class="split splitR"><section class="pane">${section('차량 개발',badge(g.rp+' RP','bright'))}
   <div class="buttonrow">${button('tech','기술 본부 · 부품 / 예산','wrench','sm secondary')}${button('logbook','검차 기록',null,'sm secondary')}</div>
   <p class="dim">${a.queue.map(q=>upgrade[q.idx][0]+' · R'+(q.due+1)+' 도입').join(' / ')||'제작 기간은 부품과 생산 시설에 따라 달라져. 부품 등록과 재사용은 기술 본부에서 관리해.'}</p>
   ${upgrade.map(([l,sub],i)=>`<div class="uprow"><div><h3>${l}</h3><small>${sub}</small><div class="levels">${[0,1,2,3,4].map(k=>`<i class="${g.parts[i]>k?'on':''}"></i>`).join('')}<b>Lv. ${g.parts[i]}</b></div></div>${button('install:'+i,g.parts[i]>=5?'최고 단계':C.cost(g,i)+' RP','plus','sm secondary',g.champ||g.parts[i]>=5||g.rp<C.cost(g,i)||C.lock(g)||a.queue.some(x=>x.idx===i)||C.dueRound(g,i)>=g.calendar.length)}</div>`).join('')}
   <p class="dim">${C.lock(g)?'예선이 시작돼 이번 주말의 개발이 마감됐어.':'예선 전까지 개발할 수 있어. 팀 신뢰도가 높을수록 비용이 낮아져.'}</p>
   </section><div class="pane teamview"><div class="showroom"><div class="showname"><span class="en">SEASON ${pad(g.year)} &nbsp; / &nbsp; ${esc(g.code)}</span><h2>${teams[g.team].en}</h2></div><canvas id="showcar" aria-label="차량 미리보기"></canvas></div>
   <div class="stripStats">${stat('기본 성능',g.teamPower[g.team])}${stat('팀 신뢰',g.trust+'%')}${stat('누적 개발',g.parts.reduce((a,b)=>a+b,0)+' / 20')}</div>
   <div class="opViews">${[['정면','0,0'],['측면','1.571,0'],['후면','3.142,0'],['상단','1.571,1.56'],['하단','1.571,-1.56']].map(([n,v])=>`<button data-angle="${v}">${n}</button>`).join('')}</div>
   <p class="dim">${d.name} · ${d.update} · ${d.a[1]?'풀':'푸시'} / ${d.a[2]?'풀':'푸시'}로드 · 추정 휠베이스 ${d.wb.toFixed(2)} m</p>
   ${wing(g,false)}
   <div class="stripStats techStats">${stat('최저 중량',Grid.spec.dryMass+' kg')}${stat('플로어 가장자리','+'+Grid.spec.floorRaise+' mm')}${stat('디퓨저 목','+'+Grid.spec.throatRaise+' mm')}</div>
   <p class="dim">${['직선 속도가 올라가지만 코너에서 더 일찍 감속해야 해.','직선과 코너에서 고르게 성능을 내는 기본 세팅이야.','최고 속도가 줄어드는 대신 코너를 빠르게 돌아.'][g.week.setup+1]}</p>
   </div></div>`;
 }
 function driver(g){
  const m=C.teamMate(g);
  return `<div class="split"><section class="pane">${section('드라이버 훈련',badge('OVR '+C.ovr(g),'bright'))}
  ${C.skills.map((l,i)=>`<div class="training"><div>${subhead(l,Math.floor(g.stats[i]))}${meter(g.stats[i],'var(--team)')}</div>${button('train:'+i,'훈련','plus','sm secondary',g.training||C.lock(g)||g.champ||g.stats[i]>=99)}</div>`).join('')}
  <p class="dim">${g.training?'이번 주말 훈련을 마쳤어.':C.lock(g)?'다음 주말에 훈련할 수 있어.':'라운드마다 예선 전 한 번, 원하는 능력치를 1.2 올릴 수 있어.'}</p>
  ${section('팀메이트 대결',badge(m.name))}${subhead('결승 상대 전적',`${g.garageWins} 승 &nbsp; ${g.results.length-g.garageWins} 패`)}${meter(g.results.length?g.garageWins/g.results.length*100:50,'var(--team)')}
  ${subhead('팀 신뢰도',g.trust+' / 100')}${meter(g.trust)}
  ${subhead('드라이버 평판',g.rep+' / 100')}${meter(g.rep)}</section>
  <section class="pane"><div class="driverbox photo"><div class="driverTag"><small>${teams[g.team].en} / #${pad(g.number)}</small><h2>${esc(g.name)}</h2></div></div>
  <div class="stripStats">${stat('출전',g.starts)}${stat('우승',g.wins)}${stat('포디움',g.podiums)}${stat('폴',g.poles)}</div>
  <div class="stripStats">${stat('누적 점수',g.earned)}${stat('드라이버 챔피언',g.titles)}${stat('팀 챔피언',g.teamTitles)}</div>
  ${section('계약 전망')}${subhead('현재 계약',`${teams[g.team].name} · 시즌 ${g.diary?.contract?.until||g.year} 종료까지`)}
  <p class="dim">지금 평판으로 계약 가능한 팀은 ${teams.filter(t=>C.eligible(g,t.id)).map(t=>t.name).join(', ')}. 시즌 종료 후 계약을 선택할 수 있어.</p>
  ${g.history.map(h=>subhead('S'+pad(h.year)+' · '+teams[h.team].name,`P${h.rank} &nbsp; ${h.score} PTS`)).join('')}</section></div>`;
 }
 function calendar(g){
  return `<div class="calendar">${g.calendar.map((n,i)=>{
   const c=circuits[n],done=g.results[i],now=g.round===i;
   return `<button class="pane cal ${now?'today':''}" data-act="${done?'archive:'+i:now?'page:hub':'preview:'+n}"><div class="line"><small class="en">R${pad(i+1)}</small>${done?badge(done.out?'DNF':`P${done.rank} · ${done.pts} PT`,'good'):now?badge('진행 중','bright'):badge(c.code)}</div>${map(n)}<div class="line"><b>${c.city}</b><small>${(c.length/1000).toFixed(3)} km</small></div><div class="calmeta">${C.lapsFor(g,c)} LAPS &nbsp; / &nbsp; ${C.totalDistance(c,C.lapsFor(g,c))} km ${c.sprint&&!g.legacy?'<b>SPRINT</b>':''}</div></button>`;
  }).join('')}</div>`;
 }
 function hub(v){
  const g=v.g,b=C.board(g);
  return `<div class="shell" style="--team:${teams[g.team].color}">${top(v,`드라이버 커리어 &nbsp; <em>/</em> &nbsp; SEASON ${pad(g.year)}`)}
  <div class="wrap"><nav>${navItems.map(([id,l,ic])=>`<button data-act="page:${id}" class="${v.page===id?'active':''}">${icon(ic,17)}${l}</button>`).join('')}<div class="spacer"></div>${g.champ?button('final','시즌 결산','arrow','sm primary'):`<span class="muted">${icon('save',14)} 자동 저장</span>`}</nav>
  ${v.page==='rnd'?rnd(g):v.page==='calendar'?calendar(g):v.page==='standings'?standings(v):v.page==='driver'?driver(g):g.champ?standings(v):sessions(v,b)}
  </div></div>`;
 }
 function wing(g,quick){
  const setting=g.week.setup;
  return field('윙 프리셋',C.lock(g)&&!quick&&!g.week.pitStart?'<div class="lockedWing">'+['저항 최소','균형','다운포스'][setting+1]+' · 파르크 페르메 적용</div>':seg('week:setup',[[-1,'저항 최소'],[0,'균형'],[1,'다운포스']],setting),'2023 그라운드 이펙트')+
    button('tune',g.week.tune?'상세 세팅 · 전륜 '+g.week.tune.fw+'° / 후륜 '+g.week.tune.rw+'°':'차량 세팅','gear','secondary wide');
 }
 function briefing(v){
  const g=v.g,w=g.week,t=C.circuit(g),m=v.mode,r=Racing.field(m),sprint=m==='sprint',q=m==='qual'||m==='shootout',opt=C.options(g,m),laps=opt.laps;
  const tag=q?(m==='qual'?'Q':'SQ')+C.stage(g,m):sprint?'SPRINT':r?'RACE':'FREE PRACTICE';
  const sessionMinutes=q?(m==='qual'?[18,15,12]:[12,10,8])[Math.min(2,C.stage(g,m)-1)]:60;
  const rank=opt.grid.findIndex(d=>d.id==='me')+1;
  const pitLimit=Racing.stintLimit(t,m,laps);
  const mandatory=m==='race'&&laps>=5;
  const rule=mandatory?'건조 결승은 서로 다른 슬릭 2종을 사용해야 해. 인터미디엇이나 웨트를 사용하면 면제돼. 미준수 시 실격이야.':sprint?'스프린트는 타이어 교체 의무가 없어. 8위까지 점수를 받아.':'이 거리에서는 피트스톱이 선택 사항이야.';
  const pitPlan=`<select id="boxLap" aria-label="첫 피트스톱 랩"><option value="0" ${!w.autoPit?'selected':''}>직접 요청 · P</option>${Array.from({length:Math.min(laps-1,pitLimit)},(_,i)=>`<option value="${i+1}" ${w.autoPit&&w.boxLap===i+1?'selected':''}>${i+1}랩 종료 · ${tires[w.nextTire][1]}</option>`).join('')}</select>`;
  return `<div class="shell">${top(v,'레이스 주말')}<div class="wrap">
  ${entry(v.quick?'quick':'page:hub',`2023 &nbsp; / &nbsp; ${t.code} &nbsp; / &nbsp; ${tag}`,sprint?'스프린트 전략':r?'결승 전략':q?tag+' 브리핑':'연습 주행')}
  <div class="split"><div class="pane">${section('차량 세팅',teamLabel(g.team))}
  ${!v.quick?BayUI.canvas():''}
  ${wing(g,v.quick)}
  ${globalThis.PitWall?PitWall.brief(g,m,v.pref):''}
  ${r?field('포메이션 랩',seg('week:formation',['생략','전체 자동','정렬만','직접'],+w.formation||0),w.pitStart?'피트레인 출발':opt.grid.find(x=>x.id==='me').gridDrop?'결승 그리드 강등 적용':''):''}
  ${r&&w.tyres?'<p class="dim">보유 세트　'+w.tyres.remain.map((n,i)=>tires[i][0]+' '+n).join('　')+'　·　소진 시 사용한 세트를 재장착해.</p>':''}
  ${r?field('출발 타이어',tirePick('week:tire',w.tire),C.weather[opt.sky])+
   (laps>1?field('교체 타이어',tirePick('week:nextTire',w.nextTire))+(sprint?'<p class="dim">주행 중 P로 피트 요청 · T로 타이어 변경</p>':field('첫 피트스톱',pitPlan,w.autoPit?'이후 마모·날씨 자동 대응':'직접 관리')):'')+
   `<p class="dim">${rule}</p>
    ${Number.isFinite(pitLimit)?'<p class="raceAlert">카타르 특별 규정 · 세트당 최대 18랩. 자동 전략은 후속 정차도 예약해.</p>':''}
    ${w.tire===w.nextTire&&w.tire<3&&mandatory&&w.autoPit?'<p class="raceAlert">같은 슬릭을 장착하면 추가 정차가 필요해.</p>':''}`:
   `<div class="stripStats">${w.timed?stat('공용 시계',sessionMinutes+'분'):stat('세션 압축',sessionMinutes+'분 → 1 LAP')}${stat('지정 타이어',tyre(opt.tire)+' '+tires[opt.tire][1])}${stat('예보',C.weather[opt.sky])}</div>
   <p class="dim">${w.timed?'차고에서 남은 시간과 출차 여유를 확인해. 시간 내 시작한 마지막 랩까지 인정돼.':q?'각 세션에서 한 번의 플라잉 랩을 달려. 1차는 15명, 2차는 10명이 통과해. 이탈하면 랩 기록이 무효가 돼.':'팀메이트 기준 기록에 도전해. FP1 보상은 55~95 RP, 후속 세션 보상은 12~24 RP야.'}</p>
   <p class="dim">${q&&m==='qual'?'Q1을 마치면 이번 주말 윙과 차량 개발 설정이 고정돼.':m==='shootout'?'슛아웃은 스프린트 순위만 결정해. 결승 출발 위치는 그대로야.':'마른 노면의 지정 구간에서 DRS를 사용할 수 있어.'}</p>`}
  ${button('settings','드라이빙 · '+DriverInput.names[DriverInput.get(v.pref).preset],null,'secondary sm')}
  <div class="buttonrow">${button('launch',!r&&w.timed?'시간제 차고 열기':'직접 주행','wheel','primary')}${button('simulate',q?'남은 예선 시뮬레이션':'시뮬레이션','skip','secondary')}</div>
  </div><div class="pane trackcard">${section(`${t.country} · ${t.city}`,badge(r?`P${rank} 출발`:'플라잉 랩','bright'))}
  <div class="stripStats">${stat('세션',laps+' LAPS')}${stat('거리',(r?C.totalDistance(t,laps):(t.length/1000).toFixed(3))+' km')}${stat('피트 제한',t.pitLimit+' km/h')}</div>
   ${map(t.i)}<div class="mapKey">${t.turns}개 코너 &nbsp; ○ 섹터 &nbsp; <b>━ DRS ${t.drs.length}곳</b> ${r?' · '+(sprint?2:3)+'랩부터':''}</div>
  <p class="tip">${icon('info',18)}${t.tip}</p><div class="keygrid">${keys(true)}</div></div></div></div></div>`;
 }
 function keys(short=false){
  return [['W / ↑','가속'],['S / ↓','브레이크'],['A D / ← →','좌우 조향'],['Shift','ERS 추월'],['P','피트 요청 · 취소'],['T','다음 타이어'],['C','시점 전환'],['Esc','일시 정지'],['M / N','MFD 전환 · 접기'],['H','상세 텔레메트리'],['R','후방 보기'],['F','자동 주행 전환'],['V','주행선 표시'],['U','음향 켜기 · 끄기'],['J / K','윙 교체 · 각도'],['I','피트 진입 보조'],['G / 0–9','무전 · 7/8/9 응답'],['Q / E','DRS / 클러치'],['Z / O','HUD / 타이틀'],['Y / L','목표 / 피드백'],['[ / ]','레이더 / 배속'],['X','출발 전 클러치 해제']].slice(0,short?10:17).map(([k,l])=>`<div><kbd>${k}</kbd><span>${l}</span></div>`).join('');
 }
 function results(v){
  const g=v.g,sq=v.page==='sqResult',rep=v.archive??(v.page==='sprintResult'?g.week.sprint:g.report),t=circuits[rep?.track??C.circuit(g).i],q=sq||v.page==='qualResult',rows=q?(sq?g.week.shootout:g.week.qual):rep.grid,me=rows.find(c=>c.id==='me'),pos=rows.indexOf(me)+1;
  const title=q?(sq?'슛아웃 결과':'예선 결과'):me.dsq?'실격':me.out?'리타이어':rep.isSprint?'스프린트 결과':pos===1?'그랑프리 우승':pos<=3?'포디움 피니시':'결승 결과';
  const best=q?rows[0].time:Math.min(...rows.map(c=>c.dsq?Infinity:c.best||Infinity));
  const stamp=c=>c.time>=999?'무효':fmt(c.time);
  const result=c=>c.dsq?'DSQ':c.out?'DNF':q?(c.stage?(sq?'SQ':'Q')+c.stage+' · ':'')+stamp(c):c===rows[0]?fmt(c.time):c.completed<rows[0].completed?'+'+(rows[0].completed-c.completed)+' LAP':'+'+Math.max(0,c.time-rows[0].time).toFixed(3);
  return `<div class="shell">${top(v,`${t.country} 그랑프리`)}<div class="wrap finish">
  <div class="resultTop"><div class="flagStrip"></div><div class="finishPos">${me.dsq?'DSQ':me.out?'DNF':'P'+pos}</div><div><small class="en">${t.en} &nbsp; / &nbsp; ${sq?'SPRINT SHOOTOUT':q?'QUALIFYING':rep.isSprint?'SPRINT':'RACE'}</small><h1>${title}</h1></div><div class="spacer"></div>${button(v.archive?'page:calendar':q||rep.isSprint?'page:hub':v.quick?'quick':'advance',v.archive?'일정으로':q||rep.isSprint?'패독으로':v.quick?'그랑프리로':'계속하기','arrow','primary')}</div>
  ${!q&&v.lastRace&&!v.archive&&v.lastRace.t.i===t.i?Review.results(v.lastRace,v):''}
  <div class="split finishSplit"><div class="pane sheet"><div class="listrow head"><span>순위</span><i></i><span>드라이버</span><span class="squad">팀</span>${q?'':'<span class="col">점수</span>'}<span class="end">${q?'랩 타임':'격차'}</span></div>
  ${rows.map((c,i)=>gridRow(c,i,result(c),q?'':`<span class="col">${c.pts}${c.bonus?' <b class="fl">FL</b>':''}</span>`)).join('')}</div>
  <div class="sideStack"><div class="pane">${section('세션 요약',icon(q?'clock':'flag'))}
  ${q?`${(sq?g.week.sqRuns:g.week.qRuns).map((run,i)=>subhead((sq?'SQ':'Q')+(i+1),stamp(run.find(c=>c.id==='me')||{}))).join('')}${subhead('폴 포지션',fmt(best))}`:
  `${rep.stats9?subhead('최고속도',rep.stats9.kmh+' km/h')+subhead('추월 감지',rep.stats9.pass+'회')+subhead('남은 타이어',Math.round(rep.stats9.left*100)+'%')+subhead('남은 연료',rep.stats9.fuel.toFixed(2)+' kg')+subhead('차량 손상',Math.round(rep.damage)+'%'):''}${subhead('출발 위치','P'+me.start)}${subhead('완료한 랩',(me.completed??rep.splits.length)+'랩')}${me.dsq?subhead('실격 사유',me.dsq===2?'18랩 제한 초과':me.dsq===1?'슬릭 2종 미사용':esc(me.checks?.join(' · ')||'심의 결정')):''}${me.bonus?subhead('패스티스트 랩','+1 PT 포함'):''}${rep.sprint?subhead('스프린트','P'+rep.sprint.rank+' · +'+rep.sprint.pts+' PT'):''}${subhead('포인트','+'+me.pts)}${subhead('베스트 랩',fmt(me.best))}${subhead('전체 최고 기록',fmt(best))}${subhead('피트 스톱',me.stops+'회')}${subhead('시간 페널티',me.pen+'초')}`}
  </div>${!q&&!rep.isSprint&&!v.quick?`<div class="pane">${section('팀 평가',badge('+'+rep.rp+' RP','good'))}
  ${subhead('팀메이트',`P${rep.mate} · ${rep.beat?'승리':'패배'}`)}${subhead('팀 목표',rep.hit?'달성':'미달성')}${subhead('보너스 목표',rep.extra?'달성':'미달성')}${subhead('팀 신뢰',sign(rep.trust))}${subhead('평판',sign(rep.rep))}</div>`:''}
  ${!q&&rep.splits.length?`<div class="pane">${section('랩 기록')}<div class="lapLog">${rep.splits.map((lap,i)=>subhead('LAP '+pad(i+1),fmt(lap))).join('')}</div></div>`:''}</div></div></div></div>`;
 }
 function story(v){
  const g=v.g,a=C.conversations[g.story];
  return `<div class="titleScreen story"><div class="heroImage"></div>${top(v,'가상 커리어 · 패독 소식')}<div class="titleMain"><div class="eyebrow"><i></i>ROUND ${pad(g.round+1)} &nbsp; / &nbsp; ${C.circuit(g).city}</div>
  <h1>${a[0]}</h1><p>${a[1]}</p>${[0,1].map(i=>`<button class="reply" data-act="reply:${i}"><span>${a[2+i*2]}<small>${a[3+i*2]}</small></span>${icon('arrow')}</button>`).join('')}</div></div>`;
 }
 function final(v){
  const g=v.g,h=g.history.at(-1);
  return `<div class="titleScreen story"><div class="heroImage"></div>${top(v,'시즌 결산')}<div class="titleMain">
   <div class="eyebrow"><i></i> SEASON ${pad(g.year)} &nbsp; / &nbsp; COMPLETE</div>
   <h1>${h.unresolved&&h.rank<=2?'동점 · FIA 결정 대기':h.rank===1?'월드 챔피언':`드라이버 ${h.rank}위`}</h1>
   <div class="stripStats">${stat('시즌 포인트',h.score)}${stat('우승',h.wins)}${stat('포디움',h.podiums)}${stat('팀 순위','P'+h.teamRank)}</div>
   <p>드라이버 챔피언 &nbsp; ${esc(h.champion)}<br>컨스트럭터 챔피언 &nbsp; ${h.teamWinner}</p>
   <div class="actions">${button('transfer','다음 시즌 계약')}${button('page:standings','최종 순위','chart','glass')}${button('home','메인 메뉴','home','glass')}</div>
  </div></div>`;
 }
 return {hub,briefing,results,story,final,keys,gridRow};
})();



