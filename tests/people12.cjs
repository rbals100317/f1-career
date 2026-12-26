'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
for(const file of ['venues','grid','engineering','body12','model'])require('../'+file);
// Verify only the moving control and its steering hub. Livery and tub
// differences alone must not make identical steering wheels pass this test.
const profiles=new Set();
for(let team=0;team<10;team++){
 const raw=Model.formula(team,1,false,0,true,1,false,{team,round:0}).data;
 assert(raw.every(Number.isFinite));
 const rim=[],lcd=new Set(),led=new Set(),channels=new Set();
 for(let j=0;j<raw.length;j+=12){
  const mat=raw[j+9]%32,part=Math.floor(raw[j+9]/32);
  channels.add(part);
  if(part===4&&mat===14)rim.push(raw[j],raw[j+1],raw[j+2]);
  if(mat===20)lcd.add(part);
  if(mat===21)led.add(part);
 }
 const shape=createHash('sha256').update(Float32Array.from(rim)).digest('hex');
 assert(rim.length>5000);assert(!profiles.has(shape));profiles.add(shape);
 assert.deepEqual([...lcd],[team===4?30:4]);
 assert.deepEqual([...led],[team===4?30:4]);
 for(const id of [4,16,24,25,30,35,36,37,38])assert(channels.has(id),'missing channel '+id);
 console.log({team,display:[...lcd][0],rimVertices:rim.length/3});
}
assert.equal(profiles.size,10);
