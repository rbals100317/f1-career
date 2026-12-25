// APEX SHIFT  •  ui.js
"use strict";
globalThis.UI=(()=>{
 const {teams,circuits,clamp,tires,upgrade}=Grid, C=Career;
 const icons={
  arrow:'M4 12H20 M14 6L20 12L14 18',left:'M20 12H4 M10 6L4 12L10 18',
  down:'M6 9L12 15L18 9',plus:'M12 4V20M4 12H20',check:'M4 12L9 17L20 6',close:'M5 5L19 19M19 5L5 19',
  flag:'M5 22V3M5 4C10 0 14 8 21 4V15C14 19 10 11 5 15',
  trophy:'M6 3H18V8C18 18 6 18 6 8ZM6 5H2C2 10 3 12 7 12M18 5H22C22 10 21 12 17 12M12 16V21M7 21H17',
  gear:'M8 4L9 2H15L16 5L20 6L22 10L20 12L22 15L20 19L16 19L15 22H9L8 19H4L2 15L4 12L2 10L4 6L8 5ZM8.5 12A3.5 3.5 0 1 0 15.5 12A3.5 3.5 0 1 0 8.5 12',
  sound:'M2 9H6L12 4V20L6 15H2ZM16 8Q20 12 16 16M19 4Q26 12 19 20',
  mute:'M2 9H6L12 4V20L6 15H2ZM16 9L22 15M22 9L16 15',
  expand:'M9 3H3V9M21 9V3H15M3 15V21H9M15 21H21V15',
  clock:'M10 2H14M12 5V2M12 9V14L15 15M4 13A8 8 0 1 0 20 13A8 8 0 1 0 4 13',
  wheel:'M2 12A10 10 0 1 0 22 12A10 10 0 1 0 2 12M2 11Q12 7 22 11M3 14Q10 14 10 22M21 14Q14 14 14 22M11 12H13',
  save:'M4 3H16L21 8V21H4ZM8 3V9H16V3M8 21V14H17V21',
  person:'M8 7A4 4 0 1 1 16 7A4 4 0 1 1 8 7M4 21V19C4 12 20 12 20 19V21Z',
  bolt:'M14 2L4 14H11L10 22L20 9H13Z',pause:'M7 4V20M17 4V20',
  info:'M2 12A10 10 0 1 0 22 12A10 10 0 1 0 2 12M12 11V17M12 7V7.2',
  play:'M6 3L21 12L6 21Z',skip:'M3 5L12 12L3 19ZM13 5L22 12L13 19Z',
  rain:'M5 15A4 4 0 1 1 5 7A7 7 0 0 1 18 8A4 4 0 1 1 19 16M10 14L8 19M15 14L12 21',
  sun:'M7 12A5 5 0 1 0 17 12A5 5 0 1 0 7 12M12 1V3M12 21V23M1 12H3M21 12H23M4 4L6 6M20 4L18 6M4 20L6 18M18 18L20 20',
  wrench:'M15 4A5 5 0 0 0 9 10L3 16A3 3 0 1 0 7 20L14 13A6 6 0 0 0 21 6L17 9L14 7Z',
  calendar:'M3 5H21V21H3ZM7 2V8M17 2V8M3 11H21M8 16H10M14 16H16',
  home:'M2 11L12 2L22 11M5 9V21H10V14H14V21H19V9',
  chart:'M5 20V11H9V20M10 20V4H14V20M15 20V8H19V20M2 20H22',
  car:'M4 11L6 5H18L20 11M3 17V21H6V17M18 17V21H21V17M2 11H22V17H2ZM6 14H8M16 14H18',
  camera:'M3 7H7L9 4H15L17 7H21V20H3ZM8 13A4 4 0 1 0 16 13A4 4 0 1 0 8 13'
 };
 const icon=(name,size=20)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="${name==='pause'?4:1.9}"><path d="${icons[name]||icons.arrow}"/></svg>`;
 const esc=s=>String(s??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
 const pad=i=>('0'+i).slice(-2),sign=n=>n>=0?'+'+n:'−'+Math.abs(n);
 const button=(a,l,ic='arrow',cn='primary',disabled=false)=>`<button type="button" class="btn ${cn}" data-act="${a}" ${disabled?'disabled':''}><span>${l}</span>${ic?icon(ic):''}</button>`;
 const ib=(a,l,ic,cn='')=>`<button type="button" class="ib ${cn}" data-act="${a}" aria-label="${l}" title="${l}">${icon(ic)}</button>`;
 const logo=`<button class="logo" data-act="home" aria-label="APEX SHIFT 메인 메뉴"><svg width="49" height="29" viewBox="0 0 70 40"><path fill="#ff3828" d="M0 39 32 1H48L16 39Z"/><path fill="#fff" d="M23 39 50 6 67 39H51L46 26 35 39Z"/></svg><span>APEX<span>SHIFT</span></span></button>`;
 const section=(l,right='')=>`<div class="section"><h3>${l}</h3>${right}</div>`;
 const meter=(n,col='var(--brand)')=>`<div class="meter"><i style="width:${clamp(n,0,100)}%;background:${col}"></i></div>`;
 const stat=(title,value)=>`<div class="stat"><small>${title}</small><b>${value}</b></div>`;
 const teamLabel=i=>`<span class="teamname" style="--team:${teams[i].color}">${teams[i].name}</span>`;
 const controls=v=>`<div class="tools">${ib('help','조작법','info')}${ib('audio',v.pref.sound?'소리 끄기':'소리 켜기',v.pref.sound?'sound':'mute')}${ib('settings','설정','gear')}${ib('full','전체 화면','expand')}</div>`;
 const top=(v,label='')=>`<header>${logo}${label?`<i class="divider"></i><span class="crumb">${label}</span>`:''}<div class="spacer"></div>${controls(v)}</header>`;
 const seg=(key,options,value,cls='')=>`<div class="seg ${cls}">${options.map((n,i)=>{let [id,label]=Array.isArray(n)?n:[i,n];return `<button class="${value===id?'selected':''}" data-act="${key}:${id}" aria-pressed="${value===id}">${label}</button>`}).join('')}</div>`;
 const field=(title,body,sub='')=>`<div class="field"><div class="label">${title}${sub?`<span>${sub}</span>`:''}</div>${body}</div>`;
 const tyre=i=>`<span class="tyre" style="--tyre:${tires[i][2]}">${tires[i][0]}</span>`;
 const tirePick=(key,v)=>seg(key,tires.map((t,i)=>`${tyre(i)}<span>${t[1]}</span>`),v,'tiregrid');
 const numbers=['루키','스포츠','프로','엘리트'];
 function map(i,cn=''){
  let {path}=Grid.course(i);
  const xs=path.map(p=>p.x),zs=path.map(p=>p.z),mx=Math.min(...xs),mz=Math.min(...zs),w=Math.max(...xs)-mx,h=Math.max(...zs)-mz;
  const scale=Math.min(280/w,156/h);
  const pt=p=>[(160+(p.x-mx-w/2)*scale).toFixed(1),(90+(p.z-mz-h/2)*scale).toFixed(1)];
  const d=path.filter((_,n)=>!(n%3)).map(p=>pt(p).join(',')).join(' ');
  const [x,y]=pt(path[0]);
  const t=circuits[i];
  const zones=t.drs.map(([,from,to])=>{
   let dots=[],size=Grid.wrap(to-from,t.length);
   for(let v=0;v<=size;v+=9)dots.push(pt(Grid.course(i).at(from+v)).join(','));
   return '<polyline points="'+dots.join(' ')+'" fill="none" stroke="#48e4bc" stroke-width="5.5" stroke-linecap="round"/>';
  }).join('');
  const splits=t.sectors.slice(0,2).map(m=>{
   const [a,b]=pt(Grid.course(i).at(m));
   return '<circle cx="'+a+'" cy="'+b+'" r="3.6" fill="#12151f" stroke="#fff" stroke-width="2"/>';
  }).join('');
  return `<svg class="trackmap ${cn}" viewBox="0 0 320 180" role="img" aria-label="${circuits[i].city} 서킷 레이아웃"><polygon points="${d}" fill="none" stroke="#090a0f" stroke-linejoin="round" stroke-width="12" opacity=".38"/><polygon fill="none" points="${d}" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>${zones}${splits}<circle cx="${x}" cy="${y}" r="5.5" fill="#fa382b" stroke="#fff" stroke-width="2"/></svg>`;
 }
 const entry=(back,kicker,title,extra='')=>`<div class="entry">${ib(back,'이전으로','left')}<div><small class="en">${kicker}</small><h1>${title}</h1></div><div class="spacer"></div>${extra}</div>`;
 function menu(v){
  const g=v.slots[v.slot];
  return `<div class="titleScreen"><div class="heroImage"></div>${top(v)}
  <div class="titleMain"><div class="eyebrow"><i></i> FORMULA 1 <b></b> 2023 &nbsp; / &nbsp; DRIVER SERIES</div>
  <h1 class="bigTitle">DRIVER<br>CAREER<span>.</span></h1>
  <div class="actions">${button(g?'continue':'new',g?'커리어 이어하기':'새 커리어 시작','arrow','primary heroBtn')}
  ${g?`<div class="savetag">${esc(g.name)} <i></i> ${teams[g.team].en} <i></i> S${pad(g.year)} &nbsp; ${g.champ?'시즌 종료':'R'+pad(g.round+1)+' '+C.circuit(g).city}</div>`:''}
  ${button('quick','그랑프리','flag','glass')}${button('time','타임 트라이얼','clock','glass')}</div></div>
  <footer><button data-act="slots" class="slot">${icon('save',17)}<span>저장 슬롯 <b>${pad(v.slot+1)}</b></span>${icon('down',16)}</button><button class="labOpen" data-act="lab">차량 분석실　↗</button><span class="deskHint"><kbd>↑</kbd><kbd>↓</kbd> 이동 <kbd>Enter</kbd> 선택</span><div class="spacer"></div><span class="version">APEX SHIFT &nbsp; / &nbsp; 6.0</span></footer></div>`;
 }
 function profile(v){
  const d=v.draft;
  return `<div class="shell">${top(v,'새 커리어')}<div class="wrap">${entry('home','01 &nbsp; / &nbsp; 02 &emsp; DRIVER PROFILE','드라이버 등록')}
  <div class="split create"><section class="pane">
  <div class="profileForm"><label>드라이버 이름<input id="name" type="text" value="${esc(d.name)}" maxlength="16" autocomplete="off" placeholder="이름 입력"></label>
  <label>약칭<input id="code" value="${esc(d.code)}" maxlength="3" autocomplete="off" style="text-transform:uppercase"></label><label>번호<input id="number" type="number" value="${d.number}" min="1" max="99"></label></div>
  ${field('드라이빙 스타일',seg('draft:trait',C.traits.map(t=>t[0]),d.trait)+`<p class="dim">${C.traits[d.trait][1]}</p>`)}
  ${field('헬멧 · 포인트 컬러',seg('draft:paint',['선버스트','아이싱','플레어'].map((t,i)=>`<i class="swatch" style="background:${['#ffbf29','#25d2d7','#f22637'][i]}"></i>${t}`),d.paint))}
  <div class="row2">${field('2023 시즌 길이',seg('draft:rounds',[[6,'6R'],[12,'12R'],[22,'전체 22R']],d.rounds))}${field('결승 길이',seg('draft:percent',[[25,'25%'],[50,'50%'],[100,'100%']],d.percent))}</div>
  ${field('AI 난이도',seg('draft:ai',numbers,d.ai),d.percent===100?'실제 거리 · 매 랩 자동 저장':'단축 거리 · 마모 비율 조정')}
  <p class="dim seasonNote">${d.rounds===22?'바레인부터 아부다비까지 · 스프린트 6회':'선택한 주요 그랑프리로 시즌 구성'} &nbsp; / &nbsp; ${d.percent===100?'44~78랩 · 약 80~120분':'결승과 스프린트 거리 모두 단축'}</p>
  ${button('choose','팀 선택으로','arrow','primary wide')}
  </section>
  <aside class="photo profileArt"><div class="driverArt"><span class="number" id="numberView">${pad(d.number)}</span><span class="en">ROOKIE &nbsp;/&nbsp; ${C.traits[d.trait][0]}</span><h2 id="nameView">${esc(d.name)}</h2>
  <div class="stripStats">${C.skills.map((x,i)=>stat(x,C.traits[d.trait][2][i])).join('')}</div></div></aside></div></div></div>`;
 }
 function teamSelect(v){
  let d=v.draft,t=teams[d.team],renew=v.page==='transfer',g=v.g,can=!renew||C.eligible(g,t.id);
  return `<div class="shell" style="--team:${t.color}">${top(v,renew?'계약 협상':'새 커리어')}<div class="wrap">
  ${entry(renew?'final':'profile',renew?'SEASON '+pad(g.year+1)+' &nbsp; / &nbsp; CONTRACTS':'02 &nbsp; / &nbsp; 02 &emsp; TEAM SELECTION',renew?'다음 시즌 계약':'첫 소속팀 선택',renew?`<b>평판 &nbsp;${g.rep}</b>`:'')}
  <div class="split choose"><section class="teamlist">${teams.map((a,i)=>`<button class="teamitem ${i===t.id?'on':''}" data-act="draft:team:${i}" style="--team:${a.color}"><i></i><span>${a.en}<small>${renew&&g.team===i?'현 소속팀':renew&&!C.eligible(g,i)?esc(g.diary?.terms?.find(x=>x.team===i)?.reason||'제안 없음'):a.name}</small></span><b>${renew?g.teamPower[i]:a.power}</b></button>`).join('')}</section>
  <div class="pane teamview">
  <div class="showroom"><div class="showname"><span class="en">RACING TEAM</span><h2>${t.en}</h2></div><canvas id="showcar" aria-label="${t.name} 경주차 미리보기"></canvas></div>
  <div class="stripStats">${stat('차량 성능',renew?g.teamPower[t.id]:t.power)}${stat('결승 목표','P'+t.goal+' 이내')}${stat('계약 기간',(renew?(g.diary?.terms?.find(x=>x.team===d.team)?.years||1):1)+'시즌')}</div>
  ${field('팀메이트',seg('draft:mate',t.drivers.map(a=>`${a.name} <small>${a.skill}</small>`),d.mate),'선택한 선수와 한 팀으로 출전')}
  ${renew?`<p class="dim">${g.team===d.team?'재계약 · 140 RP 지급 · 부품 단계별 1단계 감소':'이적 · 60 RP 지급 · 부품 단계별 2단계 감소'}</p>`:''}
  ${button(renew?'sign':'start',can?`${t.name} 계약 체결`:(g?.diary?.terms?.find(a=>a.team===t.id)?.reason||'계약 조건 미충족'),'arrow','primary wide',!can)}
  </div></div></div></div>`;
 }
 function quick(v){
  let d=v.draft,t=circuits[d.track],trial=v.page==='time',best=v.records[d.track];
  const laps=d.percent?Math.ceil(t.laps*d.percent/100):1;
  return `<div class="shell">${top(v,'싱글 플레이')}<div class="wrap">${entry('home',trial?'TIME TRIAL':'GRAND PRIX',trial?'타임 트라이얼':'그랑프리')}
  <div class="split quickGrid"><section class="pane">
   ${field('2023 시즌 · 서킷',`<div class="tracklist">${circuits.map(c=>`<button class="${d.track===c.i?'on':''}" data-act="draft:track:${c.i}"><small>${c.code}</small>${c.city}</button>`).join('')}</div>`)}
   ${field('팀',`<select aria-label="팀" id="team">${teams.map(x=>`<option value="${x.id}" ${d.team===x.id?'selected':''}>${x.en} · ${x.name}</option>`).join('')}</select>`)}
   ${trial?'':`${field('레이스 거리',seg('draft:percent',[[0,'1랩'],[25,'25%'],[50,'50%'],[100,'100%']],d.percent),laps+'랩 · '+C.totalDistance(t,laps)+' km')}${field('날씨',seg('draft:sky',Object.entries(C.weather),d.sky))}${field('AI 난이도',seg('draft:ai',numbers,d.ai))}`}
   ${trial?button('tune',d.tune?'차량 세팅 · 사용자 지정':'상세 차량 세팅','gear','secondary wide'):''}
   ${button('goQuick',trial?'플라잉 랩 시작':'그리드로 이동','arrow','primary wide')}</section>
   <div class="pane trackcard">${section(t.country+' 그랑프리',`<span class="en">${t.code}</span>`)}${map(t.i)}<h2>${t.city}</h2><span class="en">${t.en}</span>
   <div class="stripStats">${stat('1랩',(t.length/1000).toFixed(3)+' km')}${stat('코너',t.turns+'개')}${stat('DRS 구간',t.drs.length+'곳')}</div><div class="stripStats">${stat('결승 기준',t.laps+' LAPS')}${stat('공식 거리',(t.distance/1000).toFixed(3)+' km')}${trial?stat('개인 최고',Racing.fmt(best)):stat('피트 제한',t.pitLimit+' km/h')}</div><div class="mapKey">● 계측선 &nbsp; ○ 섹터 &nbsp; <b>━ DRS</b></div><p class="dim">${t.tip}</p></div></div></div></div>`;
 }
 return {icon,esc,pad,sign,button,ib,logo,section,meter,stat,controls,top,field,seg,tyre,tirePick,numbers,map,entry,menu,profile,teamSelect,quick,teamLabel};
})();



