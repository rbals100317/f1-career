'use strict';
// node tests/car9.cjs [GLB export directory]
// Validate game mesh first. Optionally verify an entire 10 x 3 export and compare
// positions only, keeping colour, materials and metadata out of the shape check.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
for(const name of ['venues','grid','engineering','model','lighting'])require('../'+name);
const digest=data=>crypto.createHash('sha256').update(data).digest('hex');
const names=Engineering.teams.map(row=>row[0]);
assert.equal(new Set(names).size,10);
assert.equal(new Set(Model.cages.map(c=>JSON.stringify(c))).size,10);
assert(Lighting.vert.includes(Model.cageShader));
const roundChanges=[];
for(let i=0;i<10;i++){
 const variants=new Set();
 for(let round=0;round<22;round++){
  const p=Engineering.profile(i,Grid.circuits[round],Engineering.setup({}));
  assert(p.wb>=3.45&&p.wb<=3.6&&p.tf>.78&&p.tr>.73);
  assert(p.sections.length===8&&p.sections.every(Number.isFinite));variants.add(p.update);
 }
 assert(variants.size>=2);roundChanges.push([names[i],...variants]);
}
console.log(JSON.stringify(roundChanges));
let prev=Infinity;
const counts=[];
for(let lod=0;lod<3;lod++){
 const raw=new Float32Array(Model.formula(2,1,lod!==0,0,false,lod).data);
 assert.equal(raw.length%36,0);assert(raw.every(Number.isFinite));
 const car=IndexedCar(raw.slice()),vertices=car.data.length/12,triangles=car.indices.length/3;
 // The 10.0 generation keeps this regression fixture but can exceed the
 // 16-bit primitive-restart limit. Require the narrowest safe index type.
 assert(car.indices instanceof (vertices<65535?Uint16Array:Uint32Array));assert(triangles<prev);prev=triangles;
 counts.push(vertices);
 const parts=new Map();let maximum=0;
 for(let i=0;i<car.indices.length;i+=3){
  const part=Math.floor(car.data[car.indices[i]*12+9]/32);
  parts.set(part,(parts.get(part)||0)+1);
  for(let j=0;j<3;j++){
   const idx=car.indices[i+j];assert(idx<vertices);
   assert.equal(Math.floor(car.data[idx*12+9]/32),part);
   if(part!==1&&part!==2)maximum=Math.max(maximum,Math.abs(car.data[idx*12]));
  }
 }
 assert(maximum<=1);
 if(!lod)for(const id of [1,2,3,4,5,6,8,9,10,11,12,13,14,15,16,17,18,19,21,22,23,24,25,26])assert(parts.has(id));
 console.log({lod,triangles,vertices,parts:parts.size,bytes:car.data.byteLength+car.indices.byteLength});
}
if(!process.argv[2]){console.log('PASS mesh and profiles. GLB checks skipped.');process.exit(0)}
const dir=path.resolve(process.argv[2]),manifest=JSON.parse(fs.readFileSync(path.join(dir,'models.json'),'utf8'));
assert.equal(manifest.length,30);
const byFile=new Map(manifest.map(m=>[m.name,m]));assert.equal(byFile.size,30);
const hashes=[new Set(),new Set(),new Set()];
let bodyMax=0,total=0;
for(const name of names){
 let maxTris=Infinity;
 for(let lod=0;lod<3;lod++){
  const filename=name+'-L'+lod+'.glb',ref=byFile.get(filename),bin=fs.readFileSync(path.join(dir,filename));
  assert.equal(ref.sha256,digest(bin));
  assert.equal(bin.readUInt32LE(0),0x46546c67);assert.equal(bin.readUInt32LE(4),2);assert.equal(bin.readUInt32LE(8),bin.length);
  const size=bin.readUInt32LE(12),doc=JSON.parse(bin.subarray(20,20+size).toString('utf8')),offset=size+28;
  assert.equal(doc.extras.name,name);assert.equal(doc.extras.level,lod);
  assert.equal(doc.buffers[0].byteLength,bin.length-offset);
  assert.equal(doc.accessors[0].count,counts[lod]);
  const arrays=doc.accessors.map(acc=>{
   const view=doc.bufferViews[acc.bufferView];assert.equal(view.byteOffset%4,0);assert.equal(view.buffer,0);
   const count=acc.count*({SCALAR:1,VEC3:3,VEC4:4}[acc.type]);
   const Type=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[acc.componentType];
   assert.equal(count*Type.BYTES_PER_ELEMENT,view.byteLength);
   assert(view.byteOffset+view.byteLength<=doc.buffers[0].byteLength);
   return new Type(bin.buffer,bin.byteOffset+offset+view.byteOffset,count);
  });
  const xyz=arrays[0],N=arrays[1];assert(xyz.every(Number.isFinite));assert(N.every(Number.isFinite));
  for(let j=0;j<N.length;j+=3)assert(Math.abs(Math.hypot(N[j],N[j+1],N[j+2])-1)<.0001);
  hashes[lod].add(digest(xyz));
  let tris=0,body=0;
  for(const node of doc.nodes){
   const tyre=node.name.includes('tyres');
   for(const primitive of doc.meshes[node.mesh].primitives){
    assert(doc.materials[primitive.material]);
    const idx=arrays[primitive.indices];assert.equal(idx.length%3,0);tris+=idx.length/3;
    for(let i=0;i<idx.length;i++){
     const j=idx[i]*3;assert(j+2<xyz.length);
     if(!tyre)body=Math.max(body,Math.abs(xyz[j]));
    }
   }
  }
  assert(body<=1,filename+' body half-width '+body);bodyMax=Math.max(bodyMax,body);
  assert.equal(tris,ref.triangles);assert(tris<maxTris);maxTris=tris;total+=tris;
 }
}
assert.deepEqual(hashes.map(h=>h.size),[10,10,10]);
console.log('PASS 30 GLB, 10 distinct position buffers per LOD, total triangles',total,'maximum non-wheel half-width',bodyMax.toFixed(5),'m');
