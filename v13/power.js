"use strict";
// SI internally, rpm at shafts and MJ on the lap counters. Differential and selected gear are shared with the HUD.
globalThis.Transmission=(()=>{
 const {clamp}=Grid,ratios=[4.7,3.53,2.77,2.26,1.90,1.63,1.433,1.27],finalDrive=3.77;
 function update(c,dt){
  const p=c.powertrain,nominal=c.v/.357;
  const axle=(c.wheels[2].omega+c.wheels[3].omega)*.5;
  // A slipping or locked driven wheel changes crank speed. Keep shift selection tied to
  // the road to avoid spurious double shifts during a short wheelspin or a downshift.
  const shaft=nominal*9.5493*finalDrive;
  if(!p.gear){p.gear=1;while(p.gear<8&&shaft*ratios[p.gear-1]>12250)p.gear++}
  let g=p.gear;p.shift=Math.max(0,p.shift-dt);
  const rpm=shaft*ratios[g-1];
  if(!p.shift&&c.health.gearbox>.06){
   if(c.manualGear){
    const requested=clamp(g+Math.sign(c.shiftCommand||0),1,8);
    if(Math.max(shaft,axle*9.5493*finalDrive)*ratios[requested-1]<14400||requested>g)g=requested;
   }else if(rpm>12180&&g<8)g++;else if(g>1&&shaft*ratios[g-2]<11050)g--;
   if(p.gear!==g){p.shift=.042+.14*(1-c.health.gearbox);p.up=g>p.gear?1:-1;p.gear=g;c.health.gearbox=Math.max(0,c.health.gearbox-.000002)}
  }
  c.shiftCommand=0;p.ratio=ratios[g-1]*finalDrive;
  p.clutch=c.clutchHeld?0:clamp(.64+c.v*.024,.64,1)*(p.shift?.26:1);
  const coupled=nominal+clamp(axle-nominal,-.16*nominal,.25*nominal)*p.clutch;
  p.axleRPM=axle*9.5493;
  const target=c.clutchHeld?4300+8100*c.throttle:
   clamp(Math.max(4300+2400*c.throttle,coupled*9.5493*p.ratio),0,15000);
  // First-order equivalent of a loaded crankshaft, with less coupling through an open clutch.
  p.rpm=p.rpm?p.rpm+(target-p.rpm)*(1-Math.exp(-dt/(.012+.043*(1-p.clutch)))):target;
  p.rpm=Math.min(15000,p.rpm);
 }
 function split(c){
  const p=c.powertrain,L=c.wheels[2],R=c.wheels[3];
  const bias=Grid.clamp(((R.omega-L.omega)*.0054+(L.load-R.load)/Math.max(1000,L.load+R.load)*.45+(L.grip-R.grip)*.19)*c.cfg.diff/100,-.29,.29);
  L.demand=p.drive*(.5+bias);R.demand=p.drive*(.5-bias);c.wheels[0].demand=c.wheels[1].demand=0;
 }
 return {update,split,ratios,finalDrive};
})();
globalThis.PowerUnit=(()=>{
 const {clamp,spec}=Grid;
 function init(c){
  c.powertrain={gear:0,rpm:0,ratio:0,shift:0,up:0,turbo:c.v?101000:35000,boost:0,oil:98,coolant:87,battery:39,clutch:0,
   torque:0,power:0,flow:0,mguk:0,mguh:0,regen:0,drive:0,enabled:c.v>=100/3.6};
 }
 function update(s,c,dt,request){
  Transmission.update(c,dt);
  const p=c.powertrain,u=c.cfg,h=c.health;
  const omega=p.rpm*.104719755,gas=c.fuel>0?c.throttle*(c.clutchHeld?.13:1):0;
  const exhaust=gas*clamp(p.rpm/10200,.22,1);
  p.turbo+=((31000+91500*exhaust)*h.turbo-p.turbo)*Math.min(1,dt/(gas?.23:.48));
  p.boost=clamp((p.turbo-21000)/98000,0,1)*245000;
  const heat=clamp(1-Math.max(0,p.coolant-115,p.oil-144)*.022,.32,1);
  const torque=(528- .000004*(p.rpm-10600)**2)*(.56+.44*p.boost/245000)*gas*c.engine*heat*h.ice;
  // Art 5.2.5 uses net ICE power. Overrun is modelled as fuel cut-off.
  const loadLimit=Math.max(10,.257*(torque*omega*.001)+22.85);
  const restriction=(p.rpm>=15000?0:Math.min(100,.009*p.rpm+5.5,loadLimit))/3600;
  // Consume only the injected mass, and cap delivered power at its available energy.
  const efficiency=.465+.028*clamp(1-Math.abs(10900-p.rpm)/6500,0,1);
  p.flow=Math.max(0,Math.min(restriction,c.fuel/dt,torque*omega/(43.4e6*efficiency)+.00045*gas+(c.v<2?.00023:0)));
  c.fuel=Math.max(0,c.fuel-p.flow*dt);
  p.torque=Math.max(0,Math.min(torque,p.flow*43.4e6*efficiency/omega));
  p.power=p.torque*omega;
  if(c.v>=100/3.6)p.enabled=true;
  const maxK=Math.min(spec.kw*1000,omega*200)*h.k*clamp(1-(p.battery-61)*.015,.5,1);
  const strategy=u.strategy,mode=strategy===0?.49:strategy===2?1:.85;
  const fire=(request||c.driveMode?.ers!==false&&strategy===2&&c.v>35&&c.ers>24)&&gas>.4&&s.flag==='green'&&p.enabled&&!p.shift;
  const soc=c.ers*40000,room=Math.max(0,4e6-soc);
  // K->ES and ES->K are accounted on the electrical side. H uses exhaust energy only.
  const deploy=fire?Math.max(0,Math.min(maxK*mode/.95,(4-c.dispensed)*1e6/dt,soc/dt)):0;
  p.mguk=deploy*.95;
  const rearBrake=c.brake*(1-u.bias*.01)*u.brake*.01*43500;
  const regen=p.enabled?Math.max(0,Math.min(maxK*c.brake*(.88+c.hybrid*.024),rearBrake*c.v*.92,(2-c.harvested)*1e6/(.95*dt),room/(.95*dt))):0;
  p.regen=regen;
  p.mguh=Math.min(exhaust*clamp((p.turbo-68000)*.61,0,28500)*h.h,Math.max(0,room/dt-regen*.95));
  c.ers=clamp((soc+(regen*.95+p.mguh-deploy)*dt)/40000,0,100);
  c.harvested=Math.min(2,c.harvested+regen*.95*dt/1e6);c.dispensed=Math.min(4,c.dispensed+deploy*dt/1e6);
  c.boost=!!deploy;
  const overrun=(c.clutchHeld?0:1-gas)*(p.shift&&p.up<0?.45:1)*u.coast*.01*62*clamp(c.v/15,0,1);
  // Use the same effective radius in wheel force and shaft power. Compression
  // changes gearing, not the amount of wheelspin used in the work calculation.
  const radius=.362-(c.wheels[2].flex+c.wheels[3].flex)*.25;
  p.drive=((p.torque+p.mguk/omega)*p.clutch-overrun)*p.ratio*.965/radius;
  p.drive=Math.min(p.drive,(p.power+p.mguk)*.965/Math.max(.1,c.v,p.axleRPM*radius/9.5493));
  Transmission.split(c);
 }
 return {init,update};
})();
globalThis.BrakeSystem=(()=>{
 function update(c){
  const u=c.cfg,p=c.powertrain;
  const wanted=c.brake*43500*u.brake*.01,front=wanted*u.bias*.01;
  const recovery=p.regen/Math.max(1,c.v);
  for(let i=0;i<4;i++){
   const w=c.wheels[i];
   const friction=Grid.clamp(.78+.22*w.disc/430,.76,1)*Grid.clamp(1-(w.disc-1040)*.0014,.32,1)*(1-.35*w.pad);
   w.hydraulic=Grid.clamp(1-Math.max(0,(w.padTemp??w.disc)-960)*.00076,.65,1)*.5*(i<2?front:Math.max(0,wanted-front-recovery))*friction;
   w.brakeTorque=(w.hydraulic+(i<2?0:recovery*.5))*(.362-w.flex*.5);
   w.demand-=w.hydraulic+(i<2?0:recovery*.5);
  }
 }
 return {update};
})();
