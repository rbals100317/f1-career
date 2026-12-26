'use strict';
// Validate the season map, stream build, UV boundaries, normals and actual
// positions. Hash unpainted positions only. No colours or decals in the test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm'),crypto=require('node:crypto');
for(const name of ['venues','grid','engineering','body12','model','assets'])require('../'+name);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const changes=['AZE AUT GBR SGP UAE','ESP','AZE HUN','MON BEL','CAN','CAN','USA','SGP','NED SGP','SGP'];
const unique=new Set(),names=Bodies12.names;
let tested=0,stages=0,skins=0;
for(const field of ['nose','pod','inlet','tub','cover','wing','floor']){
 const x=new Set(names.map((_,team)=>JSON.stringify(Bodies12.select(team)[field])));
 assert.equal(x.size,10,'opening net '+field);
}
for(let team=0;team<10;team++){
 const races=['BHR',...changes[team].split(' ')],name=names[team];let last;
 for(const [round,{code}] of Grid.circuits.entries()){
  if(races.includes(code))last=round;
  assert.equal(Bodies12.stage(team,round),last);
  assert.equal(Bodies12.select(team,round).stage,last);
  tested++;
  if(round!==last)continue;
  const m=IndexedCar(Model.formula(2,1,true,0,false,1,false,{team,round}).data),a=m.data;
  assert(a.every(Number.isFinite)&&m.indices.every(i=>i*12<a.length));
  const pos=new Float32Array(a.length/4);
  let count=0;
  for(let j=0;j<a.length;j+=12){
   pos[j/4]=a[j];pos[j/4+1]=a[j+1];pos[j/4+2]=a[j+2];
   if(a[j+10]<4)continue;
   assert(a[j+7]===-32&&a[j+10]<=5&&a[j+11]>=0&&a[j+11]<=1,name+' skin range');
   assert(Math.abs(a[j+10]-(4+(.65-a[j+2])/2.5))<.00001,name+' skin longitudinal projection');
   const normal=Math.hypot(a[j+3],a[j+4],a[j+5]);
   assert(Math.abs(normal-1)<.001,name+' skin normal '+normal);
   count++;
  }
  assert(count>1000);skins+=count;stages++;
  const key=sha(pos);assert(!unique.has(key),name+' '+code+' unmodified geometry');unique.add(key);
  console.log(name,code,'vertices',a.length/12,'skin',count,'position digest',key.slice(0,12));
 }
}
assert.equal(tested,220);assert.equal(stages,27);
console.log('PASS',tested,'entries,',stages,'distinct L1 builds,',skins,'skin vertices');
// Reconstruct actual production worker code in an isolated realm. No DOM or
// page globals are inherited by the worker. Compare with synchronous L0 path.
const view=fs.readFileSync(path.join(__dirname,'../view.js'),'utf8');
const source=view.slice(view.indexOf('function worker12()'),view.indexOf('const attributes='));
const worker=vm.runInNewContext(source+';worker12()',{
 Grid,IndexedCar,Bodies12,Model,Blob:class{constructor(src){this.src=src[0]}},
 URL:{createObjectURL:b=>b.src,revokeObjectURL:()=>{}},Worker:class{constructor(src){this.src=src}}
});
let res;
const scope={onmessage:null,postMessage:v=>{res=v}};
vm.runInNewContext(worker.src,scope);
for(const [team,round] of [[2,10],[3,0],[9,14]]){
 scope.onmessage({data:{team,round,key:'test'}});
 const main=IndexedCar(Model.formula(2,1,false,0,false,0,false,{team,round}).data);
 assert.equal(sha(main.data),sha(res.m.data));assert.equal(sha(main.indices),sha(res.m.indices));
 console.log('PASS isolated worker',names[team],Grid.circuits[round].code,main.data.length/12);
}

