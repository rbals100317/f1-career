"use strict";
// Circuit garage and base operations. Ratings are estimates for this game. Only process efficiency changes.
globalThis.Works=(()=>{
 const {clamp,teams}=Grid;
 const grades=['BASIC','STANDARD','PROFESSIONAL','ELITE','FACTORY WORKS'];
 const names=['정비 시설','피트스톱 장비','엔지니어링','데이터 분석','진단 장비','부품 보관','타이어 관리','조명','인테리어','디스플레이','크루 작업 공간','드라이버 대기실'];
 const hq=['풍동','CFD','차량 개발','파워유닛','섀시','서스펜션','부품 생산','품질 관리','드라이버 시뮬레이터','전략 분석','인력 훈련'];
 const styles=['FACTORY','MINIMAL','CARBON','PREMIUM','MOTORSPORT','CUSTOM'];
 const shots=['전방 45°','후방 45°','낮은 측면','프런트윙','콕핏','디퓨저','개러지 전경','1인칭','트로피 진열장'];
 const setupNames=['BALANCED','HIGH DOWNFORCE','LOW DOWNFORCE','QUALIFYING','RACE','WET'];
 const rating=[4,5,5,5,2,4,1,2,3,2],flags=['KR','GB','JP','DE','IT','FR','NL','ES','US','AU','BR','FI','MX','CA','TH','DK','MC','CN','NZ','AT','CH','BE','HU','SE','IN','SG','AE','PT','PL','없음'];
 const level=x=>clamp(Number.isFinite(x)?x|0:3,1,5);
 function defaults(team,world=0,style=0){
  const l=world===1?3:rating[team],t=teams[team];
  return {pit:names.map(()=>l),hq:hq.map(()=>l),style,paint:t.color,second:t.accent,trim:['#f0f5fa','#a8b3b9','#78818f','#ccaf86',t.accent,'#ecedef'][style],floor:['#42474d','#686d70','#24272d','#39393c','#393e4b','#333743'][style],
   wall:[0,1,2,0,0,0][style],finish:[0,1,2,0,2,0][style],lights:style===3?1:0,light:style===1?111:96,temp:style===3?4200:5700,display:style===1?1:0,cab:style===2?1:0,table:style===4?1:0,rack:0,logo:0,flag:0,cam:0,facing:0,crew:style!==1,car:true,number:true,name:true,auto:true};
 }
 function clean(x,team,world=0){
  const d=defaults(team,world);if(!x)return d;
  for(const k in d){
   const v=x[k];if(v==null)continue;
   if(Array.isArray(d[k]))d[k]=d[k].map((a,j)=>level(v[j]??a));
   else if(typeof d[k]==='string'){if(typeof v==='string'&&/^#[a-f\d]{6}$/i.test(v))d[k]=v}
   else if(typeof d[k]==='boolean')d[k]=!!v;
   else if(Number.isFinite(v)){const [min,max]=({cam:[0,8],style:[0,5],flag:[0,flags.length-1],temp:[3000,7500],light:[45,140]})[k]||[0,2];d[k]=clamp(v|0,min,max)}
  }
  return d
 }
 function map(src){
  const world=clamp(src?.world|0,0,2);
  return {world,linked:src?.linked===true,teams:teams.map((t,i)=>clean(src?.teams?.[i],i,world))}
 }
 function home(g){return clean(g?.works?.teams?.[g?.team],g?.team??2,g?.works?.world)}
 function effects(g,id){
  if(!g?.works?.linked)return null;
  const d=clean(g.works.teams?.[id],id,g.works.world),a=d.pit,b=d.hq;
  const score=(...x)=>(x.reduce((s,v)=>s+v,0)/x.length-3)/2;
  const prod=score(b[6],b[7],a[5]),repair=score(a[0],a[1],a[6],a[10],b[10]);
  return {pit:-.18*repair,error:.024-.011*repair,quality:score(a[4],b[7],a[5]),rd:score(...b.slice(0,6),a[2]),delay:prod>.68?-1:prod<-.68?1:0,
   data:score(a[3],a[9],b[9]),setup:score(b[4],b[5],a[2],a[4]),train:score(b[8],b[10])}
 }
 function all(g){return g.works?.linked?teams.map((_,i)=>effects(g,i)):null}
 // The primary presets override limited dimensions only. The effective fuel mass is resolved per session.
 function recommend(team,t,base,weather,fx,mode=-1){
  const wet=weather==='wet'||weather==='drying';
  const pack=mode===1?1:mode===2?-1:mode===0?0:base??Engineering.circuitPack(t);
  const a=Engineering.setup(null,pack),layout=Engineering.teams[team];
  a.fw+=Math.round((1-layout[8])*20);
  a.diff=clamp(Math.round(62+(layout[3]-1)*7),57,65);
  a.bias+=layout[1]?0:1;
  if(mode===3){a.strategy=2;a.diff-=4;a.psiF+=.3;a.psiR+=.25}
  if(mode===4){a.diff+=3;a.spring-=9;a.psiF-=.2;a.psiR-=.2}
  if(mode===5||mode===-1&&wet){a.fw+=2;a.rw+=3;a.front+=4;a.rear+=5;a.spring-=23;a.diff-=9;a.bias-=1}
  if(fx&&mode===-1)a.diff+=Math.round((1-fx.setup)*Math.sign(layout[3]-1)*1.5);
  return a
 }
 const steps={fw:1,rw:1,bias:1,diff:4,psiF:.4,psiR:.4,spring:12,front:2,rear:2,fuel:1,strategy:1};
 function tune(ref,offsets={}){
  const x={...ref};
  for(const [k,,,lo,hi]of Engineering.ranges){
   if(!(k in steps))continue;
   let n=clamp(offsets[k]|0,-2,2);
   if(k==='fuel'){x.fuel=0;x.fuelOffset=n}
   else x[k]=+clamp(ref[k]+n*steps[k],lo,hi).toFixed(2)
  }
  return x
 }
 function fuel(auto,n){return clamp(auto+(auto<5?.35:Math.min(auto*.024,1.5))*clamp(n||0,-2,2),Math.max(.1,auto*.91),110)}
 return {grades,names,hq,styles,shots,flags,setupNames,steps,clean,map,home,effects,all,defaults,recommend,tune,fuel};
})();
