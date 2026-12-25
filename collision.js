"use strict";
// SI units. Effective mass and contact work drive reduced-order damage paths.
// Strengths, restitution and failure thresholds are gameplay fits, never test data.
globalThis.DamageSystem=(()=>{
 const {clamp}=Grid, key=(i)=>i%2?'R':'L';
 const materials={wall:[.16,1],barrier:[.08,.63],car:[.18,.83],rubber:[.3,.76],kerb:[.26,.54]};
 function init(c){
  Object.assign(c.health,{wingC:1,nose:1,podL:1,podR:1,floorL:1,floorR:1,cell:1,halo:1,rollbar:1,tank:1,crushF:1,crushR:1,sillL:1,sillR:1,radL:1,radR:1});
  c.plank=10;c.scars=[];c.links={};c.airborne={y:0,v:0,roll:0,omega:0,pitch:0,spin:0};
  c.fx={spark:0,steam:0,smoke:0,side:0};c.lastHit=null;c.wingJob=0;
 }
 function piece(s,c,part,side,z,major,k){
  s.debris??=[];
  if(s.debris.length>55&&!major)return;
  if(s.debris.length>=80){const j=s.debris.findIndex(a=>!a.major);if(j<0)return;s.debris.splice(j,1)}
  const r=s.rand||Math.random, mass=major?1.2+r()*3.8:.025+r()*.16;
  s.debris.push({id:part,d:c.d+z,x:c.x+side*.7,y:.37+r()*.36,v:c.v*(.48+.44*r()),u:side*(.5+r()*k*4),vy:.8+r()*2.7,
   spin:r()*6.28,rate:(r()-.5)*28,life:major?120:1.1+2*r(),age:0,owner:c.id,mass,major,mu:.41+.45*r(),radius:major?.42:.08,hit:[]});
 }
 function hit(s,c,side,where,speed,angle=0,material='wall',offset=side*.66,otherMass=Infinity){
  if(!c.scars)init(c);
  const h=c.health,m=c.body.mass||798+c.fuel,[e,transfer]=materials[material],z=where>0?2.43:where<0?-2.16:0;
  const inertia=c.body.iy||1210;
  const arm=(offset-(c.body.cgX||0))*Math.cos(angle)-(z-(c.body.cgZ||0))*Math.sin(angle),mu=1/(1/m+1/otherMass+arm*arm/inertia);
  const vn=Math.max(0,speed),impulse=(1+e)*mu*vn,energy=.5*mu*vn*vn*(1-e*e)*transfer;
  const k=Math.sqrt(Math.max(0,energy-(material==="car"||material==="rubber"?4100:3300))/139000)/(1+.05*c.durability);
  c.lastHit={x:offset,z,angle,normal:vn,impulse,energy,material,time:s.time};
  if(!k)return;
  const S=side<0?'L':'R',opp=side<0?'R':'L',i=(side<0?0:1)+(where<0?2:0),w=c.wheels[i];
  c.scars.push({...c.lastHit,k,side,where});if(c.scars.length>6)c.scars.shift();
  function part(id,factor,skin=false){
   const old=h[id],loss=Math.max(0,k*factor*(1+.23*(1-old)));
   if(old<=0||!loss)return;
   const n=h[id]=clamp(old-loss,0,1);
   if(!skin)return;
   c.links[id]=clamp((c.links[id]??1)-loss*1.04,0,1);
   if(n<.73&&old>=.73)piece(s,c,id,side,z,false,k);
   if((n<=.13&&old>.13)||(!c.links[id]&&n>0)){
    h[id]=0;piece(s,c,id,side,z,true,k);
    for(let q=0;q<3;q++)piece(s,c,id,side,z,false,k);
   }
  }
  const centre=Math.abs(offset)<.39, tyre=material==='rubber';
  if(where>0){
   part('wing'+S,tyre?.42:1.38,true);part('wingC',centre?1.24:.43,true);part('wing'+opp,centre?1.08:.12,true);
   part('nose',(centre?.89:.35)*(1-.51*h.wingC),true);part('crushF',(.1+.64*(1-h.nose)));part('steering',.16);
  }else if(where<0){
   part('drs',tyre?.22:1.13);part('rear',tyre?.21:.95,true);part('beam',.53,true);part('diffuser',.48,true);
   part('crushR',.18+.6*(1-h.rear));part('gearbox',.1+.49*(1-h.crushR));part('ice',.13*(1-h.gearbox));
  }else{
   part('pod'+S,1.02,true);part('rad'+S,.91*(1-h['pod'+S]));part('sill'+S,.63*(1-h['pod'+S]));
   h.cooling=Math.max(.06,1-.68*(2-h.radL-h.radR));c.fx.side=side;
  }
  part('floor'+S,where?.21:.46,true);part('floor',.11);part('body',.15);
  const absorbed=Math.min(h.crushF,h.crushR,h['sill'+S]);
  part('cell',.028*(1-absorbed));part('tank',.02*(1-h.cell));
  const strain=k*(tyre?1.12:!where?.44:centre?.24:.47+.37*Math.abs(Math.sin(angle)));
  w.arm=clamp(w.arm-strain,0,1);w.bend=clamp((w.bend||0)+strain*.16,0,.18);
  if(centre)c.wheels[i^1].arm=Math.max(0,c.wheels[i^1].arm-.75*strain);
  if(strain>.69||w.arm<.28){w.puncture=true;w.tear=Math.min(1,strain)}
  c.damage=clamp(c.damage+31*k,0,100);
  c.cool=.36;c.flash=.24;c.body.yawRate=clamp(c.body.yawRate-impulse*arm/inertia*(vn<6?.105:.22),-1.5,1.5);
  if(w.arm<.09){w.tether=true;c.danger=true}
  if(w.tether&&tyre&&speed>10)c.pendingOut=true;
  if(h.ice<.09||h.gearbox<.08||h.crushF<.06||h.crushR<.06||h.cell<.88||w.tether&&!c.pendingOut||c.damage>=100)c.out=1;
  if(s.race&&s.control&&(k>.27||c.out))Officials.incident(s,c,k);
 }
 function advance(s,c,dt){
  const b=c.body,h=c.health,f=c.fx,w=c.wheels,spin=c.airborne;
  const scrape=Math.min(24000,Math.max(0,b.bottom)),edge=w.find(a=>a.ground===1&&a.load>7800);
  const wear=dt*scrape*Math.min(1.4,c.v/55)*.00000115;
  c.plank=Math.max(0,c.plank-wear);
  if(edge||wear){
   const side=edge?Math.sign(edge.x):b.roll<0?-1:1,id=side<0?'floorL':'floorR';
   h[id]=Math.max(0,h[id]-wear*.16-(edge?dt*(edge.load-7800)*.000002:0));f.side=side;
  }
  const rim=w.find(a=>a.puncture&&a.pressure<5);
  if(rim)f.side=Math.sign(rim.x);
  if(scrape>640||rim){
   f.x=rim?rim.x:b.skidX;f.z=rim?rim.z-.18:b.skidZ;f.intensity=rim?.5:clamp(scrape/7200,.16,1)
  }
  f.spark=Math.max(f.spark-dt,((rim||scrape>640)&&c.v>13)?.074:0);
  f.steam=clamp((1-h.cooling)*Math.max(0,c.powertrain.coolant-73)/24,0,1);
  f.smoke=clamp(Math.max(0,(c.powertrain.oil-148)/35,(c.powertrain.coolant-133)/41,.45-h.ice),0,1);
  if(c.powertrain.coolant>170||h.ice<.06||h.gearbox<.05)c.out=1;
  if(c.pendingOut&&!spin.v&&!spin.y&&!spin.omega){c.pendingOut=false;c.out=1;if(s.control)Officials.incident(s,c,2)}
  if(spin.v||spin.y||spin.omega){
   spin.v-=9.81*dt;spin.y+=spin.v*dt;spin.roll+=spin.omega*dt;spin.pitch+=spin.spin*dt;
   spin.omega*=Math.exp(-.12*dt);
   const ground=.39*Math.abs(Math.sin(spin.roll))+.22*(1-Math.cos(spin.roll));
   if(spin.y<=ground&&spin.v<0){
    if(Math.cos(spin.roll)<.1){
     h.halo=Math.max(0,h.halo-.042*Math.abs(spin.v));h.rollbar=Math.max(0,h.rollbar-.06*Math.abs(spin.v));
     f.spark=.6;c.out=1;if(s.control)Officials.incident(s,c,2.6);
    }
    spin.y=ground;spin.v*=-.21;spin.omega*=.52;spin.spin*=-.28;c.v*=.94;
    if(!c.out&&Math.abs(spin.v)<.72)Object.assign(spin,{v:0,y:0,roll:0,pitch:0,omega:0,spin:0});
   }
  }
 }
 function repair(c,wing=true,tyres=true){
  const h=c.health;
  if(wing){
   const gain=3-h.wingL-h.wingR-h.wingC;
   c.damage=Math.max(0,c.damage-8*gain);
   for(const k of ['wingL','wingR','wingC','nose']){h[k]=1;delete c.links[k]}
   c.scars=c.scars.filter(a=>a.where!==1);
  }
  if(tyres){c.tread=1;TirePhysics.mount(c)}
 }
 return {init,hit,advance,repair,piece};
})();


globalThis.CollisionSystem=(()=>{
 const {clamp}=Grid;
 const near=(x,L)=>x-Math.round(x/L)*L;
 function wall(s,c,limit){
  if(Math.abs(c.x)<=limit)return false;
  const side=Math.sign(c.x),lv=side*c.lateral;
  c.x=side*(limit-.025);
  if(lv<=0)return false;
  c.lateral=-side*lv*.36;
  if(c.cool>0)return false;
  const normal=lv+Math.abs(Math.sin(c.body.yaw))*c.v;
  const soft=s.t.at(c.d).wall>13;
  DamageSystem.hit(s,c,side,Math.abs(c.body.yaw)<.048?0:side*c.body.yaw>0?1:-1,normal,1.49,soft?'barrier':'wall');
  c.v=Math.max(0,c.v-normal*(soft?.42:.25));return true;
 }
 // Intersect both swept intervals in the same time domain, including the start/finish seam.
 function contact(s){
  const a=s.cars,L=s.t.length;
  for(let i=0;i<a.length;i++){
   const u=a[i];if(u.pit||u.finish||u.out)continue;
   for(let j=i+1;j<a.length;j++){
    const v=a[j];if(v.pit||v.finish||v.out)continue;
    const g=near(u.d-v.d,L),x=u.x-v.x;if(Math.abs(g)>18||Math.abs(x)>6)continue;
    const d0=near(u.prevD-v.prevD,L),x0=u.prevX-v.prevX;
    const dz=g-d0,dx=x-x0;
    if((!dz&&Math.abs(g)>4.91)||(!dx&&Math.abs(x)>2.04))continue;
    const z1=dz?(-4.91-d0)/dz:-1,z2=dz?(4.91-d0)/dz:2;
    const x1=dx?(-2.04-x0)/dx:-1,x2=dx?(2.04-x0)/dx:2;
    if(Math.max(0,Math.min(z1,z2),Math.min(x1,x2))>Math.min(1,Math.max(z1,z2),Math.max(x1,x2)))continue;
    const lead=d0>=0?u:v,back=lead===u?v:u;
    const side=x0>=0?1:-1,along=Math.abs(d0)>3.47&&Math.abs(x0)<1.77;
    const impact=along?Math.max(0,back.v-lead.v):Math.max(0,(v.lateral-u.lateral)*side);
    const m1=u.body.mass||798+u.fuel,m2=v.body.mass||798+v.fuel,eff=1/(1/m1+1/m2);
    // Apply equal and opposite impulses to both cars. Tangential impulse cannot
    // reverse the relative sliding direction or exceed the friction budget.
    const normalImpulse=impact*1.18*eff;
    if(along){
     const friction=clamp(eff*(v.lateral-u.lateral),-.21*normalImpulse,.21*normalImpulse);
     u.lateral+=friction/m1;v.lateral-=friction/m2;
     lead.v+=normalImpulse/(lead===u?m1:m2);back.v=Math.max(0,back.v-normalImpulse/(back===u?m1:m2));
     back.d-=Math.max(0,4.92-near(lead.d-back.d,L));
    }else{
     const push=Math.max(0,2.05-side*x)*eff;
     u.x+=side*push/m1;v.x-=side*push/m2;
     u.lateral+=side*normalImpulse/m1;v.lateral-=side*normalImpulse/m2;
     const friction=clamp(eff*(v.v-u.v),-.145*normalImpulse,.145*normalImpulse);
     u.v+=friction/m1;v.v-=friction/m2;
    }
    if(!u.cool&&!v.cool&&impact>3.5){
     s.collisions++;
     const tyres=!along&&(Math.abs(d0)<.76||Math.abs(Math.abs(d0)-3.55)<.68);
     const kind=tyres?'rubber':'car',n=along?0:1.48;
     const off=along?Math.min(.88,Math.abs(x0)*.5):.85;
     DamageSystem.hit(s,u,-side,along||tyres?u===back?1:-1:0,impact,n,kind,-side*off,m2);
     DamageSystem.hit(s,v,side,along||tyres?v===back?1:-1:0,impact,n,kind,side*off,m1);
     if(tyres){
      const a=back.wheels[(back===u?-side:side)>0?1:0],b=lead.wheels[2+((lead===u?-side:side)<0?0:1)];
      const shear=clamp((a.omega-b.omega)*.34,-impact*2,impact*2);
      a.omega-=shear;b.omega+=shear*a.inertia/b.inertia;
      // A rear tyre already moving away cannot ramp the trailing front wheel into the air.
      // Restrict longitudinal lift to a closing front/rear pair. Lateral impacts still carry energy.
      const closing=Math.abs(d0)>2.8?Math.max(0,back.v-lead.v):0;
      const lift=Math.max(0,impact+.23*closing-6);
      if(lift>0)Object.assign(back.airborne,{v:Math.min(8,lift*.52),omega:(back===u?-side:side)*Math.min(8,lift*410/318),spin:lift*.095});
     }
     if(s.control)Officials.contact(s,back,lead,along,impact,Math.abs(d0));
     if(u.player||v.player)Racing.tell(s,'차량 접촉 · M으로 손상 확인','warn',1.65);
    }
   }
  }
 }
 function debris(s,dt){
  for(let i=s.debris.length-1;i>=0;i--){
   const a=s.debris[i],prev=a.d;
   a.age+=dt;a.life-=dt;
   const friction=a.y>.07?clamp(1-dt*.42/Math.max(.23,a.mass),0,1):Math.max(0,1-dt*a.mu*9.81/Math.max(.1,Math.hypot(a.v,a.u)));
   a.v*=friction;a.u*=friction;a.d+=a.v*dt;a.x+=a.u*dt;a.vy-=9.81*dt;a.y+=a.vy*dt;a.spin+=a.rate*dt;
   if(a.y<.048){a.y=.048;a.vy=Math.abs(a.vy)*.31;a.u*=.82;a.rate*=.62}
   const track=s.t.at(a.d);
   if(Math.abs(a.x)>track.wall){a.u*=-.31;a.x=Math.sign(a.x)*(track.wall-.1)}
   if(a.major){
    if(!a.reported&&a.age>.4&&s.control){
     a.reported=true;Officials.incident(s,{d:a.d,x:a.x},Math.abs(a.x)<track.half?1.24:.32);
    }
    for(const v of s.cars){
     if(v.pit||v.id===a.owner||v.out||Math.abs(v.x-a.x)>1.13||a.y>1||a.hit.includes(v.id))continue;
     if(Math.abs(near(v.d-a.d,s.t.length))<2.5+Math.abs(v.d-v.prevD-a.d+prev)){
      const k=clamp(.5*a.mass*(v.v-a.v)**2/38000,.015,.5);
      v.health.floor=Math.max(0,v.health.floor-k);a.hit.push(v.id);
      if(k>.175&&Math.abs(Math.abs(a.x-v.x)-.8)<.26)v.wheels[a.x<v.x?0:1].puncture=true;
      a.v=v.v*.46;a.vy=2;a.u+=(a.x<v.x?-1:1)*3;
     }
    }
    if(s.control&&a.age>6&&(s.flag==='red'||s.flag==='sc'||s.flag==='vsc'||Math.abs(a.x)>track.half+1))a.life=0;
   }
   if(a.life<=0)s.debris.splice(i,1);
  }
 }
 return {wall,contact,debris};
})();
