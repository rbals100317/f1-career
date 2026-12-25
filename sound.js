// APEX SHIFT  •  sound.js
"use strict";
// All mechanical and interface effects are synthesized in real time.
globalThis.AudioFX=(()=>{
 let ac,master,engine,sum,wind,osc=[],filter,noise,gain,started=false,enabled=true,lastGear,lastHit=0;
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
 function click(){connect();tone(580,.064,.052,210,'triangle')}
 function init(){
  connect();if(!enabled||!ac||started)return;
  started=true;engine=ac.createGain();engine.gain.value=.0001;engine.connect(master);
  filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=2;filter.frequency.value=1200;filter.connect(engine);
  osc=[['sawtooth',.15],['triangle',.29],['sawtooth',.1],['sine',.17],['triangle',.10]].map(([type,level],i)=>{
   const o=ac.createOscillator(),g=ac.createGain();o.type=type;g.gain.value=level;o.connect(g);g.connect(filter);o.start();return o;
  });
  wind=ac.createBufferSource();wind.buffer=noise;wind.loop=true;
  let nf=ac.createBiquadFilter();nf.type='bandpass';nf.frequency.value=870;nf.Q.value=.44;
  gain=ac.createGain();gain.gain.value=0;wind.connect(nf);nf.connect(gain);gain.connect(master);wind.start();
 }
 let pass,pan,room,lastFX=0;
 function update(c,gas,wet,s,cam){
  if(!enabled||!started||!ac)return;
  const g=c.powertrain?.gear||Racing.gear(c.v),now=ac.currentTime;
  if(g!==lastGear&&g>1)tone(120,.125,.21,43,'triangle');
  lastGear=g;
  if(c.flash>.1&&now-lastHit>.3){tone(123,.26,.3,25,'sawtooth');lastHit=now}
  if(s&&now-lastFX>.084){
   lastFX=now;
   if(c.body.bottom>120)tone(75,.085,.14,33,'triangle');
   else if(c.wheels.some(w=>w.ground===1))tone(53,.085,.1,82,'square');
   else if(c.wheels.some(w=>Math.abs(w.slip)>.22))tone(731,.11,.039,555,'sawtooth');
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
    pass.gain.setTargetAtTime((op?1:0)*(cam===2?.042:.19)/(1+near*.095),now,.045);
    if(op){
     pan.pan.setTargetAtTime(Math.tanh((op.x-c.x)/(2+near*.12)),now,.034);
     pass.source.frequency.setTargetAtTime(Math.max(55,(op.powertrain.rpm/38)*(1-Math.sign(op.d-c.d)*(op.v-c.v)/343)),now,.033);
    }
    room.volume.gain.value=s.t.code==='MON'&&Grid.wrap(c.d,s.t.length)>1200&&Grid.wrap(c.d,s.t.length)<1850?.6:s.t.at(c.d).wall<11?.31:.08;
   }
  }
  const base=[0,0,22,32,42,51,62,73,85][g],factor=clamp01((c.v-base)/(g===1?22:11));
  const f= (c.powertrain?.rpm?c.powertrain.rpm/76:g===1?50+105*factor:121+45*factor)+gas*16+Math.sin(now*39)*1.45;
  osc.forEach((o,i)=>o.frequency.setTargetAtTime(f*[.5,1,2.007,3,4.006][i],now,.031));
  engine.gain.setTargetAtTime(.09+gas*.165+c.v*.00073,now,.04);
  filter.frequency.setTargetAtTime(490+gas*590+f*3,now,.06);
  gain.gain.setTargetAtTime(.002+c.v*.00093+wet*.037+Math.min(.29,c.off*.13)+c.brake*.022,now,.07);
 }
 function clamp01(x){return Math.max(0,Math.min(1,x))}
 function stop(){
  if(!started)return;started=false;if(pass)pass.gain.value=0;
  let now=ac.currentTime;engine.gain.setTargetAtTime(0,now,.015);gain.gain.setTargetAtTime(0,now,.015);
  for(let o of osc)o.stop(now+.07);wind.stop(now+.07);osc=[];
 }
 function enable(x){enabled=!!x;if(!enabled)stop();if(master)master.gain.value=x?.52:0;if(enabled)connect()}
 return {tone,click,init,update,stop,enable};
})();



