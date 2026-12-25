// Static checks for vehicle articulation, track data and vegetation clearance.
// Run node tests/graphics.cjs after changing a generated mesh or map.
'use strict';
const assert=require('node:assert/strict');
for(const name of ['venues','grid','model','world','surface','lighting','view'])require('../'+name);
const {albedo,packed,dim,layers}=Surface.materials();
assert.equal(layers,7);
for(const map of [albedo,packed]){
 assert.equal(map.byteLength,4*dim*dim*layers);
 for(let l=0;l<layers;l++){
  const values=new Set();
  for(let i=l*dim*dim*4;i<(l+1)*dim*dim*4;i+=4)values.add(map[i]);
  assert(values.size>=4);
 }
}
let prev=Infinity;
for(const level of [0,1,2]){
 const m=Model.formula(2,1,false,0,false,level);
 const n=m.data.length/36;
 const data=new Float32Array(m.data),idx=IndexedCar(data.slice());
 for(let i=0;i<idx.indices.length;i++)for(let j=0;j<12;j++)assert(Object.is(idx.data[idx.indices[i]*12+j],data[12*i+j]));
 console.log(JSON.stringify({level,tri:n,unique:idx.data.length/12,wasBytes:data.byteLength,nowBytes:idx.data.byteLength+idx.indices.byteLength}));
 assert(Number.isInteger(n)&&n<prev&&n>500);prev=n;
 let ends=[0,0,0],bits=new Set();
 for(let i=0;i<m.data.length;i+=12){
  const [x,y,z,nx,ny,nz,r,g,b,mat,u,v]=m.data.slice(i,i+12);
  assert([x,y,z,nx,ny,nz,r,g,b,mat,u,v].every(Number.isFinite));
  assert(Number.isInteger(mat));bits.add(Math.floor(mat/32));
  ends[0]=Math.max(ends[0],Math.abs(x));ends[1]=Math.min(ends[1],z);ends[2]=Math.max(ends[2],z);
 }
 assert(ends[0]<1.03&&ends[0]>.98&&ends[2]-ends[1]>5.35&&ends[2]-ends[1]<5.66);
 for(const part of level?[0,1,2,3,5]:[0,1,2,3,4,5])assert(bits.has(part));
 console.log('LOD',level,n,'triangles',ends.map(x=>x.toFixed(3)));
}
for(let i=0;i<10;i++)for(let j=0;j<5;j++)for(let k=0;k<3;k++)assert(Model.palette(i,j,k).flat().every(c=>Number.isFinite(c)&&c>=0&&c<=1));
let plantCount=0,margin=Infinity;
for(const venue of Grid.circuits){
 const t=Grid.course(venue.i),m=World.makeTrack(t,2);
 for(const mesh of Object.values(m)){
  assert.equal(mesh.data.length%36,0);
  assert(mesh.data.every(Number.isFinite));
  for(let j=0;j<(mesh.sections||[]).length;j++){
   assert((mesh.sections[j-1]?.start||0)<=mesh.sections[j].start);
   assert(mesh.sections[j].start<=mesh.data.length/12);
  }
 }
 const cells=new Map(),cell=(x,z)=>Math.floor(x/40)*20000+Math.floor(z/40);
 for(const p of t.path){let k=cell(p.x,p.z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(p)}
 for(const [x,y,z,h,w,id] of m.trees.sites){
  assert([x,y,z,h,w,id].every(Number.isFinite)&&id<8&&id>=0);plantCount++;
  const k=cell(x,z),r=t.width+h*w*.5;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const p of cells.get(k+20000*a+b)||[]){
   const d=Math.hypot(x-p.x,z-p.z)-r;
   margin=Math.min(margin,d);assert(d>.3,t.code+' tree edge '+d);
  }
 }
}
console.log('PASS 22 courses,',plantCount,'vegetation placements. Minimum projected clearance',margin.toFixed(2),'m');