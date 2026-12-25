"use strict";
globalThis.VehicleDynamics=(()=>{
 const {clamp,spec}=Grid;
 function init(s,c,legacy=false){
  const base=(c.player&&s.opts.setup!=null?c.setup:Engineering.circuitPack(s.t));
  c.cfg=Engineering.setup(c.player?s.opts.tune:null,base);
  c.design=Engineering.profile(c.team,s.t,c.cfg);
  if(!legacy&&c.cfg.fuel)c.startFuel=c.fuel=c.cfg.fuel;
  c.health={wingL:1,wingR:1,rear:1,drs:1,floor:1,diffuser:1,beam:1,body:1,wheels:1,steering:1,cooling:1,ice:1,gearbox:1,turbo:1,k:1,h:1};
  c.body={h:0,dh:0,pitch:0,dp:0,roll:0,dr:0,front:c.cfg.front*.001,rear:c.cfg.rear*.001,
   yaw:0,yawRate:0,ax:0,ay:0,flow:1,balance:.45,bottom:0,cop:0,aeroPitch:0,aeroRoll:0,aeroYaw:0,sideForce:0,totalLoad:0};
  c.prevD=c.d;c.prevX=c.x;c.prevV=c.v;
  PowerUnit.init(c);TirePhysics.mount(c);Aerodynamics.init(c);
  DamageSystem.init(c);
  if(c.puWear)for(const [id,key] of Object.entries({ICE:'ice',TC:'turbo',K:'k',H:'h',G:'gearbox'}))
   c.health[key]=1-(c.puWear[id]||0)*.22;
 }
 function tick(s,c,dt,here,slip,boost,want,assist,fast){
  const p=c.body,w=c.wheels,t=s.t,v=c.v,mass=spec.dryMass+c.fuel;
  for(let i=0;i<4;i++)TrackSurface.read(s,c,w[i],dt);
  Aerodynamics.update(s,c,slip,dt);
  SuspensionPhysics.update(c,dt,fast);
  if(c.specNew&&c.v>49){c.load*=1.016;if(w.some(a=>a.ground===1)){p.aeroYaw+=450*Math.sign(c.x);p.bottom+=200}}
  PowerUnit.update(s,c,dt,boost);
  BrakeSystem.update(c);
  const avgT=Grid.tires[c.tire][4]*(1-.043*c.durability)*(c.tire>=3&&(c.moist??s.wet)<.3?2.6:1);
  c.wearRate=avgT*(!s.race?.022:s.opts.mode==='sprint'?.017:s.laps>=t.laps*.2?1.31/s.laps:.149)/t.length;
  p.totalLoad=w[0].load+w[1].load+w[2].load+w[3].load;
  // Path-relative steering rack. Driver requests lateral velocity, contact patches provide the forces.
  const turn=here.bend/(1+Math.abs(here.bend)*6),curve=turn*v*v;
  const rack=clamp((want*c.health.steering-c.lateral)*8,-28,28);
  const bank=-9.81*here.bank;
  const request=mass*(curve+rack-bank);
  let fx=0,fy=0,moment=0,wear=0;
  for(let i=0;i<4;i++){
   const a=w[i];TirePhysics.forces(s,c,a,dt,request,assist);
   const rolling=(a.rr+.041*a.flat+.115*Number(a.puncture))*a.load*clamp(v/2,0,1);
   fx+=a.fx-rolling;fy+=a.fy;moment+=a.z*a.fy-a.x*(a.fx-rolling);wear+=a.wear;
   if(a.flat>.15)a.du+=a.flat*.04*Math.sin(a.spin);
  }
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
  p.yawRate=clamp(p.yawRate+dt*((moment+p.aeroYaw)/1210-16*p.yawRate-66*p.yaw),-1.5,1.5);
  p.yaw=clamp(p.yaw+p.yawRate*dt,-.28,.28);
  c.v=clamp(v+p.ax*dt,0,115);
  const excess=Math.abs(p.ay-curve),authority=Math.min(1,Math.max(0,(p.totalLoad*1.95/mass-Math.abs(curve))/18));
  // Higher assists retain path following through sampled-radius discontinuities.
  const support=assist?clamp(.45+excess*.036,.45,1):.06;
  const ay=Grid.mix(clamp(p.ay-curve,-38,38),rack*(.58+.42*authority),support);
  c.lateral=clamp(c.lateral+(ay+p.yaw*v*(assist?.28:1.1)+p.aeroYaw*.0018)*dt,-23,23);
  c.x+=c.lateral*dt*clamp(c.v/17,0,1);
  if(!c.fuel&&c.v<1)c.out=1;
 }
 return {init,tick};
})();


