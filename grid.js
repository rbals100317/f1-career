// APEX SHIFT  •  grid.js
"use strict";
globalThis.Grid = (function(){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), wrap=(v,m)=>((v%m)+m)%m;
const mix=(a,b,t)=>a+(b-a)*t;
const seeded=s=>()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296};
const teams=[
 ['McLaren','맥라렌','#ff8a16','#141821',95,4,'노리스','NOR',93,'피아스트리','PIA',92],
 ['Ferrari','페라리','#f53945','#ffe761',92,5,'르클레르','LEC',94,'해밀턴','HAM',91],
 ['Red Bull','레드불','#417bff','#ffcc18',91,5,'베르스타펜','VER',98,'츠노다','TSU',80],
 ['Mercedes','메르세데스','#39e1c4','#cadadd',91,6,'러셀','RUS',93,'안토넬리','ANT',83],
 ['Williams','윌리엄스','#488bff','#f3f9ff',84,10,'알본','ALB',87,'사인츠','SAI',89],
 ['Aston Martin','애스턴 마틴','#16b398','#c7ff20',82,11,'알론소','ALO',92,'스트롤','STR',80],
 ['Haas','하스','#c9ccd4','#e42432',81,12,'오콘','OCO',84,'베어먼','BEA',81],
 ['Racing Bulls','레이싱 불스','#a5adff','#2242c9',80,13,'로슨','LAW',80,'하자르','HAD',83],
 ['Alpine','알핀','#ff91c8','#186dd8',78,14,'가슬리','GAS',86,'콜라핀토','COL',78],
 ['Sauber','자우버','#6bee4b','#222627',77,15,'휠켄베르크','HUL',86,'보르톨레토','BOR',79]
].map(([en,name,color,accent,power,goal,a,b,c,d,e,f],i)=>({id:i,en,name,color,accent,power,goal,drivers:[{name:a,code:b,skill:c},{name:d,code:e,skill:f}]}));
// Original compressed layouts. Each pair is a control point in map coordinates.
const circuits=[
 ['AUS','호주','멜버른','Albert Park','park',2190,4,'고속 코너를 잇는 동안 탈출 속도를 지켜.','20 86 49 86 62 89 69 80 74 59 94 42 94 27 77 11 57 9 42 17 23 21 19 32 28 42 24 55 7 68 7 82'],
 ['JPN','일본','스즈카','Suzuka','forest',2410,10,'연속 S자에서는 미리 방향을 바꿔.','39 80 72 80 92 74 94 58 87 51 74 55 67 45 54 47 51 35 60 21 53 11 23 9 7 17 9 33 25 45 37 59 29 72 20 72 20 80'],
 ['BHR','바레인','사키르','Sakhir','desert',2250,4,'긴 직선 끝에서 늦게 브레이크를 걸어 봐.','10 86 64 86 91 86 92 78 83 69 76 46 75 14 64 8 49 16 57 29 47 47 53 59 41 69 31 60 28 19 17 12 6 28 6 68'],
 ['MON','모나코','몬테카를로','Monte Carlo','city',1580,6,'좁은 방벽을 조심해. 예선 순위가 특히 중요해.','18 87 56 87 76 83 90 71 86 63 64 60 51 50 51 36 81 30 84 19 68 9 36 15 29 25 32 45 19 55 9 72'],
 ['CAN','캐나다','몬트리올','Gilles Villeneuve','park',2010,2,'마지막 시케인은 연석에 너무 깊게 올라가지 마.','31 85 62 68 88 53 96 44 92 33 78 32 53 41 44 32 23 14 9 16 8 28 26 43 31 55 20 70 16 86'],
 ['GBR','영국','실버스톤','Silverstone','field',2450,3,'빠른 방향 전환에 맞춰 다운포스를 높여 봐.','58 86 83 85 94 72 92 39 78 29 70 44 53 34 40 16 16 10 8 22 12 52 24 63 38 53 53 60 44 76'],
 ['BEL','벨기에','스파','Spa-Francorchamps','forest',2860,17,'언덕을 넘는 순간 시야가 짧아져. 레이싱 라인을 봐.','24 87 67 87 91 80 91 69 69 56 42 14 28 6 9 17 13 32 28 45 38 41 49 53 50 66 30 59 16 63 10 75'],
 ['ITA','이탈리아','몬차','Monza','field',2420,3,'저항을 줄이고 긴 직선에서 에너지를 집중 사용해.','25 87 67 87 78 77 91 70 91 44 76 19 60 11 47 20 48 56 37 65 25 54 23 19 13 15 7 25 7 72'],
 ['SGP','싱가포르','마리나 베이','Marina Bay','night',2060,2,'도심에서 연속 제동할 때 ERS를 회수해.','18 87 62 87 80 81 83 67 72 56 89 33 84 15 61 14 55 35 36 37 27 17 12 15 7 32 19 48 33 55 30 65 9 70'],
 ['BRA','브라질','상파울루','Interlagos','forest',1960,12,'오르막 직선 전에 배터리를 남겨 둬.','68 84 36 84 17 77 17 65 8 49 10 24 26 11 74 11 92 29 84 43 58 31 40 35 35 47 49 57 68 50 86 60 86 74'],
 ['USA','미국','라스베이거스','Las Vegas','night',2550,2,'두 번째 직선에서 슬립스트림과 추월 장치를 함께 써.','14 86 47 86 56 76 72 71 91 72 94 23 79 10 63 19 65 34 79 45 68 56 18 56 9 65'],
 ['UAE','아부다비','야스 마리나','Yas Marina','dusk',2400,4,'헤어핀을 탈출한 직후가 마지막 추월 기회야.','25 86 56 86 73 74 86 57 94 22 85 11 74 16 48 57 36 56 45 31 39 18 25 11 9 17 9 32 23 43 16 60 8 72 12 83']
].map(([code,country,city,en,scene,length,height,tip,path],i)=>{
 let coords=path.split(' ').map(Number),points=[];
 for(let n=0;n<coords.length;n+=2)points.push([coords[n],coords[n+1]]);
 return {i,code,country,city,en,scene,length,height,tip,points,width:scene==='city'?6.05:7.8};
});
const tires=[['S','소프트','#ff4247',1.012,1.43],['M','미디엄','#ffce31',1,1],['H','하드','#eee',.988,.68],['I','인터미디엇','#43ed8b',.945,1.13]];
const points=[25,18,15,12,10,8,6,4,2,1];
const upgrade=[['파워 유닛','최고 속도와 가속력'],['공기역학','코너링과 제동 성능'],['섀시','타이어 수명과 내구성'],['에너지 회수','ERS 출력과 회생 제동']];
const cache=[];
function course(idx){
 if(cache[idx])return cache[idx];
 const track=circuits[idx],{length:L,height:H,points:p}=track,n=p.length;
 let raw=[],d=0,prev;
 for(let i=0;i<=n*60;i++){
  const f=i/60,k=Math.floor(f),t=f-k;
  const v=[0,1].map(j=>{
   let [a,b,c,e]=[-1,0,1,2].map(q=>p[wrap(k+q,n)][j]);
   return b+.5*t*(c-a+t*((2*a-5*b+4*c-e)+t*(-a+3*b-3*c+e)));
  });
  if(prev)d+=Math.hypot(v[0]-prev[0],v[1]-prev[1]);
  raw.push({x:v[0],z:v[1],d});prev=v;
 }
 const count=Math.round(L/3),step=L/count,path=[];
 let j=0;
 for(let i=0;i<count;i++){
  let r=i/count,at=d*r;
  while(raw[j+1].d<at)j++;
  const a=raw[j],b=raw[j+1],f=(at-a.d)/(b.d-a.d);
  const q=r*2*Math.PI;
  path.push({x:(mix(a.x,b.x,f)-50)*L/d,z:(mix(a.z,b.z,f)-50)*L/d,y:H*(Math.sin(q*2)*.54-Math.cos(q)*.53+Math.sin(q*4)*.16)});
 }
 const get=i=>path[wrap(i,count)];
 path.forEach((a,i)=>{
  const b=get(i+1),c=get(i-1),l=Math.hypot(b.x-c.x,b.z-c.z);
  a.dx=(b.x-c.x)/l;a.dz=(b.z-c.z)/l;a.slope=(b.y-c.y)/l;
 });
 path.forEach((a,i)=>{
  const b=get(i+3),c=get(i-3);
  a.bend=Math.atan2(c.dx*b.dz-c.dz*b.dx,c.dx*b.dx+c.dz*b.dz)/(step*6);
  a.cap=clamp(Math.sqrt(34/Math.max(.0002,Math.abs(a.bend)))+7,20,96);
  a.line=clamp(a.bend*220-(get(i+13).dx*a.dz-get(i+13).dz*a.dx)*-3,-3.5,3.5);
 });
 for(let i=count*2-1;i>=0;i--){
  const a=get(i);a.limit=Math.min(a.cap,Math.sqrt(get(i+1).limit**2+step*40)||a.cap);
 }
 function sample(dist,x=0){
  let u=wrap(dist,L)/step,k=Math.floor(u),t=u-k,a=get(k),b=get(k+1);
  const dx=mix(a.dx,b.dx,t),dz=mix(a.dz,b.dz,t);
  return {x:mix(a.x,b.x,t)-dz*x,z:mix(a.z,b.z,t)+dx*x,y:mix(a.y,b.y,t),dx,dz,bend:a.bend,slope:a.slope,line:a.line,cap:a.cap,limit:a.limit};
 }
 return cache[idx]={...track,path,step,sample,at:dist=>get(Math.floor(dist/step))};
}
return {teams,circuits,course,clamp,wrap,mix,seeded,tires,points,upgrade};
})();

