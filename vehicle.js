"use strict";
if(typeof require==='function'&&!globalThis.DriverInput)require('./controls');
globalThis.VehicleDynamics=(()=>{
 const {clamp,spec}=Grid;
 function init(s,c,legacy=false){
  const base=(c.player&&s.opts.setup!=null?c.setup:Engineering.circuitPack(s.t));
  const tune=c.player?s.opts.tune:null;
  c.crew=s.opts.facilities?.[c.team]||null;
  c.cfg=tune?Engineering.setup(tune,base):Works.recommend(c.team,s.t,base,s.opts.sky,c.crew);
  if(!legacy&&tune?.fuelOffset)c.startFuel=c.fuel=Works.fuel(c.startFuel,tune.fuelOffset);
  c.design=Engineering.profile(c.team,s.t,c.cfg);
  if(!legacy&&c.cfg.fuel)c.startFuel=c.fuel=c.cfg.fuel;
  c.health={wingL:1,wingR:1,rear:1,drs:1,floor:1,diffuser:1,beam:1,body:1,wheels:1,steering:1,cooling:1,ice:1,gearbox:1,turbo:1,k:1,h:1};
  c.body={h:0,dh:0,pitch:0,dp:0,roll:0,dr:0,front:c.cfg.front*.001,rear:c.cfg.rear*.001,
   yaw:0,yawRate:0,ax:0,ay:0,flow:1,balance:.45,bottom:0,cop:0,aeroPitch:0,aeroRoll:0,aeroYaw:0,sideForce:0,totalLoad:0};
  c.input={rack:0,gas:0,brake:0};c.roadAngle=0;c.driveMode=null;
  c.unlimited=!!(c.player&&s.opts.controls&&!s.opts.controls.pit);
  c.prevD=c.d;c.prevX=c.x;c.prevV=c.v;
  PowerUnit.init(c);TirePhysics.mount(c);Aerodynamics.init(c);
  DamageSystem.init(c);
  if(c.puWear)for(const [id,key] of Object.entries({ICE:'ice',TC:'turbo',K:'k',H:'h',G:'gearbox'}))
   c.health[key]=1-(c.puWear[id]||0)*.22;
 }
 // Reference mass includes intact bodywork. Removed masses and positions are game estimates.
 function inertia(c){
  const p=c.body,h=c.health,f=c.fuel;
  const left=h.wingL<.14?2.4:0,right=h.wingR<.14?2.4:0;
  const nose=(h.nose<.12?4.6:0)+left+right,tail=h.rear<.14?7.7:0;
  const m=p.mass=spec.dryMass+f-nose-tail;
  p.cgX=(left-right)*.58/m;p.cgZ=(-f*.159-nose*2.44+tail*2.26)/m;
  p.cgH=(spec.dryMass*.291+f*(.272+.00053*f)-.21*nose-.804*tail)/m;
  p.ix=1130+f*.064-nose*5.97-tail*5.11;p.iz=318+f*.042-tail*.49;
  p.iy=1210+f*.085-nose*6.13-tail*5.26;
  return m
 }
 function tick(s,c,dt,here,slip,boost,want,assist,fast){
  const p=c.body,w=c.wheels,t=s.t,v=c.v,mass=inertia(c);
  for(let i=0;i<4;i++)TrackSurface.read(s,c,w[i],dt);
  Aerodynamics.update(s,c,slip,dt);
  // Average grade over a 36 m window. Bound discontinuities in reconstructed course profiles.
  const span=18,vertical=v*v*(t.at(c.d+span).slope-t.at(c.d-span).slope)/(2*span);
  const scale=1/Math.sqrt(1+here.bank*here.bank);
  const normal=9.81*scale/Math.sqrt(1+here.slope*here.slope)-
   clamp(p.ay*here.bank*scale,-1.8,3.7)+clamp(vertical,-2.1,2.6);
  p.normalG=(p.normalG??9.81)+(normal-(p.normalG??9.81))*(1-Math.exp(-dt*14));
  if(c.specNew&&v>49)c.load*=1.016;
  SuspensionPhysics.update(c,dt,fast);
  if(c.specNew&&v>49&&w.some(a=>a.ground===1)){p.aeroYaw+=450*Math.sign(c.x);p.bottom+=200}
  PowerUnit.update(s,c,dt,boost);
  BrakeSystem.update(c);
  const avgT=Grid.tires[c.tire][4]*(1-.043*c.durability)*(c.tire>=3&&(c.moist??s.wet)<.3?2.6:1);
  c.wearRate=avgT*(!s.race?.021:s.opts.mode==='sprint'?.017:s.laps>=t.laps*.2?1.25/s.laps:.139)/t.length;
  p.totalLoad=w[0].load+w[1].load+w[2].load+w[3].load;
  const bank=-9.81*here.bank*scale;
  const request=mass*DriverInput.rack(c,here,want,assist);
  let fx=0,fy=0,moment=0,wear=0;
  for(let i=0;i<4;i++){
   const a=w[i],n=fast?1:Math.max(1,Math.ceil(dt*240-1e-8)),h=dt/n;
   let longitudinal=0,lateral=0;
   for(let sub=0;sub<n;sub++){
    TirePhysics.forces(s,c,a,h,request,assist);
    longitudinal+=a.fx;lateral+=a.fy
   }
   a.fx=longitudinal/n;a.fy=lateral/n;
   const rolling=a.load>1?(a.rr+.041*a.flat+.115*Number(a.puncture))*a.load*clamp(v/2,0,1):0;
   fx+=a.fx-rolling;fy+=a.fy;moment+=(a.z-p.cgZ)*a.fy-(a.x-p.cgX)*(a.fx-rolling)+a.align;wear+=a.wear;
   if(a.flat>.15)a.du+=a.flat*.04*Math.sin(a.spin);
  }
  p.rackTorque=w[0].align+w[1].align;
  // Only contact work that reaches the rear shaft can charge the accumulator.
  const pu=c.powertrain;
  if(pu.regen>0){
   const shaft=Math.max(0,-w[2].fx)*Math.min(v,Math.abs(w[2].omega)*.357)+Math.max(0,-w[3].fx)*Math.min(v,Math.abs(w[3].omega)*.357);
   const missing=Math.max(0,pu.regen-shaft);
   pu.regen-=missing;c.harvested=Math.max(0,c.harvested-missing*.95*dt/1e6);
   c.ers=clamp(c.ers-missing*.95*dt/40000,0,100);
  }
  ThermalSimulation.unit(s,c,dt);
  DamageSystem.advance(s,c,dt);
  c.tread=clamp(1-wear*.25,0,1);
  p.ax=clamp((fx-c.drag-.26*p.bottom)/mass-here.slope*9.81,-68,38);
  p.ay=(fy+p.sideForce)/mass+bank;
  const aid=c.driveMode||DriverInput.ai;
  const rearSlip=Math.max(Math.abs(w[2].slip),Math.abs(w[3].slip));
  const over=clamp((rearSlip-.19)*2.7,0,1)*clamp(Math.abs(p.ay)/9,0,1);
  const frontSlip=Math.max(Math.abs(w[0].slip),Math.abs(w[1].slip));
  const rotation=over*(1-clamp(frontSlip*1.65,0,1));
  const yawTorque=(moment+p.aeroYaw)/p.iy;
  const stability=aid.stability?aid.stableGain:0;
  // Directional stiffness and damping fall with rear contact load. In flight tyres cannot align the chassis.
  const contact=clamp((w[2].load+w[3].load)/Math.max(.36*p.totalLoad,2500),0,1);
  const restoring=(54+17*stability)*(1-.75*rotation)*contact;
  const damping=(12.3+3.4*stability)*(1-.51*rotation)*contact;
  const counter=Math.sign(c.steer)!==Math.sign(p.yaw)?Math.abs(c.steer):0;
  p.yawRate=clamp(p.yawRate+dt*(yawTorque-damping*p.yawRate-restoring*p.yaw+rotation*Math.sign(p.ay)*12*contact),-2.8,2.8);
  p.yaw=clamp(p.yaw+p.yawRate*dt,-.7,.7);
  p.loss=clamp((p.loss||0)+dt*(rotation*(2.65-1.99*stability)*(1-counter)-.46-1.4*counter),0,1);
  if(!p.spinRate&&p.loss>.56&&Math.abs(p.yaw)>.15&&v>11){
   p.spinRate=Math.sign(p.yaw)*4.25;p.spin=0;p.loss=0;
  }
  if(p.spinRate){
   p.spin+=p.spinRate*dt;
   p.spinRate*=Math.exp(-dt*(.98+(aid.recovery?.33*aid.spinGain:0)));
   p.ax-=Math.min(15,v*1.95);p.ay*=.3;
   if(Math.abs(p.spinRate)<(.55+(aid.recovery?1.15*aid.spinGain:0))||v<2){p.spinRate=0;p.loss=0}
  }else if(p.spin)p.spin*=Math.exp(-dt*(3.5+(aid.recovery?2.5*aid.spinGain:0)));
  c.v=clamp(v+p.ax*dt,0,115);
  // No lateral velocity teleport at lift-off. The same tyre budget applies to both drivers.
  const residual=clamp(p.ay-p.curve,-50,50);
  const excess=Math.abs(p.command-p.ay);
  p.sliding=clamp((excess-2)/18,0,1);
  const yaw=p.yaw*v*(.62-.39*stability)+p.aeroYaw*.0012;
  const damper=(.49+clamp(16-v,0,16)*.21)+(p.spinRate?.85:0);
  c.lateral=clamp(c.lateral+(residual+(yaw-c.lateral*damper)*contact)*dt,-23,23);
  c.x+=c.lateral*dt*clamp(c.v/8,0,1);
  if(!c.fuel&&c.v<1)c.out=1;
 }
 // Wet braking plan. Observe only the car's water depth and slip, then project
 // those conditions onto known corner geometry. Never read future rainfall or a rival's plan.
 // Only an automatic driver or an enabled braking assist consumes the returned advice.
 function wetTarget(s,c,target,water){
  if(water<.025){c.wetPlan=null;return target}
  const prev=c.wetPlan;
  if(prev&&c.d>=prev.d&&c.d-prev.d<4&&s.time>=prev.time&&s.time-prev.time<.085)
   return Math.min(target,prev.limit);
  const w=c.wheels,o=TirePhysics.compounds[c.tire];
  const depth=(w[0].water+w[1].water+w[2].water+w[3].water)*.25;
  const hydro=(w[0].hydro+w[1].hydro)*.5;
  const sample=clamp(.5*depth+.825*water,0,2.7);
  const measured=prev?Grid.mix(prev.depth,sample,.24):sample;
  const surface=clamp(1-.115*measured,.65,1);
  const mu=o[1]*surface*1.066*(1-.13*hydro-.13*(1-c.tread)**2)*(.91-.08*c.wake);
  const down=.00342*c.air*mu;
  const decel=clamp((10.5+.0022*c.v*c.v)*(1-.16*hydro),8.5,25);
  const length=clamp(c.v*c.v/(2*decel)+25,54,232);
  let available=102*102;
  for(let ds=0;ds<=length;ds+=5){
   const a=s.t.at(c.d+ds),bend=Math.abs(a.bend),k=bend/(1+6*bend);
   if(k<=down)continue;
   const normal=9.81/Math.sqrt(1+a.slope*a.slope);
   const limit2=mu*normal/(k-down);
   // Braking into a descending bend leaves less longitudinal reserve for the turn.
   const reserve=1-clamp(-a.slope*2.6,0,.44);
   const budget=limit2+2*decel*reserve*Math.max(0,ds-c.v*.14-4);
   if(budget<available)available=budget
  }
  const limit=Grid.mix(102,Math.max(11,Math.sqrt(available)),clamp(water/.4,0,1));
  c.wetPlan={d:c.d,time:s.time,depth:measured,limit};
  return Math.min(target,limit)
 }
 return {init,tick,inertia,wetTarget};
})();


