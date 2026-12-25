// APEX SHIFT  •  app.js
"use strict";
(()=>{
 const {teams,circuits,clamp}=Grid,C=Career,U=UI,P=Paddock;
 const {esc,button,icon,ib,pad,field,seg,stat,section}=UI;
 const $=id=>document.getElementById(id),host=$('app'),overlay=$('overlay'),base='apex-shift-v1-';
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(base+k))??d}catch{return d}};
 let toastTimer,garage,redraw=null;
 function notify(t){$('toast').textContent=t;$('toast').classList.add('open');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('open'),2600)}
 function store(k,d){try{localStorage.setItem(base+k,JSON.stringify(d));return true}catch{notify('브라우저 저장 공간을 확인해 줘. 현재 탭에서만 플레이할 수 있어.');return false}}
 const draft=()=>({name:'Rookie',code:'YOU',number:27,team:4,mate:0,trait:1,paint:0,ai:2,laps:3,rounds:12,track:11,sky:'dry'});
 const v={page:'menu',pref:{sound:true,assist:2,cam:0,quality:1,guide:true,...read('settings',{})},g:null,slot:read('slot',0),slots:[0,1,2].map(i=>read('save'+i,null)),
  records:read('records',{}),quick:false,teamBoard:0,archive:null,draft:draft(),modal:null,mode:null};
 if(!v.pref.sound)AudioFX.enable(false);
 const savePrefs=()=>store('settings',v.pref);
 function save(){if(!v.quick&&v.g){v.slots[v.slot]=v.g;store('save'+v.slot,v.g)}}
 function clearGarage(){
  if(garage){garage.destroy();garage=null}
  if(redraw){window.removeEventListener('resize',redraw);redraw=null}
 }
 function showroom(){
  const cv=$('showcar');if(!cv)return;
  const t=v.page==='rnd'?v.g:v.draft;
  try{
   garage=RaceView.init(cv,{garage:true,t:{scene:'park'},opts:{paint:t.paint},cars:[]},1);
   if(!garage){cv.outerHTML='<div class="carFallback"></div>';return}
   let a=.994;
   redraw=()=>garage?.studio(t.team,t.paint,a);
   cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);cv.dataset.x=e.clientX};
   cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId)){a+=(e.clientX-Number(cv.dataset.x))*.013;cv.dataset.x=e.clientX;redraw()}};
   cv.setAttribute('title','드래그해서 차량 회전');redraw();window.addEventListener('resize',redraw);
  }catch(e){console.warn(e);cv.outerHTML='<div class="carFallback"></div>'}
 }
 function hide(){v.modal=null;overlay.hidden=true;overlay.innerHTML=''}
 function screen(page,keep=false){
  const scroll=window.scrollY;
  hide();clearGarage();v.page=page;
  if(page!=='archive')v.archive=null;
  const render={menu:U.menu,profile:U.profile,choose:U.teamSelect,transfer:U.teamSelect,quick:U.quick,time:U.quick,
   brief:P.briefing,qualResult:P.results,report:P.results,archive:P.results,story:P.story,final:P.final};
  host.innerHTML=(render[page]??P.hub)(v);showroom();
  document.body.classList.remove('playing');window.scrollTo(0,keep?scroll:0);
 }
 function change(){screen(v.page,true)}
 function goHome(){v.quick=false;v.g=null;screen('menu')}
 function modal(kind,body,title){
  v.modal=kind;overlay.hidden=false;
  overlay.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-label="${title}"><div class="dialogHead"><h2>${title}</h2>${ib('hide','닫기','close')}</div>${body}</div>`;
  overlay.querySelector('button').focus({preventScroll:true});
 }
 function slots(){
  modal('slots',v.slots.map((g,i)=>`<div class="saveChoice ${v.slot===i?'current':''}"><button data-act="slot:${i}"><small class="en">SLOT ${pad(i+1)}</small><strong>${g?esc(g.name)+' · '+teams[g.team].name:'빈 슬롯'}</strong><span>${g?`시즌 ${g.year} · ${g.champ?'시즌 종료':'라운드 '+(g.round+1)+' / '+g.calendar.length} · ${g.wins}승`:'새 드라이버 등록'}</span></button>${g?ib('reset:'+i,'이 슬롯에서 새로 시작','plus'):icon('arrow')}</div>`).join('')+`<p class="dim">이 브라우저에 자동 저장돼. 다른 기기에서 플레이하려면 세이브 파일을 옮겨 줘.</p><div class="buttonrow">${button('export','내보내기','save','secondary',!v.slots[v.slot])}${button('import','빈 슬롯으로 불러오기',null,'secondary',v.slots.every(Boolean))}</div>`,'커리어 슬롯');
 }
 function settings(){
  modal('settings',`${field('주행 보조',seg('pref:assist',['수동','약하게','강하게'],v.pref.assist))}<p class="dim">강한 보조는 과속 시 자동으로 제동하고, 조향 입력이 없을 때 주행선에 접근해.</p>
   ${field('기본 카메라',seg('pref:cam',['추격','온보드','콕핏'],v.pref.cam))}
   ${field('그래픽',seg('pref:quality',['성능 우선','균형','고화질'],v.pref.quality))}
   ${field('레이싱 라인',seg('pref:guide',['끔','켬'],+v.pref.guide))}
   ${field('엔진음 · 효과음',seg('pref:sound',['끔','켬'],+v.pref.sound))}${field('프레임 표시',seg('pref:fps',['끔','켬'],+!!v.pref.fps))}
   ${v.g&&!v.quick&&!v.g.champ?field('커리어 AI 난이도',seg('difficulty',U.numbers,v.g.ai)):''}
   ${button('hide','완료','check','primary wide')}`,'환경 설정');
 }
 function help(){
  modal('help',`<div class="keygrid">${P.keys()}</div><p class="dim">초록색 주행선을 따라 가속하고, 빨간 선에서 감속해. 2랩부터 앞차와 약 1초 이내로 직선에 진입하면 DRS가 자동으로 열려.</p><p class="dim">제동하면 ERS 배터리가 충전돼. 트랙을 세 번 벗어나면 3초가 가산돼. 큰 충돌로 VSC가 발동하면 잠시 자동 감속해.</p>
    <p class="dim">피트인하려면 마지막 랩 전에 P를 누르고 T로 교체 타이어를 정해. 5랩 이상에서는 정차하지 않으면 15초가 가산돼. B로 세션당 최대 3회 되감기가 가능해.</p>
    <p class="dim">모바일은 가로 화면을 권장해. 코스와 경기 규정, 팀과 선수의 능력치는 이 게임에 맞게 각색했어.</p>
    ${button('hide','확인','check','primary wide')}`,'주행 가이드');
 }
 function newGame(slot){
  v.draft=draft();v.quick=false;v.slot=slot;store('slot',slot);screen('profile');
 }
 function quick(mode){
  v.quick=true;v.draft={...draft(),team:2,track:11,ai:2};screen(mode);
 }
 function readFields(){
  if(!$('name'))return;
  Object.assign(v.draft,{name:$('name').value,code:$('code').value.toUpperCase(),number:$('number').value});
 }
 function options(){
  let opt=C.options(v.g,v.mode,v.pref);
  if(v.mode==='time'){opt.personalBest=v.records[v.draft.track];opt.ghost=read('ghost-'+v.draft.track,null)}
  return opt;
 }
 function done(s){
  const g=v.g,m=v.mode,c=s.me,lap=c.out?999:c.last+c.penalty;
  document.body.classList.remove('playing');
  if(m==='time'){
   let key=v.draft.track,best=v.records[key],ok=!s.usedAuto&&!c.out&&!c.warnings&&(!best||lap<best);
   if(ok){v.records[key]=lap;store('records',v.records);store('ghost-'+key,{team:c.team,trace:s.trace,lap})}
   screen('time');
   modal('lap',`<div class="stripStats">${stat('이번 랩',c.out?'DNF':Racing.fmt(lap))}${stat('개인 최고',Racing.fmt(v.records[key]))}</div>
    ${c.sectorTimes.map((n,k)=>`<div class="line"><span>SECTOR ${k+1}</span><b>${Racing.fmt(n)}</b></div>`).join('')}
    <p class="dim">${s.usedAuto?'자동 주행을 사용해서 기록을 저장하지 않았어.':c.warnings?'트랙을 벗어난 랩은 기록에서 제외돼.':'개인 최고 기록과 고스트는 이 브라우저에 저장돼.'}</p>
    <div class="buttonrow">${button('launch','다시 도전','arrow','primary')}${button('hide','서킷 선택',null,'secondary')}</div>`,ok?'개인 최고 기록':'타임 트라이얼');return;
  }
  if(m==='race'){
   C.raceResult(g,s);save();screen('report');
  }else{
   C.timeTrial(g,m,lap);save();
   if(m==='qual')screen('qualResult');
   else{screen('hub');let p=g.week.practice;
    modal('practice',`<div class="stripStats">${stat('내 랩 타임',Racing.fmt(p.lap))}${stat('목표 기록',Racing.fmt(p.target))}</div>
    <p class="dim">주행 데이터를 분석해서 ${p.rp} RP를 얻었어. 이번 주말 예선과 결승에 보너스가 적용돼.</p>${button('hide','패독으로','arrow','primary wide')}`,'연습 주행 완료')}
  }
 }
 function launch(){
  hide();clearGarage();v.page='race';document.body.classList.add('playing');window.scrollTo(0,0);
  try{Pilot.mount(host,options(),v.pref,done,()=>screen(v.mode==='time'?'time':'brief'),savePrefs)}
  catch(e){console.error(e);AudioFX.stop();screen(v.mode==='time'?'time':'brief');notify('주행 화면을 열 수 없어. 설정에서 그래픽을 낮춰 봐.')}
 }
 function simulate(){
  if(v.busy)return;
  const g=v.g,m=v.mode;
  if(m==='race'){
   v.busy=true;modal('busy',`<div class="loading">${U.map(C.circuit(g).i)}<p>${C.circuit(g).city} · ${g.laps} LAPS</p></div>`,'레이스 진행 중');
   requestAnimationFrame(()=>setTimeout(()=>{
    try{let s=Racing.create(options());Racing.simulate(s);done(s)}finally{v.busy=false}
   },30));
  }else{
   C.timeTrial(g,m);save();screen(m==='qual'?'qualResult':'hub');
   if(m==='practice')notify(`연습 주행 완료 · +${g.week.practice.rp} RP`);
  }
 }
 function backup(){
  const g=v.slots[v.slot];if(!g)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(g)],{type:'application/json'}));
  let link=document.createElement('a');link.href=url;link.download='APEX-SHIFT-S'+pad(g.year)+'-R'+pad(g.round+1)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 function restore(){
  const id=v.slots.findIndex(g=>!g);if(id<0)return;
  let input=document.createElement('input');input.type='file';input.accept='.json,application/json';
  input.onchange=async()=>{
   const f=input.files[0];if(!f)return;
   try{
    if(f.size>750000)throw Error();
    const g=JSON.parse(await f.text());
    const numbers=a=>Number.isInteger(a)&&a>=0;
    const valid=(v,k)=>{if(k>12)throw Error();if(typeof v==='string'&&!/^[\p{L}\p{M}\p{N}\p{Zs}._'’\-]{0,48}$/u.test(v))throw Error();
     if(v&&typeof v==='object')for(let [k1,val] of Object.entries(v)){if(!/^[a-zA-Z0-9]+$/.test(k1)||k1==='constructor')throw Error();valid(val,k+1)}};
    valid(g,0);
    if(g.version!==1||!numbers(g.team)||!teams[g.team]||!numbers(g.round)||!numbers(g.year)||!g.week||!Array.isArray(g.calendar)||!g.calendar.every(n=>numbers(n)&&circuits[n])||g.round>g.calendar.length||!g.stats.every(Number.isFinite)||!g.parts.every(Number.isFinite))throw Error();
    C.board(g);C.options(g,'race');let test={...v,g,page:'hub'};P.hub(test);
    v.slots[id]=g;v.slot=id;store('save'+id,g);store('slot',id);goHome();notify(`슬롯 ${id+1}에 불러왔어.`);
   }catch{notify('호환되는 APEX SHIFT 세이브 파일을 선택해 줘.')}
  };input.click();
 }
 function act(raw){
  if(v.busy||!raw||v.page==='race')return;
  AudioFX.click();
  let [a,b,c]=raw.split(':'),n=Number(b),value=c!=null&&!isNaN(+c)?+c:c,g=v.g;
  switch(a){
   case 'home':goHome();break;
   case 'audio':v.pref.sound=!v.pref.sound;AudioFX.enable(v.pref.sound);savePrefs();readFields();change();break;
   case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>notify('브라우저에서 전체 화면을 허용해 줘.'));break;
   case 'help':help();break;
   case 'settings':readFields();settings();break;
   case 'pref':v.pref[b]=['guide','sound','fps'].includes(b)?!!value:value;if(b==='sound')AudioFX.enable(value);savePrefs();settings();break;
   case 'difficulty':g.ai=n;save();settings();break;
   case 'hide':if(v.modal==='settings'){hide();change()}else hide();break;
   case 'slots':slots();break;
   case 'export':backup();break;
   case 'import':restore();break;
   case 'slot':v.slot=n;store('slot',n);if(!v.slots[n])newGame(n);else{v.g=v.slots[n];v.quick=false;screen(v.g.phase||'hub')}break;
   case 'reset':modal('reset',`<p>슬롯 ${n+1}에 새 계약을 체결하면 이전 커리어가 대체돼. 기존 기록은 슬롯 메뉴에서 내보낼 수 있어.</p><div class="buttonrow">${button('newAt:'+n,'새 드라이버 만들기',null,'primary')}${button('slots','취소',null,'secondary')}</div>`,'새 커리어');break;
   case 'newAt':newGame(n);break;
   case 'continue':v.g=v.slots[v.slot];v.quick=false;screen(v.g.phase||'hub');break;
   case 'new':newGame(v.slot);break;
   case 'profile':screen('profile');break;
   case 'draft':
    readFields();v.draft[b]=value;
    if(b==='team')v.draft.mate=0;change();break;
   case 'choose':{
    readFields();let d=v.draft;
    d.name=d.name.trim();d.code=d.code.trim();
    if(!d.name||!/^[\p{L}\p{M}\p{N} ._'’\-]{1,16}$/u.test(d.name)){notify('이름에 한글, 영문, 숫자 등을 사용해 줘.');$('name').focus();break}
    if(!/^[A-Z0-9]{2,3}$/.test(d.code)){notify('약칭은 영문이나 숫자 2~3자로 입력해 줘.');$('code').focus();break}
    if(!Number.isInteger(+d.number)||+d.number<1||+d.number>99){notify('차량 번호는 1~99 사이에서 골라 줘.');$('number').focus();break}
    d.number=+d.number;screen('choose');break;
   }
   case 'start':v.g=C.begin(v.draft);v.g.phase='hub';save();screen('hub');notify('계약 체결 · 첫 레이스 주말이 시작됐어.');break;
   case 'quick':case 'time':quick(a);break;
   case 'goQuick':{
    const d=v.draft;v.g=C.begin(d);v.g.calendar=[d.track];v.g.week.sky=d.sky;
    v.g.week.tire=d.sky==='wet'||d.sky==='drying'?3:1;v.g.week.nextTire=d.sky==='rain'||d.sky==='wet'?3:d.laps>5?2:0;
    if(v.page==='time'){v.g.week.sky='dry';v.mode='time';launch()}
    else{C.timeTrial(v.g,'qual');v.mode='race';screen('brief')}break;
   }
   case 'page':v.teamBoard=0;screen(b);break;
   case 'board':v.teamBoard=n;change();break;
   case 'week':g.week[b]=value;save();change();break;
   case 'box':g.week.autoPit=!!n;g.week.boxLap=n;save();change();break;
   case 'assist':v.pref.assist=n;savePrefs();change();break;
   case 'brief':v.mode=b;screen('brief');break;
   case 'launch':launch();break;
   case 'sim':v.mode=b;
    if(b==='race')modal('sim',`<p>현재 설정으로 결승을 끝까지 진행하고 결과를 저장해. 출발 타이어는 ${Grid.tires[g.week.tire][1]}, 피트는 ${g.week.autoPit?g.week.boxLap+'랩 예정':'수동'}이야.</p><div class="buttonrow">${button('simulate','결과 계산','skip','primary')}${button('brief:race','전략 설정',null,'secondary')}</div>`,'결승 시뮬레이션');
    else simulate();break;
   case 'simulate':simulate();break;
   case 'qualResult':screen('qualResult');break;
   case 'archive':v.archive=g.results[n];screen('archive');break;
   case 'preview':modal('preview',`${U.map(n)}<p>${circuits[n].tip}</p>`,circuits[n].city+' · '+circuits[n].en);break;
   case 'install':if(C.install(g,n)){save();change();notify(Grid.upgrade[n][0]+' 개발 완료')}break;
   case 'train':if(C.train(g,n)){save();change();notify(C.skills[n]+' 훈련 완료')}break;
   case 'advance':C.advance(g);save();screen(g.phase);break;
   case 'reply':C.answer(g,n);save();screen('hub');break;
   case 'final':screen('final');break;
   case 'transfer':v.draft={team:g.team,mate:g.mate,paint:g.paint};screen('transfer');break;
   case 'sign':if(C.next(g,v.draft.team,v.draft.mate)){save();screen('hub');notify(`시즌 ${g.year} · ${teams[g.team].name} 계약 체결`)}break;
  }
 }
 document.addEventListener('click',e=>{
  if(v.page==='race')return;
  if(e.target===overlay){act('hide');return}
  const el=e.target.closest('[data-act]');if(el&&!el.disabled)act(el.dataset.act);
 });
 document.addEventListener('input',e=>{
  if(v.page==='profile'){readFields();$('nameView').textContent=v.draft.name||'Rookie';$('numberView').textContent=pad(v.draft.number)}
 });
 document.addEventListener('change',e=>{if(e.target.id==='team'){v.draft.team=+e.target.value;change()}});
 document.addEventListener('keydown',e=>{
  if(v.page==='race'||v.busy||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'){e.preventDefault();if(v.modal){act('hide');return}
   if(['INPUT','SELECT'].includes(e.target.tagName)){e.target.blur();return}
   let back={choose:'profile',profile:'home',transfer:'final',quick:'home',time:'home',hub:'home',brief:v.quick?'quick':'page:hub',driver:'page:hub',standings:v.g?.champ?'final':'page:hub',calendar:'page:hub',rnd:'page:hub',archive:'page:calendar',qualResult:'page:hub'};
   if(back[v.page])act(back[v.page]);return}
  if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
  if(e.key==='Enter'&&v.page==='menu'&&!v.modal&&e.target.tagName!=='BUTTON'){e.preventDefault();host.querySelector('.actions button').click();return}
  if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();const container=v.modal?overlay:v.page==='menu'?host.querySelector('.actions'):host;
   let a=[...container.querySelectorAll('button:not([disabled])')].filter(x=>x.offsetWidth>0);
   let k=a.indexOf(document.activeElement),inc=['ArrowUp','ArrowLeft'].includes(e.key)?-1:1;
   if(a.length)a[k<0?inc>0?0:a.length-1:Grid.wrap(k+inc,a.length)].focus();
  }
 });
 screen('menu');
})();

