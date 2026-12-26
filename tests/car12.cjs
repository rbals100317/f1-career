'use strict';
// node tests/car12.cjs [../models12] [../../v11/models11] [../../v10/models10]
// Accepts either release, checks every mesh actually present in the manifest.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const crypto=require('node:crypto');
for(const name of ['venues','grid','engineering','body12','model','assets','lighting'])require('../'+name);
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
// Reference hashes taken directly from the indexed v10 generator in Node 24.
// These compare 12 floats per vertex including the normal, rig, palette and UV,
// and every element index. No v10 model files are needed for the static test.
const legacy=[
 ['886157a7b711b426372d87a86260c1273c1feac8080a72876c2b2ab40e4f23ba','e1afacbc0af0573fce8e2d2a0863ad8e5a7bb0d37809f44a26edad4c9897659e'],
 ['666759a49e3d72e65fed8ed21918e5ecaecd36b523035df639dc82f0e6c346bb','e6da1afb52621cb8468ca7c86ae5ad9790e9eeedba1ff4b79e360f1022d263e6'],
 ['d0aec8693babe1ca64b51706f847d36d5c35a970050e68b252724ccd30951965','40626b833699b1767e34a1f7be9078f613ce6626f4c039288d0fe9c62b100940'],
 ['7ea5fc0443eb6104591d414593d0e21b6ff6d1936ecc93a978fb6caecc4c6377','f181186357130ada4331c016dd17de360dcbc1cac83558d880307a6e12e71f30'],
 ['4ae524cb59e08e75a6057d151942c57a9c24d42c12a8cf2720ab8844de0f388a','297ddfdb8ff84e462caea34fb913bd364566d72b7526088c231ff126a9bd7cf3'],
 ['95aa1092dbbf05ec9a211d3847d650ef4807cd2b5d9ff04b6695018fe07a9ec4','602bc2bef86041822f0b923684d5d0db7e40365c53e2153dfc0ebb296786cb17'],
 ['57533faab4d0f7b8d2eaf1cdff3d1a281f8c7903a58f6857eb183a59a22f1e2d','591b56f8c492a40ac577ee23353aab7d4a780cb43b2789879af8bbeb5d061dfd']
];
const index=(l,old)=>IndexedCar(Float32Array.from(Model.formula(2,1,l>0,0,false,l,old).data));
assert.equal(new Set(Model.aero11.map(v=>JSON.stringify(v))).size,10);
assert(Lighting.vert.includes('station6[team]'));
for(let level=-1;level<=5;level++){
 const old=index(level,true);
 assert.deepEqual([sha(old.data),sha(old.indices)],legacy[level+1],'AS10 vertex IDs changed at LOD '+level);
}
console.log('PASS AS10.1 vertex and element buffers identical across seven LODs');

async function verify(root){
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'models.json'),'utf8'));
 const levels=new Map(),positions=new Set();
 let reference,sourceKey,verts=0,tris=0,bytes=0,poses=0,checkedEdit=false;
 for(const file of manifest){
  const {name}=file;assert.equal(path.basename(name),name);
  const buf=fs.readFileSync(path.join(root,name));assert.equal(sha(buf),file.sha256);
  const n=buf.readUInt32LE(12),doc=JSON.parse(buf.subarray(20,20+n));
  const {team,level,binding,checks}=doc.extras;
  assert(['AS10.1','AS11.1','AS12.1'].includes(binding));
  const old=binding==='AS10.1',modern=binding==='AS12.1',series=old?10010:modern?12010:11010;
  const key=binding+'/'+level;
  if(modern)reference=IndexedCar(Model.formula(2,1,level>0,0,false,level,false,{team,round:doc.extras.round-1}).data).data;else if(sourceKey!==key){sourceKey=key;reference=index(level,old).data}
  if(!levels.has(key))levels.set(key,new Set());
  const teams=levels.get(key);assert(!teams.has(team));teams.add(team);
  const A=doc.meshes[0].primitives[0].attributes;
  for(const m of doc.meshes)for(const p of m.primitives)assert.deepEqual(p.attributes,A);
  function field(id,type){
   const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
   assert.equal(a.type,type);assert.equal(a.componentType,5126);
   assert.equal(a.count,reference.length/12);
   return new Float32Array(buf.buffer,buf.byteOffset+28+n+v.byteOffset,v.byteLength/4);
  }
  const xyz=field(A.POSITION,'VEC3'),uv=field(A.TEXCOORD_0,'VEC2'),rest=field(A.TEXCOORD_1,'VEC2'),ids=field(A.TEXCOORD_2,'VEC2'),stamp=field(A.TEXCOORD_3,'VEC2');
  const unique=new Uint8Array(reference.length/12);
  for(let i=0;i<reference.length/12;i++){
   const k=i*2,p=i*3,id=ids[k+1]-1,r=id*12;
   assert(Number.isInteger(id)&&id>=0&&id<unique.length&&!unique[id]);unique[id]=1;
   assert(uv[k]===reference[r+10]&&uv[k+1]===reference[r+11]);
   assert(rest[k]===xyz[p]&&rest[k+1]===xyz[p+1]&&ids[k]===xyz[p+2]);
   assert(stamp[k]===series+team&&stamp[k+1]===level+2+(modern?8*(doc.extras.round-1):0));
  }
  assert(!positions.has(sha(xyz)));positions.add(sha(xyz));
  if(!old&&level===0){
   assert(checks.steerFront>.06&&Math.abs(checks.travelFront-.027)<.00001);
   assert(checks.rocker>.003&&checks.flap>.08&&checks.actuator>.07);
   assert(checks.sidepod>.64&&checks.floor>.56&&checks.nose>.48&&checks.reset<.000001);poses++;
  }
  const imported=await Parts10.parse([new File([buf],name)],team);
  assert.equal(imported.binding,series);
  assert.equal(imported.indices.length,file.triangles*3);
  assert.equal(imported.live,imported.vertices);
  assert.equal(imported.maxDelta,0);
  // The importer creates a fresh vertex the first time it sees a source
  // index within each primitive. Compare every live attribute against the
  // original source even if a different topology also had the same count.
  let dst=0;
  for(const node of doc.nodes)for(const p of doc.meshes[node.mesh].primitives){
   const a=doc.accessors[p.indices],v=doc.bufferViews[a.bufferView],U=a.componentType===5125?Uint32Array:Uint16Array;
   const ix=new U(buf.buffer,buf.byteOffset+28+n+v.byteOffset,a.count),seen=new Set();
   for(const i of ix){
    if(seen.has(i))continue;seen.add(i);
    const source=ids[i*2+1]-1;
    for(let j=0;j<12;j++)assert(imported.data[dst*12+j]===reference[source*12+j],name+' rig mismatch');
    dst++;
   }
  }
  assert.equal(dst,imported.vertices);
  if(!checkedEdit&&team===2&&level===0){
   doc.buffers[0].uri='model.bin';
   const rear=doc.nodes.filter(n=>['Rear aero','Rear support','DRS','DRS actuator'].includes(n.name));
   assert.equal(rear.length,4);
   for(const n of rear)n.translation=[0,.107,0];
   const binary=new File([buf.subarray(28+n)],'model.bin');
   const parse=()=>Parts10.parse([new File([JSON.stringify(doc)],'model.gltf'),binary],team);
   const changed=await parse();assert(Math.abs(changed.maxDelta-.107)<.000001);
   assert.equal(sha(changed.data),sha(imported.data));
   delete doc.meshes[0].primitives[0].attributes.TEXCOORD_2;
   await assert.rejects(parse(),/TEXCOORD/);
   checkedEdit=true;
  }
  bytes+=buf.length;verts+=dst;tris+=file.triangles;
  console.log('PASS',name,imported.live,'live vertices');
 }
 for(const teamSet of levels.values())assert.equal(teamSet.size,10);
 console.log(JSON.stringify({files:manifest.length,bytes,levels:Array.from(levels.keys()),usedVertices:verts,triangles:tris,poseChecks:poses,editedAndCorruptRB19Checked:checkedEdit}));
}
(async()=>{for(const dir of process.argv.slice(2))await verify(path.resolve(dir))})().catch(e=>{console.error(e);process.exitCode=1});
