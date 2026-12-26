"use strict";
globalThis.Director=(()=>{
 const {clamp,teams,circuits}=Grid;
 function home(v){
  const {button,top,esc,pad,icon}=UI;
  const g=v.slots[v.slot],team=g?.team??v.pref.displayTeam??2,t=teams[team],next=g&&!g.champ?Career.circuit(g):null;
  const row=(a,l,k)=>`<button data-act="${a}"><span>${l}</span>${icon(k)}</button>`;
  return `<div class="titleScreen showroomHome season9" style="--team:${t.color}">${BayUI.canvas('homeBay')}${top(v)}
   <div class="titleMain"><div class="kicker9">2023　/　FORMULA RACING</div>
   <h1 class="seasonTitle">APEX<br> SHIFT<span>.</span></h1>
   <div class="actions">${row(g?'continue':'new',g?'커리어 이어하기':'새 커리어 시작','arrow')}
   ${g?`<div class="slotInfo"><strong>${esc(g.name)}　·　${t.name}　 P${Career.board(g).rank}</strong><br>시즌 ${g.year}　·　${next?'R'+pad(g.round+1)+' '+next.city+'　'+(g.checkpoint?'L'+g.checkpoint.lap+' 재개':g.phase==='report'?'결과':g.week.qual?'결승 준비':'레이스 주말'):'시즌 결산'}</div>`:''}
   ${row('quick','그랑프리','flag')}${row('time','타임 트라이얼','clock')}${row('missions','레이스 시나리오','trophy')}
   ${row('lab','차량 분석실','car')}${row('replays','리플레이','camera')}${row('settings','환경 설정','gear')}
   </div></div><div class="homeID"><strong>${t.en.toUpperCase()}　${Engineering.teams[team][0]}</strong><span>${g?esc(g.code)+'　/　#'+g.number:'2023　/　'+t.name}</span></div>
   <footer><button data-act="slots" class="slot">${icon('save',17)}<span>저장 슬롯 <b>${pad(v.slot+1)}</b></span>${icon('down',16)}</button>
   <button class="go9" data-act="instant">${icon('play',16)}바로 주행　·　${circuits[v.lastTrack??21].city}</button><div class="spacer"></div>
   <span class="deskHint"><kbd>↑</kbd><kbd>↓</kbd> 이동 <kbd>Enter</kbd> 선택</span><span class="version">V 10.0</span></footer></div>`
 }
 function key(d){
  const cfg=Engineering.setup(d.tune,Engineering.circuitPack(circuits[d.track]));
  return [d.track,d.team,d.sky||'dry',d.rubber??0,...Object.values(cfg).map(x=>Math.round(x*100)),d.tune?.fuelOffset||0].join('-')
 }
 function gridPanel(d){
  const {seg,field}=UI;
  return `<details class="driverGroup"><summary>참가 대수 · 그리드 · 랩 수</summary>
  ${field('참가 대수',seg('draft:field',[[2,'2'],[6,'6'],[10,'10'],[16,'16'],[20,'20']],d.field||20))}
  <div class="h9grid"><label>출발 위치<select id="position9"><option value="0">예선 결과</option>${Array.from({length:d.field||20},(_,i)=>`<option value="${i+1}" ${i+1===d.position?'selected':''}>P${i+1}</option>`).join('')}</select></label>
  <label>직접 지정 (1~78랩)<input type="number" id="laps9" min="1" max="78" value="${d.percent?'':d.laps||1}" placeholder="거리 비율 적용"></label></div></details>`
 }
 function trialPanel(v){
  const d=v.draft,rec=v.trials?.[key(d)],old=v.records?.[d.track],{seg,field,button}=UI;
  return `${field('노면',seg('draft:sky',[['dry','건조'],['wet','우천']],d.sky||'dry'))}
   ${field('타이어',seg('draft:rubber',Grid.tires.map(t=>t[0]),d.rubber??0))}
   <div class="sector9"><select id="corner9" aria-label="코너 연습 구간">${Sport.bends(d.track).map((z,i)=>`<option value="${z.d}" ${d.apex===z.d?'selected':''}>${z.d} m · ${z.kind} 코너</option>`).join('')}</select>${button('train9','구간 연습','play','secondary sm')}</div>
   <details class="driverGroup"><summary>개인 고스트 · 섹터 기록</summary>
   ${rec?`<div class="line">조건별 최고 <b>${Racing.fmt(rec.lap)}</b></div>
   <div class="stripStats">${rec.sectors.map((x,i)=>UI.stat('S'+(i+1),Racing.fmt(x))).join('')}</div>
   <p>이상적인 랩　${Racing.fmt(rec.sectors.reduce((a,b)=>a+b,0))}</p>`:'<p>동일한 팀·서킷·노면·타이어·세팅으로 기록한 랩이 없어.</p>'}
   ${old?'<p class="dim">이전 버전 · 코스 최고 '+Racing.fmt(old)+'</p>':''}
   <div class="buttonrow">${button('shareGhost','고스트 저장','save','secondary',!rec?.trace)}${button('loadGhost','비교용 불러오기','plus','secondary')}</div>
   ${v.friend?.id===key(d)?'<p>비교 고스트　'+Racing.fmt(v.friend.lap)+'</p>':''}</details>`
 }
 function record(v,s,store){
  const id=key(v.draft),old=v.trials[id],c=s.me,lap=c.last+c.penalty;
  if(s.usedAuto||c.out||c.warnings||c.badLap||!(lap>0)||c.sectorTimes.length!==3)return false;
  const win=!old||lap<old.lap;
  const sectors=c.sectorTimes.map((n,i)=>Math.min(n,old?.sectors[i]||Infinity));
  const trace=s.trace||[];
  const fresh=win?{id,team:c.team,lap,trace,sectors}:{...old,sectors};
  const next={...v.trials,[id]:fresh};
  // Keep light timing data for every combination. Bound large trace data to 24 personal bests.
  const keep=(v.traceIndex||[]).filter(a=>a!==id);keep.push(id);
  while(keep.length>24){const k=keep.shift();if(next[k])delete next[k].trace}
  v.trials=next;v.traceIndex=keep;v.ttSaved=store('laps',{next,keep});
  return win
 }
 function ghostData(txt,d){
  const data=JSON.parse(txt);
  if(data.id!==key(d)||data.team!==d.team||!Number.isFinite(data.lap)||data.lap<10||data.lap>300||!Array.isArray(data.trace)||data.trace.length>3000||Math.abs(data.trace.length-data.lap*10)>5||!data.trace.every(r=>Array.isArray(r)&&r.length===2&&r.every(Number.isFinite)&&Math.abs(r[1])<20000&&r[0]>-5000&&r[0]<90000))throw Error();
  return {id:data.id,team:data.team,trace:data.trace,lap:data.lap}
 }
 const extra=[['density9','렌더링 해상도',['프리셋','70%','85%','100%','125%']],['shadow9','그림자 해상도',['프리셋','끄기','1024','2048','4096']],['reflection9','반사',['프리셋','끄기','표준','높음']],['trees9','나무 밀도',['프리셋','35%','65%','100%']],['particles9','입자 수',['프리셋','끄기','절반','전체']],['distance9','가시거리',['프리셋','330 m','520 m','740 m','1,025 m']],['aa9','안티앨리어싱',['프리셋','끄기','MSAA 요청']],['limit9','최대 프레임',['디스플레이 동기화','30 FPS','60 FPS','90 FPS','120 FPS']],['detail9','주변 차량',['프리셋','경량','정밀']],['hud9','HUD 구성',['표준','간결하게','계측 중심','콕핏 전용']],['size9','HUD 크기',['100%','80%','90%','110%']],['opacity9','HUD 불투명도',['100%','90%','75%']],['a11y9','가독성',['기본','고대비','큰 글자','큰 글자 + 고대비']]];
 function display(pref){
  return '<details class="driverGroup"><summary>그래픽 세부 설정 · HUD · 접근성</summary><div class="h9grid">'+extra.map(([key,name,labels])=>'<label>'+name+'<select data-display="'+key+'">'+BayUI.options(labels,pref[key]||0)+'</select></label>').join('')+'</div><p class="dim">세부 설정은 다음 주행에 적용돼. 프리셋을 고르면 해당 항목은 그래픽 등급을 따라가.</p>'+UI.button('displayReset','세부 설정 초기화',null,'secondary sm')+'</details>';
 }
 function layout(pref){
  document.body.classList.toggle('contrast9',!!(pref.a11y9&1));
  document.body.classList.toggle('large9',!!(pref.a11y9&2));
 }
 // Keep only the newest replay in IndexedDB. Persist actual frame snapshots, never a live race.
 function vault(data){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('apex-shift-cinema',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('clips');
   req.onerror=()=>reject(req.error);
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('clips',data?'readwrite':'readonly'),obj=tx.objectStore('clips');
    const op=data?obj.put(data,'last'):obj.get('last');
    tx.oncomplete=()=>{db.close();resolve(op.result)};
    tx.onabort=()=>{db.close();reject(tx.error)}
   }
  })
 }
 function reel(s){
  return {opts:{...s.opts,ghost:null,record:false},night:s.night,wet:s.wet,book:{clips:s.book.clips.slice(-6)}}
 }
 function saveFrame(canvas,name){
  canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='APEX-'+name+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)},'image/png')
 }
 function photo(s,view,source,reset){
  if(document.getElementById('photodesk')||view.kind!=='3D')return;
  const root=document.createElement('div');root.id='photodesk';
  const params=[['angle','회전',-180,180,-48],['height','높이 (cm)',14,1200,109],['radius','거리 (cm)',95,3500,840],['target','초점 높이 (cm)',0,240,53],['lens','렌즈 (mm)',16,140,45],['tilt','기울기',-45,45,0],['ev','노출 (%)',40,180,100],['contrast','대비 (%)',45,170,100],['saturation','채도 (%)',0,180,100]];
  root.innerHTML=`<div class="stage9"><canvas width="1600" height="900"></canvas></div><section><h2>포토 모드</h2><p class="dim">드래그로 회전 · 휠로 거리 조절</p>${params.map(([id,n,a,b,x])=>`<label for="ph${id}">${n}<output>${x}</output></label><input id="ph${id}" type="range" min="${a}" max="${b}" value="${x}">`).join('')}<button class="btn wide primary" id="shot9">4K PNG 저장</button><button class="btn wide secondary" id="close9">돌아가기</button></section>`;
  document.body.append(root);
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),controls=Object.fromEntries(params.map(([k])=>[k,root.querySelector('#ph'+k)]));
  function draw(w=1600){
   const p=s.photo9={width:w,heightPx:w*9/16};
   for(const [k,el] of Object.entries(controls)){el.previousElementSibling.querySelector('output').textContent=el.value;p[k]=+el.value}
   canvas.width=w;canvas.height=p.heightPx;view.render(0,false);
   ctx.filter=`brightness(${p.ev}%) contrast(${p.contrast}%) saturate(${p.saturation}%)`;
   ctx.drawImage(source,0,0,w,p.heightPx)
  }
  let raf=0;
  const request=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>draw())};
  const close=()=>{cancelAnimationFrame(raf);document.removeEventListener('keydown',keyDown,true);root.remove();delete s.photo9;reset()};
  const keyDown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}};
  document.addEventListener('keydown',keyDown,true);
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){controls.angle.value=+controls.angle.value-e.movementX;controls.height.value=+controls.height.value+e.movementY;request()}};
  canvas.onwheel=e=>{e.preventDefault();controls.radius.value=+controls.radius.value+e.deltaY*.5;request()};
  root.oninput=request;root.querySelector('#close9').onclick=close;root.querySelector('#shot9').onclick=()=>{draw(3840);saveFrame(canvas,s.t.code);request()};
  draw();return close
 }
 return {home,key,gridPanel,trialPanel,record,ghostData,extra,display,layout,vault,reel,saveFrame,photo}
})();
