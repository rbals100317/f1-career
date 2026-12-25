"use strict";
globalThis.DamageSystem=(()=>{
 const {clamp}=Grid;
 function hit(s,c,side,where,speed,angle=0){
  const h=c.health,front=where>0,left=side<0,i=(left?0:1)+(front?0:2);
  const impulse=Math.max(0,speed-2.9)*(798+c.fuel)*(.73+.27*Math.abs(Math.cos(angle)));
  const severity=impulse/(17900*(1+.068*c.durability));
  if(!severity)return;
  const wing=left?'wingL':'wingR',w=c.wheels[i];
  const breakPart=(id,k)=>{
   const prev=h[id];h[id]=Math.max(0,prev-k*severity);
   if(prev>.14&&h[id]<=.14&&s.debris.length<32){
    s.debris.push({id,d:c.d+where*1.9,x:c.x+side*.64,y:.53,v:c.v*.81,u:side*(1+severity),vy:2+severity,
     spin:0,rate:3+4*severity,life:11,owner:c.id});
   }
  };
  if(front){
   breakPart(wing,1.24);breakPart('steering',.29);
  }else{
   breakPart('rear',.85);breakPart('drs',1.32);breakPart('diffuser',.63);
   breakPart('gearbox',.36);breakPart('ice',.2);breakPart('beam',.44);
  }
  breakPart('cooling',.24+.39*Math.abs(Math.sin(angle)));breakPart('floor',.36);breakPart('body',.26);
  w.arm=clamp(w.arm-severity*(.42+.62*Math.abs(Math.sin(angle))),0,1);
  if(severity>.89||w.arm<.33)w.puncture=true;
  c.damage=clamp(c.damage+severity*40,0,100);
  c.cool=.64;c.flash=.28;c.body.yawRate-=side*where*severity*.82;
  if(c.damage>=100||h.ice<=0||h.gearbox<=0)c.out=1;
 }
 function repair(c){
  const h=c.health;
  c.damage*=.44;
  h.wingL=h.wingR=1;
  for(const w of c.wheels)w.arm=Math.max(.72,w.arm);
  TirePhysics.mount(c);
 }
 return {hit,repair};
})();
globalThis.CollisionSystem=(()=>{
 const {clamp}=Grid;
 const near=(x,L)=>x-Math.round(x/L)*L;
 function wall(s,c,limit){
  if(Math.abs(c.x)<=limit)return false;
  const side=Math.sign(c.x),lv=Math.abs(c.lateral);
  c.x=side*(limit-.025);c.lateral=-side*Math.max(1,lv*.36);
  if(c.cool>0)return false;
  DamageSystem.hit(s,c,side,1,lv+c.v*.094,Math.atan2(c.v,lv));
  c.v=Math.max(0,c.v-lv*.29);return true;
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
    if(along){
     const j=impact*1.18/(1/(798+lead.fuel)+1/(798+back.fuel));
     lead.v+=j/(798+lead.fuel);back.v=Math.max(0,back.v-j/(798+back.fuel));
     back.d-=Math.max(0,4.92-near(lead.d-back.d,L));
    }else{
     const push=Math.max(0,2.05-side*x)/2;
     u.x+=side*push;v.x-=side*push;
     u.lateral+=side*impact*.64;v.lateral-=side*impact*.64;
    }
    if(!u.cool&&!v.cool&&impact>3.5){
     s.collisions++;
     DamageSystem.hit(s,u,-side,u===back?1:-1,impact,along?0:1.37);
     DamageSystem.hit(s,v,side,v===back?1:-1,impact,along?0:1.37);
     if(u.player||v.player)Racing.tell(s,'차량 접촉 · 부품 상태 확인','warn',1.65);
     if(impact>27&&s.time>s.lastIncident+15){s.flag='vsc';s.flagTime=5;s.lastIncident=s.time;Racing.tell(s,'VSC · 5초간 자동 감속','warn',4)}
    }
   }
  }
 }
 function debris(s,dt){
  for(let i=s.debris.length-1;i>=0;i--){
   const a=s.debris[i],prev=a.d;a.life-=dt;
   a.v*=Math.max(0,1-dt*(a.y>.07?.38:1.35));a.d+=a.v*dt;a.x+=a.u*dt;a.vy-=9.81*dt;a.y+=a.vy*dt;a.spin+=a.rate*dt;
   if(a.y<.048){a.y=.048;a.vy=Math.abs(a.vy)*.31;a.u*=.82;a.rate*=.62}
   if(Math.abs(a.x)>s.t.at(a.d).wall){a.u*=-.31;a.x=Math.sign(a.x)*(s.t.at(a.d).wall-.1)}
   for(const v of s.cars){
    if(v.pit||v.id===a.owner||v.out||Math.abs(v.x-a.x)>1||a.y>1)continue;
    if(Math.abs(near(v.d-a.d,s.t.length))<2.5+Math.abs(v.d-v.prevD-a.d+prev)){
     v.health.floor=clamp(v.health.floor-.03,0,1);a.life=0;break;
    }
   }
   if(a.life<=0)s.debris.splice(i,1);
  }
 }
 return {wall,contact,debris};
})();
