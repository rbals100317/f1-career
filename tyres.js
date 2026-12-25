"use strict";
globalThis.ThermalSimulation=(()=>{
 const {clamp}=Grid;
 function unit(s,c,h){
  const p=c.powertrain,u=c.cfg,H=c.health,cooling=(.36+u.duct*.0098)*(.16+c.v/67)*H.cooling;
  p.block=(p.block??p.coolant)+h*(p.coolant+.000043*p.power-(p.block??p.coolant))*.18;
  H.es=Math.max(0,(H.es??1)-h*(p.mguk+p.regen)*7e-12);
  H.ce=Math.max(0,(H.ce??1)-h*.00000063);
  H.ex=Math.max(0,(H.ex??1)-h*p.power*2.3e-12);
  p.coolant+=(.28*p.power-(p.coolant-s.ambient)*2450*cooling)*h/111000;
  p.oil+=(.12*p.power-(p.oil-s.ambient)*790*cooling-350*(p.oil-p.coolant))*h/72000;
  p.battery+=((p.mguk+p.regen+p.mguh)*.044-(p.battery-s.ambient)*310*cooling)*h/26000;
  H.ice=Math.max(0,H.ice-h*(.0000011*p.rpm/12000+.000081*Math.max(0,p.oil-147)));
  H.turbo=Math.max(0,H.turbo-h*.0000015*p.turbo/125000);
  H.k=Math.max(0,H.k-h*.000001*(p.mguk+p.regen)/120000);
  H.h=Math.max(0,H.h-h*.000001*p.mguh/28500);
 }
 function wheel(s,c,w,dt,opt){
  const heat=w.hydraulic*Math.min(c.v,Math.abs(w.omega*.357))*w.brakeShare;
  const rimHeat=(w.disc-w.core)*1.7;
  w.disc=clamp(w.disc+dt*(heat-rimHeat-(w.disc-s.ambient)*(19+c.v*(.87+c.cfg.duct*.018))-.000000027*((w.disc+273)**4-(s.ambient+273)**4))/3160,s.ambient,1800);
  w.pad=clamp(w.pad+heat*dt/2.6e9,0,1);
  const slipHeat=Math.abs(w.fx*w.slip*c.v)+Math.abs(w.fy*w.angle*c.v);
  const heatIn=clamp(slipHeat*.28+w.rr*w.load*c.v*.81,0,54000);
  const conduction=196*(w.surface-w.core);
  w.core=clamp(w.core+(conduction+rimHeat-20*(w.core-s.ambient))*dt/11800,0,260);
  const net=heatIn+(c.tire===3?Math.min(c.v*115,7200)*clamp(1-w.water*2,0,1):0)-conduction-(w.surface-w.trackTemp)*(24+c.v*.45+57*w.water);
  const offset=heatIn*w.camber*-.052,pressure=(w.pressure-w.nominal)*.037*heatIn;
  w.inner=clamp(w.inner+(net+offset-.5*pressure+(w.surface-w.inner)*285)*dt/2310,0,250);
  w.middle=clamp(w.middle+(net+pressure+(w.surface-w.middle)*285)*dt/2310,0,250);
  w.outer=clamp(w.outer+(net-offset-.5*pressure+(w.surface-w.outer)*285)*dt/2310,0,250);
  w.surface=(w.inner+w.middle+w.outer)/3;
  const wearEnergy=Math.min(2,slipHeat/37000);
  w.grain=clamp(w.grain+dt*(Math.max(0,opt-18-w.surface)*wearEnergy*.00027-.002),0,.85);
  w.blister=clamp(w.blister+dt*Math.max(0,w.surface-opt-38)*.00024,0,1);
  if(w.slip<-.51&&c.v>9)w.flat=clamp(w.flat+dt*.087,0,1);
  const abrasion=1+w.grain*.5+w.blister*1.6+w.flat*.35+wearEnergy*.56+Math.abs(w.toe)*.36+Math.abs(w.camber+2.5)*.045;
  const bias=clamp(.085*(-w.camber-2.5)+.7*(1-w.arm),-.8,.8);
  const amount=dt*c.v*c.wearRate*abrasion*(1+2.2*(1-w.arm))*(w.load>100?1:.04);
  w.edgeIn=clamp((w.edgeIn??w.wear)+amount*(1+bias),0,1);
  w.edgeOut=clamp((w.edgeOut??w.wear)+amount*(1-bias),0,1);
  w.wear=clamp(w.wear+dt*c.v*c.wearRate*abrasion*(1+2.2*(1-w.arm))*(w.load>100?1:.04),0,1);
  if(w.flat>.98||w.arm<.22)w.puncture=true;
  const ideal=(w.nominal+14.7)*(w.core+273)/(opt+273)-14.7;
  w.pressure=w.puncture?Math.max(0,w.pressure-dt*18):Math.max(1,ideal);
 }
 return {unit,wheel};
})();
globalThis.TirePhysics=(()=>{
 const {clamp}=Grid;
 // Target temperature (C), peak friction, longitudinal B, lateral B, useful water depth (mm)
 const compounds=[[102,1.99,12.7,12.2,.15],[99,1.94,12.25,11.9,.18],[105,1.90,12,11.7,.19],[77,1.69,10.9,10.6,1.18],[65,1.55,9.9,9.8,2.38]];
 function mount(c){
  const target=compounds[c.tire][0],old=c.wheels;
  c.wheels=Array.from({length:4},(_,i)=>{
   const f=i<2,nominal=f?c.cfg.psiF:c.cfg.psiR,t=c.v?target:Math.min(77,target);
   return {x:(i%2?1:-1)*(f?c.design.tf:c.design.tr),z:c.design.wb*(f?.55:-.45),mass:f?24:28,inertia:f?1.51:1.81,u:0,du:0,
    speed:0,load:2050,travel:0,pressure:nominal,nominal,flex:.006,camber:0,toe:0,shift:0,slip:0,angle:0,spin:0,omega:c.v/.357,
    inner:t,middle:t,outer:t,core:t,surface:t,disc:old?.[i]?.disc??(c.v?478:340),pad:old?.[i]?.pad||0,wear:1-c.tread,grain:0,blister:0,flat:0,puncture:false,
    arm:old?.[i]?.arm??1,pickup:0,demand:0,fx:0,fy:0,mu:0,water:0,hydro:0,road:0,ground:0,grip:1,rr:0,hydraulic:0,brakeShare:0,patch:0};
  });
 }
 const magic=(b,x)=>{const z=b*x;return Math.sin(1.66*Math.atan(z-.26*(z-Math.atan(z))))};
 function forces(s,c,w,dt,lateral,assisted){
  const v=c.v,p=c.body,o=compounds[c.tire],load=w.load;
  const temp=(w.surface*.69+w.core*.31)-o[0];
  const hydro=w.hydro=clamp((w.water-o[4])*(v/78)**2*21/Math.max(9,w.pressure)*.48,0,.78);
  const tempFactor=clamp(1-temp*temp*.000075,.58,1);
  const condition=1-w.wear**2*.158-.25*w.grain-.21*w.blister-w.flat*.17;
  const pressure=clamp(1-.0033*(w.pressure-(w.z>0?23:21))**2,.37,1);
  w.patch=load/(Math.max(w.pressure,8)*6894.76);
  w.mu=o[1]*tempFactor*condition*pressure*(1-.018*Math.abs(w.camber+(w.z>0?2.8:2)))*
   clamp(1-(load-2200)*.000031,.73,1.13)*w.grip*c.grip*(1-hydro)*clamp(1-.115*w.water,.65,1)*(w.arm<.14?.24:1)*(w.puncture?.27+.55*w.pressure/w.nominal:1);
  const max=Math.max(1,load*w.mu),ex=w.demand/max;
  const target=clamp(ex,-.98,.98)*(.052+.038*Math.min(1,ex*ex));
  // Relaxation-length slip state plus angular acceleration when torque exceeds static traction.
  const radius=.362-w.flex*.5;
  const lock=Math.max(0,Math.abs(ex)-1)*(ex<0&&assisted?.09:1);
  const residual=clamp(lock*max*radius*radius*dt/(w.inertia*Math.max(8,v)),0,1);
  const follow=clamp(dt*(26+v*1.85),0,1);
  w.slip=clamp(w.slip+(target-w.slip)*follow+Math.sign(ex)*residual*(assisted?.07:.47),-1,1.3);
  if(v<7)w.slip=clamp(w.slip,-.11,.135);
  w.omega=(v-p.yawRate*w.x)*(1+w.slip)/radius;w.spin=(w.spin+w.omega*dt)%6.283185;
  const demand=lateral*load/Math.max(500,p.totalLoad)/max;
  const angle=clamp(demand*(.052+Math.min(1,demand*demand)*.046),-.15,.15)+w.toe*.0174533;
  w.angle+=(angle-w.angle)*follow;
  let fx=magic(o[2],w.slip)*max,fy=magic(o[3],w.angle)*max;
  const combined=Math.max(1,Math.sqrt(fx*fx+fy*fy)/max);
  // Do not let a curve fit multiply wheel torque on the rising branch.
  w.fx=clamp(fx/combined,Math.min(0,w.demand),Math.max(0,w.demand));
  w.fy=fy/combined;
  w.brakeShare=w.demand<0?clamp(w.fx/w.demand,0,1):0;
  ThermalSimulation.wheel(s,c,w,dt,o[0]);
 }
 return {mount,forces,magic,compounds};
})();


