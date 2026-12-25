"use strict";
// Continuous control targets. Integrate once per physics tick, including fast-forward handovers.
globalThis.DriverInput=(()=>{
 const {clamp,mix}=Grid, names=['EASY','STANDARD','SPORT','SIMULATION','CUSTOM'];
 const fields=[['abs','ABS'],['tc','트랙션 컨트롤'],['steering','조향 보조'],['braking','제동 보조'],['stability','차체 안정화'],['counter','카운터 스티어'],['gear','자동 변속'],['clutch','자동 클러치'],['drs','자동 DRS'],['ers','자동 ERS'],['line','레이싱 라인'],['pit','피트 제한 보조'],['recovery','스핀 복구'],['ramp','점진 제동']];
 const sliders=[['sensitivity','조향 감도',55,145,100],['linearity','조향 곡선',70,210,128],['dead','스틱 데드존',0,25,6],['saturation','최대 입력 지점',65,100,98],['speed','조향 속도',55,165,100],['returnSpeed','복귀 속도',65,165,100],['speedGain','고속 감도 보정',0,130,100],['pedal','가속 응답',60,170,100]];
 const flags=['11111111111111','11101111111111','00000011000101','00000000000000'];
 function profile(i=1,edit={}){
  i=clamp(i|0,0,4);
  const p={preset:i};fields.forEach(([k],j)=>p[k]=edit[k]===undefined?flags[i===4?1:i][j]==='1':!!edit[k]);
  for(const [k,,a,b,f]of sliders)p[k]=clamp(Number.isFinite(edit[k])?edit[k]:f,a,b);
  if(i===0){p.sensitivity=89;p.linearity=142;p.pedal=85}
  if(i===2||i===3){p.linearity=i===2?118:103;p.pedal=125}
  // Fractions of the former full interventions. Input shaping never reads racing line or curvature.
  const base=i===4?(edit.strengthFrom??1):i;
  p.strengthFrom=base;
  const strength=[[.54,.65,.8,.85,1,.99],[.15,.18,.29,.35,.68,.9],[0,0,0,0,.42,.92],[0,0,0,0,.52,.93]][base]||[.15,.18,.29,.35,.68,.9];
  [p.steerGain,p.counterGain,p.stableGain,p.spinGain,p.tcGain,p.absGain]=strength;
  if(i===4){p.steerGain ||= .15;p.counterGain ||= .18;p.stableGain ||= .29;p.spinGain ||= .35}
  return p
 }
 const beginner=profile(0,{braking:true}),standard=profile(1),raw=profile(3,{gear:true,clutch:true,drs:true,pit:true}),ai=profile(1);
 function get(opts){return opts.controls||[raw,standard,beginner][opts.assist??1]||standard}
 function bind(prefs,p){
  prefs.controls=p;prefs.guide=p.line;prefs.manualDRS=+!p.drs;
  prefs.assist=p.preset===0?2:p.steering?1:0;
 }
 function apply(opts,p){
  opts.controls=p;opts.manualDRS=!p.drs;opts.clutch=!p.clutch;opts.assist=p.preset===0?2:p.steering?1:0
 }
 const approach=(value,target,rate)=>value+clamp(target-value,-rate,rate);
 function axis(raw,p){
  return Math.sign(raw)*clamp((Math.abs(raw)*100-p.dead)/(p.saturation-p.dead),0,1)
 }
 const defaults={mode:0,index:-1,steering:0,reverse:0,range:360,gas:7,brake:6,gasRest:0,gasFull:1,brakeRest:0,brakeFull:1,
  up:0,down:2,clutch:4,boost:5,rumble:45};
 function controller(config=defaults){
  try{
   const pads=globalThis.navigator?.getGamepads?.();
   if(!pads||config.mode===2)return null;
   if(config.index>=0)return pads[config.index]||null;
   for(const pad of pads)if(pad?.connected!==false&&pad)return pad;
  }catch{} // Permissions Policy may disable Gamepad even when the API exists.
  return null
 }
 function pedalRaw(pad,k){
  return k<0?pad?.axes?.[-1-k]:pad?.buttons?.[k]?.value
 }
 function pedal(pad,p,k){
  const rest=p[k+'Rest'],width=p[k+'Full']-rest,raw=pedalRaw(pad,p[k]);
  if(!Number.isFinite(raw)||Math.abs(width)<.08)return 0;
  return clamp((raw-rest)/width,0,1)
 }
 function poll(keys,pad,p=defaults){
  const fresh=pad&&keys.padId!==pad.id;
  keys.padId=pad?.id;
  keys.wheel=!!pad&&p.mode===1;
  keys.axis=clamp((pad?.axes?.[p.steering]||0)*(p.reverse?-1:1),-1,1);
  keys.trigger=pedal(pad,p,'gas');keys.triggerBrake=pedal(pad,p,'brake');
  keys.padClutch=!!pad?.buttons?.[p.clutch]?.pressed;
  keys.padBoost=!!pad?.buttons?.[p.boost]?.pressed;
  const up=!!pad?.buttons?.[p.up]?.pressed,down=!!pad?.buttons?.[p.down]?.pressed;
  if(!fresh&&up!==down&&(up?!keys.padUp:!keys.padDown))keys.shift=up?1:-1;
  keys.padUp=up;keys.padDown=down;keys.range=p.range
 }
 function haptic(pad){
  const act=pad?.vibrationActuator;
  return act?.playEffect&&(!act.effects||act.effects.includes('dual-rumble'))?act:null
 }
 function feedback(pad,c,level){
  const act=haptic(pad);if(!act||!level)return;
  let slip=0,kerb=0;
  for(const w of c.wheels){
   slip=Math.max(slip,clamp((Math.abs(w.slip)-.095)*2.2,0,1),clamp((w.usage-.89)*4,0,.45));
   if(w.ground===1||w.ground===7)kerb=Math.max(kerb,clamp(.19+Math.abs(w.speed)*.58,.2,.85));
  }
  const hit=clamp(c.flash*4,0,1),v=clamp(c.v/13,0,1);
  const strong=clamp(hit+v*(kerb*.67+slip*.24),0,1)*level/100,weak=clamp(hit*.55+v*(slip+.55*kerb),0,1)*level/100;
  if(strong+weak<.02)return;
  try{act.playEffect('dual-rumble',{startDelay:0,duration:76,strongMagnitude:strong,weakMagnitude:weak})?.catch?.(()=>{})}catch{}
 }
 function update(s,c,input,dt,here,target,line,straight){
  const p=get(s.opts),b=c.body,v=c.v,fast=clamp((v-16)/65,0,1),begin=p.preset===0;
  const a=c.input??={rack:0,gas:0,brake:0};
  const key=+!!input.right- +!!input.left;
  const wheel=!!input.wheel&&!key,dir=key||axis(input.axis||0,p);
  let speed=(.156+.124*fast+.057*fast*fast)*100/p.speed;
  const back=(.134+.06*fast)*100/p.returnSpeed;
  const sat=clamp(Math.abs(b.rackTorque||0)/410,0,1);
  // Crossing centre consumes real time. Preserve the unused fraction of the tick on a reversal.
  let remaining=dt;
  if(dir*a.rack<0){
   const ret=back*(wheel?.27:.58)/(1+.11*sat),cost=Math.abs(a.rack)*ret;
   a.rack=approach(a.rack,0,remaining/ret);
   remaining=Math.max(0,remaining-cost)
  }
  const rate=wheel?.033:dir?speed:back/(1+.088*sat);
  a.rack=approach(a.rack,dir,remaining/rate);
  a.wheel=wheel;a.range=wheel?clamp(input.range||360,180,1080):0;
  let steer=clamp(Math.sign(a.rack)*Math.abs(a.rack)**(p.linearity*.01)*p.sensitivity*.01,-1,1);
  const gas=Math.max(input.gas||input.cruise?1:0,input.trigger||0);
  let brake=Math.max(input.brake?1:0,input.triggerBrake||0);
  if(p.braking&&v>target*.995)brake=Math.max(brake,clamp((v-target*.979)*.52,0,1));
  if(!c.unlimited&&c.pitTire>=0&&c.d>0){
   const remain=s.t.length-196-Grid.wrap(c.d,s.t.length),limit=s.t.pitLimit/3.6;
   if(remain>0&&remain<295&&v>Math.sqrt(limit*limit+Math.max(0,remain-8)*31))brake=1;
  }
  if(p.braking&&s.flag==='vsc'&&v>42)brake=1;
  const ramp=(.128+.14*(1-fast)+.042*Math.abs(steer))*100/p.pedal;
  const throttle=brake>.01?0:gas;
  a.gas=approach(a.gas,throttle,dt/(throttle>a.gas?ramp:.079));
  if(p.ramp&&brake>0){
   const normal=(b.totalLoad||8800)*1.96;
   brake*=clamp(normal/40800+.092,.36,1)*(1-.23*Math.abs(steer)*(1-fast*.6));
  }
  a.brake=approach(a.brake,brake,dt/(brake>a.brake?(p.ramp?.087:.039):(p.ramp?.122:.066)));
  const g=p.tc?Math.min(a.gas,clamp(1-(Math.max(c.wheels[2].slip,c.wheels[3].slip)-.086)*(begin?3:1.85)*p.tcGain,.5,1)):a.gas;
  // A human controls the steering rack. Optional damping only trims driver input near saturation.
  const want=0;
  c.manualGear=!p.gear;c.shiftCommand=input.shift||0;
  c.clutchHeld=!p.clutch&&(input.clutch||input.padClutch);
  c.driveMode=p;
  const boost=!!(input.boost||input.padBoost||p.ers&&straight&&v>36&&c.ers>22&&g>.72);
  return {steer,gas:g,brake:a.brake,boost,want};
 }
 // Steering geometry is shared by the contact model, the two uprights and the display.
 function rack(c,here,want,assist){
  const p=c.driveMode||ai, v=c.v, b=c.body, wb=c.design.wb;
  const bend=here.bend/(1+Math.abs(here.bend)*6),curve=bend*v*v;
  let angle;
  if(c.driveMode){
   const wheel=c.input?.wheel;
   const limit=wheel?.515:clamp((.038+.5/(1+(v/20)**2))*(1+(100-p.speedGain)*.008),.043,.515);
   angle=limit*clamp(c.steer*(wheel?c.input.range/360:1),-1,1)*c.health.steering;
   if(p.steering&&angle){
    const slip=clamp((Math.abs(b.yaw)-.022)*6+(b.sliding||0)*.48,0,1);
    angle*=1-p.steerGain*slip;
   }
   // A transient countersteer is allowed only for a sliding axle with yaw away from the tyres.
   if(p.counter&&Math.abs(b.yaw)>.085&&Math.abs(b.yawRate)>.11&&b.yaw*b.yawRate>0&&b.yaw*angle>0)
    angle-=clamp((b.yaw+b.yawRate*.08)*.26,-.042,.042)*p.counterGain;
   angle=clamp(angle,-limit,limit);
  }else{
   const ax=clamp((want*c.health.steering-c.lateral)*7.8,-30,30);
   angle=clamp(Math.atan(wb*(bend+ax/Math.max(140,v*v))),-.51,.51);
  }
  c.roadAngle=angle;
  const K=Math.tan(angle)/wb;
  for(let i=0;i<2;i++){const w=c.wheels[i];w.steerAngle=Math.atan(wb*K/(1-K*w.x))}
  const response=clamp(v/8,0,1);
  b.command=K*v*v;
  b.curve=curve;
  b.reserve=clamp((b.totalLoad*2.08/(798+c.fuel)-Math.abs(curve))/20,0,1);
  return (b.command+9.81*here.bank)*response;
 }
 // Input setup is local to the browser. Never write hardware identity to a career save.
 const keySlots=[['KeyW','가속'],['KeyS','제동'],['KeyA','왼쪽'],['KeyD','오른쪽'],['KeyE','클러치'],['ShiftLeft','추월'],['Equal','기어 +'],['Minus','기어 −']];
 const keyOptions=keySlots.map(v=>v[0]).concat(['Numpad0','Numpad1','Numpad2','Numpad3','Numpad4','Numpad5','Numpad6','Numpad7','Numpad8','Numpad9','NumpadMultiply','NumpadDivide','NumpadDecimal','Semicolon','Quote','Slash','Backslash']);
 const keyName=k=>k.replace(/^Key/,'').replace(/^Numpad/,'Num ').replace('Equal','=').replace('Minus','−').replace('ShiftLeft','Shift L');
 function remap(pref,key){
  const keys=pref.keys||{},action=keySlots.find(([code])=>(keys[code]||code)===key);
  return action?action[0]:keySlots.some(([code])=>code===key)?'':key
 }
 function hardware(pref){
  const p={...defaults,...pref.hardware};
  const select=(k,name,pairs,selected=p[k])=>'<label style="display:flex;align-items:center;justify-content:space-between;gap:.65rem;margin:6px 0">'+name+
   '<select data-device="'+k+'" style="width:57%;margin:0;min-height:2.3rem;padding:.35rem .6rem">'+pairs.map(([v,n])=>'<option value="'+v+'" '+(v===selected?'selected':'')+'>'+n+'</option>').join('')+'</select></label>';
  const buttons=Array.from({length:32},(_,n)=>[n,'버튼 '+n]),axes=Array.from({length:12},(_,n)=>[n,'축 '+n]);
  const pedals=axes.map(([v,n])=>[-1-v,n]).concat(buttons);
  return '<details class="driverGroup" id="inputRig"><summary>입력 장치 · 진동 · 키 설정</summary>'+
   select('mode','장치',[[0,'게임패드'],[1,'레이싱 휠'],[2,'키보드 전용']])+
   select('index','연결 순서',[[-1,'자동'],[0,'1'],[1,'2'],[2,'3'],[3,'4']])+
   '<p class="dim" data-meter style="font-variant-numeric:tabular-nums;min-height:2.7em"></p>'+
   select('steering','조향',axes)+select('reverse','조향 방향',[[0,'기본'],[1,'반전']])+
   select('range','휠 회전 범위',[180,240,270,300,360,450,540,720,900,1080].map(x=>[x,x+'°']))+
   '<p class="dim">휠 모드에서 장치의 전체 회전 범위를 맞춰 줘. 차량은 좌우 180°에서 최대 조향에 도달해. 스틱 데드존과 조향 곡선은 조향과 페달에서 조절할 수 있어.</p>'+
   select('gas','가속',pedals)+select('brake','제동',pedals)+
   '<p class="dim">페달에 맞는 축을 고른 뒤 두 페달을 함께 놓고 ①을 눌러. 각 페달을 끝까지 밟은 상태에서 ②, ③을 각각 눌러. 버튼 방식은 보정이 필요 없어.</p>'+
   '<div class="buttonrow"><button type="button" class="btn secondary sm" data-cal="rest">① 놓음</button><button type="button" class="btn secondary sm" data-cal="gas">② 가속 끝</button><button type="button" class="btn secondary sm" data-cal="brake">③ 제동 끝</button></div>'+
   '<p aria-live="polite" data-cal-note class="dim"></p>'+
   select('up','기어 +',buttons)+select('down','기어 −',buttons)+select('clutch','클러치',buttons)+select('boost','추월',buttons)+
   select('rumble','진동 세기',[0,20,45,65,85,100].map(n=>[n,n?n+'%':'끔']))+
   '<p class="dim">브라우저에서 Gamepad로 인식된 장치만 지원해. 연석과 슬립, 충돌 진동은 듀얼 럼블이 필요해. 휠 토크 피드백은 지원하지 않아.</p>'+
   '<details class="driverGroup"><summary>키보드 재지정</summary><p class="dim">같은 키를 선택하면 두 기능의 키가 서로 바뀌어. 방향키와 숫자패드 + / −는 항상 사용할 수 있어.</p>'+
   keySlots.map(([code,label])=>select(code,label,keyOptions.map(k=>[k,keyName(k)]),pref.keys?.[code]||code)).join('')+'</details>'+
   '<button type="button" class="btn secondary wide" data-cal="reset">입력 장치와 키 초기화</button></details>';
 }
 function connect(root,pref,save){
  const box=root.querySelector('#inputRig');if(!box)return;
  let p={...defaults,...pref.hardware},timer=0;
  const $=k=>box.querySelector('[data-device="'+k+'"]'),note=box.querySelector('[data-cal-note]'),meter=box.querySelector('[data-meter]');
  const commit=()=>{pref.hardware=p;save()};
  box.onchange=e=>{
   const k=e.target.dataset.device;if(!k)return;
   if(k in defaults){
    const next=+e.target.value;
    const buttonKeys=['up','down','clutch','boost','gas','brake'];
    if(buttonKeys.includes(k)){
     const duplicate=buttonKeys.find(q=>q!==k&&p[q]===next);
     if(duplicate){
      if(k==='gas'||k==='brake'||duplicate==='gas'||duplicate==='brake'){
       $(k).value=p[k];note.textContent='이미 사용 중인 입력이야. 다른 축이나 버튼을 선택해 줘.';return
      }
      p[duplicate]=p[k];$(duplicate).value=p[k]
     }
    }
    p[k]=next;
    if(k==='gas'||k==='brake'){p[k+'Rest']=next<0?1:0;p[k+'Full']=next<0?-1:1}
   }else{
    const keys=pref.keys??={},newCode=e.target.value;
    const other=keySlots.find(([code])=>code!==k&&(keys[code]||code)===newCode);
    if(other){keys[other[0]]=keys[k]||k;$(other[0]).value=keys[other[0]]}
    keys[k]=newCode
   }
   note.textContent='';commit()
  };
  box.onclick=e=>{
   const cmd=e.target.dataset.cal;if(!cmd)return;
   if(cmd==='reset'){
    p={...defaults};for(const k in p)$(k).value=p[k];pref.keys={};for(const [k]of keySlots)$(k).value=k;
    note.textContent='기본값으로 돌아왔어.';commit();return
   }
   const pad=controller(p),values={};
   for(const k of cmd==='rest'?['gas','brake']:[cmd]){
    const raw=pedalRaw(pad,p[k]);
    if(!Number.isFinite(raw)){note.textContent='연결 상태와 축 번호를 확인해 줘.';return}
    if(cmd!=='rest'&&Math.abs(raw-p[k+'Rest'])<.08){note.textContent='페달 범위가 너무 작아. 놓음부터 다시 보정해 줘.';return}
    values[k+(cmd==='rest'?'Rest':'Full')]=raw
   }
   Object.assign(p,values);commit();note.textContent=(cmd==='rest'?'중립':cmd==='gas'?'가속':'제동')+' 위치를 저장했어.'
  };
  function sample(){
   clearTimeout(timer);if(!box.isConnected||!box.open||root.hidden)return;
   const pad=controller(p),keys={};poll(keys,pad,p);
   const percent=x=>Math.round(100*x)+'%';
   const text=p.mode===2?'키보드 입력만 사용 중':!pad?'패드나 휠의 버튼을 눌러 연결해 줘.':
    '장치 '+(pad.index+1)+' · '+(haptic(pad)?'진동 지원':'진동 미지원')+' · 조향 '+percent(keys.axis)+' · 가속 '+percent(keys.trigger)+' · 제동 '+percent(keys.triggerBrake);
   if(meter.textContent!==text)meter.textContent=text;
   timer=setTimeout(sample,80)
  }
  box.ontoggle=sample;sample()
 }
 return {names,fields,sliders,profile,bind,apply,get,poll,update,rack,ai,standard,
  defaults,controller,haptic,feedback,hardware,connect,remap}
})();
