// APEX SHIFT  •  sound.js
"use strict";
// All mechanical and interface effects are synthesized in real time.
globalThis.AudioFX=(()=>{
 let ac,master,engine,wind,osc=[],filter,noise,gain,started=false,enabled=true,lastGear,lastHit=0;
 function connect(){
  if(!enabled)return;
  if(!ac){
   try{
    ac=new (window.AudioContext||window.webkitAudioContext)();
    master=ac.createGain();master.gain.value=.52;
    let comp=ac.createDynamicsCompressor();comp.threshold.value=-14;master.connect(comp);comp.connect(ac.destination);
    let buf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),data=buf.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    noise=buf;
   }catch{enabled=false;return}
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{});
 }
 function tone(hz,dur=.06,amp=.08,to=hz,type='sine'){
  if(!enabled||!ac)return;
  let v=ac.createOscillator(),g=ac.createGain(),now=ac.currentTime;
  v.type=type;v.frequency.setValueAtTime(hz,now);v.frequency.exponentialRampToValueAtTime(to,now+dur);
  g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(amp,now+.004);
  g.gain.exponentialRampToValueAtTime(.0001,now+dur);v.connect(g);g.connect(master);v.start();v.stop(now+dur+.005);
 }
 function click(){connect();tone(580,.046,.021,210,'triangle')}
 // Firing order is approximated from three combustion events per crank revolution.
 // Timbre and engine room resonance are authored profiles, not recordings.
 const families=[1,2,0,1,1,1,2,0,3,2];
 const voice=[[.59,.85,.87,.51,.44,1.02],[.43,1,.93,.45,.49,.91],[.85,.95,.79,.62,.36,1.13],[.65,1,.74,.37,.64,.98]];
 let voices=[],aux=[],rush,echo,echoSend,tail;
 function whistle(type){
  const o=ac.createOscillator(),g=ac.createGain();o.type=type;g.gain.value=0;
  o.connect(g);g.connect(master);o.start();return {o,g}
 }
 function init(){
  connect();if(!enabled||!ac||started)return;
  lastGear=0;lastFX=-1;started=true;engine=ac.createGain();engine.gain.value=.0001;engine.connect(master);
  filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=2;filter.frequency.value=1200;filter.connect(engine);
  voices=[];aux=[whistle('sine'),whistle('triangle')];
  echoSend=ac.createGain();echoSend.gain.value=0;echo=ac.createDelay(.22);echo.delayTime.value=.072;
  tail=ac.createGain();tail.gain.value=.32;engine.connect(echoSend);echoSend.connect(echo);echo.connect(master);echo.connect(tail);tail.connect(echo);
  osc=[['sawtooth',.15],['triangle',.29],['sawtooth',.1],['sine',.17],['triangle',.10]].map(([type,level],i)=>{
   const o=ac.createOscillator(),g=ac.createGain();o.type=type;g.gain.value=0;voices.push([g.gain,level]);o.connect(g);g.connect(filter);o.start();return o;
  });
  wind=ac.createBufferSource();wind.buffer=noise;wind.loop=true;
  let nf=rush=ac.createBiquadFilter();nf.type='bandpass';nf.frequency.value=870;nf.Q.value=.44;
  gain=ac.createGain();gain.gain.value=0;wind.connect(nf);nf.connect(gain);gain.connect(master);wind.start();
 }
 let pass,pan,room,lastFX=0;
 function update(c,gas,wet,s,cam){
  if(!enabled||!started||!ac)return;
  const g=c.powertrain?.gear||Racing.gear(c.v),now=ac.currentTime;
  if(lastGear&&g!==lastGear&&g>0){
   if(g>lastGear)tone(120,.09,.11,43,'triangle');
   else tone(138,.078,.067,270,'triangle')
  }
  const p=c.powertrain||{},inside=cam===2,dist=s?Grid.wrap(c.d,s.t.length):0;
  const tunnel=s?.t.code==='MON'&&dist>=1550&&dist<2025||s?.t.code==='UAE'&&c.pit===3&&dist>=77*s.t.step&&dist<118*s.t.step;
  const walls=s&&s.t.at(c.d).wall<11;
  echoSend.gain.setTargetAtTime(tunnel?(inside?.31:.58):walls?.107:.018,now,.105);
  lastGear=g;
  if(c.flash>.1&&now-lastHit>.3){tone(123,.19,.15,25,'sawtooth');lastHit=now}
  if(s&&now-lastFX>.13){
   lastFX=now;
   if(c.body.bottom>600)tone(75,.085,.073,33,'triangle');
   else if(c.wheels.some(w=>w.ground===1))tone(53,.063,.046,82,'square');
   else if(c.wheels.some(w=>Math.abs(w.slip)>.18||w.usage>.94&&Math.abs(w.angle)>.085))tone(731,.095,.029,555,'sawtooth');
   if(!pass&&ac.createStereoPanner){
    pan=ac.createStereoPanner();room=ac.createDelay(.5);room.delayTime.value=.085;
    pass=ac.createGain();pass.gain.value=0;let o=ac.createOscillator();o.type='triangle';o.connect(pass);o.start();pass.source=o;
    pass.connect(pan);pan.connect(master);room.volume=ac.createGain();room.volume.gain.value=.18;
    pan.connect(room);room.connect(room.volume);room.volume.connect(master);
   }
   if(pass){
    let near=74,op;
    for(let v of s.cars)if(v!==c&&!v.out&&!v.pit&&!['queue','garage'].includes(v.run)){
     const d=Math.abs(Racing.delta(v.d,c.d,s.t.length));if(d<near){near=d;op=v}
    }
    pass.gain.setTargetAtTime((op?1:0)*(cam===2?.038:.125)/(1+near*.095),now,.045);
    if(op){
     pan.pan.setTargetAtTime(Math.tanh((op.x-c.x)/(2+near*.12)),now,.034);
     pass.source.frequency.setTargetAtTime(Math.max(55,(op.powertrain.rpm/38)*(1-Math.sign(Racing.delta(op.d,c.d,s.t.length))*(op.v-c.v)/343)),now,.033);
    }
    room.volume.gain.setTargetAtTime(tunnel?.57:walls?.28:.074,now,.08);
   }
  }
  const base=[0,0,22,32,42,51,62,73,85][g],factor=clamp01((c.v-base)/(g===1?22:11));
  const rpm=p.rpm||((g<=1?3500:8500)+factor*3700+gas*1400);
  const f=Math.max(132,rpm/20)+Math.sin(now*39)*1.45;
  const timbre=voice[families[c.team]??0],lift=clamp01((rpm-5900)/5200)*(1-gas);
  osc.forEach((o,i)=>{
   o.frequency.setTargetAtTime(f*[1/6,1/3,.502,1,2.003][i],now,.016);
   const [ctrl,level]=voices[i];ctrl.setTargetAtTime(level*timbre[i]*(i>2?.55+.54*gas:.89+.22*lift),now,.042);
  });
  const cut=p.shift>0?.55:1;
  engine.gain.setTargetAtTime((.105+gas*.155+c.v*.00062+lift*.029)*cut,now,.016);
  filter.frequency.setTargetAtTime((460+gas*950+f*1.87)*timbre[5]*(inside?.69:1),now,.046);
  const boost=clamp01(((p.turbo||31000)-31000)/91000);
  aux[0].o.frequency.setTargetAtTime((p.turbo||31000)/60,now,.037);
  aux[0].g.gain.setTargetAtTime((.003+.008*lift)*boost,now,.05);
  aux[1].o.frequency.setTargetAtTime(292+rpm*.118,now,.021);
  aux[1].g.gain.setTargetAtTime((inside?.008:.004)*clamp01(((p.regen||0)+(p.mguk||0)*.46)/103000),now,.032);
  rush.frequency.setTargetAtTime((inside?445:690)+c.v*5+wet*430,now,.08);
  gain.gain.setTargetAtTime((.002+c.v*(.00076+wet*.00049)+wet*.009+Math.min(.123,c.off*.077)+c.brake*.022)*(inside?.68:1),now,.07);
 }
 function clamp01(x){return Math.max(0,Math.min(1,x))}
 function stop(){
  if(!started)return;started=false;if(pass){pass.gain.cancelScheduledValues(ac.currentTime);pass.gain.value=0;
   pass.source.stop();pass.disconnect();pan.disconnect();room.disconnect();room.volume.disconnect();pass=pan=room=null}
  let now=ac.currentTime;engine.gain.setTargetAtTime(0,now,.015);gain.gain.setTargetAtTime(0,now,.015);
  const nodes=[echo,echoSend,tail];echoSend.gain.setTargetAtTime(0,now,.02);tail.gain.setTargetAtTime(0,now,.02);
  setTimeout(()=>nodes.forEach(n=>n.disconnect()),265);
  for(let {o,g} of aux){g.gain.setTargetAtTime(0,now,.009);o.stop(now+.07)}
  aux=[];voices=[];for(let o of osc)o.stop(now+.07);wind.stop(now+.07);osc=[];
 }
 function enable(x){enabled=!!x;if(!enabled)stop();if(master)master.gain.value=x?.52:0;if(enabled)connect()}
 return {tone,click,init,update,stop,enable};
})();



