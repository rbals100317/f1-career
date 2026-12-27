// APEX SHIFT  •  driver.js
"use strict";
globalThis.Pilot=(()=>{
 const {esc,icon,button,ib,tyre,pad}=UI,{fmt,gear}=Racing,{clamp,teams,tires}=Grid;
 const camera=['추격','온보드','콕핏'],assists=DriverInput.names;
 function mount(host,opt,pref,finish,leave,persist,checkpoint,saveRun){
  const init13=performance.now();let race=Racing.create(opt),g=race.me,keys={},auto=false,rear=false,stepTime=0,
      paused=true,ready=true,raf=0,lastTime=0,prevLights=-1,lastHUD=0,dead=false,rewinds=opt.mode==='time'?0:3;
  let timer=0,history=[],lastSave=-1,mode=opt.mode,track=race.t,frameRate=60,perfFrames=0,perfElapsed=0;
  let mfd=0,miniMfd=true,lastMfd=-500,tab=0,physicsMs=0,renderMs=0,lastData=0;
  const device={...DriverInput.defaults,...pref.hardware};
  let lastPad=null,lastPulse=-100,full=!!pref.towerAll,radar=!!pref.proximity;
  const trace=opt.ghost?.trace;race.trace=[];
  const restored=Racing.restore(race,checkpoint);
  if(opt.instant&&mode==='time'&&!restored)race.lights=0;
  race.vision=pref;const sim13=performance.now()-init13;let desk='',lastDesk=-500,speech=-1,counting=restored,hudOff=false;


  if(restored){auto=!!checkpoint.auto&&!opt.branch;rewinds=checkpoint.rewinds??3;ready=false}
  let savedLap=g.lap,busy=false,stored=restored;
  function savePoint(){
   if(opt.scenario!=null||!race.race||race.done||!saveRun||race.lights>0)return false;
   savedLap=g.lap;
   stored=saveRun({...Racing.capture(race),auto,rewinds,lap:g.lap});
   return stored;
  }
  let labels={practice:'연습 주행',qual:'예선',shootout:'스프린트 슛아웃',sprint:'스프린트',race:'결승',time:'타임 트라이얼'};
  const $=id=>document.getElementById(id);
  host.innerHTML=`<div id="game" class="game">
    <canvas id="circuit"></canvas><canvas id="spray"></canvas><div class="vignette"></div>
    <aside id="dataView" hidden></aside><div id="hud"><div class="rTop"><div class="timing">
     <div class="timingHead"><strong id="place"></strong><span id="lap"></span></div><div id="tower"></div>
     <div class="loc">${track.code} &nbsp; / &nbsp; ${labels[mode]}</div></div>
     <div id="radio"></div>
     <div class="chrono"><div class="clock"><span id="now">0:00.000</span>${ib('pause','일시 정지','pause')}</div>
     <div class="times"><span>BEST</span><span id="best">—</span></div><div class="times"><span>LAST</span><span id="last">—</span></div><div id="sectors"></div><div id="elapsedGP"></div></div></div>
     <div id="lights"></div><div id="perf"></div><div id="ghostDelta"></div><div id="mapBox"><canvas id="mini" width="440" height="300"></canvas></div>
     <div class="driveInfo"><div id="rpm"><i></i></div>
      <div class="speedStrip"><b id="gear"></b><div><strong id="speed"></strong><small>KM/H</small></div><div id="energy"></div></div>
      <div id="ers"><i></i></div><div class="pedals"><i></i><i></i></div></div>
     <div id="mfd"></div><div id="status"></div><div id="nextTurn"></div><div id="near"></div>
     <div class="touch">
      <div class="touchTop">${button('camera','시점',null,'touchBtn')}${button('mfd','MFD',null,'touchBtn')}${button('fold','접기',null,'touchBtn')}${button('pit','BOX',null,'touchBtn')}${button('tyre','교체',null,'touchBtn')}${button('auto','자동',null,'touchBtn')}${button('rewind','되감기',null,'touchBtn')}</div>
      <div class="padLR"><button data-hold="left" aria-label="좌회전">${icon('left',30)}</button><button data-hold="right" aria-label="우회전">${icon('arrow',30)}</button></div>
      <div class="padAB"><button data-hold="boost">ERS</button><button data-hold="brake">제동</button><button data-hold="gas">가속</button></div>
     </div>
     <div id="controlHints">M / N &nbsp; MFD <i></i> Shift &nbsp; ERS <i></i> P &nbsp; 피트 <i></i> C &nbsp; 시점 <i></i> F &nbsp; 자동 <i></i> B &nbsp; 되감기</div>
    </div><div id="inCar" hidden><canvas id="rear-1"></canvas><canvas id="rear1"></canvas><div id="wheel"></div></div><div id="runInfo"></div><aside id="desk"></aside><div id="raceMenu"></div></div>`;
  const renderer13=performance.now();let screen=$('game'),canvas=$('circuit'),view=RaceView.init(canvas,race,pref.quality);if(view.stats){view.stats.simInit13=sim13;view.stats.rendererInit13=performance.now()-renderer13}
  if(view.kind==='3D'){race.mirrors9=[$('rear-1'),$('rear1')];screen.classList.add('physical9')}
  const rainCanvas=$('spray'),rainCtx=rainCanvas.getContext('2d'),mini=$('mini').getContext('2d',{willReadFrequently:true});
  const xs=track.path.map(p=>p.x),zs=track.path.map(p=>p.z),minX=Math.min(...xs),minZ=Math.min(...zs),
   w=Math.max(...xs)-minX,h=Math.max(...zs)-minZ,scale=Math.min(388/w,245/h);
  const mapPoint=p=>[220+(p.x-minX-w*.5)*scale,150+(p.z-minZ-h*.5)*scale];
  let base=document.createElement('canvas');base.width=440;base.height=300;let ctx=base.getContext('2d',{willReadFrequently:true});
  ctx.beginPath();track.path.forEach(p=>ctx.lineTo(...mapPoint(p)));ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=16;ctx.strokeStyle='#0a0d14ce';ctx.stroke();ctx.lineWidth=8;ctx.strokeStyle='#f5f7f9c7';ctx.stroke();
  ctx.lineWidth=8;ctx.strokeStyle='#40ecb5';
  for(let [,start,stop] of track.drs){
   ctx.beginPath();for(let m=0;m<Grid.wrap(stop-start,track.length);m+=6)ctx.lineTo(...mapPoint(track.at(start+m)));
   ctx.stroke();
  }
  let [sx,sy]=mapPoint(track.at(0));ctx.fillStyle='#fff';ctx.fillRect(sx-6,sy-6,12,12);
  // Sector ticks and the same pit offset used in PitLane.tick.
  ctx.strokeStyle='#aeb4be';ctx.lineWidth=3;ctx.beginPath();
  for(let m=-196;m<=150;m+=4)ctx.lineTo(...mapPoint(track.sample(m,(track.at(m).half+2.65)*clamp(Math.min((m+196)/48,(150-m)/42),0,1))));
  ctx.stroke();
  for(let [i,d]of track.sectors.entries()){
   const [x,y]=mapPoint(track.at(d));
   ctx.fillStyle=i===2?'#fff':'#FFC247';ctx.fillRect(x-6,y-6,12,12)
  }
  function drawRadar(){
   mini.save();mini.translate(220,151);mini.fillStyle='#0b0d10b8';
   mini.beginPath();mini.roundRect(-172,-141,344,282,9);mini.fill();
   mini.lineWidth=1.8;mini.strokeStyle='#9ed0e258';mini.font='600 17px sans-serif';mini.fillStyle='#c5d0da';
   for(let m of [-10,-5,0,5,10]){
    const y=-m*10;mini.beginPath();mini.moveTo(-131,y);mini.lineTo(131,y);mini.stroke();
    if(m)mini.fillText(Math.abs(m)+'',136,y+6)
   }
   mini.fillText('m',136,6);
   const half=track.at(g.d).half;
   for(let edge of [-half,half]){
    const x=10*(edge-g.x);if(Math.abs(x)>130)continue;
    mini.fillRect(x-1,-128,2,256)
   }
   for(const a of race.cars){
    if(a.out||a.finish||a.run==='garage'||a.run==='queue'||!!a.pit!==!!g.pit)continue;
    // Along-track distance excludes traffic on a different level of a crossing.
    const d=Racing.delta(a.d,g.d,track.length),x=10*(a.x-g.x);
    if(Math.abs(d)>13.5||Math.abs(x)>120)continue;
    const y=clamp(-10*d,-113,113),danger=a!==g&&Math.abs(x)<30&&Math.abs(d)<6;
    mini.save();mini.translate(x,y);mini.rotate(a.body?.yaw||0);
    mini.fillStyle=a===g?'#fff':teams[a.team].color;mini.strokeStyle=danger?'#ffb343':'#0b0d10';mini.lineWidth=danger?4:2;
    mini.beginPath();mini.roundRect(-10,-24,20,48,4);mini.fill();mini.stroke();mini.fillStyle='#101116';mini.fillRect(-7,-17,14,7);mini.restore()
   }
   mini.restore()
  }
  $('mapBox').style.pointerEvents='auto';$('mapBox').style.cursor='pointer';
  $('mapBox').title='전체 지도 / 근접 레이더';$('mapBox').dataset.act='proximity';
  $('tower').style.pointerEvents='auto';$('tower').style.cursor='pointer';
  $('tower').title='주변 순위 / 전체 순위';$('tower').dataset.act='tower';
  function drawMap(){
   mini.clearRect(0,0,440,300);mini.drawImage(base,0,0);
   if(radar){mini.clearRect(0,0,440,300);drawRadar();return}
   if(race.control&&race.flag!=='green'){
    const d=race.control.at;
    mini.strokeStyle=race.flag==='red'?'#FF3030':'#FFC247';mini.lineWidth=12;mini.beginPath();
    for(let k=-132;k<=62;k+=4)mini.lineTo(...mapPoint(track.at(d+k)));
    mini.stroke()
   }
   if(race.wet>.01&&race.cells){
    mini.fillStyle='#53a8ffa8';
    for(let k=0;k<TrackSurface.N;k+=3){
     const water=race.cells[k*TrackSurface.lanes+3]?.water||0;
     if(water<.32)continue;
     const [x,y]=mapPoint(track.at(track.length*k/TrackSurface.N));mini.beginPath();mini.arc(x,y,clamp(water*6,4,12),0,Math.PI*2);mini.fill()
    }
   }
   for(const a of [race.control.sc,race.control.rescue?.clear?null:race.control.rescue])if(a){
    const [x,y]=mapPoint(track.at(a.d));mini.fillStyle='#ffc432';mini.fillRect(x-8,y-8,16,16);
    mini.font='bold 17px sans-serif';mini.fillText(a===race.control.sc?'SC':'REC',x+10,y+5);
   }
   for(let c of [...race.cars.filter(v=>!v.player),g]){
    if(c.out||c.run==='garage'||c.run==='queue')continue;
    let p=mapPoint(c.pit?track.sample(c.d,c.x):track.at(c.d));mini.fillStyle=c.player?'white':teams[c.team].color;
    if(c.team===g.team&&!c.player){mini.strokeStyle='#fff';mini.lineWidth=3;mini.beginPath();mini.arc(...p,10,0,Math.PI*2);mini.stroke()}
    mini.beginPath();mini.arc(...p,c.player?11:6.3,0,Math.PI*2);mini.strokeStyle=c.player?'#ff3022':'#101115';mini.lineWidth=c.player?6:2;mini.stroke();mini.fill();
   }
  }
  // Lens-space rain supplements the depth-tested tyre spray in the scene.
  const rainSeed=Grid.seeded(67243);
  const droplets=Array.from({length:46},()=>[rainSeed(),rainSeed(),rainSeed(),rainSeed()]);
  let prevRain=0,distRain=0;
  function spray(){
   const wet=race.wet;
   if(!wet){if(rainCanvas.width!==1)rainCanvas.width=1;prevRain=race.time;return}
   const w=pref.quality>=2?1536:1024,h=Math.round(w*screen.clientHeight/Math.max(1,screen.clientWidth));
   if(rainCanvas.width!==w||rainCanvas.height!==h){rainCanvas.width=w;rainCanvas.height=h}
   const ctx=rainCtx,now=race.time,speed=clamp(g.v/89,0,1),centre=w*.5;
   distRain+=clamp(now-prevRain,0,.08)*(.458+speed*.713);prevRain=now;
   ctx.clearRect(0,0,w,h);
   for(let layer=0;layer<3;layer++){
    let intensity=(.126+.065*layer)*wet;
    ctx.strokeStyle='rgba(221,235,250,'+intensity+')';ctx.lineWidth=(.59+.31*layer)*w/1270;ctx.beginPath();
    const n=(pref.quality===0?42:83)*wet;
    for(let i=0;i<n;i++){
     const seed=layer*90+i;
     const x=(seed*479.23+now*(24+layer*18))%w,t=(seed*.63261+distRain*(.36+layer*.166))%1;
     const y=t*h,offset=(x-centre)*(1.+speed*.67*t);
     ctx.moveTo(centre+offset,y);
     ctx.lineTo(centre+offset+1.7+offset*speed*.031,y+4+layer*2.6+speed*(6+.023*(y-h*.41)));
    }
    ctx.stroke();
   }
   if(pref.quality<2||pref.cam===0||rear)return;
   for(let [x,y,size,age] of droplets){
    let t=(distRain*(.14+.27*size)+age)%1;
    const r=1.1+size*4.5,px=x*w+(x-.5)*t*speed*83,py=y*h+(.36-speed)*t*t*59;
    if(Math.abs(x-.5)<.183&&Math.abs(y-.48)<.22)continue;
    ctx.globalAlpha=wet*Math.sin(t*Math.PI)*.57;ctx.lineWidth=r*.31;
    ctx.strokeStyle='#0a152565';ctx.beginPath();ctx.arc(px,py,r,.04,3.23);ctx.stroke();
    ctx.strokeStyle='#f3faffae';ctx.beginPath();ctx.arc(px,py,r*.83,3.49,5.34);ctx.stroke();
   }
   ctx.globalAlpha=1;
  }
  function ghost(){
   if(!trace?.length)return;
   const idx=race.time*10,i=Math.floor(idx);
   if(i>=trace.length-1){race.ghost=null;return}
   let d=Grid.mix(trace[i][0],trace[i+1][0],idx-i)/10,x=Grid.mix(trace[i][1],trace[i+1][1],idx-i)/100;
   race.ghost={d,x,team:opt.ghost.team,tire:0,lateral:0,player:false,ghost:true};
  }
  function render(){
   $('hud').classList.toggle('cock9',pref.cam===2);screen.classList.toggle('extended9',full);const start=performance.now();ghost();view.render(pref.cam,pref.guide,rear,stepTime);spray();renderMs=.8*renderMs+.2*(performance.now()-start);
   screen.classList.toggle('push',g.boost===true);screen.classList.toggle('hit',g.flash>.025);
  }
  function set(id,html){const n=$(id);if(n._val!==html){n.innerHTML=html;n._val=html}}

  // Timing lines every 25 m. This bounded cache is presentation-only and discarded on rewind.
  const gates=new Map();let clockAt=-1,towerRank=-1,lastTower=-1;
  function updateTower(){
   if(race.time<clockAt){gates.clear();lastTower=-1}
   clockAt=race.time;
   if(!paused&&race.time-lastTower<.092)return;lastTower=race.time;
   for(const car of race.cars){
    if(car.out)continue;
    let timing=gates.get(car.id);
    if(!timing){timing={mark:new Int32Array(384).fill(-2147483648),t:new Float64Array(384),d:car.d,time:clockAt};gates.set(car.id,timing)}
    if(car.d>timing.d&&car.d-timing.d<100){
     for(let j=Math.floor(timing.d/25)+1;j<=car.d/25;j++){
      const index=Grid.wrap(j,384);timing.mark[index]=j;
      timing.t[index]=Grid.mix(timing.time,clockAt,(j*25-timing.d)/(car.d-timing.d))
     }
    }
    timing.d=car.d;timing.time=clockAt
   }
   const tower=$('tower');
   tower.style.fontSize=full?'clamp(10px,1.87vh,16px)':'';
   tower.style.maxHeight=full?'53vh':'';
   tower.style.overflowY=full?'auto':'';
   const gap=(a,b)=>{
    if(a===b)return '—';
    const delta=b.d-a.d,lap=Math.floor(delta/track.length);
    if(lap>=1)return '+'+lap+'L';
    const i=Math.floor(Math.min(a.d,b.d)/25),slot=Grid.wrap(i,384),left=gates.get(a.id),right=gates.get(b.id);
    if(left?.mark[slot]===i&&right?.mark[slot]===i){
     const sec=left.t[slot]-right.t[slot];return (sec>0?'+':'')+sec.toFixed(2)
    }
    return '≈'+(delta/Math.max((a.v+b.v)*.5,18)).toFixed(1)
   };
   const first=full?0:clamp(g.rank-3,0,Math.max(0,race.sorted.length-5));
   const rows=full?race.sorted:race.sorted.slice(first,first+5),lead=race.sorted[0];
   set('tower',rows.map((c,j)=>{
    const status=c.dsq?'DSQ':c.out?'OUT':c.finish?'FIN':c.pit?'PIT':gap(c,full?lead:g);
    const interval=full&&j&&!c.out&&!c.pit&&!c.finish?gap(c,rows[j-1]):'—';
    const detail=full?'<small style="min-width:3.35em;text-align:right">'+interval+'</small>':'';
    const age=Math.max(0,c.lap-c.stint+(c.tyreLog?.at(-1)?.age||0));
    const tyreAge=full?'<small style="min-width:4em">'+age+'L · '+c.stops+'P</small>':'';
    const penalty=c.penalty?' +'+c.penalty+'s':c.service?.length?' '+esc(c.service[0].kind):'';
    return '<div '+(full?'style="min-width:20em;padding:.12em .42em;line-height:1.15;gap:.35em;--color:':'style="--color:')+
     teams[c.team].color+'" class="'+(c===g?'you':'')+'"><b>'+c.rank+'</b><i></i>'+esc(c.code)+'<span>'+status+penalty+'</span>'+detail+tyre(c.tire)+tyreAge+'</div>'
   }).join(''));
   if(full&&towerRank!==g.rank){const row=tower.querySelector('.you');if(row)tower.scrollTop=row.offsetTop-tower.offsetTop-tower.clientHeight*.45}
   towerRank=full?g.rank:-1
  }
  function hud(preview=false){
   if(performance.now()-lastDesk>42||paused){
    lastDesk=performance.now();PitWall.hud(race,pref,set,desk);
    const newest=race.radio.history[0];
    if(!preview&&newest&&newest.at!==speech&&pref.spoken&&pref.sound&&window.speechSynthesis){
     speech=newest.at;const u=new SpeechSynthesisUtterance(newest.line);u.lang='ko-KR';u.rate=1.16;
     if(newest.urgent)speechSynthesis.cancel();if(!speechSynthesis.speaking||newest.urgent)speechSynthesis.speak(u);
    }
   }
   if(performance.now()-lastMfd>=150){lastMfd=performance.now();set('mfd',MFD.draw(race,mfd,miniMfd));$('mfd').classList.toggle('fold',miniMfd);$('status').hidden=!miniMfd}
   if(tab&&performance.now()-lastData>=120){lastData=performance.now();set('dataView',TelemetrySystem.draw(race,tab,physicsMs,renderMs))}
   let laps=race.laps,rank=g.rank,t=race.time,notice=race.notify;
   const speed=Math.round(g.v*3.6),shift=g.powertrain.gear||gear(g.v),target=track.at(g.d+Math.max(5,g.v*.34));
   if(pref.fps)set('perf',Math.round(frameRate)+' FPS');
   if(race.ghost){
    let ahead=g.d-race.ghost.d;
    set('ghostDelta','PB &nbsp; '+(ahead>0?'+':'−')+Math.abs(ahead).toFixed(1)+' m');
    $('ghostDelta').style.color=ahead>0?'#59f0ad':'#ff8371';
   }else set('ghostDelta','');
   set('speed',String(speed));set('gear',g.pit?'P':speed===0?'N':String(shift));
   set('energy',`<span class="${g.drs?'drs':''}">DRS</span><b class="${g.boost?'boost':''}">ERS ${Math.round(g.ers)}%</b>`);
   $('ers').firstChild.style.width=g.ers+'%';$('rpm').firstChild.style.width=clamp(100*(g.powertrain.rpm-6700)/5600,0,100)+'%';
   let pedals=screen.querySelector('.pedals').children;pedals[0].style.transform=`scaleX(${g.brake})`;pedals[1].style.transform=`scaleX(${g.throttle})`;
   set('place',race.race?`P${rank} <em>/ ${race.cars.length}</em>`:labels[mode]);
   set('lap',race.session?'P'+g.rank+' / '+race.cars.length:`LAP &nbsp;${g.lap} / ${race.lastLap||laps}`);
   if(race.race)updateTower();
   if(race.race)set('elapsedGP','TOTAL &nbsp; '+fmt(t)+'<br>'+g.fuel.toFixed(1)+' kg &nbsp; · &nbsp; '+(g.load/1000).toFixed(1)+' kN'+(g.wake>.35?' &nbsp; · &nbsp; DIRTY AIR':''));
   set('now',fmt(Math.max(.001,t-g.lapStart)));set('best',fmt(g.best||opt.personalBest));set('last',fmt(g.last));
   set('sectors',[1,2,3].map((n,i)=>`<i class="${i<g.sector?'filled':''}"></i>`).join(''));
   set('status',`<div class="tyreStat">${tyre(g.tire)} <b>${Math.ceil(g.tread*100)}%</b><span>손상 <b>${Math.floor(g.damage)}%</b></span></div>
    <div class="pitPlan">${g.pit?'PIT LANE':g.pitTire>=0?'BOX · '+tires[g.pitTire][1]:g.plan?'L'+g.plan+' BOX · '+tires[race.pitTarget][1]:race.race?'다음 타이어 · '+tires[race.pitTarget][1]:race.t.city}</div>
    <div class="ruleLine">${race.race?'타이어 '+(g.lap-g.stint)+(Number.isFinite(race.maxStint)?'/18':'')+'랩'+(race.requireTwo?' &nbsp; · &nbsp; '+(Racing.legal(race,g)?'규정 충족':'다른 슬릭 필요'):''):''}</div>
    <div class="assistLabel">${auto?'자동 주행':assists[DriverInput.get(opt).preset]} ${g.penalty?' · +'+g.penalty+'초':''} ${g.warnings?' · 이탈 '+g.warnings+'회':''}</div>`);
   let warning=race.control.formation>0?'FORMATION · '+Math.ceil(race.control.formation):race.flag==='red'?'RED FLAG · '+Math.ceil(race.flagTime):race.flag==='sc'?'SC · 대열 유지':g.pit?'PIT · '+(g.pit===2?Math.max(g.pitClock,0).toFixed(1)+' s':'자동 주행'):race.flag==='vsc'?'VSC · 감속':g.off>.3?'트랙 복귀':g.body.spinRate?'스핀 · 페달 해제':g.v>(target.safe??target.limit)*(1-race.wet*.13)+3&&pref.guide?'BRAKE':g.boost?'OVERTAKE':g.drs?'DRS OPEN':'';
   set('nextTurn',warning);
   $('nextTurn').className=warning==='BRAKE'||g.off>.3?'red':'';
   if(notice&&notice.until>t)set('radio',`<span class="${notice.kind}">${esc(notice.text)}</span>`);
   else if(t<3.5&&race.lights===0)set('radio','<span>W 가속 · S 제동 · A / D 조향</span>');
   else set('radio','');
   let near=race.cars.filter(c=>c!==g&&!c.out&&!c.finish&&!c.pit&&Math.abs(Racing.delta(c.d,g.d,track.length))<4.9&&Math.abs(c.x-g.x)<4.4);
   set('near',pref.blind===0?'':near.map(c=>`<i class="${c.x<g.x?'left':'right'}"></i>`).join(''));
   if(race.control.formation>0)set(`lights`,``);else if(race.lights>0){
    let n=clamp(6-Math.ceil(race.lights/(race.race?.68:.28)),0,5);
    if(prevLights!==n&&!paused){if(n>0)AudioFX.tone(720,.084,.067);prevLights=n}
    set('lights',`<div>${Array.from({length:5},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</div>`);
   }else{
    if(!preview&&prevLights!==6){AudioFX.tone(1070,.2,.075);prevLights=6}
    set('lights',t<.85?'<strong>GO</strong>':'');
   }
   drawMap();
  }
  function snapshot(){
   if(race.session||race.lights>0||race.time-lastSave<.45||mode==='time')return;
   lastSave=race.time;history.push(Racing.capture(race));
   if(history.length>10)history.shift();
  }
  function rewind(){
   if(!rewinds||!history.length||race.time<1){Racing.tell(race,mode==='time'?'타임 트라이얼에서는 되감기 불가':'사용 가능한 되감기 없음','warn');return}
   const h=history[0];if(!Racing.restore(race,h))return;
   rewinds--;lastSave=race.time-1;history=[];clearInput();savePoint();Racing.tell(race,'되감기 완료 · '+rewinds+'회 남음','good');
  }
  function gapOf(n){const b=race.sorted[g.rank-1+n];return b?(Math.abs(b.d-g.d)/Math.max(20,b.v)).toFixed(1)+'s':'—'}
  const cap=[0,30,60,90,120][pref.limit9]||0;
  const hudEl=$('hud');
  hudEl.style.opacity=[1,.9,.75][pref.opacity9]||1;
  hudEl.style.zoom=[1,.8,.9,1.1][pref.size9]||1;
  hudEl.dataset.variant=pref.hud9||0;
  // Prime newly linked driver variants on the stationary grid. No racing ticks,
  // game-clock advance, control edits or save writes occur in this stage.
  let prepping=!!(ready&&race.race&&view.kind==='3D'),queuedStart=false;
  function warmGrid(){
   const start=performance.now();let frames=0,previous=start,steady=0,cold=false;
   const target=pref.quality>=3?72:36,wetBoot=!!(race.wet>.01),ticks13=wetBoot?1440:760;
   // A disposable local grid exercises the same code before the real sim starts.
   // Never advance the actual race, random stream, input queue or career during loading.
   let ghost13;
   try{if(opt.scenario==null){ghost13=Racing.create(structuredClone(opt));ghost13.vision=pref;ghost13.lights=0;ghost13.silent=true}}catch{}
   const boot13=performance.now();if(pref.sound)AudioFX.init();view.stats.audioInit13=performance.now()-boot13;
   const curtain=document.createElement('div');
   curtain.style.cssText='position:fixed;inset:0;display:grid;place-content:center;pointer-events:none;z-index:19;background:linear-gradient(119deg,#101621,#171d2b);color:#fafbfc;font:italic 850 clamp(32px,5vw,90px) Arial;text-align:center';
   curtain.innerHTML='<span style="font:600 13px Arial;letter-spacing:4px;color:#ff7257">APEX SHIFT　 /　 GRAND PRIX</span><strong style="padding:14px 0">'+track.city+'</strong><span style="font:500 16px sans-serif;color:#c1c6cb">출발 구간과 차량 준비 중</span>';
   if(ghost13){curtain.style.opacity='.979';screen.append(curtain)}
   function warmHUD13(frame){
    // Exercise the real HUD on disposable state, including light, text, timer and
    // radar rasterization. No pilot input, career, sound, code clock or save writes.
    const current=race,driver=g,lights=ghost13.lights;
    try{
     race=ghost13;g=race.me;race.lights=frame<36?Math.max(0,3.9-frame*.11):0;
     hud(true);
     // Activate the lens-space wet pass at speed. Regain the live clock below.
     if(wetBoot) spray();
    }finally{ghost13.lights=lights;race=current;g=driver}
   }
   function resetHUD13(){
    gates.clear();clockAt=lastTower=lastMfd=lastDesk=-500;towerRank=-1;
    prevRain=race.time;distRain=0;if(wetBoot)spray();
    hud(true);curtain.remove();
   }
   const timings=view.stats.grid13={maxMs:0,warmTicks:0,wetBoot};
   function step(){
    if(dead||!prepping)return;
    const stamp=performance.now();
    timings.maxMs=Math.max(timings.maxMs,stamp-previous);
    if(ghost13){
     const t=performance.now();for(let k=0;k<8&&!ghost13.done;k++){Racing.step(ghost13,1/120,{auto:true});timings.warmTicks++;if(performance.now()-t>5)break}
     if(timings.warmTicks>=ticks13||ghost13.done){ghost13=null;resetHUD13()}else if(frames%2===0)warmHUD13(frames)
    }
    if(stamp-previous>68)cold=true;
    steady=stamp-previous<24?steady+1:0;previous=stamp;
    if(ghost13&&view.preview13)view.preview13(ghost13,pref.cam,pref.guide);else render();frames++;
    const bank=view.stats.materials13;
    const waiting=bank&&!bank.failed&&bank.worker;
    if(!ghost13&&frames%3===0)drawMap();
    if(waiting&&frames%12===1){
      const text=$('raceMenu').querySelector('.quickReady > span');if(text)text.textContent=track.code+'　/　'+(bank.ready<21?'노면과 환경 '+bank.ready+' / 21':'고해상도 노면 준비 중')
    }
    if(waiting||ghost13||view.stats.pending13)steady=0;
    if(ghost13&&frames%10===0)curtain.lastElementChild.textContent='출발 구간과 차량 준비 중　'+Math.round(timings.warmTicks*100/ticks13)+'%';
    if(frames>=target&&steady>=15&&(!cold||stamp-start>2700)||stamp-start>12500){
     if(ghost13)resetHUD13();ghost13=null;curtain.remove();timings.unfinished=!!waiting;
     prepping=false;view.stats.gridPrepMs=performance.now()-start;
     view.stats.gridPrepFrames=frames;panel();if(queuedStart&&document.visibilityState==='visible')resume();return;
    }
    raf=requestAnimationFrame(step);
   }
   raf=requestAnimationFrame(step);
  }
  function panel(){
   $('raceMenu').hidden=!paused;if(!paused)return;
   if(prepping){
    $('raceMenu').innerHTML='<div class="quickReady"><span>'+track.code+'　/　스타팅 그리드 준비 중</span>'+button('resume',queuedStart?'준비 후 자동 출발':'준비 후 출발','play','primary')+button('leave','나가기',null,'subtle')+'</div>';
    return;
   }
   if(ready&&opt.instant){
    $('raceMenu').innerHTML='<div class="quickReady"><span>'+track.city+'　/　'+assists[DriverInput.get(opt).preset]+'</span>'+button('resume','W · 가속으로 시작','play','primary')+button('leave','나가기',null,'subtle')+'</div>';return
   }
   $('raceMenu').innerHTML=`<div class="pausePane"><div class="eyebrow"><i></i> ${track.code} &nbsp; / &nbsp; ${labels[mode]} &nbsp; / &nbsp; ${view.kind}</div><h2>${ready?track.city:'일시 정지'}</h2>
    ${race.session?'<p>시간제 · '+(race.session.duration/60)+'분　P 출차 / 복귀 · ] 시간 배속</p>':ready?`<p>${race.race?`P${g.rank} 출발 · ${race.laps}랩 · ${Career.weather[opt.sky]}`:opt.drill?'코너 연습 · 기준점 '+opt.drill+' m / 구간 '+(race.segment.end-opt.drill+208)+' m':'1랩 · 출발선을 통과한 속도로 시작해.'}</p><div class="keygrid">${Paddock.keys(true)}</div><p class="dim">${race.requireTwo?'건조 결승 슬릭 2종 · ':''}${race.race?'신호등이 꺼질 때 가속해.':opt.drill?'코너 208 m 전부터 시작해.':'플라잉 랩 · 첫 코너에서 감속해.'} <b>F</b> 자동 주행${mode==='time'?' 시 기록 미반영':''}.</p>`:`<p>${race.race?'L'+g.lap+' · ':''}${fmt(race.time)}${stored?' · 저장됨':''} &nbsp; / &nbsp; ${camera[pref.cam]} 시점 &nbsp; / &nbsp; ${assists[DriverInput.get(opt).preset]}</p>`}
    ${!ready&&race.race?'<p class="dim">앞 '+gapOf(-1)+' / 뒤 '+gapOf(1)+' · '+esc(g.pit?g.jobText||'피트 진입':race.flag==='sc'?'SC 대열':g.pitTire>=0?'이번 랩 정차':'라인 유지')+' · '+esc(race.radio.history[0]?.line||'')+'</p>':''}
    ${opt.scenario!=null?'<p>'+Sport.challenges[opt.scenario][1]+'</p>':''}
    ${!ready&&view.kind==='3D'?button('photo9','포토 모드　F8','camera','secondary wide'):''}
    ${button('resume',ready?'주행 시작':'계속 주행','play','primary wide')}
    <div class="buttonrow">${button('auto',auto?'직접 조작':'자동 주행','wheel',auto?'selected secondary':'secondary')}${button('assist',assists[DriverInput.get(opt).preset],null,'secondary')}</div>
    ${!ready&&race.race&&!opt.branch&&opt.scenario==null?'<div class="buttonrow">'+button('saveHere','현재 지점 저장',null,'secondary')+button('saveFile','JSON 내보내기',null,'secondary')+'</div><p id="saveNote" class="dim"></p>':''}
    ${!ready?`<div class="buttonrow">${button('restart','재시작',null,'secondary')}${button('rewind','되감기 '+rewinds+'회',null,'secondary',!history.length||!rewinds)}</div>`:''}
    <div class="buttonrow">${mode==='time'?'':button('fast','결과 시뮬레이션','skip','secondary')}${button('leave',opt.scenario!=null?'도전 종료':ready?'돌아가기':race.race?'저장하고 나가기':'세션 나가기','left','subtle')}</div>
    <div class="buttonrow">${ib('camera','시점 변경','camera')}${ib('audio','소리 켜기 또는 끄기',pref.sound?'sound':'mute')}${ib('full','전체 화면','expand')}</div></div>`;
  }
  const pending=[],pressed=new Set();
  function clearInput(){
   keys={};pending.length=0;pressed.clear();rear=false;
   for(const el of screen.querySelectorAll('.held'))el.classList.remove('held')
  }
  function feed(until){
   while(pending.length&&pending[0].time<=until){
    const {code,hit}=pending.shift(),key=held[code];
    if(hit)pressed.add(code);else pressed.delete(code);
    keys[key]=hit||Array.from(pressed).some(k=>held[k]===key);
    if(code==='KeyR')rear=hit
   }
  }
  function stop(){
   if(pref.spoken)window.speechSynthesis?.cancel();
   dead=true;cancelAnimationFrame(raf);clearTimeout(timer);AudioFX.stop();view.destroy();
   document.removeEventListener('keydown',down);document.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);
   window.removeEventListener('pagehide',savePoint);window.removeEventListener('resize',resize);
  }
  function end(){
   if(dead)return;
   if(race.race&&!race.settled&&race.cars.some(c=>!c.finish&&!c.out)){skip();return}
   stop();Racing.settle(race);finish(race);
  }
  function skip(){
   if(busy||dead)return;
   pause();busy=true;if(!g.finish&&!g.out)race.usedAuto=true;race.silent=true;AudioFX.stop();
   $('raceMenu').hidden=false;
   $('raceMenu').innerHTML='<div class="pausePane"><div class="eyebrow">2023 · '+track.code+'</div><h2>결과 계산 중</h2><p id="simProgress">남은 차량의 도착 순서를 계산하고 있어.</p></div>';
   Racing.forward(race,s=>{$('simProgress').textContent=(s.worker?'CPU · ':'')+'LAP '+s.sorted[0].lap+' / '+s.laps+' · '+fmt(s.time)},()=>{busy=false;end()},err=>{
    console.error(err);busy=false;stop();leave(stored);
   });
  }
  function frame(ms){
   if(dead||paused)return;
   const actual=Math.max(0,(ms-lastTime)/1000);let dt=Math.min(.28,actual);
   perfElapsed+=actual;perfFrames++;
   if(perfElapsed>=.75){
    frameRate=perfFrames/perfElapsed;perfFrames=0;perfElapsed=0;
    view.adapt?.(frameRate);
   }
   lastTime=ms;
   if(race.count>0){race.count=Math.max(0,race.count-dt);hud();schedule();return}
   stepTime+=dt*(race.session?(race.fast||1):1);
   race.head=(keys.lookL?-1:0)+(keys.lookR?1:0);
   const pad=DriverInput.controller(device);
   DriverInput.poll(keys,pad,device);
   if(lastPad&&!pad&&!auto){lastPad=null;pause();return}
   lastPad=pad;
   keys.auto=auto;
   const begin=performance.now();
   while(stepTime+1e-10>=1/120&&!race.done){
     feed(ms-1000*(stepTime-1/120)/(race.session?race.fast||1:1));
     Racing.step(race,1/120,keys);keys.shift=0;
    if(mode==='time'&&race.trace.length<=race.time*10&&race.trace.length<3000)race.trace.push([Math.round(g.d*10),Math.round(g.x*100)]);stepTime-=1/120}
   if(pad&&ms-lastPulse>=70&&!auto){DriverInput.feedback(pad,g,device.rumble);lastPulse=ms}
   physicsMs=.8*physicsMs+.2*(performance.now()-begin);
   if(race.done){
    if(g.out&&!race.settled){
     race.holdOut=(race.holdOut||0)+dt;stepTime=0;render();hud();
     if(race.holdOut<1.8){schedule();return}
    }
    end();return
   }
   if(g.lap!==savedLap&&race.race)savePoint();
   snapshot();render();
   if(ms-lastHUD>=33){hud();lastHUD=ms;AudioFX.update(g,race.lights>0?+!!keys.gas:g.throttle,race.wet,race,pref.cam)}
   schedule();
  }
  // Never queue more than one present. A visible but throttled browser can stop
  // delivering animation callbacks even when it continues to accept input.
  let nextFrame=0,missed=0;
  function schedule(){
   cancelAnimationFrame(raf);clearTimeout(timer);
   raf=requestAnimationFrame(()=>{
    clearTimeout(timer);
    const now=performance.now();
    if(cap&&now-lastTime<1000/cap-.6||now-lastTime<5&&missed){schedule();return}
    missed=Math.max(0,missed-1);nextFrame=now+1000/60;frame(now);
   });
   const now=performance.now();
   if(!nextFrame||now-nextFrame>34)nextFrame=now+1000/60;
   timer=setTimeout(()=>{
    if(dead||paused||document.hidden)return;
    cancelAnimationFrame(raf);missed=Math.min(6,missed+2);
    const stamp=performance.now();
    if(cap&&stamp-lastTime<1000/cap-.6){nextFrame=lastTime+1000/cap;schedule();return}
    nextFrame=Math.max(stamp+6,nextFrame+1000/60);frame(stamp);
   },Math.max(2,nextFrame-now+(missed>1?0:20)));
  }
  function pause(){
   if(paused||dead)return;
   paused=true;clearInput();lastPad=null;cancelAnimationFrame(raf);clearTimeout(timer);AudioFX.stop();savePoint();panel();
  }
  function resume(){
   if(!paused||dead||busy)return;
   if(prepping){queuedStart=true;panel();return}
   if(counting){race.count=3;counting=false}
   paused=false;ready=false;panel();lastTime=performance.now();nextFrame=0;missed=0;stepTime=0;AudioFX.init();schedule();
  }
  function action(a){
   if(dead||busy)return;
   const [cmd,val]=a.split(':'),n=+val,z=race.session;
   switch(cmd){
    case 'tower':if(race.race){pref.towerAll=full=!full;lastTower=-1;persist();Racing.tell(race,full?'선두 간격 · 앞차 간격 · 타이어 랩 · 정차 횟수':'주변 5대 · 내 차 기준 간격')}break;
    case 'proximity':pref.proximity=radar=!radar;persist();drawMap();break;
    case 'saveHere':$('saveNote').textContent=savePoint()?'현재 상태 저장 완료':'저장 실패 · 공간 확인 후 JSON 내보내기';break;
    case 'saveFile':saveRun({...Racing.capture(race),auto,rewinds,lap:g.lap},true);break;
    case 'toggleHUD':hudOff=!hudOff;$('game').classList.toggle('bare',hudOff);break;
    case 'biasUp':case 'biasDown':g.cfg.bias=clamp(g.cfg.bias+(cmd==='biasUp'?1:-1),50,65);break;
    case 'drs':
     if(!opt.manualDRS){Racing.tell(race,'자동 DRS 모드');break}
     if(!g.canDRS||g.brake>.01){Racing.tell(race,g.brake>.01?'제동 중':g.health.drs<.42?'윙 고장':race.flag!=='green'?'중립화':g.moist>=.23?'젖은 노면':track.at(g.d).zone<0?'활성 구역 밖':g.lap<g.drsFrom?'사용 대기 랩':'감지선 1초 조건 미달');break}
     g.drsRequest=!g.drsRequest;break;
    case 'engineer':desk=desk==='radio'?'':'radio';break;
    case 'ask':Comms.ask(race,n);desk='';break;
    case 'weather':desk=desk==='rain'?'':'rain';break;
    case 'title':desk=desk==='title'?'':'title';break;
    case 'clock':if(z)race.fast=race.fast===4?12:race.fast===12?1:4;break;
    case 'compound':if(z&&!z.fixed){z.choice=n;z.index=-1}break;
    case 'set':if(z)z.index=n;break;
    case 'trim':if(z)g.flapDelta=n;break;
    case 'fuel':if(z)z.fuel=n;break;
    case 'spec':if(z?.kit&&mode==='practice'&&g.run==='garage'){
     const mate=race.cars.find(c=>c.team===g.team&&c!==g);
     if(mate?.run==='garage')z.kit.owner=z.kit.owner==='me'?mate.id:'me';
     else Racing.tell(race,'팀메이트 복귀 후 교환 가능');
    }break;
    case 'phase':race.phaseChoice=n;break;
    case 'feedback':if(z)Workshop.feedback(race,n,race.phaseChoice||0);break;
    case 'report':if(z&&mode==='practice')desk=desk==='feedback'?'':'feedback';break;
    case 'program':case 'goal':if(z&&mode==='practice'){z.goal=g.goal=cmd==='goal'?n:(z.goal+1)%4;Racing.tell(race,Sessions.goals[z.goal])}break;
    case 'exitGarage':if(z){Sessions.request(race);race.fast=1}break;
    case 'endRun':if(z){if(mode==='practice'){race.done=true;end()}else{g.outAt=1e8;skip()}}break;
    case 'resume':resume();break;
    case 'photo9':pause();Director.photo(race,view,canvas,()=>{render();panel()});break;
    case 'pause':paused?resume():pause();break;
    case 'auto':if(auto)race.handover={g:g.throttle,b:g.brake,roadAngle:g.roadAngle,t:race.time};auto=!auto;if(auto)race.usedAuto=true;Racing.tell(race,auto?'자동 주행 활성화 · F로 해제':'수동 조작 복귀');if(paused)panel();break;
    case 'pit':if(z){Sessions.request(race);race.fast=1;break}Racing.pitOrder(race,race.pitTarget);break;
    case 'tyre':
     if(g.pit)break;
     race.pitTarget=(race.pitTarget+1)%tires.length;if(g.pitTire>=0)g.pitTire=race.pitTarget;
     Racing.tell(race,'다음 타이어 · '+tires[race.pitTarget][1],'pit');break;
    case 'mfd':mfd=miniMfd?mfd:(mfd+1)%5;miniMfd=false;lastMfd=-500;hud();break;
    case 'fold':miniMfd=!miniMfd;lastMfd=-500;hud();break;
    case 'wing':if(!g.pit){g.wingJob=g.wingJob===1?-1:g.wingJob+1;mfd=4;miniMfd=false}break;
    case 'flap':if(!g.pit){g.flapDelta=(g.flapDelta||0)===3?-3:(g.flapDelta||0)+1;mfd=4;miniMfd=false}break;
    case 'limiter':g.unlimited=!g.unlimited;Racing.tell(race,'진입 속도 제한 보조 '+(g.unlimited?'OFF':'ON'),'warn');break;
    case 'data':tab=(tab+1)%4;$('dataView').hidden=!tab;lastData=-200;hud();break;
    case 'camera':pref.cam=(pref.cam+1)%3;persist();Racing.tell(race,camera[pref.cam]+' 시점');render();if(paused)panel();break;
    case 'guide':{
     const p=DriverInput.profile(4,{...DriverInput.get(opt),line:!pref.guide});pref.custom=p;DriverInput.bind(pref,p);DriverInput.apply(opt,p);persist();break;
    }
    case 'rewind':rewind();if(paused){render();hud();resume()}break;
    case 'restart':if(race.race&&stored)saveRun(null);
     stop();mount(host,opt,pref,finish,leave,persist,null,saveRun);break;
    case 'assist':{
     const idx=(DriverInput.get(opt).preset+1)%5,config=DriverInput.profile(idx,idx===4?pref.custom||pref.controls:{});
     DriverInput.bind(pref,config);DriverInput.apply(opt,config);g.unlimited=!config.pit;
     persist();panel();}break;
    case 'audio':pref.sound=!pref.sound;AudioFX.enable(pref.sound);if(!paused)AudioFX.init();persist();if(paused)panel();break;
    case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});break;
    case 'fast':
     skip();break;
    case 'discard9':stop();leave(false);break;
    case 'leave':{
     if(!ready&&race.race&&race.lights<=0&&opt.scenario==null&&!savePoint()){
       const note=$('saveNote');if(note)note.textContent='저장하지 못했어. JSON 내보내기로 백업해 줘.';
       if(!stored){const last=$('raceMenu').querySelector('[data-act="leave"]');last.dataset.act='discard9';last.textContent='저장 없이 나가기'}
       break
      }
     stop();leave(!ready&&stored);break;
    }
   }
  }
  const held={KeyE:'clutch',Comma:'lookL',Period:'lookR',KeyX:'jump',KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'boost',ShiftRight:'boost',Space:'boost',KeyR:'rear'};
  const single={KeyG:'engineer',KeyO:'title',KeyZ:'toggleHUD',KeyQ:'drs',BracketLeft:'weather',BracketRight:'clock',KeyL:'report',KeyY:'program',Escape:'pause',KeyC:'camera',KeyF:'auto',KeyP:'pit',KeyT:'tyre',KeyU:'audio',KeyM:'mfd',KeyN:'fold',KeyJ:'wing',KeyK:'flap',KeyI:'limiter',KeyB:'rewind',KeyV:'guide',KeyH:'data'};
  function down(e){
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(prepping){if((e.code==='Enter'||opt.instant&&(e.code==='KeyW'||e.code==='ArrowUp'))&&!e.repeat){e.preventDefault();resume()}return}
   if(e.code==='F8'&&!e.repeat&&view.kind==='3D'){e.preventDefault();action('photo9');return}
   const code=DriverInput.remap(pref,e.code);
   if(!paused&&(code==='Tab'||code==='Backquote')){e.preventDefault();if(!e.repeat)action(code==='Tab'?'tower':'proximity');return}
   if(paused&&ready&&opt.instant&&!e.repeat&&(held[code]==='gas'||held[code]==='brake'))resume();
   if(code==='Enter'&&paused){e.preventDefault();if(!e.repeat)resume();return}
   if(!paused&&/^Digit[0-9]$/.test(code)&&!e.repeat){action('ask:'+code.slice(-1));return}
   if(['Equal','Minus','NumpadAdd','NumpadSubtract'].includes(code)&&!paused){
    e.preventDefault();if(!e.repeat)keys.shift=code==='Equal'||code==='NumpadAdd'?1:-1;return
   }
   if(held[code]){
    e.preventDefault();if(!paused&&!e.repeat)pending.push({time:e.timeStamp,code:code,hit:true});
   }else if(single[code]){
    e.preventDefault();if(!e.repeat)action(single[code]);
   }
  }
  function up(e){const code=DriverInput.remap(pref,e.code);if(!paused&&held[code])pending.push({time:e.timeStamp,code:code,hit:false})}
  function blur(){pause()}
  function visibility(){if(document.hidden)pause()}
  function resize(){if(paused)requestAnimationFrame(()=>{if(!dead)render()})}
  screen.addEventListener('click',e=>{let t=e.target.closest('[data-act]');if(t){e.preventDefault();e.stopPropagation();action(t.dataset.act)}});
  for(let b of screen.querySelectorAll('[data-hold]')){
   const key=b.dataset.hold;
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('held');keys[key]=true};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys[key]=false;b.classList.remove('held')};
  }
  document.addEventListener('keydown',down);document.addEventListener('keyup',up);
  window.addEventListener('pagehide',savePoint);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);window.addEventListener('resize',resize);
  render();hud();panel();if(prepping)warmGrid();
 }
 return {mount};
})();



