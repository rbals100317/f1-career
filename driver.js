// APEX SHIFT  •  driver.js
"use strict";
globalThis.Pilot=(()=>{
 const {esc,icon,button,ib,tyre,pad}=UI,{fmt,gear}=Racing,{clamp,teams,tires}=Grid;
 const camera=['추격','온보드','콕핏'],assists=['수동','약하게','강하게'];
 function mount(host,opt,pref,finish,leave,persist,checkpoint,saveRun){
  let race=Racing.create(opt),g=race.me,keys={},auto=false,rear=false,stepTime=0,
      paused=true,ready=true,raf=0,lastTime=0,prevLights=-1,lastHUD=0,dead=false,rewinds=opt.mode==='time'?0:3;
  let timer=0,history=[],lastSave=-1,mode=opt.mode,track=race.t,frameRate=60,perfFrames=0,perfElapsed=0;
  let mfd=0,miniMfd=screenMini(),lastMfd=-500,tab=0,physicsMs=0,renderMs=0,lastData=0;
  const trace=opt.ghost?.trace;race.trace=[];
  const restored=Racing.restore(race,checkpoint);
  race.vision=pref;let desk='',lastDesk=-500,speech=-1,counting=restored,hudOff=false;
  if(opt.drill){g.d=opt.drill-208;g.prevD=g.d;g.v=Math.min(69,track.at(g.d).limit);g.sector=track.sectors.filter(v=>v<=g.d).length}
  if(opt.timed)miniMfd=true;
  if(restored){auto=!!checkpoint.auto&&!opt.branch;rewinds=checkpoint.rewinds??3;ready=false}
  let savedLap=g.lap,busy=false,stored=restored;
  function savePoint(){
   if(!race.race||race.done||!saveRun||race.lights>0)return false;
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
  let screen=$('game'),canvas=$('circuit'),view=RaceView.init(canvas,race,pref.quality);
  const rainCanvas=$('spray'),rainCtx=rainCanvas.getContext('2d'),mini=$('mini').getContext('2d');
  const xs=track.path.map(p=>p.x),zs=track.path.map(p=>p.z),minX=Math.min(...xs),minZ=Math.min(...zs),
   w=Math.max(...xs)-minX,h=Math.max(...zs)-minZ,scale=Math.min(388/w,245/h);
  const mapPoint=p=>[220+(p.x-minX-w*.5)*scale,150+(p.z-minZ-h*.5)*scale];
  let base=document.createElement('canvas');base.width=440;base.height=300;let ctx=base.getContext('2d');
  ctx.beginPath();track.path.forEach(p=>ctx.lineTo(...mapPoint(p)));ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=16;ctx.strokeStyle='#0a0d14ce';ctx.stroke();ctx.lineWidth=8;ctx.strokeStyle='#f5f7f9c7';ctx.stroke();
  ctx.lineWidth=8;ctx.strokeStyle='#40ecb5';
  for(let [,start,stop] of track.drs){
   ctx.beginPath();for(let m=0;m<Grid.wrap(stop-start,track.length);m+=6)ctx.lineTo(...mapPoint(track.at(start+m)));
   ctx.stroke();
  }
  let [sx,sy]=mapPoint(track.at(0));ctx.fillStyle='#fff';ctx.fillRect(sx-6,sy-6,12,12);
  function drawMap(){
   mini.clearRect(0,0,440,300);mini.drawImage(base,0,0);
   for(const a of [race.control.sc,race.control.rescue?.clear?null:race.control.rescue])if(a){
    const [x,y]=mapPoint(track.at(a.d));mini.fillStyle='#ffc432';mini.fillRect(x-8,y-8,16,16);
    mini.font='bold 17px sans-serif';mini.fillText(a===race.control.sc?'SC':'REC',x+10,y+5);
   }
   for(let c of [...race.cars.filter(v=>!v.player),g]){
    if(c.out||c.run==='garage'||c.run==='queue')continue;
    let p=mapPoint(track.at(c.d));mini.fillStyle=c.player?'white':teams[c.team].color;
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
   const start=performance.now();ghost();view.render(pref.cam,pref.guide,rear,stepTime);spray();renderMs=.8*renderMs+.2*(performance.now()-start);
   screen.classList.toggle('push',g.boost===true);screen.classList.toggle('hit',g.flash>.025);
  }
  function set(id,html){const n=$(id);if(n._val!==html){n.innerHTML=html;n._val=html}}
  function screenMini(){return window.innerHeight<500||window.innerWidth<750}
  function hud(){
   if(performance.now()-lastDesk>42||paused){
    lastDesk=performance.now();PitWall.hud(race,pref,set,desk);
    const newest=race.radio.history[0];
    if(newest&&newest.at!==speech&&pref.spoken&&pref.sound&&window.speechSynthesis){
     speech=newest.at;const u=new SpeechSynthesisUtterance(newest.line);u.lang='ko-KR';u.rate=1.16;
     if(newest.urgent)speechSynthesis.cancel();speechSynthesis.speak(u);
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
   if(race.race){
    let i=clamp(rank-3,0,15);
    set('tower',race.sorted.slice(i,i+5).map(c=>{
     const gap=(g.d-c.d)/Math.max((c.v+g.v)/2,31);
     let text=c===g?'—':c.out?'OUT':c.finish?'FIN':c.pit?'PIT':`${gap>0?'+':'−'}${Math.abs(gap).toFixed(2)}`;
     return `<div class="${c===g?'you':''}" style="--color:${teams[c.team].color}"><b>${c.rank}</b><i></i>${esc(c.code)}<span>${text}</span>${tyre(c.tire)}</div>`;
    }).join(''));
   }
   if(race.race)set('elapsedGP','TOTAL &nbsp; '+fmt(t)+'<br>'+g.fuel.toFixed(1)+' kg &nbsp; · &nbsp; '+(g.load/1000).toFixed(1)+' kN'+(g.wake>.35?' &nbsp; · &nbsp; DIRTY AIR':''));
   set('now',fmt(Math.max(.001,t-g.lapStart)));set('best',fmt(g.best||opt.personalBest));set('last',fmt(g.last));
   set('sectors',[1,2,3].map((n,i)=>`<i class="${i<g.sector?'filled':''}"></i>`).join(''));
   set('status',`<div class="tyreStat">${tyre(g.tire)} <b>${Math.ceil(g.tread*100)}%</b><span>손상 <b>${Math.floor(g.damage)}%</b></span></div>
    <div class="pitPlan">${g.pit?'PIT LANE':g.pitTire>=0?'BOX · '+tires[g.pitTire][1]:g.plan?'L'+g.plan+' BOX · '+tires[race.pitTarget][1]:race.race?'다음 타이어 · '+tires[race.pitTarget][1]:race.t.city}</div>
    <div class="ruleLine">${race.race?'타이어 '+(g.lap-g.stint)+(Number.isFinite(race.maxStint)?'/18':'')+'랩'+(race.requireTwo?' &nbsp; · &nbsp; '+(Racing.legal(race,g)?'규정 충족':'다른 슬릭 필요'):''):''}</div>
    <div class="assistLabel">${auto?'자동 주행':['수동 주행','약한 보조','강한 보조'][opt.assist]} ${g.penalty?' · +'+g.penalty+'초':''} ${g.warnings?' · 이탈 '+g.warnings+'회':''}</div>`);
   let warning=race.control.formation>0?'FORMATION · '+Math.ceil(race.control.formation):race.flag==='red'?'RED FLAG · '+Math.ceil(race.flagTime):race.flag==='sc'?'SC · 대열 유지':g.pit?'PIT · '+(g.pit===2?Math.max(g.pitClock,0).toFixed(1)+' s':'자동 주행'):race.flag==='vsc'?'VSC · 감속':g.off>.3?'트랙 복귀':g.v>target.limit*(1-race.wet*.13)+3&&pref.guide?'BRAKE':g.boost?'OVERTAKE':g.drs?'DRS OPEN':'';
   set('nextTurn',warning);
   $('nextTurn').className=warning==='BRAKE'||g.off>.3?'red':'';
   if(notice&&notice.until>t)set('radio',`<span class="${notice.kind}">${esc(notice.text)}</span>`);
   else if(t<3.5&&race.lights===0)set('radio','<span>W 가속 · S 제동 · A / D 조향</span>');
   else set('radio','');
   let near=race.cars.filter(c=>c!==g&&!c.out&&!c.finish&&!c.pit&&Math.abs(Racing.delta(c.d,g.d,track.length))<4.9&&Math.abs(c.x-g.x)<4.4);
   set('near',pref.blind===0?'':near.map(c=>`<i class="${c.x<g.x?'left':'right'}"></i>`).join(''));
   if(race.control.formation>0)set(`lights`,``);else if(race.lights>0){
    let n=clamp(6-Math.ceil(race.lights/(race.race?.68:.28)),0,5);
    if(prevLights!==n&&!paused){if(n>0)AudioFX.tone(720,.118,.12);prevLights=n}
    set('lights',`<div>${Array.from({length:5},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</div>`);
   }else{
    if(prevLights!==6){AudioFX.tone(1070,.3,.1);prevLights=6}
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
   rewinds--;lastSave=race.time-1;history=[];keys={};savePoint();Racing.tell(race,'되감기 완료 · '+rewinds+'회 남음','good');
  }
  function gapOf(n){const b=race.sorted[g.rank-1+n];return b?(Math.abs(b.d-g.d)/Math.max(20,b.v)).toFixed(1)+'s':'—'}
  function panel(){
   $('raceMenu').hidden=!paused;if(!paused)return;
   $('raceMenu').innerHTML=`<div class="pausePane"><div class="eyebrow"><i></i> ${track.code} &nbsp; / &nbsp; ${labels[mode]} &nbsp; / &nbsp; ${view.kind}</div><h2>${ready?track.city:'일시 정지'}</h2>
    ${race.session?'<p>시간제 · '+(race.session.duration/60)+'분　P 출차 / 복귀 · ] 시간 배속</p>':ready?`<p>${race.race?`P${g.rank} 출발 · ${race.laps}랩 · ${Career.weather[opt.sky]}`:'1랩 · 출발선을 통과한 속도로 시작해.'}</p><div class="keygrid">${Paddock.keys(true)}</div><p class="dim">${race.requireTwo?'건조 결승 슬릭 2종 · ':''}신호등이 꺼질 때 가속해. <b>F</b> 자동 주행${mode==='time'?' 시 기록 미반영':''}.</p>`:`<p>${race.race?'L'+g.lap+' · ':''}${fmt(race.time)}${stored?' · 저장됨':''} &nbsp; / &nbsp; ${camera[pref.cam]} 시점 &nbsp; / &nbsp; ${['수동 주행','약한 보조','강한 보조'][opt.assist]}</p>`}
    ${!ready&&race.race?'<p class="dim">앞 '+gapOf(-1)+' / 뒤 '+gapOf(1)+' · '+esc(g.pit?g.jobText||'피트 진입':race.flag==='sc'?'SC 대열':g.pitTire>=0?'이번 랩 정차':'라인 유지')+' · '+esc(race.radio.history[0]?.line||'')+'</p>':''}
    ${button('resume',ready?'주행 시작':'계속 주행','play','primary wide')}
    <div class="buttonrow">${button('auto',auto?'직접 조작':'자동 주행','wheel',auto?'selected secondary':'secondary')}${button('assist','보조 · '+assists[opt.assist],null,'secondary')}</div>
    ${!ready&&race.race&&!opt.branch?'<div class="buttonrow">'+button('saveHere','현재 지점 저장',null,'secondary')+button('saveFile','JSON 내보내기',null,'secondary')+'</div><p id="saveNote" class="dim"></p>':''}
    ${!ready?`<div class="buttonrow">${button('restart','재시작',null,'secondary')}${button('rewind','되감기 '+rewinds+'회',null,'secondary',!history.length||!rewinds)}</div>`:''}
    <div class="buttonrow">${mode==='time'?'':button('fast','결과 시뮬레이션','skip','secondary')}${button('leave',ready?'돌아가기':race.race?'저장하고 나가기':'세션 나가기','left','subtle')}</div>
    <div class="buttonrow">${ib('camera','시점 변경','camera')}${ib('audio','소리 켜기 또는 끄기',pref.sound?'sound':'mute')}${ib('full','전체 화면','expand')}</div></div>`;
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
   pause();busy=true;race.usedAuto=true;race.silent=true;AudioFX.stop();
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
   const pad=navigator.getGamepads?.()[0];
   if(pad?.buttons?.[6]&&pad.buttons[7]){keys.engage=1-pad.buttons[6].value;keys.gas=pad.buttons[7].value>.1||!!keys.keyboardGas;keys.clutch=pad.buttons[6].value>.2}
   else delete keys.engage;
   keys.auto=auto;
   const begin=performance.now();
   while(stepTime>=1/120&&!race.done){Racing.step(race,1/120,keys);if(opt.drill&&g.d>=Math.min(opt.drill+460,track.length-1)){race.done=true;g.finish=race.time}
    if(mode==='time'&&race.trace.length<=race.time*10&&race.trace.length<3000)race.trace.push([Math.round(g.d*10),Math.round(g.x*100)]);stepTime-=1/120}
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
    if(now-lastTime<5&&missed){schedule();return}
    missed=Math.max(0,missed-1);nextFrame=now+1000/60;frame(now);
   });
   const now=performance.now();
   if(!nextFrame||now-nextFrame>34)nextFrame=now+1000/60;
   timer=setTimeout(()=>{
    if(dead||paused||document.hidden)return;
    cancelAnimationFrame(raf);missed=Math.min(6,missed+2);
    const stamp=performance.now();
    nextFrame=Math.max(stamp+6,nextFrame+1000/60);frame(stamp);
   },Math.max(2,nextFrame-now+(missed>1?0:9)));
  }
  function pause(){
   if(paused||dead)return;
   paused=true;keys={};rear=false;cancelAnimationFrame(raf);clearTimeout(timer);AudioFX.stop();savePoint();panel();
  }
  function resume(){
   if(!paused||dead||busy)return;
   if(counting){race.count=3;counting=false}
   paused=false;ready=false;panel();lastTime=performance.now();nextFrame=0;missed=0;stepTime=0;AudioFX.init();schedule();
  }
  function action(a){
   if(dead||busy)return;
   const [cmd,val]=a.split(':'),n=+val,z=race.session;
   switch(cmd){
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
    case 'pause':paused?resume():pause();break;
    case 'auto':if(auto)race.handover={g:g.throttle,b:g.brake,x:g.steer,lat:g.lateral,t:race.time};auto=!auto;if(auto)race.usedAuto=true;Racing.tell(race,auto?'자동 주행 활성화 · F로 해제':'수동 조작 복귀');if(paused)panel();break;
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
    case 'guide':pref.guide=!pref.guide;persist();break;
    case 'rewind':rewind();if(paused){render();hud();resume()}break;
    case 'restart':if(race.race&&stored)saveRun(null);
     stop();mount(host,opt,pref,finish,leave,persist,null,saveRun);break;
    case 'assist':pref.assist=(pref.assist+1)%3;opt.assist=pref.assist;persist();panel();break;
    case 'audio':pref.sound=!pref.sound;AudioFX.enable(pref.sound);if(!paused)AudioFX.init();persist();if(paused)panel();break;
    case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});break;
    case 'fast':
     skip();break;
    case 'leave':{
     if(!ready&&race.race&&race.lights<=0&&!savePoint())break;
     stop();leave(!ready&&stored);break;
    }
   }
  }
  const held={KeyE:'clutch',Comma:'lookL',Period:'lookR',KeyX:'jump',KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',ShiftLeft:'boost',ShiftRight:'boost',Space:'boost',KeyR:'rear'};
  const single={KeyG:'engineer',KeyO:'title',KeyZ:'toggleHUD',KeyQ:'drs',BracketLeft:'weather',BracketRight:'clock',KeyL:'report',KeyY:'program',Escape:'pause',KeyC:'camera',KeyF:'auto',KeyP:'pit',KeyT:'tyre',KeyU:'audio',KeyM:'mfd',KeyN:'fold',KeyJ:'wing',KeyK:'flap',KeyI:'limiter',KeyB:'rewind',KeyV:'guide',KeyH:'data'};
  function down(e){
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.code==='Enter'&&paused){e.preventDefault();if(!e.repeat)resume();return}
   if(!paused&&/^Digit[0-9]$/.test(e.code)&&!e.repeat){action('ask:'+e.code.slice(-1));return}
   if(e.code==='KeyW'||e.code==='ArrowUp')keys.keyboardGas=true;
   if(held[e.code]){
    e.preventDefault();if(paused)return;keys[held[e.code]]=true;if(e.code==='KeyR')rear=true;
   }else if(single[e.code]){
    e.preventDefault();if(!e.repeat)action(single[e.code]);
   }
  }
  function up(e){if(e.code==='KeyW'||e.code==='ArrowUp')keys.keyboardGas=false;if(held[e.code])keys[held[e.code]]=false;if(e.code==='KeyR')rear=false}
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
  render();hud();panel();
 }
 return {mount};
})();



