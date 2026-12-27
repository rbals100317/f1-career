// APEX SHIFT  •  grid.js
"use strict";
globalThis.Grid = (function(){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), wrap=(v,m)=>((v%m)+m)%m;
const mix=(a,b,t)=>a+(b-a)*t;
function seeded(s){
 const step=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296};
 step.state=()=>s;return step;
}
// 2023 opening grid. Ratings and contract targets belong to this game.
const teams=[
 ['McLaren','맥라렌','#ff8a16','#141821',89,7,'노리스','NOR',92,'피아스트리','PIA',84],
 ['Ferrari','페라리','#f53945','#ffe761',92,5,'르클레르','LEC',94,'사인츠','SAI',91],
 ['Red Bull','레드불','#417bff','#ffcc18',97,3,'베르스타펜','VER',98,'페레스','PER',87],
 ['Mercedes','메르세데스','#39e1c4','#cadadd',93,5,'러셀','RUS',91,'해밀턴','HAM',95],
 ['Williams','윌리엄스','#488bff','#f3f9ff',80,13,'알본','ALB',86,'사전트','SAR',73],
 ['Aston Martin','애스턴 마틴','#16b398','#c7ff20',89,8,'알론소','ALO',94,'스트롤','STR',80],
 ['Haas','하스','#c9ccd4','#e42432',76,15,'휠켄베르크','HUL',86,'마그누센','MAG',80],
 ['AlphaTauri','알파타우리','#677fb2','#e2e7fd',79,14,'츠노다','TSU',81,'더프리스','DEV',74],
 ['Alpine','알핀','#ff91c8','#186dd8',84,10,'가슬리','GAS',86,'오콘','OCO',85],
 ['Alfa Romeo','알파 로메오','#cb3656','#211e2d',78,14,'보타스','BOT',84,'저우','ZHO',79]
].map(([en,name,color,accent,power,goal,a,b,c,d,e,f],i)=>({id:i,en,name,color,accent,power,goal,drivers:[{name:a,code:b,skill:c},{name:d,code:e,skill:f}]}));
const circuits=TrackBook.map((t,i)=>({...t,i,
 offset:t.length*t.laps-t.distance,
 width:t.code==='MON'?5.3:['AZE','SGP','KSA'].includes(t.code)?6.2:7.35,
 pitLimit:['MON','SGP','NED'].includes(t.code)?60:80,
 air:Math.exp(-[7,12,10,-7,1,7,109,13,677,153,264,401,6,162,18,45,11,151,2230,760,620,5][i]/9600)
}));
const spec={dryMass:798,floorRaise:15,throatRaise:10,deploy:4,harvest:2,kw:120};
const tires=[['S','소프트','#ff4247',1.013,1.49],['M','미디엄','#ffce31',1,1],['H','하드','#eee',.989,.68],['I','인터미디엇','#43ed8b',.927,.93],['W','웨트','#3792ff',.895,.83]];
const points=[25,18,15,12,10,8,6,4,2,1];
const upgrade=[['파워 유닛','최고 속도와 가속력'],['공기역학','코너링과 제동 성능'],['섀시','타이어 수명과 내구성'],['에너지 회수','ERS 출력과 회생 제동']];
const cache=[];
function course(idx){
 if(cache[idx])return cache[idx];
 const track=circuits[idx],{length:L,height:H}=track;
 const p=track.path.split(' ').map(pair=>pair.split(',').map(v=>parseInt(v,36)/10));
 const n=p.length,seg=[0],at=i=>p[i%n];
 for(let i=0;i<n;i++)seg.push(seg[i]+Math.hypot(at(i)[0]-at(i+1)[0],at(i)[1]-at(i+1)[1]));
 // Smooth in metres rather than control-point index to preserve long straights.
 const count=Math.round(L/3),step=L/count,path=[],raw=[];
 let j=0;
 for(let i=0;i<count;i++){
  const u=i/count*seg[n];while(seg[j+1]<u)j++;
  const f=(u-seg[j])/(seg[j+1]-seg[j]);raw.push([0,1].map(k=>mix(at(j)[k],at(j+1)[k],f)));
 }
 const r=i=>raw[wrap(i,count)],shape=raw.map((_,i)=>[0,1].map(k=>{
  let sum=0;for(let j=-6;j<=6;j++)sum+=r(i+j)[k]*(7-Math.abs(j));return sum/49;
 }));
 let d=[0],xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity;
 for(let i=0;i<count;i++){
  let [x,z]=shape[i],b=shape[(i+1)%count];d.push(d[i]+Math.hypot(b[0]-x,b[1]-z));
  xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);
 }
 const A=L/d[count],midX=(xmax+xmin)*.5,midZ=(zmax+zmin)*.5;
 // Elevation profiles are approximations. The crossover at Suzuka is grade separated.
 const profiles={
  MIA:[[0,1],[990,2],[1900,1],[2920,.3],[3310,0],[3464,4],[3600,1],[4388,1.6],[5412,1]],
  BRA:[[0,43],[275,39],[471,15],[1250,3],[1590,0],[1980,23],[2450,18],[2850,9],[3160,4],[3600,17],[3990,33],[4309,43]],
  NED:[[0,4],[380,1],[625,7],[850,3],[1200,18],[1520,26],[2050,11],[2570,6],[3100,12],[3850,2],[4259,4]],
  ESP:[[0,15],[740,0],[1340,25],[1740,20],[2120,4],[2650,24],[3350,28],[3810,29],[4200,15],[4657,15]],
  ITA:[[0,4],[695,5],[1730,11],[2200,12],[3030,5],[3710,1],[5000,0],[5793,4]],
  HUN:[[0,19],[620,6],[1060,0],[1500,26],[2130,33],[3130,24],[3660,9],[4381,19]],
  CAN:[[0,2],[830,1],[1430,3],[2440,0],[3100,2],[4010,4],[4361,2]],
  BHR:[[0,6],[580,3],[1090,12],[1420,16],[1950,7],[2330,0],[2620,3],[3170,8],[4130,13],[4810,6],[5412,6]],
  AZE:[[0,1],[940,3],[1650,2],[2150,5],[2470,8],[2600,19],[2990,22],[3700,12],[4240,0],[6003,1]],
  GBR:[[0,7],[1300,2],[1960,4],[2580,11],[3560,8],[4260,1],[4870,5],[5800,7],[5891,7]],
  AUS:[[0,4],[870,2],[1850,0],[2940,3],[3950,7],[4760,5],[5278,4]],
  KSA:[[0,1],[810,2],[1640,.6],[2900,3],[3840,1],[4500,1.6],[5250,0],[6174,1]],
  SGP:[[0,2],[700,1],[1880,2],[2700,4],[3110,1],[3420,0],[3880,1],[4940,2]],
  QAT:[[0,2],[1400,4],[2630,1],[3680,6],[4340,2],[4890,0],[5419,2]],
  MEX:[[0,2],[1300,1],[2380,3],[2920,2],[3310,0],[4070,2],[4304,1],[4800,2]],
  LVG:[[0,4],[870,1],[1620,0],[2300,3],[3040,7],[3500,9],[5060,6],[5860,4],[6201,4]],
  UAE:[[0,4],[286,6],[610,11],[1090,5],[1375,2],[2050,3],[2630,0],[3210,2],[3760,1],[4175,4],[4590,1],[4960,2],[5281,4]],
  JPN:[[0,17],[650,4],[1320,17],[1900,32],[2400,20],[2720,13],[3060,25],[3700,42],[4150,34],[4660,30],[4920,28],[5450,25],[5807,17]],
  BEL:[[0,29],[430,33],[1000,0],[1390,35],[2350,93],[2800,97],[3320,63],[3950,30],[4530,17],[5050,6],[5480,12],[6650,39],[7004,29]],
  USA:[[0,6],[300,10],[650,40],[1150,21],[2090,18],[2560,7],[3180,11],[3550,2],[4070,18],[4840,10],[5513,6]],
  MON:[[0,4],[245,8],[530,31],[710,26],[1030,8],[1480,10],[1790,3],[2830,2],[3337,4]],
  AUT:[[0,10],[380,22],[1320,67],[2170,40],[2750,19],[3190,20],[3680,32],[3980,9],[4318,10]]
 };
 const profile=profiles[track.code];
 if(profile)profile[profile.length-1][0]=L;
 function elevation(m){
  const q=m/L*2*Math.PI;
  if(!profile)return H*(.24*Math.sin(q*2)-.28*Math.cos(q)+.065*Math.sin(q*4));
  let i=1;while(i<profile.length-1&&profile[i][0]<m)i++;
  const [x,y]=profile[i-1],[a,b]=profile[i];return mix(y,b,.5-.5*Math.cos(Math.PI*(m-x)/(a-x)))-H*.24;
 }
 j=0;
 for(let i=0;i<count;i++){
  const u=wrap(i*step+track.start,L)/A;
  if(d[j]>u)j=0;while(j<count-1&&d[j+1]<u)j++;
  const a=shape[j],b=shape[(j+1)%count],f=(u-d[j])/(d[j+1]-d[j]);
  path.push({x:(mix(a[0],b[0],f)-midX)*A,z:(mix(a[1],b[1],f)-midZ)*A,y:elevation(i*step)});
 }
 const get=i=>path[wrap(i,count)];
 // Tune the driving envelope by circuit. Low-speed city tracks trade more straight-line
 // performance for wing load. This multiplier is independent of centreline distance.
 const surface=[.958,1.021,1.008,.982,.97,.928,.985,.964,.995,1.035,.985,.987,.984,1,.948,1.022,1.036,1.03,.979,.968,.976,.995][idx];
 path.forEach((a,i)=>{
  const b=get(i+1),c=get(i-1),l=Math.hypot(b.x-c.x,b.z-c.z);
  a.dx=(b.x-c.x)/l;a.dz=(b.z-c.z)/l;a.slope=(b.y-c.y)/l;
 });
 path.forEach((a,i)=>{
  const b=get(i+3),c=get(i-3);
  a.bend=Math.atan2(c.dx*b.dz-c.dz*b.dx,c.dx*b.dx+c.dz*b.dz)/(step*6);
  // An approximate racing radius allows for apex width inside tight bends.
  const radius=1/Math.max(.0002,Math.abs(a.bend))+6;
  a.cap=clamp((Math.sqrt(19.9*radius/Math.max(.35,1-.00435*radius))+2.2)*surface,13,99);
  a.d=i*step;
  // Dimensions in metres. Width is measured from the centre to the white line.
  const pit=a.d<170||L-a.d<215;
  const corner=clamp(Math.abs(a.bend)*69,0,1);
  a.half=track.width+(pit?0:(-.42-.84*corner)*clamp((Math.min(a.d,L-a.d)-215)/97,0,1));
  a.bank=-clamp(a.bend*3,-.043,.043);
  if(track.code==='NED'){
   const camber=(d,r)=>.5+.5*Math.cos(Math.PI*clamp(Math.abs(a.d-d)/r,0,1));
   a.bank+=.28*(camber(845,145)-camber(3793,239));
  }
  if(track.code==='MON')a.half-=.87*Math.exp(-(((a.d-1305)/75)**2));
  if(track.code==='AZE')a.half=Math.max(3.8,a.half-2.22*Math.exp(-(((a.d-2530)/75)**2)));
  if(track.code==='MIA')a.half-=1.26*Math.exp(-(((a.d-3490)/95)**2));
  if(track.code==='UAE'){
   const window=(d,r)=>Math.max(0,Math.min(1,1.7-Math.abs(a.d-d)*1.7/r));
   a.bank-=Math.sign(a.bend)*.045*window(3785,120);
   a.half+=1.6*window(1350,145)+1.82*window(3785,185);
  }
  a.kerb=Math.abs(a.bend)>.004&&!pit;
  a.wall=a.half+(['city','night'].includes(track.scene)?4.1:7.6);
  a.texture=.0019*Math.sin(2*Math.PI*i*241/count)+.0008*Math.cos(2*Math.PI*i*719/count);
  a.y+=a.texture;
  a.zone=track.drs.findIndex(([,start,end])=>wrap(i*step-start,L)<wrap(end-start,L));
 });
 for(let i=count*2-1;i>=0;i--){
  const a=get(i);a.limit=Math.min(a.cap,Math.sqrt(get(i+1).limit**2+step*47)||a.cap);
 }
 // Backward braking envelope. At tight corners retain lateral capacity for the transition.
 for(let i=count*2-1;i>=0;i--){
  const a=get(i),next=get(i+1),curv=Math.abs(a.bend)/(1+Math.abs(a.bend)*6);
  const mid=clamp(1-Math.abs(a.cap-45)/31,0,1);
  const apex=Math.min(a.cap*(1.042+.011*mid),Math.sqrt(18.65/Math.max(.001,curv-.00495)));
  const brake=clamp(16+.0042*(next.safe||0)**2,16,34)*(1-.42*clamp(curv*53,0,1));
  a.safe=Math.min(apex,Math.sqrt((next.safe??99)**2+step*2*brake));
 }
 for(let n=0;n<4;n++){
  const smooth=path.map((a,i)=>[.5*a.bank+.25*(get(i-1).bank+get(i+1).bank),.5*a.half+.25*(get(i-1).half+get(i+1).half)]);
  path.forEach((p,i)=>{[p.bank,p.half]=smooth[i];p.wall=p.half+(['city','night'].includes(track.scene)?4.1:7.6)});
 }
 path.forEach((a,i)=>{
  const lineRoom=Math.min(3.5,a.half-1.08);
  a.line=clamp(a.bend*220-(get(i+13).dx*a.dz-get(i+13).dz*a.dx)*-3,-lineRoom,lineRoom);
 });
 function sample(dist,x=0){
  let u=wrap(dist,L)/step,k=Math.floor(u),t=u-k,a=get(k),b=get(k+1);
  const dx=mix(a.dx,b.dx,t),dz=mix(a.dz,b.dz,t);
  return {x:mix(a.x,b.x,t)-dz*x,z:mix(a.z,b.z,t)+dx*x,y:mix(a.y,b.y,t)+mix(a.bank,b.bank,t)*x,bank:mix(a.bank,b.bank,t),half:mix(a.half,b.half,t),dx,dz,bend:a.bend,slope:a.slope,line:a.line,cap:a.cap,limit:a.limit};
 }
 return cache[idx]={...track,path,step,sample,at:dist=>get(Math.floor(dist/step))};
}
return {teams,circuits,spec,course,clamp,wrap,mix,seeded,tires,points,upgrade};
})();

