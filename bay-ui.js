"use strict";
globalThis.BayUI=(()=>{
 const {teams,clamp}=Grid,{button,esc}=UI,W=Works;
 const poses=[[-.94,1.05,5.29,0,.25,.61,1.33],[2.35,1.37,4.62,0,-.15,.67,1.17],[1.57,.84,3.7,0,.06,.56,1.16],
 [-.71,.49,1.92,0,2.38,.23,1.38],[.47,1.55,1.45,0,.18,.52,1.5],[2.62,.45,2.24,0,-2.18,.39,1.35],[-.23,2.02,5.83,0,-.74,1.03,.93],[.74,1.65,3.65,0,0,1.15,1.16],[-1.57,1.37,2.35,4.31,3.79,1.14,1.44]];
 const options=(list,n)=>list.map((name,i)=>`<option value="${i}" ${i===n?'selected':''}>${esc(name)}</option>`).join('');
 const canvas=(where='miniBay')=>`<div class="${where} bay"><div id="bayCanvas"></div><div class="bayLoad" id="bayLoad" role="status">메뉴 준비　1 / 3</div>${where==='miniBay'?'':'<div class="cameraBar"><select id="bayShot" aria-label="개러지 시점"></select><button id="camLock"></button><button id="bayPhoto" aria-label="개러지 사진 저장">'+UI.icon('camera',16)+'</button></div>'}</div>`;
 const source=v=>v.page==='menu'?v.slots[v.slot]:v.page==='garage'&&v.fresh?v.draft:v.g;
 function person(v){
  const g=source(v),team=v.page==='garage'?v.bayTeam:g?.team??2;
  const d=v.page==='garage'?(v.compareBay?v.reference:v.editWorks).teams[team]:W.home(g);
  const home=g?.team===team,track=g?.week?Career.circuit(g)?.i:0;
  const rows=home&&v.lastRace?.me?.team===team?v.lastRace.book?.best?.rows:null;
  const trace=rows?.length>12?Array.from({length:181},(_,i)=>{
   const a=rows[Math.round(i*(rows.length-1)/180)];
   return [a[2]/105,a[5],a[3]]
  }):null;
  const fittedParts=home&&g?.week?Career.roster(g).find(d=>d.id==='me')?.fittedParts:undefined;
  return {...d,team,trace,fittedParts,palmares:home?[g.titles||0,g.wins||0,Math.max(0,(g.podiums||0)-(g.wins||0)),g.poles||0]:[0,0,0,0],driver:home?g.name:'Rookie',no:home?g.number:27,livery:home?g.paint:0,track,tire:g?.week?.tire??1,cfg:Engineering.setup(g?.week?.tune,g?.week?.setup??0)}
 }
 function editor(v){
  const d=person(v),w=v.editWorks,l=w.teams[v.bayTeam],t=teams[d.team];
  const select=(k,title,list,n=l[k],off=false)=>`<label>${title}<select data-bay="${k}" ${off?'disabled':''}>${options(list,n)}</select></label>`;
  const bool=(k,title)=>`<label>${title}<input data-bay="${k}" type="checkbox" ${l[k]?'checked':''}></label>`;
  const tone=(k,title)=>`<label>${title}<input type="color" data-bay="${k}" value="${l[k]}"></label>`;
  const dim=(k,title,min,max,unit,step)=>`<label>${title}<input data-bay="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${l[k]}"><output>${l[k]}${unit}</output></label>`;
  const levels=(names,k)=>names.map((title,i)=>select(k+i,title,[1,2,3,4,5].map(a=>'LV　'+a),l[k][i]-1)).join('');
  const grade=k=>l[k].every(n=>n===l[k][0])?l[k][0]:0;
  const fx=W.effects({works:w},d.team);
  return `<div class="bayEditor" style="--team:${t.color}">
  <section class="bayControls"><div class="bayHead"><button class="ib" data-act="bayBack" aria-label="돌아가기">${UI.icon('left')}</button>
  <div><small>${esc(t.en.toUpperCase())}　 /　${Engineering.teams[d.team][0]}</small><h1>팀 개러지</h1></div></div>
  <div class="bayFields">
   ${v.fresh?select('world','커리어 환경',['REALISTIC','BALANCED','CUSTOM'],w.world)+select('team','편집할 팀',teams.map(t=>t.name),v.bayTeam):''}
   ${select('linked','시설 효과',['VISUAL ONLY','CAREER LINKED'],+w.linked)}
   <p class="dim">${fx?'피트 작업 '+(fx.pit>=0?'+':'')+fx.pit.toFixed(2)+'초　·　연구 비용 '+Math.round(100-8*fx.rd)+'%　·　생산 일정 '+(fx.delay>0?'+':'')+fx.delay+'전':'시설 변경은 외관에만 반영돼. 팀별 초기 등급은 게임용 추정치야.'}</p>
   ${select('level','개러지 등급',['개별 설정',...W.grades.map((x,i)=>(i+1)+' · '+x)],grade('pit'))}
   ${select('style','인테리어',W.styles)}
   <details><summary>피트 장비　/　12</summary>${levels(W.names,'pit')}</details>
   <details><summary>팀 본사　/　11</summary>${select('allHQ','본사 일괄',['개별 설정','1','2','3','4','5'],grade('hq'))}${levels(W.hq,'hq')}</details>
   <details><summary>색상과 마감</summary>${tone('paint','팀 컬러')+tone('second','보조색')+tone('trim','강조색')+tone('floor','바닥 색상')}
    ${select('finish','바닥',['폴리싱','매트','새틴'])+select('wall','벽면',['흑연','알루미늄','카본'])+select('lights','조명',['스트립','광폭','그리드'])}
    ${dim('light','밝기',45,140,'%',1)+dim('temp','색온도',3000,7500,' K',100)}</details>
   <details><summary>장비 배치와 이름표</summary>
    ${select('display','모니터',['일렬','교차','확장'])+select('cab','공구함',['스틸','블랙','보조색'])+select('table','작업대',['스틸','보조색','블랙'])+select('rack','타이어 랙',['안쪽','입구','팀 컬러'])}
    ${select('logo','팀 워드마크',['가운데','오른쪽','숨김'])+select('flag','국가',W.flags)+bool('name','드라이버 이름')+bool('number','차량 번호')}</details>
   <details open><summary>미리보기</summary>${bool('car','차량 표시')+bool('crew','크루 표시')+select('facing','전시 방향',['피트레인','차고 안쪽'])}</details>
   <div class="buttonrow">${button('lab','차량 분해실',null,'secondary sm')+button('bayStore','프리셋 저장',null,'secondary sm')+button('bayLoad','불러오기',null,'secondary sm')+button('bayReset','팀 기본값',null,'secondary sm')}</div>
  </div><div class="buttonrow bayCommit">${button('bayCompare',v.compareBay?'변경 후 보기':'변경 전 보기',null,'secondary')+button('bayApply',v.fresh?'커리어 시작':'저장하고 복귀')}</div></section>
  <section class="bayStage">${canvas('fullBay')}<div class="bayCaption"><b>${v.compareBay?'변경 전　/　':''}${esc(t.en)}　·　${Engineering.teams[d.team][0]}</b><span>드래그 회전　 /　 휠 확대　 /　 Shift + 드래그 이동</span></div></section>
  </div>`
 }
 // Local equipment shots depend on rack and facility positions. Keep the
 // original nine camera IDs in existing career and global preferences.
 function stations(d){
  const out=[['데이터 작업대',[.82,1.576,1.34,-.458,-4.554,1.264,1.36]],
    ['타이어 랙',[1.019,1.134,1.784,-4.115,d.rack===1?.183:-1.98,.89,1.28]]];
  if(d.pit[5]>=2)out.push(['예비 부품 수레',[.235,1.19,2.263,-2.59,-3.65,.961,1.24]]);
  if(d.pit[0]>=3)out.push(['냉각 팬',[-.712,.88,1.61,2.89,2.26,.641,1.43]]);
  return out;
 }
 let cv,view,quality,timeout,unmount,paint;
 function dispose(){view?.destroy();view=null;cv=null}
 function stop(force=false){
  unmount?.();unmount=null;paint=null;clearTimeout(timeout);
  if(force)dispose();else if(view)timeout=setTimeout(dispose,9000)
 }
 function mount(v,savePrefs){
  const box=document.getElementById('bayCanvas');if(!box)return;
  if(document.hidden&&view)stop(true);
  const $=id=>document.getElementById(id),status=$('bayLoad'),lock=$('camLock'),list=$('bayShot'),edit=v.page==='garage',mini=!lock;
  const config=()=>person(v);
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let d=config(),cam=mini?0:edit?d.cam:v.pref.bayShot??d.cam,auto=!mini&&(edit?d.auto:v.pref.bayAuto??d.auto)&&!reduced;
  const shots=()=>edit?stations(d):[];
  const destination=()=>poses[cam]||shots()[cam-poses.length]?.[1]||poses[0];
  let timer,dead=false,dirty=true,then=performance.now(),clock=0,counter=0,mixStart=-10,pose=[...poses[cam]],prev=pose;
  const held=new Set(),walking=()=>cam===7&&!auto&&!mini;
  const keys=e=>{
   if(e.type==='keyup'){held.delete(e.code);return}
   if(!walking()||v.modal||e.altKey||e.ctrlKey||e.metaKey||!['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE'].includes(e.code)||e.target.tagName==='INPUT')return;
   e.preventDefault();if(!held.has(e.code)){held.add(e.code);mixStart=-10;wake()}
  };
  const resetKeys=()=>held.clear();
  function moveCamera(side,along,up,turn=0,pitch=0){
   const [a,h,r,x,z,y,lens,dx=0,dz=0]=pose,s=Math.sin(a),c=Math.cos(a);
   const X=clamp(x+dx+s*r+side*c-along*s,-4.65,4.65),Z=clamp(z+dz+c*r-side*s-along*c,-4.31,5.8);
   const H=clamp(h+up,.22,3.36),A=a+turn;
   pose=[A,H,r,X-r*Math.sin(A),Z-r*Math.cos(A),H+clamp(y-h+pitch,-4.2,4.2),lens];dirty=true
  }
  function sync(){
   if(!lock)return;
   const caption=document.querySelector('.bayCaption span');
   if(caption)caption.textContent=walking()?'WASD 이동　 /　 Q E 높이　 /　 드래그 시선　 /　 휠 줌':'드래그 회전　 /　 휠 확대　 /　 Shift + 드래그 이동';
   lock.textContent=auto?'시점 고정':'자동 이동';lock.setAttribute('aria-pressed',String(!auto));list.value=cam
  }
  function remember(){
   if(edit){const a=v.editWorks.teams[v.bayTeam];if(cam<poses.length)a.cam=cam;a.auto=auto}
   else {v.pref.bayAuto=auto;v.pref.bayShot=cam;savePrefs()}
   sync()
  }
  function change(id,anim=true){
   const cut=reduced||!anim||cam>=poses.length||id>=poses.length||walking()||id===7;
   held.clear();prev=pose.slice();cam=id;counter=0;mixStart=cut?-10:clock;dirty=true;sync();
   if(cut)pose=[...destination()];
   else {
    // Start the blend where the user left the panned view and orbit the short way around.
    prev[3]+=prev[7]||0;prev[4]+=prev[8]||0;
    prev[0]+=Math.round((poses[cam][0]-prev[0])/(2*Math.PI))*2*Math.PI;
   }
  }
  if(lock){$('bayPhoto').onclick=()=>{if(view&&cv){view.workshop(d,pose,clock);Director.saveFrame(cv,'Garage')}};list.innerHTML=options([...W.shots,...shots().map(x=>x[0])],cam);sync();lock.onclick=()=>{auto=!auto;counter=0;mixStart=-10;if(auto&&cam>=7)change(0,false);remember();wake()};list.onchange=()=>{auto=false;change(+list.value);remember();wake()}}
  function wake(){if(!dead&&view){dirty=true;clearTimeout(timer);timer=setTimeout(frame,0)}}
  function fail(err){
   console.warn(err);dispose();status.hidden=false;status.innerHTML='3D 개러지를 불러오지 못했어. '+button('bayRetry','다시 시도',null,'secondary sm');box.classList.add('carFallback')
  }
  function frame(){
   if(dead||!view||document.hidden)return;
   if(v.modal==='carLab'){held.clear();then=performance.now();timer=setTimeout(frame,180);return}
   let now=performance.now(),step=Math.min(.15,(now-then)/1000);then=now;clock+=step;counter+=step;
   if(auto&&counter>12)change((cam+1)%7);
   if(mixStart>=0){
    let t=Math.min(1,(clock-mixStart)/3.6);const k=t*t*(3-2*t);
    pose=poses[cam].map((v,i)=>prev[i]+(v-prev[i])*k);
    const edge=Math.sin(Math.PI*k);
    if(Math.abs(poses[cam][0]-prev[0])>1.4||poses[cam][2]+prev[2]<5)pose[1]+=.96*edge;
    if(t===1)mixStart=-10;dirty=true
   }else if(auto){pose[0]=poses[cam][0]+.044*Math.sin(counter*.45);dirty=true}
   if(walking()&&held.size&&!v.modal){
    const speed=step*2.44,key=k=>held.has('Key'+k)?speed:0;
    moveCamera(key('D')-key('A'),key('W')-key('S'),key('E')-key('Q'))
   }
   if(dirty||(d.crew&&!mini)){
    try{view.workshop(d,pose,clock);status.hidden=true;dirty=false}catch(e){fail(e);return}
   }
   if(auto||mixStart>=0||d.crew&&!mini||walking()&&held.size)timer=setTimeout(frame,Math.max(5,1000/(v.pref.bayRate===1?12:20)-(performance.now()-now)))
  }
  function begin(){
   if(dead||document.hidden)return;
   const q=(v.pref.bayQuality??3)===3?(v.pref.quality??2):v.pref.bayQuality;
   try{
    if(!view||q!==quality){
     dispose();cv=document.createElement('canvas');quality=q;box.replaceChildren(cv);
     view=RaceView.init(cv,{garage:true,t:{scene:'park'},opts:{paint:d.livery,number:d.no},time:0,cars:[]},q);
     if(!view?.workshop)throw Error('WebGL 2 required')
    }else box.replaceChildren(cv);
    cv.setAttribute('aria-label','팀 개러지 3D 미리보기');
    cv.onpointerdown=cv.onpointermove=cv.onwheel=null;
    if(!mini){
     let x,z;
     cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);x=e.clientX;z=e.clientY;auto=false;mixStart=-10;remember()};
     cv.onpointermove=e=>{
      if(!cv.hasPointerCapture(e.pointerId))return;
      if(walking())moveCamera(0,0,0,(x-e.clientX)*.006,(z-e.clientY)*.009);
      else if(e.shiftKey){pose[7]=clamp((pose[7]||0)+(x-e.clientX)*.009,-3.8,3.8);pose[8]=clamp((pose[8]||0)+(z-e.clientY)*.009,-4,4)}
      else{pose[0]+=(x-e.clientX)*.008;pose[1]=clamp(pose[1]+(e.clientY-z)*.008,.14,3.45)}
      x=e.clientX;z=e.clientY;wake()
     };
     cv.onwheel=e=>{e.preventDefault();if(auto) {auto=false;remember()}mixStart=-10;if(walking())pose[6]=clamp(pose[6]*Math.exp(-e.deltaY*.001),.68,2.75);else pose[2]=clamp(pose[2]*Math.exp(e.deltaY*.001),.65,6.2);wake()}
    }
    status.textContent='차량 준비　2 / 3';timer=setTimeout(frame,10)
   }catch(e){fail(e)}
  }
  const onVisible=()=>{clearTimeout(timer);if(!document.hidden){if(cv?.parentNode===box&&view)wake();else begin()}};
  const ro=new ResizeObserver(()=>{if(cv?.parentNode===box)wake()});ro.observe(box);
  document.addEventListener('visibilitychange',onVisible);
  if(!mini){window.addEventListener('blur',resetKeys);window.addEventListener('keydown',keys);window.addEventListener('keyup',keys)}
  paint=()=>{const prev=d;d=config();if(cam>=poses.length&&d.rack!==prev.rack)pose=[...destination()];wake()};
  timer=setTimeout(begin,48);
  unmount=()=>{dead=true;window.removeEventListener('blur',resetKeys);window.removeEventListener('keydown',keys);window.removeEventListener('keyup',keys);clearTimeout(timer);ro.disconnect();document.removeEventListener('visibilitychange',onVisible);if(cv){cv.onpointerdown=cv.onpointermove=cv.onwheel=null;cv.remove()}}
 }
 function update(v,el,refresh){
  const k=el.dataset.bay,x=el.type==='checkbox'?el.checked:el.type==='color'?el.value:+el.value,w=v.editWorks,a=v.bayTeam,d=w.teams[a];
  const m=k.match(/^(pit|hq)(\d+)$/);
  if(m)d[m[1]][+m[2]]=x+1;
  else if(k==='world')v.editWorks=x===2?{...w,world:x}:W.map({world:x,linked:w.linked});
  else if(k==='team')v.bayTeam=x;
  else if(k==='linked')w.linked=!!x;
  else if(k==='level'||k==='allHQ'){if(x)d[k==='level'?'pit':'hq'].fill(x)}
  else if(k==='style'&&x!==5){w.teams[a]={...W.defaults(a,w.world,x),pit:d.pit,hq:d.hq,cam:d.cam,auto:d.auto,flag:d.flag}}
  else {
   d[k]=x;
   if(!['number','car','crew','name','flag','facing'].includes(k)){d.style=5;document.querySelector('[data-bay="style"]').value=5}
   if(el.type==='range')el.nextElementSibling.textContent=x+(k==='temp'?' K':'%');
   if(!v.compareBay){paint?.();return}
  }
  if(m||k==='allHQ'||k==='level'){w.world=2}
  v.compareBay=false;refresh()
 }
 return {editor,mount,stop,canvas,update,options};
})();
