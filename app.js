// APEX SHIFT  •  app.js
"use strict";
(()=>{
 const {teams,circuits,clamp}=Grid,C=Career,U=UI,P=Paddock;
 const {esc,button,icon,ib,pad,field,seg,stat,section}=UI;
 const $=id=>document.getElementById(id),host=$('app'),overlay=$('overlay'),base='apex-shift-v9-',legacy='apex-shift-v1-';
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(base+k)??localStorage.getItem('apex-shift-v8-'+k)??localStorage.getItem('apex-shift-v7-'+k)??localStorage.getItem('apex-shift-v6-'+k)??localStorage.getItem(legacy+k))??d}catch{return d}};
 let toastTimer,garage,redraw=null;
 function notify(t){$('toast').textContent=t;$('toast').classList.add('open');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('open'),2600)}
 function store(k,d){try{localStorage.setItem(base+k,JSON.stringify(d));return true}catch{notify('브라우저 저장 공간을 확인해 줘. 현재 탭에서만 플레이할 수 있어.');return false}}
 const recovered=[];
 function readCareer(i){
  for(const prefix of [base+'save',base+'backup','apex-shift-v8-save','apex-shift-v7-save','apex-shift-v6-save',legacy+'save']){
   try{
    const raw=localStorage.getItem(prefix+i);
    if(!raw)continue;
    const game=SaveCodec.decode(raw);
    if(prefix===base+'backup')recovered.push(i+1);
    return game
   }catch{continue}
  }
  return null
 }
 const draft=()=>({name:'Rookie',code:'YOU',number:27,team:4,mate:0,trait:1,paint:0,ai:2,laps:1,percent:100,rounds:22,track:21,sky:'dry'});
 const v={page:'menu',pref:{sound:true,assist:1,cam:0,quality:2,guide:true,...read('settings',{})},g:null,slot:clamp(+read('slot',0)||0,0,2)|0,slots:[0,1,2].map(readCareer),
  records:read('records-2023',{}),quick:false,teamBoard:0,archive:null,draft:draft(),modal:null,mode:null};
 v.lastTrack=read('quick-time',{}).track??21;
 const trials=read('laps',{});v.trials=trials.next||{};v.traceIndex=trials.keep||[];
 Director.layout(v.pref);
 if(recovered.length)notify('슬롯 '+recovered.join(', ')+' · 이전 백업에서 복구했어.');
 const D=DriverInput;
 const saved=v.pref.controls;
 DriverInput.bind(v.pref,D.profile(saved?.preset??[2,1,0][v.pref.assist],saved||{line:!!v.pref.guide,drs:!v.pref.manualDRS,braking:v.pref.assist===2}));
 if(!v.pref.sound)AudioFX.enable(false);
 const savePrefs=()=>store('settings',v.pref);
 function save(){if(!v.quick&&v.g){v.slots[v.slot]=v.g;
   let old;try{old=localStorage.getItem(base+'save'+v.slot)}catch{}
   const ok=store('save'+v.slot,v.g);
   if(ok&&old)try{
    const parsed=JSON.parse(old);if(parsed.week&&parsed.stats&&parsed.calendar)localStorage.setItem(base+'backup'+v.slot,old)
   }catch{}
   return ok}}
 function saveRun(cp,exportOnly=false){
  if(v.draft.scenario!=null&&v.quick)return false;
  if(exportOnly){backup({...v.g,checkpoint:cp});return true}
  if(v.mode==='time'||!Racing.field(v.mode))return false;
  const old=v.g.checkpoint;v.g.checkpoint=cp;
  const ok=v.quick?store('gp23',cp?{g:v.g,draft:v.draft}:null):save();
  if(!ok)v.g.checkpoint=old;
  return ok;
 }
 function clearGarage(force=false){
  BayUI.stop(force);
  if(garage){garage.destroy();garage=null}
  if(redraw){window.removeEventListener('resize',redraw);redraw=null}
 }
 function showroom(){
  const cv=$('showcar');if(!cv)return;
  const t=v.page==='rnd'?v.g:v.draft;
  try{
   garage=RaceView.init(cv,{garage:true,t:{scene:'park'},opts:{paint:t.paint,number:t.number},cars:[]},v.pref.quality);
   if(!garage){cv.outerHTML='<div class="carFallback"></div>';return}
   let a=.994,elev=.245;
   const tr=t.week?C.circuit(t):circuits[t.track||0],cfg=Engineering.setup(t.week?.tune,t.week?.setup??Engineering.circuitPack(tr));
   const design=Engineering.profile(t.team,tr,cfg),fittedParts=t.week?C.roster(t).find(d=>d.id==='me')?.fittedParts:undefined;
   redraw=()=>garage?.studio(t.team,t.paint,a,elev,design,cfg,{team:t.team,tire:t.week?.tire??0,player:true,design,cfg,fittedParts});
   for(const item of document.querySelectorAll('[data-angle]'))item.onclick=()=>{[a,elev]=item.dataset.angle.split(',').map(Number);redraw()};
   cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);cv.dataset.x=e.clientX;cv.dataset.y=e.clientY};
   cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId)){a+=(e.clientX-Number(cv.dataset.x))*.013;elev=clamp(elev+(e.clientY-Number(cv.dataset.y))*.011,-1.55,1.55);cv.dataset.x=e.clientX;cv.dataset.y=e.clientY;redraw()}};
   cv.setAttribute('title','드래그해서 차량 회전');redraw();window.addEventListener('resize',redraw);
  }catch(e){console.warn(e);cv.outerHTML='<div class="carFallback"></div>'}
 }
 function hide(){if(labExit){labExit();labExit=null}host.inert=false;v.modal=null;overlay.hidden=true;overlay.innerHTML=''}
 function screen(page,keep=false){
  const scroll=window.scrollY;
  hide();clearGarage();v.page=page;
  if(page!=='archive')v.archive=null;
  const render={garage:BayUI.editor,menu:U.menu,profile:U.profile,choose:U.teamSelect,transfer:U.teamSelect,quick:U.quick,time:U.quick,
   brief:P.briefing,qualResult:P.results,sqResult:P.results,sprintResult:P.results,report:P.results,archive:P.results,story:P.story,final:P.final};
  host.innerHTML=(render[page]??P.hub)(v);showroom();BayUI.mount(v,savePrefs);
  const active=host.querySelector('.tracklist .on');if(active)active.parentElement.scrollTop=active.offsetTop-75;
  document.body.classList.remove('playing');window.scrollTo(0,keep?scroll:0);
 }
 function change(){screen(v.page,true)}
 function goHome(){v.quick=false;v.g=null;v.lastRace=null;screen('menu')}
 function modal(kind,body,title){
  if(labExit){labExit();labExit=null}v.modal=kind;host.inert=true;overlay.hidden=false;
  overlay.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-label="${title}"><div class="dialogHead"><h2>${title}</h2>${ib('hide','닫기','close')}</div>${body}</div>`;
  overlay.querySelector('button').focus({preventScroll:true});
 }
 function slots(){
  modal('slots',v.slots.map((g,i)=>`<div class="saveChoice ${v.slot===i?'current':''}"><button data-act="slot:${i}"><small class="en">SLOT ${pad(i+1)}</small><strong>${g?esc(g.name)+' · '+teams[g.team].name:'빈 슬롯'}</strong><span>${g?`시즌 ${g.year} · ${g.champ?'시즌 종료':'라운드 '+(g.round+1)+' / '+g.calendar.length} · ${g.wins}승`:'새 드라이버 등록'}</span></button>${g?ib('reset:'+i,'이 슬롯에서 새로 시작','plus'):icon('arrow')}</div>`).join('')+`<p class="dim">이 브라우저에 자동 저장돼. 다른 기기에서 플레이하려면 세이브 파일을 옮겨 줘.</p><div class="buttonrow">${button('export','내보내기','save','secondary',!v.slots[v.slot])}${button('import','빈 슬롯으로 불러오기',null,'secondary',v.slots.every(Boolean))}</div>`,'커리어 슬롯');
 }
 let pendingSetup;
 function adjust(reset=false){
  const quick=v.page==='time',g=quick?v.draft:v.g,w=quick?g:g.week;
  const locked=!v.quick&&C.lock(g)&&!w.pitStart,base=w.setup??0;
  const t=quick?circuits[g.track]:C.circuit(g),opt=quick?{}:C.options(g,v.mode);
  const auto=quick||!Racing.field(v.mode)?4:Math.min(110,2.7+1.89*opt.laps*t.length/5412);
  const ref=mode=>Works.recommend(g.team,t,base,opt.sky,Works.effects(g,g.team),mode);
  const original=w.tune?{...Engineering.setup(w.tune,base),fuelOffset:w.tune.fuelOffset||0}:ref(-1);
  const disabled=k=>locked&&!['bias','diff','strategy','fuel'].includes(k);
  const items=Engineering.ranges.filter(([k])=>k in Works.steps);
  let mode=reset?-1:clamp(w.tune?.mode??-1,-1,5),defaults=ref(mode);
  const label=(x,k,u)=>k==='strategy'?['절약','균형','공격'][x[k]]:k==='fuel'?(x.fuel||Works.fuel(auto,x.fuelOffset)).toFixed(1)+' kg':Number(x[k].toFixed(2))+' '+u;
  const rows=items.map(([k,title])=>`<label><span>${title}</span><input type="range" data-setup="${k}" aria-label="${title}" min="${k==='strategy'?0:-2}" max="2" step="1" ${disabled(k)?'disabled':''}><output></output></label>`).join('');
  modal('tune',`<div class="setHead">${t.city}　·　${Engineering.teams[g.team][0]}<select id="setupMode" aria-label="세팅 프리셋">${BayUI.options(['엔지니어 추천',...Works.setupNames],mode+1)}</select></div><div class="tuneGrid">${rows}</div>
  <p class="dim" id="fuelNote"></p><details><summary>세부 비교　·　현재 → 적용 후</summary><div id="setCompare"></div></details>
  <div class="buttonrow">${button('tuneReset','추천값 복구',null,'secondary')+button('tuneApply','차량에 적용','arrow','primary')}</div>`,locked?'차량 세팅 · 파르크 페르메':'차량 세팅');
  overlay.firstChild.classList.add('tuning');
  const inputs=[...overlay.querySelectorAll('[data-setup]')],offsets={};
  const refresh=()=>{
   const cfg=Works.tune(defaults,offsets);
   for(const [k]of Engineering.ranges)if(disabled(k))cfg[k]=original[k];
   pendingSetup={...cfg,mode,offsets:{...offsets}};
   for(const input of inputs){
    const k=input.dataset.setup,n=+input.value;
    input.nextElementSibling.textContent=disabled(k)?'고정':k==='strategy'?label(cfg,k,''):n===0?'기본':n>0?'+'+n:String(n)
   }
   $('fuelNote').textContent='예상 탑재량 '+label(cfg,'fuel')+'　·　'+(cfg.fuelOffset<0?'남은 연료를 관리해 줘.':'세션 거리에 맞춰 연료를 자동 계산해.');
   $('setCompare').innerHTML=items.map(([k,n,u])=>`<div><span>${n}</span><b>${label(original,k,u)} → ${label(cfg,k,u)}</b></div>`).join('');
  };
  function set(fromSaved=false){
   defaults=ref(mode);
   for(const el of inputs){
    const k=el.dataset.setup,n=fromSaved?(k==='fuel'?original.fuelOffset:Math.round((original[k]-defaults[k])/Works.steps[k])):0;
    offsets[k]=clamp(n||0,-2,2);el.value=k==='strategy'?defaults[k]+offsets[k]:offsets[k];
    el.oninput=()=>{offsets[k]=+el.value-(k==='strategy'?defaults[k]:0);refresh()}
   }
   refresh()
  }
  $('setupMode').onchange=e=>{mode=+e.target.value-1;set()};set(!reset&&!!w.tune);
 }
 function refreshBay(){
  const fields=host.querySelector('.bayFields'),pos=fields.scrollTop,open=[...fields.querySelectorAll('details')].map(x=>x.open);
  change();const next=host.querySelector('.bayFields');
  next.querySelectorAll('details').forEach((x,i)=>x.open=open[i]);next.scrollTop=pos
 }
 function editBay(fresh){
  const g=fresh?v.draft:v.g;
  v.fresh=fresh;v.bayTeam=g.team;v.compareBay=false;
  v.reference=Works.map(g.works);v.editWorks=Works.map(g.works);screen('garage')
 }

 let labExit=null;
 function lab(){
  const owner=v.page==='garage'&&v.fresh?v.draft:(v.g??v.slots[v.slot]);
  const activeTeam=v.page==='garage'?v.bayTeam:owner?.team??2;
  const installed=owner?.week&&!owner.single?C.roster(owner).find(x=>x.id==='me')?.fittedParts:null;
  modal('carLab','<div class="labForm"><select id="carPick" aria-label="차량">'+teams.map((t,i)=>'<option value="'+i+'" '+(i===activeTeam?'selected':'')+'>'+t.en+'　'+Engineering.teams[i][0]+'</option>').join('')+'</select>'+
   '<select id="eventPick" aria-label="경기">'+circuits.map(t=>'<option value="'+t.i+'">'+t.code+'　'+t.city+'</option>').join('')+'</select>'+
   '<select id="packPick" aria-label="다운포스">'+Engineering.packNames.map((n,i)=>'<option value="'+(i-1)+'" '+(i===1?'selected':'')+'>'+n+'</option>').join('')+'</select>'+
   '<select id="tyrePick" aria-label="타이어"><option>소프트</option><option selected>미디엄</option><option>하드</option><option>인터미디엇</option><option>웨트</option></select>'+
   '<select id="statePick" aria-label="표현"><option>팀 도색</option><option>단색 형상</option><option>DRS 열림</option><option>좌회전</option><option>우회전</option></select>'+
   '<select id="hitPick" aria-label="손상"><option>정상</option><option>왼쪽 앞날개</option><option>오른쪽 사이드포드</option><option>후방 충돌</option><option>전륜 펑크</option><option>그레이닝</option><option>블리스터링</option><option>플랫스폿</option><option>고무 조각 부착</option><option>고온 브레이크</option></select></div>'+
   '<div class="labView"><canvas id="labCanvas"></canvas><div id="labStatus"></div></div>'+
   '<div class="opViews">'+['자유','정면','좌측','후면','상단','하단','우측','좌전','우전','좌후','우후','근접'].map((n,i)=>'<button data-lab="'+i+'">'+n+'</button>').join('')+'</div>'+
   ''+Inspection.markup()+'<button id="labSave9" class="btn secondary sm">사진 저장</button><div id="labRead"></div><small>마우스 드래그로 회전 · 휠로 확대　/　공개 자료 기반 추정 형상과 250 km/h 모의 하중</small>','차량 분석실　/　2023');
  overlay.firstChild.classList.add('labDialog');
  const cv=$('labCanvas'),aux={garage:true,t:{scene:'park'},opts:{paint:0,number:owner?.number??27},time:0,cars:[]};
  let camera=[1.02,.265],zoom=1,m=null,race,focus,bench,modified=false;
  const compare=$('upgrade121');
  compare.onclick=()=>{modified=!modified;draw()};
  const err=e=>{$('labRead').textContent='그래픽 초기화 오류 · '+e.message;console.warn(e)};
  try{
   m=RaceView.init(cv,aux,v.pref.quality);
   function draw(){
    if(!race)return;
    const c=bench?.prepare(race.me)||{...race.me};c.target10=focus;aux.me=c;
    const file=Parts10.get(c.team);
    const eligible=!!installed?.some(n=>n>0)&&c.team===owner?.team&&(!file||file.live>0);
    compare.hidden=!eligible;
    const engaged=eligible&&modified;
    if(engaged)c.fittedParts=installed;
    if(compare.getAttribute('aria-pressed')!==String(engaged)){
     compare.setAttribute('aria-pressed',String(engaged));
     compare.textContent=engaged?'장착 사양 · '+installed.join(' / '):'커리어 부품 비교';
    }
    c.meshLevel=+$('level121').value;
    const picked=Parts10.get(c.team,c.meshLevel);
    const key=picked?(picked.live?(picked.lod<0?'MASTER':'LOD '+picked.lod):'고정 형상'):'LOD '+c.meshLevel;
    if($('active121').textContent!==key)$('active121').textContent=key;
    m?.studio(c.team,0,...camera,c.design,c.cfg,c,zoom);bench?.refresh();
   }
   function load(){
    const track=+$('eventPick').value,team=+$('carPick').value,setup=+$('packPick').value,hit=$('hitPick').selectedIndex;
    race=Racing.create({mode:'time',track,laps:1,grid:[{team,skill:90,power:90,id:'me'}],sky:'dry',tire:$('tyrePick').selectedIndex,setup});
    const c=race.me,d=c.design;
    c.v=250/3.6;race.windX=race.windZ=0;
    const state=$('statePick').selectedIndex;c.drs=state===2;c.clay=state===1;
    c.steer=state===3?-1:state===4?1:0;c.roadAngle=c.steer*.26;
    for(const w of c.wheels)if(w.z>0)w.steerAngle=Math.atan(Math.tan(c.roadAngle)/(1-w.x*Math.tan(c.roadAngle)/d.wb));
    if(hit===1)DamageSystem.hit(race,c,-1,1,23);
    if(hit===2)DamageSystem.hit(race,c,1,0,21,1.5);
    if(hit===3)DamageSystem.hit(race,c,1,-1,25,0,'wall',.08);
    if(hit===4){c.wheels[0].puncture=true;c.wheels[0].pressure=0}
    if(hit>=5)for(const w of c.wheels){
     if(hit===9){w.disc=980;continue}
     w.wear=.62;w[['grain','blister','flat','pickup'][hit-5]]=.9;
    }
    for(let n=0;n<48;n++){Aerodynamics.update(race,c,0,1/120);SuspensionPhysics.update(c,1/120,false)}
    $('labStatus').innerHTML=MFD.map(c).svg;
    $('labRead').innerHTML='<b>'+d.name+'　'+d.update+'</b>　'+(d.a[1]?'풀':'푸시')+' / '+(d.a[2]?'풀':'푸시')+'로드　·　WB '+d.wb.toFixed(2)+' m　·　하중 '+Math.round(c.load)+' N　·　항력 '+Math.round(c.drag)+' N　·　'+(m?.kind||'3D 미지원');
    draw();
   }
   for(const x of overlay.querySelectorAll('.labForm select'))x.onchange=load;
   bench=Inspection.connect({$,aux,model:m,pose:()=>camera,setPose:(a,z,t)=>{camera=a;zoom=z;focus=t},draw,reload:load});
   overlay.querySelectorAll('[data-lab]').forEach(b=>b.onclick=()=>{focus=null;camera=[[1.02,.265],[0,.015],[-1.57,.0],[3.142,.03],[1.571,1.56],[1.571,-1.56],[1.57,0],[-.785,.22],[.785,.22],[-2.356,.22],[2.356,.22],[.86,.43]][+b.dataset.lab];
    overlay.querySelectorAll('[data-lab]').forEach(el=>el.classList.toggle('active',el===b));zoom=+b.dataset.lab===11?1.84:1;draw()});
   cv.onpointerdown=e=>cv.setPointerCapture(e.pointerId);
   cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId)){camera[0]+=e.movementX*.009;camera[1]=clamp(camera[1]+e.movementY*.01,-1.56,1.56);draw()}};
   cv.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.42,9);draw()};
   labExit=()=>{window.removeEventListener('resize',draw);const edited=bench?.close();m?.destroy();if(edited){BayUI.stop(true);BayUI.mount(v,savePrefs);redraw?.()}};
   $('labSave9').onclick=()=>{draw();Director.saveFrame(cv,race.me.design.name)};
   window.addEventListener('resize',draw);load();
  }catch(e){err(e)}
 }


 function engineeringRoom(){
  const g=v.g,O=Operations,o=O.ensure(g),a=o.teams[g.team],u=O.pool(g),lim=O.limits(g),q=O.atr(a),t=g.week.tyres;
  const fixed=C.lock(g)||g.phase==='report'||g.champ,team=Grid.teams[g.team].en;
  const hit=o.licenses.me?.hits.reduce((sum,x)=>sum+x.points,0)||0;
  const statLine=(k,v)=>'<span>'+k+'<strong>'+v+'</strong></span>';
  const meter=(k,n,m)=>'<div>'+statLine(k,n.toFixed(1)+' / '+m)+'<progress value="'+n+'" max="'+m+'"></progress></div>';
  const rows=O.keys.map((k,i)=>{
   const p=u[k],x=p.stock[p.use],wear=Math.round(100*x.wear);
   return '<tr><td>'+O.names[i]+'</td><td>#'+(p.use+1)+'</td><td>'+Math.round(x.km)+'</td><td style="color:'+MFD.color(1-x.wear)+'">'+wear+'%</td><td>'+p.stock.length+' / '+lim[i]+'</td><td>'+
   button('cycle:'+i,'재사용',null,'sm secondary',fixed||p.stock.length<2)+button('fresh:'+i,p.stock.length>=lim[i]?'신품 · 강등':'신품',null,'sm secondary',fixed||p.stock.length>1&&p.stock.at(-1).first===g.round)+'</td></tr>';
  }).join('');
  const bill=a.queue.map(x=>Grid.upgrade[x.idx][0]+' → R'+(x.due+1)).join('　')||'제작 대기 없음';
  modal('ops','<div class="opsGrid"><section><h3>부품 등록 대장　·　'+Engineering.teams[g.team][0]+'</h3>'+
   '<div class="opLine">'+statLine('결승 그리드',g.week.pitStart?'피트 출발':u.pending>15?'후미':u.pending?'-'+u.pending+'칸':'정상')+statLine('벌점',hit+' / 12')+statLine('예비 윙',a.spares+'개')+'</div>'+
   '<table><thead><tr><th>부품</th><th>장착</th><th>km</th><th>마모</th><th>사용/한도</th><th>작업</th></tr></thead><tbody>'+rows+'</tbody></table>'+
   '<p class="dim">새 부품은 이번 주말에 사용할 부품으로 등록돼. 재사용은 보유 부품 사이를 전환해. 초과 등록 시 결승 순위가 강등돼. 기어박스 두 항목은 동시 교체 시 한 번만 강등돼.</p>'+
   (C.lock(g)&&!g.week.pitStart&&!g.checkpoint&&!g.report?button('breakSeal','봉인 해제 후 윙 변경 · 피트 출발',null,'secondary wide'):'')+
   '</section><section><h3>'+team+'　·　개발 현황</h3>'+
   meter('시즌 비용　$M',a.spent,a.cap)+meter('풍동 횟수　ATP '+(a.atr+1),a.runs,q[0])+meter('풍동 가동 시간',a.air,q[2])+meter('CFD 형상 수',a.cfd,q[1])+meter('연산량　MAUh',a.ma,q[3])+
   '<p class="dim">기준 순위 P'+a.rank+'　·　수리비 $'+a.repair.toFixed(2)+'M　·　제외 비용 $'+a.excluded+'M<br>'+bill+'</p>'+
   '<h3>타이어 배정　·　'+(t.sp?'스프린트':t.alt?'ATA':'표준')+'</h3><div class="opLine">'+t.supply.map((n,i)=>statLine(Grid.tires[i][0],t.remain[i]+' / '+n)).join('')+'</div>'+
   '<p class="dim">잔여 / 배정 세트　·　반납 '+t.returns.length+'세트<br>FIA 기준은 부품 한도와 강등, 기본 비용 상한, 공력 개발 비율에 적용돼. 금액·수명·제작 기간·반납 선택은 게임 추정치야. 인덱싱과 개별 제재는 제외했어.</p>'+
   button('logbook','검차 · 심의 기록',null,'secondary wide')+'</section></div>','기술 본부　/　2023');
  overlay.firstChild.classList.add('opsDialog');
 }
 function logbook(){
  const g=v.g,o=Operations.ensure(g);
  modal('logbook',o.log.slice(-5).reverse().map(r=>'<div class="opLog"><h3>R'+(r.round+1)+'　'+esc(r.mode.toUpperCase())+'</h3><p>연료 '+r.fuel.toFixed(2)+' kg　·　플랭크 '+r.plank.toFixed(3)+' mm　·　'+esc(r.checks.join(' / ')||'검사 이상 없음')+'</p>'+
   '<p class="dim">'+r.flags.map(f=>esc(f.type.toUpperCase())+' L'+f.lap).join(' · ')+'</p>'+
   r.decisions.map(d=>'<div>'+Racing.fmt(d.time)+'　'+esc(d.id)+'　'+esc(d.reason)+'　'+esc(String(d.action||'—'))+'　'+esc(d.detail||'')+'</div>').join('')+'</div>').join('')||'<p>첫 경기 이후 검차와 심의 기록을 표시해.</p>','검차 · 최근 5개 세션');
 }


 function setDrive(i){
  const p=i===4?D.profile(4,v.pref.custom||v.pref.controls):D.profile(i);
  D.bind(v.pref,p);savePrefs()
 }
 function settings(){
  const p=v.pref.controls,scroll=v.modal==='settings'?overlay.firstChild.scrollTop:0;
  const panels=[...overlay.querySelectorAll('details')].map(x=>x.open);
  modal('settings',`<div class="driveHeading">드라이빙 <strong id="presetName">${D.names[p.preset]}</strong></div>
   <div class="presetBar">${D.names.map((n,i)=>'<button data-act="drive:'+i+'" data-preset="'+i+'" aria-pressed="'+(p.preset===i)+'">'+n+'</button>').join('')}</div>
   <p id="presetTip" class="dim">${['미끄러질 때 조향과 구동력을 더 많이 보정해. 코너에 접근하면 자동으로 감속해.','A / D로 직접 조향하고 S로 제동해. 라인 표시는 경로 안내용이야.','조향과 제동을 직접 제어해. 변속과 출발은 자동이야.','주행 보조를 모두 꺼. E로 출발하고 + / − 로 변속해.','항목을 조절하면 이 설정이 자동으로 저장돼.'][p.preset]}</p>
   <details class="driverGroup" ${p.preset===4?'open':''}><summary>주행 보조</summary><div class="switches">
   ${D.fields.map(([k,n])=>'<label><input type="checkbox" data-control="'+k+'" '+(p[k]?'checked':'')+'>'+n+'</label>').join('')}</div>
   <p class="dim">수동 변속은 + / −, 클러치는 E, DRS는 Q, ERS는 Shift. 패드는 왼쪽 스틱 조향, LT 제동, RT 가속, LB 클러치, RB 추월, A / X 변속.</p></details>
   <details class="driverGroup"><summary>조향과 페달</summary>
   ${D.sliders.map(([k,n,a,b])=>'<label class="response"><span>'+n+'</span><input type="range" min="'+a+'" max="'+b+'" data-control="'+k+'" value="'+p[k]+'"><output>'+p[k]+'%</output></label>').join('')}
   </details>
   ${D.hardware(v.pref)}
   ${Director.display(v.pref)}
   <details class="driverGroup"><summary>시점 · 무전 · 미러</summary>${PitWall.settings(v.pref)}</details>
   ${field('기본 카메라',seg('pref:cam',['추격','온보드','콕핏'],v.pref.cam))}
   <div class="quality11">${field('그래픽',seg('pref:quality',['PERFORMANCE','BALANCED','HIGH','ULTRA','EXTREME','CINEMATIC'],v.pref.quality))}<p class="dim">${['낮은 렌더 해상도와 간결한 배경으로 주행에 집중해.','동적 그림자와 소형 환경 반사를 사용해.','정밀 노면과 HDR, 근거리 그림자를 사용해.','차체 반사와 식생이 더 정밀해지고 우천 반사가 선명해져.','높은 내부 해상도와 긴 가시거리로 렌더링해.','차량 감상과 F8 촬영용이야. 4K에서 16회 누적하고 주행은 EXTREME으로 실행해.'][v.pref.quality]} · 다음 장면부터 적용</p></div>
   ${field('개러지 배경',seg('pref:bayQuality',['낮음','보통','높음','그래픽 연동'],v.pref.bayQuality??3))}
   ${field('메뉴 프레임 제한',seg('pref:bayRate',['20 FPS','12 FPS'],v.pref.bayRate??0))}
   ${field('엔진음 · 효과음',seg('pref:sound',['끔','켬'],+v.pref.sound))}
   <details class="driverGroup"><summary>개발자 모드</summary>${field('프레임 표시',seg('pref:fps',['끔','켬'],+!!v.pref.fps))}</details>
   ${v.g&&!v.quick&&!v.g.champ&&!v.g.checkpoint?field('커리어 AI 난이도',seg('difficulty',U.numbers,v.g.ai)):''}
   ${v.g&&!v.quick&&C.distanceUnlocked(v.g)?field('현재 라운드부터 경기 거리',seg('distance',[[25,'25%'],[50,'50%'],[100,'100%']],v.g.percent),v.g.laps+'랩 · '+C.totalDistance(C.circuit(v.g),v.g.laps)+' km')+'<p class="dim">거리를 바꾸면 첫 정차 시점이 자동 조정돼. 완료한 경기는 그대로 남아.</p>':''}
   ${button('hide','완료','check','primary wide')}`,'환경 설정');
  if(panels.length)overlay.querySelectorAll('details').forEach((el,i)=>{el.open=panels[i]||(!i&&p.preset===4)});
  D.connect(overlay,v.pref,savePrefs);
  overlay.firstChild.scrollTop=scroll;
 }
 function help(){
  modal('help',`<div class="keygrid">${P.keys()}</div>
   <p class="dim">Tab 순위표 전환 · 숫자 1 왼쪽 키 근접 레이더 · F8 포토 모드 · G 무전 · 0 전략 제안 · 1–6 질문 · 7 수락 · 8 거절 · 9 유예 · Q 수동 DRS · E 클러치 · A / D 조향 · ↑↓ 가감속 · + / − 수동 변속 · I 피트 제한 · V 라인 · Z HUD · O 잠정 순위 · [ 레이더 · , / . 고개 돌리기. 휠 디자인과 팀 예측 수치는 게임 추정이야.</p><p class="dim">2023 결승은 3랩, 스프린트는 2랩부터 DRS가 허용돼. 감지선을 앞차보다 1초 미만 늦게 통과하면 민트색 구간에서 자동으로 열려. 브레이크를 밟거나 노면이 젖으면 닫혀.</p>
   <p class="dim">제동으로 ERS를 회수하고 Shift로 사용해. 트랙 이탈 3회에 흑백기, 4회에 5초, 5회에 10초가 추가돼. 큰 접촉은 VSC를 부를 수 있어.</p>
   <p class="dim">P로 피트를 요청하고 T로 타이어를 골라. 마른 결승은 서로 다른 슬릭 2종이 필수야. 인터미디엇 또는 웨트 사용 시 면제돼. 카타르 100% 결승에서는 세트당 최대 18랩이야.</p>
   <p class="dim">B로 최대 3회 되감기 가능해. 결승과 스프린트는 매 랩과 일시 정지 때 자동 저장돼. F로 자동 주행할 수 있어. 타임 트라이얼은 자동 주행과 트랙 이탈 시 기록되지 않아.</p>
   <p class="dim">FIA 이벤트 지도와 F1의 예정 거리 기준. 평면 경로는 Tomislav Bacinger의 GeoJSON을 가공했고 고저차, 노면, 공력은 게임용 근사치야.</p>
   ${button('hide','확인','check','primary wide')}`,'2023 주행 가이드');
 }
 function newGame(slot){
  v.draft=draft();v.quick=false;v.slot=slot;store('slot',slot);screen('profile');
 }
 function quick(mode){
  v.quick=true;v.draft={...draft(),team:2,track:21,ai:2,...read('quick-'+mode,{})};screen(mode);
 }
 function readFields(){
  if(!$('name'))return;
  Object.assign(v.draft,{name:$('name').value,code:$('code').value.toUpperCase(),number:$('number').value});
 }
 function options(){
  let opt=C.options(v.g,v.mode,v.pref);opt.number=v.g.number;opt.record=true;
  if(['practice','qual','shootout'].includes(v.mode)&&v.g.week.timed)Sessions.setup(v.g,opt);
  if(v.mode==='time'){
   const id=Director.key(v.draft),best=v.trials[id];
   opt.sky=v.draft.sky||'dry';opt.tire=v.draft.rubber??0;
   opt.personalBest=best?.lap;opt.ghost=v.friend?.id===id?v.friend:best
  }else if(v.quick&&v.mode==='race')Sport.configure(opt,v.draft)
  return opt;
 }
 function done(s){
  v.lastRace=s;
  if(s.book.active&&s.book.ring.length&&!s.book.clips.length)Notebook.event(s,'마지막 구간',s.me);
  if(s.book.clips.length){
   v.recent=Director.reel(s);Director.vault(v.recent).catch(()=>notify('리플레이는 이 탭에서만 볼 수 있어.'));
  }
  const g=v.g,m=v.mode,c=s.me,lap=c.out?999:c.last+c.penalty;
  document.body.classList.remove('playing');
  if(s.opts.scenario!=null){
   const id=s.opts.scenario,r=Sport.evaluate(s),item=Sport.challenges[id],on=read('medals',{});
   if(r.win){on[id]=Math.max(1+(s.opts.ai||0),on[id]||0);store('medals',on)}
   goHome();modal('missionEnd',`<h3>${item[0]}</h3><p>${item[1]}</p><p>${esc(r.text)}</p><div class="buttonrow">${button('mission:'+id,'재도전','arrow','primary')}${button('missions','다른 도전',null,'secondary')}</div>`,r.win?'도전 성공':'도전 결과');return
  }
  if(m==='time'){
   const key=Director.key(v.draft),ok=Director.record(v,s,store);
   screen('time');
   modal('lap',`<div class="stripStats">${stat('이번 랩',c.out?'DNF':Racing.fmt(lap))}${stat('개인 최고',Racing.fmt(v.trials[key]?.lap))}</div>
    ${c.sectorTimes.map((n,k)=>`<div class="line"><span>SECTOR ${k+1}</span><b>${Racing.fmt(n)}</b></div>`).join('')}
    <p class="dim">${s.usedAuto?'자동 주행을 사용해서 기록을 저장하지 않았어.':c.warnings||c.badLap?'트랙을 벗어난 랩은 기록에서 제외돼.':v.ttSaved?'조건별 최고 랩과 섹터 기록을 저장했어.':'이번 기록을 저장하지 못했어.'}</p>
    <div class="buttonrow">${button('launch','다시 도전','arrow','primary')}${button('hide','서킷 선택',null,'secondary')}</div>`,ok?'개인 최고 기록':'타임 트라이얼');return;
  }
  if(Racing.field(m)){
   C.raceResult(g,s);if(v.quick)store('gp23',null);save();screen(m==='sprint'?'sprintResult':'report');
  }else{
   const passed=s.session?Sessions.commit(g,s):C.timeTrial(g,m,c.badLap||c.out?999:lap);save();
   if(passed){
    screen('hub');
    const type=m==='qual'?'Q':'SQ';
    modal('step',`<div class="stripStats">${stat('순위','P'+passed.rank)}${stat('랩 타임',Racing.fmt(passed.time))}</div>
     <div class="buttonrow">${button('brief:'+m,type+(passed.stage+1)+' 준비','arrow','primary')}${button('hide','패독으로',null,'secondary')}</div>`,type+passed.stage+' 통과');
   }else if(m!=='practice')screen(m==='qual'?'qualResult':'sqResult');
   else{screen('hub');let p=g.week.practice;
    modal('practice',`<div class="stripStats">${stat('내 랩 타임',p.lap>=999?'무효':Racing.fmt(p.lap))}${stat('목표 기록',Racing.fmt(p.target))}</div>
    <p class="dim">연습 데이터로 ${p.rp} RP를 얻었어.</p>${button('hide','패독으로','arrow','primary wide')}`,'연습 주행 완료')}
  }
 }
 function launch(instant=false){
  hide();clearGarage(true);v.page='race';document.body.classList.add('playing');window.scrollTo(0,0);
  const venue=C.circuit(v.g);
  host.innerHTML='<div class="gridLoad11"><div>'+U.map(venue.i)+'</div><small>APEX SHIFT　 /　 '+venue.code+'</small><strong>'+venue.city+'</strong><span>차량과 서킷을 준비하고 있어.</span></div>';
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
  try{Pilot.mount(host,{...options(),instant},v.pref,done,(saved)=>v.quick&&v.draft.scenario!=null?goHome():screen(v.mode==='time'?'time':saved?(v.quick?'menu':'hub'):'brief'),savePrefs,v.g.checkpoint,saveRun)}
  catch(e){console.error(e);AudioFX.stop();screen(v.mode==='time'?'time':'brief');notify('주행 화면을 열 수 없어. 설정에서 그래픽을 낮춰 봐.')}
  }));
 }
 function simulate(){
  if(v.busy)return;
  const g=v.g,m=v.mode;
  if(Racing.field(m)||g.week.timed){
   const race=Racing.create(options());
   if(g.checkpoint&&!Racing.restore(race,g.checkpoint)){notify('저장된 경기와 현재 설정이 일치하지 않아.');return}
   v.busy=true;
   modal('busy',`<div class="loading">${U.map(C.circuit(g).i)}<p id="progressGP">${C.circuit(g).city} · ${race.laps} LAPS</p></div>`,'레이스 진행 중');
   Racing.forward(race,s=>{$('progressGP').textContent=(s.worker?'CPU · ':'')+s.t.city+' · LAP '+s.sorted[0].lap+' / '+s.laps+' · '+Racing.fmt(s.time)},
    s=>{v.busy=false;done(s)},e=>{v.busy=false;hide();console.error(e);notify('결과를 계산하지 못했어. 주행 설정을 확인해 줘.')});
  }else{
   C.timeTrial(g,m);save();screen(m==='qual'?'qualResult':m==='shootout'?'sqResult':'hub');
   if(m==='practice')notify('연습 주행 완료 · +'+g.week.practice.rp+' RP');
  }
 }
 function backup(g=v.slots[v.slot]){if(!g)return;
  const url=URL.createObjectURL(new Blob([SaveCodec.encode(g)],{type:'application/json'}));
  let link=document.createElement('a');link.hidden=true;document.body.appendChild(link);link.href=url;link.download='APEX-SHIFT-S'+pad(g.year)+'-R'+pad(g.round+1)+'.json';link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }
 function restore(){
  const id=v.slots.findIndex(g=>!g);if(id<0)return;
  let input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.hidden=true;
  document.body.appendChild(input);input.oncancel=()=>input.remove();
  input.onchange=async()=>{
   const f=input.files[0];input.remove();if(!f)return;
   try{
    if(f.size>4700000)throw Error();
    const g=SaveCodec.decode(await f.text());
    let test={...v,g,page:'hub'};P.hub(test);
    if(!store('save'+id,g))return;v.slots[id]=g;v.slot=id;store('slot',id);goHome();notify(`슬롯 ${id+1}에 불러왔어.`);
   }catch{notify('호환되는 APEX SHIFT 세이브 파일을 선택해 줘.')}
  };input.click();
 }
 function alternative(i,choice){
   const source=v.lastRace,originalPage=v.page,copy=Notebook.fork(source,i,choice);
   const start=copy.time;
   const back=()=>{v.busy=false;screen(originalPage);modal('alternatives',Review.alternatives(source),'다른 선택 · 연습')};
   const finish=s=>{(source.tries??=[]).push({...Notebook.summary(s),label:{drive:'직접',extend:'연장',inter:'인터',box:'즉시',hard:'하드'}[choice],firstChange:start});back()};
   if(choice==='drive'){
    hide();v.page='race';document.body.classList.add('playing');
    Pilot.mount(host,copy.opts,{...v.pref},finish,back,()=>{},Racing.capture(copy),()=>true);
   }else{
    v.busy=true;modal('busy','<p>복사본 결과를 계산하고 있어.</p>','다른 선택');
    Racing.forward(copy,()=>{},finish,()=>{back();notify('복사본 계산 실패')});
   }
  }
  function drill(apex){
   const orig=v.lastRace,page=v.page,o={...orig.opts,mode:'time',timed:null,branch:true,record:true,sky:'dry',track:orig.t.i,laps:1,drill:apex};
   const back=()=>screen(page);
   hide();v.page='race';document.body.classList.add('playing');
   Pilot.mount(host,o,{...v.pref},r=>{back();notify('코너 연습 완료 · '+Racing.fmt(r.time))},back,()=>{},null,()=>true);
  }
  function act(raw){
  if(v.busy||!raw||v.page==='race')return;
  if(document.getElementById('photodesk'))return;
  if(!/^(pref|drive|draft|week|board|instant|goQuick)/.test(raw))AudioFX.click();
  let [a,b,c]=raw.split(':'),n=Number(b),value=c!=null&&!isNaN(+c)?+c:c,g=v.g;
  switch(a){
   case 'displayReset':for(const [key] of Director.extra)delete v.pref[key];Director.layout(v.pref);savePrefs();settings();break;
   case 'missions':{
    const medals=read('medals',{});
    modal('missions',field('난이도',seg('challengeLevel',U.numbers,v.pref.missionAI??2))+'<p class="dim">커리어와 별도인 가상 경기야. 자동 주행을 쓰면 도전 기록에서 제외돼.</p><div class="scenarioList">'+Sport.challenges.map(([name,tip],i)=>`<button data-act="mission:${i}"><b>${pad(i+1)}</b><span><strong>${name}</strong><small>${tip}${medals[i]?'　·　'+U.numbers[medals[i]-1]+' 성공':''}</small></span>${icon('arrow')}</button>`).join('')+'</div>','레이스 시나리오');break
   }
   case 'challengeLevel':v.pref.missionAI=n;savePrefs();act('missions');break;
   case 'train9':{
    const d=v.draft;d.apex=+$('corner9').value;
    if(!d.apex)return;
    v.quick=true;v.mode='time';v.g=C.begin(d);v.g.single=true;v.g.calendar=[d.track];C.weekend(v.g,d.sky);
    v.g.week.tune=d.tune;
    const opt={...options(),drill:d.apex,ghost:null,personalBest:0,record:false};
    const back=()=>screen('time'),id=Director.key(d)+'-'+d.apex;
    hide();v.page='race';document.body.classList.add('playing');
    const result=s=>{
     const c=s.me,k=s.segment,t=c.last,clean=!s.usedAuto&&!c.out&&!c.warnings&&!c.badLap&&t>0;
     const book=read('bends',{}),past=book[id],now={t,split:k.split,exit:k.exit,brake:k.brake};
     back();
     if(clean)store('bends',Object.fromEntries([...Object.entries(book).filter(([key])=>key!==id).slice(-199),[id,now]]));
     const entry=k.split-(past?.split||0),exit=t-k.split-(past?.t-past?.split||0);
     const delta=x=>(x>0?'+':'')+x.toFixed(3)+'초';
     const message=!clean?(s.usedAuto?'자동 주행 기록은 비교에서 제외돼.':'이탈 또는 미완주로 기록에서 제외돼.'):!past?'첫 유효 기록이야. 다음 주행부터 같은 조건의 직전 기록과 비교해.':
      '직전 대비 '+delta(t-past.t)+'　·　진입 '+delta(entry)+'　·　탈출 '+delta(exit)+'<br>'+
      (entry>Math.max(.02,exit)?(past.brake&&k.brake&&k.brake>past.brake+3?'제동 시작이 '+Math.round(k.brake-past.brake)+' m 빨라졌어. 이전 제동점을 참고해 봐.':'코너 정점까지 시간이 늘었어. 진입 속도와 제동 해제를 점검해 봐.'):exit>.02?'탈출 구간에서 시간을 잃었어. 조향을 풀면서 점차 가속해 봐.':t<past.t?'이전 주행보다 빨라졌어. 같은 라인을 다시 시도해 봐.':'두 구간 모두 직전과 비슷한 페이스야.');
     modal('split9','<div class="stripStats">'+stat('구간 기록',t?Racing.fmt(t):'—')+stat('최저 속도',Math.round(k.min*3.6)+' km/h')+stat('탈출 속도',k.exit?Math.round(k.exit*3.6)+' km/h':'—')+'</div><p>'+message+'</p><div class="buttonrow">'+button('train9','다시 연습','play','primary')+button('hide','다른 구간',null,'secondary')+'</div>','코너 연습 · '+d.apex+' m')
    };
    Pilot.mount(host,opt,v.pref,result,back,savePrefs,null,()=>true);break
   }
   case 'mission':{
    v.quick=true;v.draft={...draft(),...Sport.setup(n,v.pref.missionAI??2,v.slots[v.slot]?.team??2)};
    v.g=C.begin(v.draft);v.g.calendar=[v.draft.track];v.g.single=true;C.weekend(v.g,v.draft.sky);v.mode='race';launch();break
   }
   case 'replays':{
    const play=data=>{
     if(v.modal!=='replays')return;
     if(!data?.book?.clips?.length){modal('replays','<p>첫 경기를 마치면 최근 경기의 주요 장면을 여기서 다시 볼 수 있어.</p>','리플레이');return}
     const savedReel={...data,t:Grid.course(data.opts.track)};data=savedReel;modal('review',Review.player(data),data.t.city+' · 최근 경기');
     labExit=Review.replay(data,$('film'),v.pref.quality)
    };
    modal('replays','<p>최근 경기를 불러오고 있어.</p>','리플레이');
    if(v.recent)play(v.recent);else Director.vault().then(play,()=>play(null));break
   }
   case 'shareGhost':{
    const data=v.trials[Director.key(v.draft)];if(!data?.trace)break;
    const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'})),link=document.createElement('a');
    link.href=url;link.download='APEX-'+circuits[v.draft.track].code+'-Ghost.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),2500);break
   }
   case 'loadGhost':{
    const input=document.createElement('input');input.type='file';input.accept='.json';
    input.onchange=async()=>{try{const f=input.files[0];if(!f||f.size>120000)throw Error();v.friend=Director.ghostData(await f.text(),v.draft);change();notify('비교 고스트를 적용했어.')}catch{notify('서킷·팀·노면·타이어·세팅이 같은 고스트를 선택해 줘.')}};input.click();break
   }
   case 'samples':modal('samples',PitWall.samples(g),'연습 · 예측 근거');break;
    case 'vote':if(!C.lock(g)){g.week.vote=!!n;Workshop.allocate(g);save();act('samples')}break;
    case 'office':modal('office',PitWall.office(g),'에이전트 · 가상 커리어');break;
    case 'bid':Season.data(g).bid=n;save();act('office');break;
    case 'interview':Season.reply(g,n);save();change();notify('가상 커리어 · '+(Season.data(g).events.filter(x=>x.answer).at(-1)?.remember||'발언 기록'));break;
    case 'fit':g.week.autoPit=true;g.week.boxLap=n;save();change();break;
    case 'coach':modal('coach',Review.coach(v.lastRace,n),'코너별 주행 코치');break;
    case 'drill':drill(n);break;
    case 'review':modal('review',Review.player(v.lastRace),'사건 기록 · 읽기 전용');labExit=Review.replay(v.lastRace,$('film'),v.pref.quality);break;
    case 'alternatives':modal('alternatives',Review.alternatives(v.lastRace),'다른 선택 · 연습');break;
    case 'try':alternative(n,c);break;
    case 'tune':adjust();break;
   case 'tuneReset':adjust(true);break;
   case 'tuneApply':{
    const w=v.page==='time'?v.draft:g.week;
    w.tune=pendingSetup;
    if(!v.quick&&!C.lock(g)){
     g.preferences??={};g.preferences['t'+g.team]={mode:w.tune.mode,offsets:{...w.tune.offsets}}
    }
    if(v.quick){v.draft.tune=w.tune;const key='quick-'+(v.page==='time'?'time':'quick');store(key,{...read(key,{}),tune:w.tune})}
    hide();save();change();notify('차량 세팅 적용 완료 · H로 주행 중 데이터 확인');break;
   }
   case 'lab':lab();break;
   case 'tech':engineeringRoom();break;
   case 'logbook':logbook();break;
   case 'cycle':case 'fresh':
    if(!C.lock(g)&&Operations.swap(g,'me',Operations.keys[n],a==='fresh')){save();engineeringRoom()}break;
   case 'breakSeal':if(g&&!g.checkpoint&&C.lock(g)){g.week.pitStart=true;save();hide();change();notify('파르크 페르메 해제 · 결승 피트 출발')}break;
   case 'home':goHome();break;
   case 'audio':v.pref.sound=!v.pref.sound;AudioFX.enable(v.pref.sound);savePrefs();readFields();change();break;
   case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>notify('브라우저에서 전체 화면을 허용해 줘.'));break;
   case 'help':help();break;
   case 'settings':readFields();settings();break;
   case 'pref':v.pref[b]=['guide','sound','fps'].includes(b)?!!value:value;if(b==='sound')AudioFX.enable(value);savePrefs();settings();break;
   case 'distance':if(!v.quick&&C.distance(g,n)){save();settings()}break;
   case 'difficulty':g.ai=n;save();settings();break;
   case 'hide':if(v.modal==='settings'){hide();if(v.page==='brief'&&v.mode==='race'&&C.activeSprint(g))screen('hub');else change()}else hide();break;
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
    if(b==='team')v.draft.mate=0;if(b==='field'&&v.draft.position>value)v.draft.position=value;
    if(b==='percent')v.draft.laps=1;if(b==='sky'&&v.page==='time')v.draft.rubber=value==='dry'?0:4;change();break;
   case 'choose':{
    readFields();let d=v.draft;
    d.name=d.name.trim();d.code=d.code.trim();
    if(!d.name||!/^[\p{L}\p{M}\p{N} ._'’\-]{1,16}$/u.test(d.name)){notify('이름에 한글, 영문, 숫자 등을 사용해 줘.');$('name').focus();break}
    if(!/^[A-Z0-9]{2,3}$/.test(d.code)){notify('약칭은 영문이나 숫자 2~3자로 입력해 줘.');$('code').focus();break}
    if(!Number.isInteger(+d.number)||+d.number<1||+d.number>99){notify('차량 번호는 1~99 사이에서 골라 줘.');$('number').focus();break}
    d.number=+d.number;screen('choose');break;
   }
   case 'start':editBay(true);break;
   case 'manageBay':editBay(false);break;
   case 'bayRetry':BayUI.stop(true);change();break;
   case 'bayBack':screen(v.fresh?'choose':'hub');break;
   case 'bayStore':if(store('bayPreset',v.editWorks.teams[v.bayTeam]))notify('이 브라우저에 프리셋을 저장했어.');break;
   case 'bayLoad':{
    const d=read('bayPreset',null);if(!d){notify('저장한 프리셋이 없어.');break}
    v.editWorks.teams[v.bayTeam]=Works.clean(d,v.bayTeam);v.editWorks.world=2;v.compareBay=false;refreshBay();break
   }
   case 'bayCompare':v.compareBay=!v.compareBay;refreshBay();break;
   case 'bayReset':v.editWorks.teams[v.bayTeam]=Works.defaults(v.bayTeam,v.editWorks.world);v.compareBay=false;refreshBay();break;
   case 'bayApply':{
    if(v.page!=='garage')break;
    if(v.fresh){v.draft.works=Works.map(v.editWorks);v.g=C.begin(v.draft);v.g.phase='hub'}
    else v.g.works=Works.map(v.editWorks);
    const ok=save();screen('hub');if(ok)notify(v.fresh?'계약 체결 · 첫 레이스 주말이 시작됐어.':'팀 시설과 디자인을 저장했어.');break
   }
   case 'quick':{
    const last=read('gp23',null);
    if(!last?.g?.checkpoint){quick(a);break}
    const cp=last.g.checkpoint;
    modal('gp',`<p>${circuits[cp.track].city} · ${cp.lap} / ${cp.laps}랩 · ${Racing.fmt(cp.time)}</p>
     <div class="buttonrow">${button('resumeGP','이어 달리기','play','primary')}${button('newGP','새 경기 설정',null,'secondary')}</div><p class="dim">새 그랑프리를 주행하고 저장하면 이 기록이 교체돼.</p>`,'진행 중인 그랑프리');break;
   }
   case 'resumeGP':{let r=read('gp23',null);v.g=r.g;v.draft=r.draft;v.quick=true;v.mode='race';launch();break}
   case 'newGP':quick('quick');break;
   case 'time':quick(a);break;
   case 'goQuick':{
    const d=v.draft;
    const {team,track,ai,sky,percent,laps,paint,tune,field,position,rubber}=d;if(v.page==='time')v.lastTrack=track;store('quick-'+v.page,{team,track,ai,sky,percent,laps,paint,tune,field,position,rubber});
    v.g=C.begin(d);v.g.calendar=[d.track];v.g.single=true;C.weekend(v.g,d.sky);
    if(v.page==='time'){v.g.week.tune=d.tune;v.g.week.sky=d.sky||'dry';v.mode='time';launch(b==='now')}
    else{v.g.week.tune=d.tune;C.timeTrial(v.g,'qual');v.mode='race';screen('brief')}break;
   }
   case 'page':v.teamBoard=0;screen(b);break;
   case 'board':v.teamBoard=n;change();break;
   case 'week':
    if(b==='setup'&&!v.quick&&C.lock(g)&&!g.week.pitStart)break;
    if(b==='setup'&&g.week.tune){g.week.tune.fw=g.week.tune.rw=22+6*value}
    g.week[b]=value;save();change();break;
   case 'box':g.week.autoPit=!!n;g.week.boxLap=n;save();change();break;
   case 'drive':
    setDrive(n);settings();break;
   case 'instant':{
    v.quick=true;v.draft={...draft(),team:2,track:21,...read('quick-time',{})};v.page='time';act('goQuick:now');break;
   }
   case 'brief':v.mode=b;screen('brief');break;
   case 'launch':launch();break;
   case 'resumeRun':v.mode=b;launch();break;
   case 'sim':v.mode=b;
    if(Racing.field(b)){
     const cp=g.checkpoint;
     modal('sim',`<p>${cp?cp.lap+'랩에 저장한 지점부터':C.sessionLaps(g,b)+'랩 경기를'} 끝까지 진행하고 결과를 저장해.</p><div class="buttonrow">${button('simulate','결과 계산','skip','primary')}${button(cp?'hide':'brief:'+b,cp?'취소':'전략 설정',null,'secondary')}</div>`,b==='race'?'결승 시뮬레이션':'스프린트 시뮬레이션');
    }
    else simulate();break;
   case 'simulate':simulate();break;
   case 'qualResult':case 'sqResult':case 'sprintResult':screen(a);break;
   case 'archive':v.archive=g.results[n];screen('archive');break;
   case 'preview':modal('preview',`${U.map(n)}<p>${circuits[n].turns}개 코너 · DRS ${circuits[n].drs.length}곳 · ${C.lapsFor(g,circuits[n])}랩</p><p>${circuits[n].tip}</p>`,circuits[n].city+' · '+circuits[n].en);break;
   case 'install':if(C.install(g,n)){save();change();notify(Grid.upgrade[n][0]+' 제작 시작')}else notify('남은 라운드, 중복 개발 또는 개발 한도를 확인해 줘.');break;
   case 'train':if(C.train(g,n)){save();change();notify(C.skills[n]+' 훈련 완료')}break;
   case 'advance':C.advance(g);save();screen(g.phase);break;
   case 'reply':C.answer(g,n);save();screen('hub');break;
   case 'final':screen('final');break;
   case 'transfer':v.draft={team:g.team,mate:g.mate,paint:g.paint};screen('transfer');break;
   case 'sign':if(C.next(g,v.draft.team,v.draft.mate)){save();screen('hub');notify(`시즌 ${g.year} · ${teams[g.team].name} 계약 체결`)}break;
  }
 }
 let lastClick='',clickTime=-Infinity;
 document.addEventListener('click',e=>{
  if(v.page==='race')return;
  if(e.target===overlay){act('hide');return}
  const el=e.target.closest('[data-act]');if(el&&!el.disabled){
   const now=performance.now(),raw=el.dataset.act;
   if(lastClick===raw&&now-clickTime<150)return;
   lastClick=raw;clickTime=now;act(raw)
  }
 });
 document.addEventListener('input',e=>{
  if(e.target.dataset.bay&&v.page==='garage'){BayUI.update(v,e.target,refreshBay);return}
  if(e.target.dataset.control){
   const key=e.target.dataset.control,x=e.target.type==='checkbox'?e.target.checked:+e.target.value;
   const p=D.profile(4,{...v.pref.controls,[key]:x});v.pref.custom=p;D.bind(v.pref,p);savePrefs();
   if(e.target.type==='range')e.target.nextElementSibling.textContent=x+'%';
   document.getElementById('presetName').textContent='CUSTOM';document.getElementById('presetTip').textContent='항목을 조절하면 이 설정이 자동으로 저장돼.';
   for(const b of overlay.querySelectorAll('[data-preset]'))b.setAttribute('aria-pressed',b.dataset.preset==='4');
   return
  }
  if(!v.modal&&v.page==='profile'){readFields();$('nameView').textContent=v.draft.name||'Rookie';$('numberView').textContent=pad(v.draft.number)}
 });
 document.addEventListener('change',e=>{if(e.target.dataset.display){v.pref[e.target.dataset.display]=+e.target.value;Director.layout(v.pref);savePrefs();return}
  if(e.target.id==='position9'){v.draft.position=+e.target.value;return}
  if(e.target.id==='laps9'){v.draft.laps=clamp(Math.trunc(+e.target.value)||1,1,78);v.draft.percent=0;e.target.value=v.draft.laps;return}
  if(e.target.id==='boxLap'){act('box:'+e.target.value);return}if(e.target.id==='team'){v.draft.team=+e.target.value;change()}});
 document.addEventListener('keydown',e=>{
  if(document.getElementById('photodesk'))return;
  if(v.page==='race'||v.busy||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'){e.preventDefault();if(v.modal){act('hide');return}
   if(['INPUT','SELECT'].includes(e.target.tagName)){e.target.blur();return}
   let back={garage:'bayBack',choose:'profile',profile:'home',transfer:'final',quick:'home',time:'home',hub:'home',brief:v.quick?'quick':'page:hub',driver:'page:hub',standings:v.g?.champ?'final':'page:hub',calendar:'page:hub',rnd:'page:hub',archive:'page:calendar',qualResult:'page:hub',sqResult:'page:hub',sprintResult:'page:hub'};
   if(back[v.page])act(back[v.page]);return}
  if(['INPUT','SELECT','TEXTAREA','SUMMARY'].includes(e.target.tagName))return;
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



