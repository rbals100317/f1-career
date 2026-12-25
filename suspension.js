"use strict";
// Body coordinates: x right, z forward. Pitch is positive under braking, roll positive right side down.
globalThis.Aerodynamics=(()=>{
 const {clamp}=Grid;
 const nodes=[['wingL',-.57,2.52,.17],['wingR',.57,2.52,.17],['rear',0,-2.04,.85],['floor',0,.43,.06],
  ['diffuser',0,-1.49,.13],['beam',0,-2,.46],['body',0,.1,.46],['wheels',0,.04,.35]];
 function init(c){c.aero=nodes.map(([id,x,z,y])=>({id,x,z,y,load:0,drag:0}))}
 function update(s,c,slip,dt){
  const p=c.body,u=c.cfg,h=c.health,design=c.design.a,here=s.t.at(c.d);
  const v=Math.max(0,c.v-s.windX*here.dx-s.windZ*here.dz),cross=s.windZ*here.dx-s.windX*here.dz-c.lateral;
  const q=.6125*c.air*(v*v+cross*cross)*298/(s.ambient+273);
  const yaw=p.yaw+Math.atan2(cross,Math.max(12,v));
  const trail=1-.24*slip,wing=c.drs&&h.drs>.42;
  const clearance=p.front*.6+p.rear*.4-Math.abs(p.roll)*.36;
  // Ground effect increases with compression until the tunnel starts to choke.
  const flow=clamp((clearance-.005)/.017,.38,1)*clamp(1-.7*Math.abs(yaw)-3*Math.abs(p.roll),.51,1);
  p.flow+=(flow-p.flow)*Math.min(1,dt*(flow<p.flow?55:17));
  const ground=clamp(1.22-5.7*clearance+4*p.pitch,.71,1.15)*p.flow*design[8];
  const fw=(u.fw-22)/12,rw=(u.rw-22)/12;
  p.sideForce=q*Math.sin(yaw)*.65;
  let down=0,drag=0,mx=0,mz=0,my=0;
  for(let i=0;i<8;i++){
   const a=c.aero[i];
   let cl,cd,k=h[a.id];if(i<2)k*=.55+.3*h.wingC+.15*h.nose;if(i===3)k*=.46+.27*(h.floorL+h.floorR);
   switch(i){
    case 0:case 1:cl=(.485+.113*fw)*(1+(i?-1:1)*p.roll*3);cd=.082+.019*fw;break;
    case 2:cl=1.15+.265*rw-(wing?.665:0);cd=.309+.067*rw-(wing?.199+.021*rw:0);break;
    case 3:cl=2.41*ground*(c.design.update.includes("·")?1.008:1);cd=.112*ground;break;
    case 4:cl=.72*ground;cd=.044;break;
    case 5:cl=.257*(wing?.86:1);cd=.039;break;
    case 6:cl=.088;cd=.119+.055*u.duct/100;break;
    default:cl=-.079;cd=.232/design[9];
   }
   a.load=q*cl*k*trail*c.grip;
   a.drag=q*(cd*(.33+.67*k)+.034*(1-k))*(1-.28*slip)*(1+.18*Math.abs(yaw));
   down+=a.load;drag+=a.drag;mx+=a.z*a.load;mz+=a.x*a.load;my+=a.x*a.drag;
  }
  c.wake=slip;c.load=down;c.drag=drag;
  p.cop=mx/Math.max(1,down);p.balance=clamp((p.cop+1.62)/3.6,0,1);
  p.aeroPitch=mx;p.aeroRoll=mz;p.aeroYaw=my+.16*p.sideForce;
 }
 return {init,update};
})();
globalThis.SuspensionPhysics=(()=>{
 const {clamp}=Grid;
 function update(c,dt,fast){
  const p=c.body,u=c.cfg,wh=c.wheels,team=c.design.a;
  const mass=798+c.fuel,ms=mass-104;
  const steps=fast?1:Math.ceil(dt*360),h=dt/steps;
  let contact=0;
  for(let k=0;k<steps;k++){
   let sum=0,pitch=0,roll=0;
   for(let i=0;i<4;i++){
    const w=wh[i],front=i<2;
    const droop=p.h+p.pitch*w.z+p.roll*w.x;
    w.travel=clamp(droop+w.u,-.05,.060);
    w.speed=p.dh+p.dp*w.z+p.dr*w.x+w.du;
    w.preload=mass*9.81*(front?.225:.275);
   }
   for(let i=0;i<4;i++){
    const w=wh[i],other=wh[i^1],f=i<2;
    const ratio=team[f?1:2]?.955:1.025;
    const stiff=u.spring*1000*(f?1:1.08)*ratio*ratio;
    const damper=(w.speed>0?u.bump:u.release)*ratio;
    const preload=w.preload,y=w.travel;
    const elastic=stiff*y+u.arb*1000*(y-other.travel)+43500*(y+other.travel)+
     Math.max(0,y-.030)*790000+Math.min(0,y+.027)*365000;
    const link=clamp(elastic+damper*w.speed,-preload,42000)*(.65+.35*w.arm);
    const kt=327000*clamp(w.pressure/22,.26,1.35);
    const point=w.z>0?.45:.55;
    if(fast){
     // Quasi-static branch for advancing race results only.
     const normal=point*(mass*9.81+c.load)*.5+(f?1:-1)*(p.aeroPitch-ms*p.ax*.291)/7.2+
        Math.sign(w.x)*(p.aeroRoll-ms*p.ay*.291)*point/1.6;
     w.load=clamp(normal+kt*w.road*.25,0,28000);
     w.u=w.road-(w.load-preload)/kt;w.du=0;w.travel=(w.load-preload)/(stiff+87000);
     if(w.travel>.03)w.travel=.03+(w.travel-.03)*.3;
    }else{
     const normal=clamp(preload+kt*(w.road-w.u)-1450*w.du,0,33000);
     w.load=normal;
     w.du=clamp(w.du+(normal-preload-link)*h/w.mass,-5,5);
     w.u=clamp(w.u+w.du*h,-.09,.095);
     const gap=(f?u.front:u.rear)*.001-y+w.u-w.road;
     const skid=clamp(-gap*926000+Math.max(0,-gap)*Math.max(0,w.speed)*3e5,0,20000);
     contact+=skid/steps;
     sum+=link+skid;pitch+=(link+skid)*w.z;roll+=(link+skid)*w.x;
    }
    w.flex=clamp(w.load/kt,0,.048);
   }
   if(fast){
    const f=(wh[0].travel+wh[1].travel-wh[0].u-wh[1].u)/2,r=(wh[2].travel+wh[3].travel-wh[2].u-wh[3].u)/2;
    p.h=f*.45+r*.55;p.pitch=(f-r)/3.6;p.roll=(wh[1].travel-wh[0].travel+wh[3].travel-wh[2].travel)/3.2;
    p.dh=p.dr=p.dp=0;
   }else{
    p.dh=clamp(p.dh+(c.load-sum)*h/ms,-2.4,2.4);
    p.dp=clamp(p.dp+(p.aeroPitch-ms*p.ax*.291-pitch)*h/1130,-.9,.9);
    p.dr=clamp(p.dr+(p.aeroRoll-ms*p.ay*.291-roll)*h/318,-1.4,1.4);
    p.h=clamp(p.h+p.dh*h,-.049,.072);p.pitch=clamp(p.pitch+p.dp*h,-.036,.036);p.roll=clamp(p.roll+p.dr*h,-.06,.06);
   }
  }
  // Result mode has no damper strokes. Use static clearance to estimate skid load.
  if(fast){
   const low=Math.min(u.front*.001-p.h-1.98*p.pitch,u.rear*.001-p.h+1.62*p.pitch);
   contact=clamp(-low*142000,0,15000);
  }
  p.bottom=contact;p.front=u.front*.001-p.h-1.98*p.pitch;p.rear=u.rear*.001-p.h+1.62*p.pitch;
  if(contact>0)c.health.floor=clamp(c.health.floor-contact*dt*1.8e-7,0,1);
  for(let i=0;i<4;i++){
   const w=wh[i],side=Math.sign(w.x);
   w.camber=u.camber+(i>1?.82:0)-w.travel*15+side*p.roll*57.2958-(i<2?c.steer*side*.59:0);
   w.toe=side*(-u.toe+w.travel*1.12+3.7*(1-w.arm));
   w.shift=side*(Math.sqrt(Math.max(0,.46**2-w.travel**2))-.46);
   w.arm=clamp(w.arm-dt*Math.max(0,w.load-16500)*.000001,0,1);
  }
 }
 return {update};
})();
