"use strict";
globalThis.ThermalSimulation=(()=>{
 const {clamp}=Grid;
 function unit(s,c,h){
  const p=c.powertrain,u=c.cfg,H=c.health;
  p.louvre=clamp(((p.coolant-98)+.4*(p.oil-129))*.057,0,1);
  const cooling=(.36+u.duct*.0098+.18*p.louvre)*(.16+c.v/67)*H.cooling*(1-.225*c.wake);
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
  const flow=c.v*(1-c.wake*(w.z>0?.22:.16));
  w.disc=clamp(w.disc+dt*(heat-rimHeat-(w.disc-s.ambient)*(19+flow*(.87+c.cfg.duct*.018))-.000000027*((w.disc+273)**4-(s.ambient+273)**4))/3160,s.ambient,1800);
  w.padTemp=(w.padTemp??w.disc)+((w.disc-(w.padTemp??w.disc))*.52+heat*.000041-((w.padTemp??w.disc)-s.ambient)*.034)*dt;
  w.pad=clamp(w.pad+heat*dt/2.6e9,0,1);
  const slipHeat=Math.abs(w.fx*w.slip*c.v)+Math.abs(w.fy*w.angle*c.v);
  const heatIn=clamp(slipHeat*.28+w.rr*w.load*c.v*.81,0,54000);
  const conduction=196*(w.surface-w.core);
  w.core=clamp(w.core+(conduction+rimHeat-20*(w.core-s.ambient))*dt/11800,0,260);
  const loaded=w.load>1;
  const rainHeat=loaded&&c.tire>=3?Math.min(c.v*(c.tire===4?163:115),9600)*clamp(1-w.water*2,0,1):0;
  const net=heatIn+rainHeat-conduction-(w.surface-(loaded?w.trackTemp:s.ambient))*(24+flow*.45+(loaded?57*w.water:0));
  // Load migrates across the contact patch as the tyre rolls over onto its outer shoulder.
  const shear=clamp(w.fy*Math.sign(w.x)/Math.max(w.load,100)*.12,-.31,.31);
  const offset=heatIn*(-.052*w.camber+shear),pressure=(w.pressure-w.nominal)*.037*heatIn;
  const heatScale=[1.15,1,.87,1.12,1.09][c.tire];
  w.inner=clamp(w.inner+(net+offset-.5*pressure+(w.surface-w.inner)*285)*dt*heatScale/2310,0,250);
  w.middle=clamp(w.middle+(net+pressure+(w.surface-w.middle)*285)*dt*heatScale/2310,0,250);
  w.outer=clamp(w.outer+(net-offset-.5*pressure+(w.surface-w.outer)*285)*dt*heatScale/2310,0,250);
  w.surface=(w.inner+w.middle+w.outer)/3;
  const wearEnergy=Math.min(2,slipHeat/37000);
  w.grain=clamp(w.grain+dt*(Math.max(0,opt-18-w.surface)*wearEnergy*.00027-.002),0,.85);
  w.blister=clamp(w.blister+dt*Math.max(0,w.surface-opt-38)*.00024,0,1);
  if(loaded&&w.slip<-.51&&c.v>9)w.flat=clamp(w.flat+dt*.072,0,1);
  const abrasion=1+w.grain*.5+w.blister*1.6+w.flat*.35+wearEnergy*.56+Math.abs(w.toe)*.36+Math.abs(w.camber+2.5)*.045;
  const bias=clamp(.085*(-w.camber-2.5)+.7*(1-w.arm)+shear,-.8,.8);
  const amount=dt*c.v*c.wearRate*abrasion*(1+2.2*(1-w.arm))*clamp(w.load/100,0,1);
  w.edgeIn=clamp((w.edgeIn??w.wear)+amount*(1+bias),0,1);
  w.edgeOut=clamp((w.edgeOut??w.wear)+amount*(1-bias),0,1);
  w.wear=clamp(w.wear+amount,0,1);
  if(w.flat>.99||w.arm<.22)w.puncture=true;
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
 // One additive budget per axis. The wet target replaces the dry target; it is never multiplied on top.
 function gain(v,water,lateral,exit=0){
  const t=clamp(1-Math.abs(v-45)/31,0,1),mid=t*t*(3-2*t);
  const dry=lateral?.139+.030*mid:.106+.034*clamp(exit,0,1);
  return 1+Grid.mix(dry,.066,clamp(water/.62,0,1))
 }
 function forces(s,c,w,dt,lateral,assisted){
  const v=c.v,p=c.body,o=compounds[c.tire],load=w.load,front=w.z>0;
  // When the wheel leaves the road, the shaft and brake still change its speed.
  // There is no rolling resistance, tyre heat from sliding, or force at the ground.
  if(load<=1){
   w.fx=w.fy=w.align=w.usage=w.patch=w.maxX=w.maxY=w.mu=w.trail=w.angle=w.hydro=0;
   const prev=w.omega;
   w.omega=clamp(prev+w.demand*.362*dt/w.inertia,0,450);
   w.slip=clamp((w.omega*.362-v)/Math.max(5,v),-1,1.3);
   w.spin=(w.spin+dt*.5*(prev+w.omega))%6.283185;
   w.brakeShare=w.demand<0&&prev>0?1:0;
   ThermalSimulation.wheel(s,c,w,dt,o[0]);return
  }
  const temp=(w.surface*.69+w.core*.31)-o[0];
  const hydro=w.hydro=clamp((w.water-o[4])*(v/78)**2*21/Math.max(9,w.pressure)*.48,0,.78);
  const tempFactor=clamp(1-temp*temp*.000075,.58,1);
  const condition=1-w.wear**2*.158-.25*w.grain-.21*w.blister-w.flat*.17;
  const pressure=clamp(1-.0033*(w.pressure-(front?23:21))**2,.37,1);
  w.patch=load/(Math.max(w.pressure,8)*6894.76);
  const flexLoss=.009*clamp((w.flex-.027)*64,0,1);
  const camber=Math.abs(w.camber+(front?2.8:2));
  const dryPenalty=c.tire>=3?clamp(1-w.water*3,0,1)*(c.tire===4?.14:.055):0;
  // Use the same load and camber reference as 6.0. Extra dry adhesion only enters through gain().
  w.mu=o[1]*tempFactor*condition*pressure*(1-.018*camber-flexLoss-dryPenalty)*
   clamp(1-(load-2200)*.000031,.73,1.13)*w.grip*c.grip*(1-hydro)*clamp(1-.115*w.water,.65,1)*(w.arm<.14?.24:1)*(w.puncture?.27+.55*w.pressure/w.nominal:1);
  // Exit allowance comes from actual lateral work and road-wheel angle, never controller type.
  const exit=front||w.demand<=0?0:clamp(Math.abs(c.roadAngle)*7+Math.abs(p.ay)/9,0,1)*c.throttle;
  const base=Math.max(1,load*w.mu),track=!w.ground;
  const mx=w.maxX=base*(track?gain(v,w.water,false,exit):1),my=w.maxY=base*(track?gain(v,w.water,true):1);
  const controls=c.driveMode,aid=w.demand<0?(controls?.abs??assisted):(controls?.tc??assisted);
  const camberThrust=-Math.sign(w.x)*(w.camber+(front?2.8:2))*.0038*load;
  const req=(lateral*load/Math.max(500,p.totalLoad)+camberThrust)/my;
  const ex=w.demand/mx;
  const cap=aid?Math.sqrt(Math.max(.34,1-.58*Math.min(1,req*req))):1;
  const use=clamp(ex,-cap,cap);
  const target=use*(.051+.05*use*use);
  const radius=.362-w.flex*.5;
  // Reserve part of available longitudinal adhesion when the tread is carrying lateral load.
  const excess=Math.max(0,Math.abs(ex)-Math.sqrt(1-.12*Math.min(1,req*req)));
  const residual=clamp(excess*mx*radius*radius*dt/(w.inertia*Math.max(8,v)),0,1);
  // Temperature and contact length affect how quickly the contact patch builds shear.
  w.relax=clamp(.48+5*w.patch+.045*clamp(temp/46,-1,1),.42,.77);
  const follow=1-Math.exp(-dt*(39+1.67*v/w.relax));
  const strength=aid?(controls?(ex<0?controls.absGain:controls.tcGain):1):0;
  const spin=Grid.mix(ex<0?.72:.56,.011,strength);
  w.slip=clamp(w.slip+(target-w.slip)*follow+Math.sign(ex)*residual*spin,-1,1.3);
  if(v<5)w.slip=clamp(w.slip,-.12,.16);
  const turnRate=p.yawRate+p.ay/Math.max(v,6);
  w.omega=Math.max(0,v-turnRate*w.x)*(1+w.slip)/radius;w.spin=(w.spin+w.omega*dt)%6.283185;
  const under=clamp(req,-1.7,1.7);
  const scrub=clamp(-p.yawRate*w.z/Math.max(v,12),-.075,.075);
  const angle=clamp(under*(.0508+.041*Math.min(1,under*under)), -.169,.169)+w.toe*.0174533+.16*scrub;
  w.angle+=(angle-w.angle)*follow;
  w.trail=(.028+.41*w.patch)*(1-.84*clamp(Math.abs(w.angle)/.145,0,1));
  const x=clamp(magic(o[2],w.slip),Math.min(0,ex),Math.max(0,ex)),y=magic(o[3],w.angle);
  const norm=Math.max(1,Math.sqrt(x*x+y*y));
  const slide=clamp(Math.abs(w.slip)-.17,0,.83);
  w.fx=x*mx/norm;
  const wash=clamp((Math.abs(w.angle)-.124)/.04,0,1);
  w.fy=y*my/norm*(1-.58*slide)*(1-wash*wash*(.072+.057*hydro));
  w.align=-w.trail*w.fy;
  w.usage=Math.hypot(w.fx/mx,w.fy/my);
  w.brakeShare=w.demand<0?clamp(w.fx/w.demand,0,1):0;
  ThermalSimulation.wheel(s,c,w,dt,o[0]);
 }
 return {mount,forces,magic,compounds,gain};
})();


