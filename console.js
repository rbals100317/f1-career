"use strict";
globalThis.PitWall=(()=>{
 const {esc,seg,field,section,button,stat,tyre}=UI,{teams,tires,clamp,wrap}=Grid;
 const btn=(cmd,label,off=false)=>button(cmd,label,null,'secondary sm',off);
 const num=(a,n=1)=>Number.isFinite(a)?a.toFixed(n):'—';
 const line=(a,b)=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>';
 function settings(p){
  return [['radio','무전 빈도',['요청 위주','기본','자주']],['blind','사각지대 보조',['끔','켬']],['boxAid','그리드 보조',['끔','거리','전체'],2],
  ['fov','콕핏 시야각',['좁게','기본','넓게']],['seat','시트 높이',['낮게','기본','높게']],['seatZ','시트 깊이',['앞','기본','뒤']],
  ['shake','진동',['끔','약','강']],['mirror','미러 해상도',['160','320','512']],['mirrorYaw','미러 방향',['안쪽','기본','바깥쪽']],['mirrorFov','미러 시야각',['좁게','기본','넓게']],['hz','미러 갱신',['10 Hz','20 Hz','40 Hz']],['spoken','엔지니어 음성',['자막','기기 음성 + 자막'],0]]
  .map(([k,label,opts,d])=>field(label,seg('pref:'+k,opts,p[k]??d??1))).join('');
 }
 function brief(g,m,pref={}){
  const w=g.week,run=Racing.field(m),fp=m==='practice',t=Grid.course(Career.circuit(g).i);
  if(!run)return '<div class="wallBox">'+field('주행 방식',seg('week:timed',['한 랩 압축','시간제'],+!!w.timed))+
   (w.timed?(fp?field('프로그램',seg('week:program',Sessions.goals,w.program??0)):'')+
    '<p>출차와 복귀는 P · 차고에서 세트와 연료 변경 · ] 배속'+(fp?' · Y 프로그램 · L 피드백':'')+'</p>':'')+'</div>';
  const a=Sessions.estimate(w.samples||[],w.tire,t,g.laps);
  return '<div class="wallBox">'+
   (pref.controls?.clutch===false?'<p>신호 중 E와 W를 누르고 소등 후 E 해제 · 패드 LB 클러치 / RT 가속</p>':'')+
   (t.code==='UAE'?field('일몰 진행',seg('week:compress',['실시간','경기 길이 맞춤'],w.compress??1)):'')+
   line(tyre(w.tire)+' '+(a.n?'유효 '+a.n+'랩':'팀 기본 추정'),Racing.fmt(a.pace)+' · '+num(a.lo,0)+'–'+num(a.hi,0)+'랩')+
   btn('samples','연습 분석')+btn('fit:'+clamp(Math.floor(a.life*.85),1,Math.max(1,g.laps-1)),'추천 정차 적용 · L'+clamp(Math.floor(a.life*.85),1,Math.max(1,g.laps-1)),g.laps<2||m==='sprint')+'</div>';
 }
 function samples(g){
  const w=g.week,arr=w.samples||[],t=Grid.course(Career.circuit(g).i),kit=w.kit,q=Workshop.compare(arr);
  return '<p class="dim">같은 컴파운드의 유효 랩에서 연료 감소 효과를 뺀 뒤 마모에 따른 시간 손실을 계산해. 표본이 적으면 범위가 넓어져.</p>'+
  [0,1,2,3,4].map(i=>{
   const a=Sessions.estimate(arr,i,t,g.laps);
   return line(tyre(i)+' '+a.n+' 랩 · '+Racing.fmt(a.pace),num(a.life)+'랩 ('+num(a.lo)+'–'+num(a.hi)+')')+
   '<p class="dim">연료 −'+num(a.fuelGain,3)+'초 / 마모 +'+num(a.loss,3)+'초 매 랩 · '+(a.laps.slice(-6).join(', ')||'팀 추정')+'</p>';
  }).join('')+section('기록과 제외 사유')+arr.slice(-24).map(r=>line(esc(r.key)+' '+tyre(r.tyre)+' '+Racing.fmt(r.time),num(r.fuel)+'kg / '+num(100*r.wear)+'% · '+esc(r.reason||'유효'))).join('')+
  section('신형 플로어 · 비교 주행')+(kit?'<p>'+esc(kit.reason)+' · 1세트 / '+esc(kit.owner)+'</p>'+
  (q?line(esc(q.old)+' → '+esc(q.fresh),num(q.delta,3)+'초 · '+(q.diff>2?'조건 차이 큼':'조건 유사')):'비교 랩 부족')+
  btn('vote:1','장착 찬성',Career.lock(g))+btn('vote:0','보류',Career.lock(g)):'<p class="dim">차량 개발에서 공력 부품을 발주하면 도착 주말에 비교할 수 있어.</p>')+
  (w.feedback||[]).slice(-6).map(report).join('');
 }
 const symptoms=['저속 언더스티어','고속 후미 불안','제동 쏠림','탈출 휠스핀'];
 function report(r){
  return '<p class="dim">'+r.d+'m '+['진입','중간','탈출'][r.phase]+' · '+symptoms[r.type]+' / '+r.speed+' km/h · 조향 '+num(r.steer,2)+' · 요 '+num(r.yaw,2)+' · '+num(r.temp)+'° · '+num(r.ride)+'mm · 접촉 '+num(r.bottom)+'N<br>'+esc(r.cause)+' / '+esc(r.counter)+'</p>';
 }
 function office(g){
  const d=Season.data(g),terms=d.terms;
  return section('계약 시장 · 가상 커리어',d.rating?'평가 '+d.rating:'관측 대기')+
   '<p class="dim">경기 후 팀별 필요 역량과 빈 시트를 갱신해. 계약은 시즌 결산에서 체결해.</p>'+
   terms.map(t=>line(teams[t.team].name+' · '+t.need,t.offered?t.years+'시즌 · P'+t.goal+' · '+(t.team===g.team?'재계약':'R'+(t.until+1)+'까지'):esc(t.reason))).join('')+
   '<p class="dim">목표 4회 연속 미달 시 재협상 · 먼저 의향을 보내면 협상 중 시트를 보류해.</p>'+
   terms.filter(t=>t.offered&&!t.filled).map(t=>btn('bid:'+t.team,teams[t.team].name+(d.bid===t.team?' 협상 중':' 협상'))).join('')+
   d.reviews.slice(-4).map(x=>line('R'+(x.round+1)+' · '+esc(x.reason),'예선 Δ '+num(x.qual,3)+'s / 귀책 '+x.fault)).join('')+
   section('기록과 관계')+d.events.slice(-8).reverse().map(e=>line(esc(e.track)+' L'+e.lap+' '+esc(e.who)+' '+(d.links[e.who]||0),esc(e.what)+' '+esc(e.remember||''))).join('')+
   (g.seats9?'<details><summary>시즌 '+g.year+' 명단 · 가상 커리어</summary>'+Grid.teams.map((t,i)=>line(t.name,Career.seats(g,i).map((p,j)=>i===g.team&&j!==g.mate?esc(g.name):esc(p.name)+' '+p.skill).join(' / '))).join('')+
   (g.changes9||[]).slice(-10).reverse().map(x=>line('S'+x.year+' · '+teams[x.team].name,esc(x.from)+' 은퇴 → '+esc(x.to))).join('')+'</details>':'')+
   '<details><summary>2023 개막 명단 / 가상 이적</summary>'+d.opening.map((a,i)=>line(teams[i].name,esc(a.join(' · ')))).join('')+d.moves.map(a=>line('S'+a.year,teams[a.from].name+' → '+teams[a.to].name)).join('')+'</details>';
 }
 function radio(s){
  return section('RACE ENGINEER')+'<div class="request">'+['전략 제안','앞차 페이스','뒤차 타이어','피트 복귀','강우 예측','차량 상태','팀메이트','수락','거절','한 랩 유예'].map((v,i)=>btn('ask:'+i,i+'　'+v)).join('')+'</div>'+
   s.radio.history.slice(0,4).map(h=>'<p>L'+h.lap+' · '+esc(h.line)+'</p>').join('');
 }
 function garage(s){
  const z=s.session,c=s.me;
  return '<div class="eyebrow">PIT LANE　 /　'+Racing.fmt(Math.max(.001,Math.ceil(Sessions.remaining(s))))+'</div><h2>주행 준비</h2>'+
   line('마지막 안전 출차까지',num(Math.floor(Sessions.remaining(s)-Sessions.safe(s,c)),0)+'s · 대기 '+z.queue.length+'대')+
   field('타이어',z.fixed?'지정 '+tyre(s.opts.tire):seg('compound',tires.map((a,i)=>tyre(i)),z.choice))+
   field('세트 · 누적 랩',seg('set',c.sets[z.choice].map((x,i)=>[i,(i+1)+'번 '+x+'L']),z.index))+
   field('출발 연료',seg('fuel',[6,10,16,24,42,65].map(i=>[i,i+' kg']),z.fuel))+
   (s.opts.mode==='practice'?field('주행 목표',seg('goal',Sessions.goals,z.goal)):'')+
   field('앞날개 보정',seg('trim',[-2,-1,0,1,2].map(i=>[i,i+'°']),c.flapDelta||0))+
   (z.kit&&s.opts.mode==='practice'?btn('spec','플로어 · '+(z.kit.owner==='me'?'신형':'기본')+' / 교환'):'')+
   '<div class="buttonrow">'+btn('exitGarage','P　출차')+btn('clock','배속 '+(s.fast||1)+'×')+btn('endRun',s.opts.mode==='practice'?'연습 종료':'결과까지 계산')+'</div>';
 }
 function radar(s){
  const r=Radar.read(s);
  return '<div class="radar"><b>강수 관측 / 60초 예상</b><span>'+r.eta+'</span>'+
   r.now.map((v,i)=>'<div>S'+(i+1)+' <i style="width:'+v*72+'%"></i><em style="left:'+(15+r.f[i]*72)+'%"></em></div>').join('')+
   '<span>슬릭 / 인터 / 웨트 손실 추정</span>'+r.costs[0].map((x,i)=>'<div>S'+(i+1)+'　'+r.costs.map(v=>num(v[i])).join(' / ')+' s</div>').join('')+'</div>';
 }
 function title(s){
  let x=s.book.board||Season.project(s);if(!x)return '';
  return section('잠정 순위 · 페널티 포함')+
  x.rows.slice(0,5).map((r,i)=>line('P'+(i+1)+' '+esc(r.id),r.score+' PT　−'+(x.rows[0].score-r.score))).join('')+
  x.teams.slice(0,3).map(r=>line(teams[r.id].name,r.score+' PT　−'+(x.teams[0].score-r.score))).join('')+
  '<p>트랙 P'+s.me.rank+' · 보정 P'+(x.order.indexOf('me')+1)+' · 미결 심의 제외</p>'+
  (s.opts.title.final?'<p>잠정 선두 '+esc(x.winner)+' · 우승 조건　'+(s.book.need?'P'+s.book.need:'자력 불가')+' / '+esc(x.rival)+' 한 계단 상승 시 '+(s.book.rivalNeed?'P'+s.book.rivalNeed:'자력 불가')+'</p>':'');
 }
 function rear(s,side){
  const c=s.me,p=s.t.sample(c.d,c.x),cars=[];
  for(const a of s.cars){
   if(a===c||a.out||a.pit||['garage','queue'].includes(a.run))continue;
   const d=Racing.delta(c.d,a.d,s.t.length);
   if(d<=1.5||d>135)continue;
   const v=s.t.sample(a.d,a.x),dx=v.x-p.x,dz=v.z-p.z,depth=-(p.dx*dx+p.dz*dz),x=dz*p.dx-dx*p.dz;
   if(depth<1)continue;
   const ang=Math.atan2(x-side*.75,depth);
   if(Math.abs(ang-side*.21)>.53)continue;
   cars.push({id:a.id,team:a.team,ang,d:depth,closing:a.v-c.v});
  }
  return cars.sort((a,b)=>b.d-a.d);
 }
 function mirror(s,el,side,pref){
  const w=[160,320,512][pref.mirror??1],h=Math.round(w*.32);
  if(el.width!==w){el.width=w;el.height=h}
  const x=el.getContext('2d'),night=s.night>.6;
  x.fillStyle=night?'#162035':'#afc4d6';x.fillRect(0,0,w,h);
  x.fillStyle=night?'#292e38':'#636a70';x.fillRect(0,h*.42,w,h);
  for(const k of [-1,1]){
   x.strokeStyle='#f4f2d9';x.beginPath();x.moveTo(w*(.5-side*.21),h*.42);x.lineTo(w*(.5+k*1.22-side*.21),h);x.stroke();
  }
  for(const a of rear(s,side)){
   const r=clamp(w/a.d,3,w*.33),m=w*(.5+(a.ang-side*.21)*.94),y=h*.45+r*.55;
   x.fillStyle='#0d1017';x.fillRect(m-r,y-r*.42,2*r,.28*r);
   for(let k of [-1,1])x.fillRect(m+k*.78*r-r*.21,y-r*.71,r*.42,r*.71);
   x.fillStyle=teams[a.team].color;x.fillRect(m-.45*r,y-r*.91,.9*r,.8*r);x.fillRect(m-r,y-r*.22,r*2,.12*r);
   if(a.d<42){x.fillStyle='white';x.font='bold '+w*.059+'px system-ui';x.fillText((a.closing>0?'+':'')+Math.round(a.closing*3.6)+' km/h',4,h*.23)}
  }
 }
 function wheel(s){
  const c=s.me,p=c.powertrain,shape=[1,.87,.99,1.1,.94,1.03,.9,.96,1.04,.91][c.team],delta=c.best?(s.time-c.lapStart)-wrap(c.d,s.t.length)*c.best/s.t.length:null;
  const key=(k,title)=>'<button data-act="'+k+'">'+title+'</button>';
  return '<div class="rim" style="--team:'+teams[c.team].color+';--rad:'+(8+c.team%4*8)+'px;--ratio:'+shape+';transform:rotate('+(c.steer*14)+'deg)">'+
   '<div class="wheelLed">'+Array.from({length:15},(_,i)=>'<i style="background:'+(p.rpm<7850+i*291?'#28313b':i<5?'#49ffb2':i<10?'#ff4b39':'#aaa0ff')+'"></i>').join('')+'</div>'+
   '<div class="wheelBody">'+(c.team%2?key('pit','BOX'):key('drs','DRS'))+
   '<div class="dash"><b>'+p.gear+'</b> '+Math.round(c.v*3.6)+' km/h　'+Math.round(p.rpm)+'<br>Δ '+num(delta,2)+'　ERS '+Math.round(c.ers)+'%<br>BB '+c.cfg.bias+'　'+(c.pit?'LIMIT':c.drs?'DRS OPEN':c.canDRS?'DRS READY':'DRS —')+'<br>P'+c.rank+'　L'+c.lap+'　'+num(c.fuel)+'kg　'+esc(s.flag.toUpperCase())+'</div>'+
   (c.team%2?key('drs','DRS'):key('pit','BOX'))+'</div><div>'+key('biasDown','BB−')+key('engineer','RAD')+key('biasUp','BB+')+'</div></div>';
 }
 function hud(s,pref,el,mode){
  const c=s.me,z=s.session,o=s.order;
  const state={out:'아웃랩',fly:'기록 랩',cool:'쿨다운',garage:'차고',in:'인랩',queue:'출차 대기',done:'체커'};
  let msg='';
  if(z)msg='P'+c.rank+'　'+state[c.run]+'　'+Racing.fmt(Math.max(.001,Sessions.remaining(s)))+'　'+(s.fast||1)+'×　'+(s.opts.mode==='practice'?Sessions.goals[z.goal]:z.q===3?'폴 '+Racing.fmt(s.sorted[0]?.best):'컷 '+Racing.fmt(s.sorted[s.cars.length-6]?.best))+(c.run==='garage'?'　P 출차':'　P 복귀');
  if(s.control.formation>0&&(pref.boxAid??2)>0)msg='GRID　'+num(c.gridD-c.d,2)+' m　'+((pref.boxAid??2)===2?'전륜 '+num(c.d+c.design.wb*.55-c.gridD-2.15,2)+'m　좌우 '+num(c.x-c.gridX,2)+'m':'');
  if(s.flag==='sc')msg='SC　'+(s.control.sc?.phase||'대기')+'　선두 '+esc(s.control.sc?.leader||'—')+'　'+(s.control.rescue?.phase||'')+(c.unlap?' · 통과 허용':'');
  if(s.flag==='vsc')msg='VSC Δ '+num(c.vscDelta,2)+' s　'+(s.flagTime<6?'재개 예고 · 추월 금지':'감속');
  if(c.holdLine>c.d)msg='추월 금지　계측선 '+Math.ceil(c.holdLine-c.d)+'m';
  if(o?.safe&&o.yield===c.id)msg='순위 양보 · 가속을 줄이고 오른쪽 유지';
  if(s.count>0)msg='인계 준비　'+Math.ceil(s.count);
  if(s.opts.branch)msg='연습 복사본　'+msg;
  el('runInfo',msg);el('desk',z&&c.run==='garage'&&!s.done?garage(s):mode==='radio'?radio(s):mode==='title'?title(s):mode==='rain'?radar(s):mode==='feedback'?section('드라이버 피드백')+
    seg('phase',['진입','중간','탈출'],s.phaseChoice||0)+symptoms.map((a,i)=>btn('feedback:'+i,a)).join('')+(z?.reports.length?report(z.reports.at(-1)):''):'');
  const on=pref.cam===2;
  document.getElementById('inCar').hidden=!on;
  if(on){
   el('wheel',wheel(s));
   if(!s.mirrors9&&(!s.mirrorAt||performance.now()-s.mirrorAt>1000/[10,20,40][pref.hz??1])){
    s.mirrorAt=performance.now();
    for(const i of [-1,1])mirror(s,document.getElementById('rear'+i),i,pref);
   }
  }
 }
 return {brief,settings,samples,office,garage,hud,rear,mirror,wheel,line,btn,num};
})();

globalThis.Review=(()=>{
 const {line,btn,num}=PitWall,{esc,section,seg}=UI;
 function results(s,v){
  const me=s.me,k=s.book;
  const question=!v.quick&&v.page==='report'?Season.question(v.g):null;
  const p=s.pitReport,a=me.launch;
  return '<section class="pane review">'+section('주행 분석',s.opts.branch?'연습 전용':'SESSION DATA')+
   (s.provisional?line('계측선 잠정 / 검차 후','P'+(s.provisional.indexOf('me')+1)+' → P'+me.rank)+'<p class="dim">'+esc(me.checks?.join(' · ')|| (me.penalty?'시간 페널티 반영':'검차 완료'))+'</p>':'')+
   (p?line('피트 예상 / 실제','P'+p.rank+' → P'+p.actual)+'<p>'+num(p.loss)+'s → '+num(p.real)+'s · '+esc(p.reason)+'</p>':'')+
   (a?line('반응 / 휠스핀',num(a.reaction,3)+' / '+num(a.spin,2)+'s')+line('100 km/h / 첫 코너',num(a.hundred,2)+'s · '+num(a.entry)+' km/h'):'')+
   (s.teamLog||[]).map(e=>line('L'+e.lap+' '+esc(e.why),'팀 '+e.delta+' PT')).join('')+
   '<div class="buttonrow">'+btn('review','심의 영상 '+k.clips.length,!k.clips.length)+btn('coach:0','랩 코치')+btn('alternatives','다른 선택',!k.points.length)+'</div>'+
   (question?'<div class="wallBox"><b>가상 커리어 · 인터뷰</b><p>'+esc(question.line)+'</p>'+question.options.map((o,i)=>btn('interview:'+i,esc(o))).join('')+'</div>':'')+'</section>';
 }
 function replay(s,root,quality){
  const k=s.book,sel=root.querySelector('select'),canvas=root.querySelector('canvas'),out=root.querySelector('output'),slide=root.querySelector('input');
  const scene=Racing.create({...structuredClone(s.opts),record:false});scene.lights=0;
  const view=RaceView.init(canvas,scene,quality);
  if(view.kind==='3D')scene.mirrors9=[...root.querySelectorAll('.filmKit canvas')];
  let mode=0,run=false,speed=1,debug=false,clip,j=0,last=0,raf=0;
  function update(){
   const f=clip.frames[j],a=f.cars.find(x=>x.id===clip.a),b=f.cars.find(x=>x.id===clip.b);
   slide.value=j;scene.time=f.t;scene.flag=f.flag;scene.night=f.night??s.night;scene.wet=f.wet??s.wet;
   for(const c of scene.cars){
    const v=f.cars.find(x=>x.id===c.id);if(!v)continue;
    Object.assign(c,{d:v.d,x:v.x,v:v.v,brake:v.brake,steer:v.steer,drs:v.drs,canDRS:v.can,throttle:v.gas,ers:v.ers,pit:v.pit,lap:v.lap,rank:v.rank,tire:v.tire,fuel:v.fuel,player:c.id===(mode===1&&b?clip.b:clip.a)});
    c.specNew=v.specNew??c.specNew;c.tread=v.tread??1;
    const pose=v.servicePose;
    c.job=pose?.job;c.pitClock=pose?.pitClock??0;c.pitTire=pose?.pitTire??-1;
    c.boxD=pose?.boxD;c.pitEnd=pose?.pitEnd??c.d+183;c.refitTread=pose?.refitTread;
    if(v.pose){
     [c.body.h,c.body.pitch,c.body.roll,c.body.yaw,c.body.spin,c.roadAngle,c.airborne.y,c.airborne.roll,c.airborne.pitch]=v.pose;
     c.prevX=c.x;c.prevD=c.d;
     c.wheels.forEach((w,i)=>{[w.travel,w.flex,w.spin,w.camber,w.steerAngle,w.arm,w.pressure,w.puncture,w.fx,w.fy,w.load,w.wear=1-c.tread,w.grain=0,w.blister=0,w.flat=0,w.pickup=0,w.disc=340]=v.corners[i]});
     c.damage=v.hit?.damage||0;c.lastHit=v.hit?.lastHit;
     for(const part of Object.keys(c.health))c.health[part]=v.hit?.health[part]??1;
    }
    c.cfg.bias=v.bias;c.powertrain.rpm=v.rpm;c.powertrain.gear=v.gear;
    if(c.player)scene.me=c;
   }
   const shot=mode===8?(j<clip.idx-8?5:j<clip.idx+11?2:3):mode;
   scene.review=shot;
   scene.reviewAt=(clip.frames[clip.idx].cars.find(v=>v.id===clip.a)?.d??a.d)+4;
   view.render(shot<2?2:shot===6?1:0,false,shot===7,0);
   const panel=root.querySelector('.filmKit');
   if(panel){
    panel.hidden=mode>=2;
    if(mode<2){
     panel.querySelector('b').textContent=scene.me.powertrain.gear+'　'+Math.round(scene.me.powertrain.rpm)+' RPM　'+(scene.me.drs?'DRS OPEN':scene.me.canDRS?'READY':'CLOSED')+'　ERS '+Math.round(scene.me.ers)+'%';
     if(!scene.mirrors9)for(const i of [-1,1])PitWall.mirror(scene,panel.querySelectorAll('canvas')[+(i>0)],i,{mirror:1});
    }
   }
   const car=mode===1&&b?b:a,judge=clip.judge,why=car.duel;
   const along=b?Math.abs(Racing.delta(a.d,b.d,s.t.length)):null;
   out.innerHTML=line('관측 · '+num(f.t,3)+'s　'+(j===clip.idx?'사건 시점':''),esc(car.id)+'　'+num(car.v*3.6)+' km/h')+
    (debug?line('위치 / 최초 제동',num(wrapD(car.d),2)+' / '+(car.brakeD!=null?num(wrapD(car.brakeD),1)+'m':'확인 불가'))+
    line('입력 · 제동 / 조향',num(car.brake,2)+' / '+num(car.steer,2))+
    line('판정 중첩 / 남은 폭',(b?num(Math.max(0,4.9-along),2):'—')+' / '+num(s.t.at(car.d).half-Math.abs(car.x)-1.02,2)+'m')+
    line('DRS · 항력 / 하중',(car.drs?'OPEN':'CLOSED')+' · '+num(car.drag,0)+' / '+num(car.load,0)+'N')+
    (why?'<p>선택 '+esc(why.choice)+' · 제외 '+esc(why.rejected)+'<br>'+esc(why.why)+'</p>':''):'')+
    '<p>판단　'+esc(judge?.detail||'추가 근거 확인 불가')+'<br>조치　'+esc(judge?.reason||clip.kind)+' · '+esc(judge?.action||'벌칙 없음')+
    '<br>결과　'+(judge?.id?esc(judge.id)+' / 최종 P'+(s.cars.find(a=>a.id===judge.id)?.rank||'—'):'순위 영향 확인 불가')+'</p>';
  }
  const wrapD=d=>Grid.wrap(d,s.t.length);
  function choose(){clip=k.clips[+sel.value];j=clip.idx;slide.max=clip.frames.length-1;update()}
  sel.onchange=choose;slide.oninput=()=>{run=false;j=+slide.value;update()};
  function loop(t){if(run&&t-last>100/speed){last=t;j=(j+1)%clip.frames.length;update()}raf=requestAnimationFrame(loop)}
  root.onclick=e=>{
   const cmd=e.target.closest('[data-review]')?.dataset.review;if(!cmd)return;
   if(cmd==='photo'){run=false;Director.photo(scene,view,canvas,update);return}
   if(cmd==='play')run=!run;
   else if(cmd==='slow'){speed=speed===1?.25:1;run=true}
   else if(cmd==='debug')debug=!debug;
   else if(cmd[0]==='v')mode=+cmd[1];
   else {run=false;j=Grid.clamp(j+Number(cmd),0,clip.frames.length-1)}
   update();
  };
  choose();raf=requestAnimationFrame(loop);
  const dispose=()=>{cancelAnimationFrame(raf);view.destroy()};
  dispose.seek=(i,index,camera)=>{clip=k.clips[i];j=Grid.clamp(index,0,clip.frames.length-1);mode=camera;update()};
  return dispose;
 }
 function player(s){
  const button=(x,y)=>'<button class="btn sm secondary" data-review="'+x+'">'+y+'</button>';
  return '<div id="film"><select>'+s.book.clips.map((c,i)=>'<option value="'+i+'">L'+c.lap+' · '+esc(c.kind)+' · '+esc(c.a)+' / '+esc(c.b||'—')+' · '+num(c.at,2)+'s</option>').join('')+
  '</select><div class="filmScreen"><canvas></canvas><div class="filmKit"><canvas></canvas><canvas></canvas><b></b></div></div><input type="range" min="0" step="1"><div>'+['콕핏 A','콕핏 B','트랙','상공','노면','코너','T캠','후방','자동'].map((l,i)=>button('v'+i,l)).join('')+
  button('-1','−1')+button('play','재생 / 정지')+button('slow','¼× / 1×')+button('1','+1')+button('debug','데이터')+button('photo','포토 모드')+'</div><output></output></div>';
 }
 function alternatives(s){
  const row=(tag,x)=>line(tag+' P'+x.rank+' · '+Racing.fmt(x.time),Grid.tires[x.tire][0]+' '+num(100*x.tread,0)+'% · 막힘 '+num(x.traffic)+'s');
  return row('원본',Notebook.summary(s))+(s.tries||[]).map(t=>row(t.label,t)+line('시간차 / 최초 조작 분기',num(t.time-(s.me.finish||s.time),2)+'s / '+Racing.fmt(t.firstChange))).join('')+
   '<p class="dim">이 탭의 경기 데이터에서 연습용 복사본으로 출발해. 자동 계산이나 직접 주행을 해도 커리어에는 반영되지 않아.</p>'+
   s.book.points.map((x,i)=>section(esc(x.label),Racing.fmt(x.state.time))+
   [['drive','직접 주행'],['box','지금 정차'],['extend','+1랩 후 인터'],['inter','즉시 인터'],['hard','즉시 하드']].map(([k,l])=>btn('try:'+i+':'+k,l)).join('')).join('');
 }
 function coach(s,i){
  const x=Notebook.coach(s,i),d=a=>line('제동 / 재가속',num(a.brake,0)+' / '+num(a.gas,0)+'m')+
   line('최저 / 직선 끝',num(a.min)+' / '+num(a.v)+' km/h')+line('조향 / 슬립',num(a.steer,2)+' / '+num(a.spin,2));
  return seg('coach',['개인 최고','직전 랩','팀메이트'],i)+(x?section('정점 '+num(x.apex,0)+'m → '+num(x.end,0)+'m')+
   line('진입 / 탈출 구간 Δ',num(x.entry,3)+' / '+num(x.exit,3)+'s')+line('누적 차이',num(x.total,3)+'s')+
   (x.warn?'<p>연료 또는 타이어 조건 차이가 커.</p>':'')+'<p>'+x.tip+'</p>'+section('현재 랩')+d(x.a)+section('기준 랩')+d(x.b)+
   (x.previous!=null?line('직전 시도 대비',num(x.total-x.previous,3)+'s'):'')+btn('drill:'+Math.floor(x.apex),'별도 연습 주행'):'<p>비교 가능한 유효 랩이 부족해. 시간제 연습에서 두 랩 이상 기록해 봐.</p>');
 }
 return {player,replay,results,alternatives,coach};
})();

globalThis.SaveCodec={
 encode(g){return JSON.stringify(g)},
 decode(json){
    const {teams,circuits}=Grid,C=Career;
    if(typeof json!=='string'||json.length>4700000)throw Error('세이브 크기 초과');
    const g=JSON.parse(json);
    const numbers=a=>Number.isInteger(a)&&a>=0;
    const valid=(v,k)=>{if(k>22)throw Error();if(typeof v==='string'&&(v.length>520||/[<>&"\u0000-\u001F]/u.test(v)))throw Error();
     if(v&&typeof v==='object')for(let [k1,val] of Object.entries(v)){if(!/^[a-zA-Z0-9-]+$/.test(k1)||['constructor','prototype'].includes(k1))throw Error();valid(val,k+1)}};
    valid(g,0);
    if(![1,2].includes(g.version)||!numbers(g.team)||!teams[g.team]||!numbers(g.round)||!numbers(g.year)||!g.week||!Array.isArray(g.calendar)||!g.calendar.every(n=>numbers(n)&&circuits[n])||g.round>g.calendar.length||!g.stats.every(Number.isFinite)||!g.parts.every(Number.isFinite))throw Error();
    if(g.seats9){
     const ids=new Set();
     if(!Array.isArray(g.seats9)||g.seats9.length!==teams.length)throw Error();
     for(const row of g.seats9){
      if(!Array.isArray(row)||row.length!==2)throw Error();
      for(const p of row){
       if(typeof p.name!=='string'||!p.name||!/^[A-Z0-9]{3,7}$/.test(p.code)||ids.has(p.code)||!numbers(p.years)||!Number.isFinite(p.skill)||p.skill<1||p.skill>100)throw Error();
       ids.add(p.code)
      }
     }
    }
    C.migrate(g);C.board(g);C.options(g,'race');
    if(![0,25,50,100].includes(g.percent)||!numbers(g.laps)||g.laps<1||g.laps>78||!g.calendar.length||g.calendar.length>22||!Grid.tires[g.week.tire]||!Grid.tires[g.week.nextTire]||!Number.isInteger(g.mate)||!teams[g.team].drivers[g.mate])throw Error();
    if(g.checkpoint&&(!Racing.field(g.checkpoint.mode)||!Racing.restore(Racing.create(C.options(g,g.checkpoint.mode)),g.checkpoint)))throw Error();
    return g;
 }
};

