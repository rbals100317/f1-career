"use strict";
globalThis.Inspection=(()=>{
 // name, purpose, orbit, focus point, per-axis travel in metres or ratio.
 const groups=[
  ['프런트윙','플랩과 메인플레인이 앞축의 공력 하중을 만든다.',-.56,.32,2.23,[0,.24,2.59],1],
  ['엔진 커버','상부 덮개와 사이드포드를 열어 V6, 냉각 계통과 기어박스를 확인한다.',-1.15,.55,2.36,[0,.42,-.84],1],
  ['리어윙','지지대, 메인플레인과 가동 플랩을 함께 들어낸다.',2.6,.25,2.75,[0,.79,-2.52],1],
  ['플로어','터널과 디퓨저가 차체 하부의 압력을 낮춘다.',1.8,-.66,1.05,[0,.04,-.18],1],
  ['휠','차축 방향으로 분리하면 브레이크 디스크와 업라이트가 드러난다.',1.13,.27,3.43,[.74,.37,1.76],.775],
  ['스티어링 휠','퀵 릴리스 방향으로 분리해 컬럼과 패들을 살펴본다.',-2.56,.78,3.98,[0,.81,.28],1],
  ['노즈콘','전방 충격 흡수 구조와 프런트윙 연결부를 확인한다.',-.94,.2,2.43,[0,.43,2.42],1]
 ];
 // Same local-space vectors as the seven service channels in lighting.js.
 // The camera target is a live vector so zoom and free rotation stay intact.
 const travel=[[0,-.04,.92],[0,1.05,.24],[0,.46,-.82],[0,-.57,0],[1,0,0],[0,.56,.28],[0,.21,.44]];
 const studies=[
  ['파워유닛',1,-1.13,.622,2.87,[0,.447,-1.074],0,[1],'커버를 열면 V6, 배기 매니폴드와 냉각 배관이 드러난다. 내부 배치는 추정이다.'],
  ['브레이크',4,.74,.32,5.22,[.744,.367,1.75],0,[4],'휠을 분리해 허브와 브레이크 디스크의 결합부를 확인한다.'],
  ['서스펜션',4,.55,.34,4.21,[.451,.338,1.647],2,[4],'휠을 분리한 채 앞축의 압축과 이완에 따른 링크 움직임을 확인한다.'],
  ['DRS',2,2.72,.345,3.12,[0,.805,-2.332],1,[],'리어윙 플랩이 회전할 때 중앙 액추에이터가 움직이는 과정을 보여 준다.'],
  ['콕핏',5,.62,1.15,4.44,[0,.686,.147],3,[],'조향에 맞춰 회전하는 스티어링 휠과 양손의 접촉을 확인한다.'],
  ['밑면',3,1.571,-1.555,1.24,[0,.063,-.28],0,[],'플랭크, 금속 스키드와 디퓨저 채널을 아래에서 확인한다.']
 ];
 const options=list=>list.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
 const markup=()=>`<div id="inspect10">
 <div class="study10" role="group" aria-label="내부 구조와 작동 관찰"><span>상세 관찰</span>${studies.map(([name],i)=>'<button type="button" id="study10-'+i+'" aria-pressed="false">'+name+'</button>').join('')}<button id="upgrade121" type="button" title="외형 비교 · 파워 유닛 / 공기역학 / 섀시 / 에너지 회수" hidden>커리어 부품 비교</button><button id="freeze10" hidden>일시 정지</button></div>
 <div class="benchOps"><select id="axis10" aria-label="분해할 부품">${options(groups.map(x=>x[0]))}</select>
 <input type="range" id="pull10" min="0" max="100" value="0" aria-label="부품 분리 거리"><output id="read10" for="pull10">0%</output>
 <button id="take10">분리</button><button id="focus10">근접 보기</button><button id="open10">전체 분해</button><button id="join10">원위치</button>
 <select id="demo10" aria-label="기계 작동">${options(['정지','DRS 작동','서스펜션 작동','좌우 조향','차체 회전'])}</select>
 <select id="light10" aria-label="조명">${options(['중성 조명','웜 톤','역광','곡면 검사'])}</select><button type="button" id="studyGPU12" hidden>렌더러 비교 · 광선 추적</button></div>
 <div class="note10"><span id="purpose10"></span><span class="meshInfo121"><select id="level121" aria-label="차량 모델 세부 단계" title="분석실 전용 · 주행 중에는 거리별 자동 전환">${options(['LOD 0 · 근접','LOD 1 · 근거리','LOD 2 · 일반','LOD 3 · 중거리','LOD 4 · 원거리','LOD 5 · 배경'])}</select><span id="active121"></span><span id="counts10"></span></span></div>
 <details id="local10"><summary>외부 모델　·　<span id="current10">기본 차량</span></summary>
 <div class="benchOps"><input id="file10" aria-label="모델 파일" type="file" accept=".glb,.gltf,.bin" multiple><button id="restore10">기본 모델 복원</button><a id="source121" target="_blank" rel="noopener" href="https://rbals100317.github.io/f1-career/models.html">온라인 차량 제작실 ↗</a><output id="status10" aria-live="polite"></output></div>
 <small>같은 팀·경기 사양의 GLB 여러 개를 선택하면 거리에 따라 LOD 0~5가 전환돼. MASTER는 단독으로, glTF는 BIN과 함께 열어 줘. 보조 UV를 유지해야 가동 부품이 연결돼. 외부 이미지와 스킨은 지원하지 않아. 이 브라우저에만 저장돼.</small></details></div>`;
 function connect({$,aux,model,pose,setPose,draw,reload}){
  const val=id=>+$(id+'10').value,states=Array(groups.length).fill(0),goal=states.slice();
  let raf,stop=false,clock=0,last=0,changed=false,study=-1,track=-1,frozen=false;
  const target=[0,0,0];
  const presets=[...document.querySelectorAll('.labDialog button[data-lab]')];
  const team=()=>+$('carPick').value;
  let studio12;
  if(globalThis.Study12&&model?.kind==='3D'){
   $('studyGPU12').hidden=false;
   $('studyGPU12').onclick=()=>{
    if(raf){cancelAnimationFrame(raf);raf=null}
    draw();
    studio12=Study12.open(model.stats.study12,aux.me,+$('eventPick').value,aux.opts.number,[...pose()],()=>{
     studio12=null;
     if(!stop){last=0;wake()}
    });
   };
  }
  const fixed=()=>{const m=Parts10.get(team());return m&&!m.live};
  function resetMode(){
   last=clock=0;frozen=false;
   $('freeze10').textContent='일시 정지';
   $('freeze10').hidden=!val('demo');
  }
  function help(){
   const i=val('axis'),g=groups[i];
   const view=studies[study],off=!!fixed();
   $('purpose10').textContent=off?'고정 형상 모델은 조립 동작을 지원하지 않아.':view?view[0]+'　/　'+view[7]:g[0]+'　/　'+g[1];
   const amount=Math.round(goal[i]/g[6]*100);
   $('pull10').value=amount;$('read10').textContent=amount+'%';
   $('take10').textContent=goal[i]>0?'장착':'분리';
   for(const id of ['pull','take','open'])$(id+'10').disabled=off;
   studies.forEach((_,j)=>{
    const b=$('study10-'+j);b.setAttribute('aria-pressed',String(j===study));b.disabled=off;
   });
  }
  function info(){
   const m=Parts10.get(team());
   $('source121').href='https://rbals100317.github.io/f1-career/models.html?team='+team()+'&round='+Number($('eventPick').value);
   $('current10').textContent=!m?'기본 차량':m.name+(m.variants?' · 자동 LOD '+Parts10.choices(m).map(v=>v.lod).join(' / '):'')+' · '+(m.live===m.vertices?'가동 부품 연결':m.live?'일부 연결':'고정 형상')+' · '+new Date(m.version).toLocaleString('ko-KR');
   $('restore10').disabled=!m;
   for(const i of [1,2,3])$('demo10').options[i].disabled=!!fixed();
   if(fixed()&&(study>=0||track>=0||states.some(Boolean)||goal.some(Boolean)||[1,2,3].includes(val('demo')))){
    track=study=-1;goal.fill(0);states.fill(0);$('demo10').value='0';
    resetMode();setPose([1.02,.265],1);draw();
   }
   help();
  }
  function follow(){
   if(track<0)return;
   for(let j=0;j<3;j++)target[j]=groups[track][5][j]+states[track]*travel[track][j];
  }
  function custom(){presets.forEach(b=>b.classList.remove('active'))}
  function fit(){
   $('level121').value='0';
   custom();study=-1;track=val('axis');follow();
   const [,,a,b,z]=groups[track];setPose([a,b],z,target);help();draw();
  }
  function observe(j){
   const [,i,a,b,z,t,demo,pull]=studies[j];
   $('level121').value='0';custom();track=-1;study=j;
   goal.fill(0);for(const k of pull)goal[k]=groups[k][6];
   $('axis10').value=i;$('demo10').value=demo;
   setPose([a,b],z,[...t]);resetMode();help();wake();
  }
  function leave(){track=study=-1;help()}
  presets.forEach(b=>b.addEventListener('click',leave));
  studies.forEach((_,i)=>$('study10-'+i).onclick=()=>observe(i));
  function frame(ms){
   if(stop)return;
   const dt=Math.min(.05,Math.max(0,(ms-(last||ms-16))*.001));last=ms;if(!frozen)clock+=dt;raf=null;
   let dirty=false;
   for(let i=0;i<states.length;i++){
    const delta=goal[i]-states[i];
    states[i]+=Math.sign(delta)*Math.min(Math.abs(delta),dt*1.64);
    if(Math.abs(delta)>.0001)dirty=true;
   }
   follow();
   if(!frozen&&val('demo')===4)pose()[0]+=dt*.25;
   draw();if(dirty||!frozen&&val('demo'))wake()
  }
  function wake(){if(!raf&&!stop)raf=requestAnimationFrame(frame)}
  function prepare(c){
   const demo=val('demo'),w=Math.sin(clock*2.55);
   aux.lightMode=val('light');aux.time=clock;
   if(!demo||demo===4)return {...c,explode:states};
   const v={...c,explode:states,wheels:c.wheels.map(x=>({...x}))};
   if(demo===1)v.flap10=Math.min(1,Math.max(0,.5+1.74*w));
   if(demo===2)for(const t of v.wheels)t.travel+=.038*Math.sin(clock*3.4+(t.x>0?1.7:0)+t.z*.9);
   if(demo===3){
    v.roadAngle=w*.366;
    for(const t of v.wheels)if(t.z>0)t.steerAngle=Math.atan(Math.tan(v.roadAngle)/(1-t.x*Math.tan(v.roadAngle)/v.design.wb))
   }
   return v;
  }
  function set(n){const i=val('axis');study=-1;goal[i]=n*groups[i][6];help();wake()}
  $('axis10').onchange=()=>{study=-1;if(track>=0)fit();else help()};
  $('take10').onclick=()=>set(goal[val('axis')]>0?0:1);
  $('focus10').onclick=fit;
  $('pull10').oninput=()=>set(val('pull')*.01);
  $('demo10').onchange=()=>{study=-1;resetMode();help();wake()};
  $('freeze10').onclick=()=>{
   frozen=!frozen;last=0;$('freeze10').textContent=frozen?'계속 재생':'일시 정지';wake();
  };
  $('level121').onchange=draw;
  $('light10').onchange=draw;
  $('open10').onclick=()=>{$('level121').value='0';custom();groups.forEach((g,i)=>goal[i]=g[6]);setPose([-.944,.41],.743);leave();wake()};
  $('join10').onclick=()=>{$('level121').value='0';custom();goal.fill(0);$('demo10').value='0';setPose([1.02,.265],1);resetMode();leave();wake()};
  async function swap(files){
   const k=team(),output=$('status10'),input=$('file10');
   $('restore10').disabled=input.disabled=$('carPick').disabled=true;
   output.textContent=files?'메시 검증 중…':'기본 모델 복원 중…';
   try{
    const m=files?await Parts10.parseSelection(files,k,(i,n)=>output.textContent='모델 검증 중　'+i+' / '+n):null;
    if(stop)return;
    const saved=await Parts10.apply(k,m);changed=true;
    if(stop)return;
    output.textContent=(saved?'저장됨':'이번 실행에만 적용됨')+(m?.variants?' · '+(m.variants.length+1)+'단계 연결':'')+(m?.textures?' · 외부 이미지 생략':'')+(m&&m.live!==m.vertices?' · 일부 동작 제한':'');
    reload();
   }catch(e){output.textContent='적용 실패　'+e.message}
   finally{if(!stop){input.value='';input.disabled=$('carPick').disabled=false;info()}}
  }
  $('file10').onchange=e=>{if(e.target.files.length)swap(Array.from(e.target.files))};
  $('restore10').onclick=()=>swap(null);
  $('eventPick').addEventListener('change',info);
  $('carPick').addEventListener('change',()=>{$('status10').textContent='';info()});
  Parts10.ready.then(()=>{if(!stop){info();draw()}});
  info();
  return {prepare,refresh:()=>{$('counts10').textContent=(model?.stats?.triangles||0).toLocaleString('ko-KR')+' TRI'},close(){stop=true;studio12?.close();cancelAnimationFrame(raf);return changed}};
 }
 return {markup,connect};
})();
