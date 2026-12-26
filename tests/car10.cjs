'use strict';
// node tests/car10.cjs [directory containing tools/export10.cjs output] [--import]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
for(const name of ['venues','grid','engineering','model','lighting'])require('../'+name);
const names=Engineering.teams.map(t=>t[0]),nByLevel=new Map();
assert.equal(new Set(names).size,10);
assert.equal(new Set(Model.lofts.map(x=>JSON.stringify(x))).size,10);
assert(Lighting.vert.includes(Model.cageShader));
const cfg=Engineering.setup({}),profiles=[];
for(const [id,name]of names.entries()){
 const designs=new Set();
 for(const t of Grid.circuits){
  const p=Engineering.profile(id,t,cfg);
  assert.equal(p.name,name);assert(p.wb>=3.45&&p.wb<=3.6);
  assert(p.tf+.355/2<=1&&p.tr+.45/2<=1);
  assert(p.vents>0&&p.vents<=11);
  assert(p.sections.length===8&&p.sections.every(Number.isFinite));
  const base=Float32Array.from(p.sections),installed=base.slice();
  Engineering.fitted(installed,0,[2,3,1,2]);
  for(const j of [4,5,6,7])assert.notEqual(installed[j],base[j]);
  assert.deepEqual(Float32Array.from(p.sections),base);
  designs.add(p.update);
 }
 assert(designs.size>=2);profiles.push([name,...designs]);
}
console.log(JSON.stringify(profiles));
const design=(id,round)=>Engineering.profile(id,Grid.circuits[round],cfg);
assert(design(3,5).iw>design(3,4).iw);
assert(design(0,8).ih<design(0,7).ih);
assert(design(2,10).ih<design(2,9).ih);
assert(design(5,7).a[5]>design(5,6).a[5]);
// Check all four corners in the rest pose. A wheel can leave the car but
// neither the rotating brake nor the track-rod fork may leave with it.
// Read vertices, not dimensions reported by the generator.
function inspectCorners(v,lod){
 const hubs=Array.from({length:4},()=>({rotor:[],upright:[],tyre:[],arm:[],disc:[]}));
 for(let i=0;i<v.length;i+=12){
  const x=v[i],y=v[i+1],z=v[i+2],tag=v[i+9],part=tag>>5;
  if(![1,2,6,8,15].includes(part))continue;
  const rear=z<0,side=Math.sign(x),h=hubs[(rear?2:0)+(x>0?1:0)];
  const a=Math.abs(x)-(rear?.517:.612),dz=z-(rear?-1.82:1.74);
  assert(side!==0);
  const r=Math.hypot(y-.36,dz),p=[a,y,dz,r];
  if(part===8){
   h.rotor.push(p);
   if(tag%32===25)h.disc.push(p);
  }else if(part===15)h.upright.push(p);
  else if(part===6)h.arm.push(p);
  else{
   assert.equal(part,rear?2:1);
   if(tag%32===5)h.tyre.push(p);
  }
 }
 for(const [j,h] of hubs.entries()){
  const rear=j>=2,discRadius=rear?.14:.162,spindle=rear?.45:.355;
  const nearJoint=([a,y,z])=>Math.hypot(a-.012,y-.336,z+.122)<.024;
  assert(h.arm.some(nearJoint)&&h.upright.some(nearJoint),'track rod or upright missing at corner '+j);
  assert(h.disc.length&&h.disc.every(p=>p[3]<discRadius+1e-6));
  assert(h.disc.some(p=>Math.abs(p[3]-discRadius)<1e-6));
  assert(h.tyre.some(p=>Math.abs(p[3]-.362)<1e-6));
  const end=h.rotor.reduce((m,p)=>Math.max(m,p[0]),-Infinity);
  assert(Math.abs(end-spindle)<1e-6,'spindle must end in the wheel socket');
  if(lod<=0){
   // The two annular friction faces are separated by an 8 mm air channel.
   assert(h.disc.some(p=>Math.abs(p[0]-.002)<1e-6));
   assert(h.disc.some(p=>Math.abs(p[0]-.010)<1e-6));
   // Exclude the fixed aero brow above the tyre.
   const overhang=h.upright.filter(([a,y,z])=>z<-.13&&a>.026&&y<.56);
   assert(overhang.length&&overhang.every(p=>p[3]<.198),'caliper outside barrel');
  }
 }
}
let previous=Infinity;
for(const lod of [-1,0,1,2,3,4,5]){
 const raw=new Float32Array(Model.formula(2,1,lod>=2,0,false,lod).data);
 assert.equal(raw.length%36,0);assert(raw.every(Number.isFinite));
 const {data:v,indices:ix}=IndexedCar(raw.slice()),verts=v.length/12,tris=ix.length/3;
 if(lod<=1)inspectCorners(v,lod);
 assert.equal(ix.BYTES_PER_ELEMENT,verts<65535?2:4);
 assert(tris<previous&&tris>500);previous=tris;nByLevel.set(lod,verts);
 const parts=new Set(),seen=new Set();
 let areaMin=Infinity,bodyMax=0;
 for(let i=0;i<v.length;i+=12){
  assert(Math.abs(Math.hypot(v[i+3],v[i+4],v[i+5])-1)<1e-5);
  assert(Number.isInteger(v[i+9]));
  const part=v[i+9]>>5;
  assert(part>=0&&part<=40);parts.add(part);
  if(part!==1&&part!==2)bodyMax=Math.max(bodyMax,Math.abs(v[i]));
 }
 assert(bodyMax<=1);
 for(const id of [1,2,3,5,6,9,11,13,18,22,23,27,29,30,32,33])assert(parts.has(id),'missing part '+id);
 if(lod<=1)for(const id of [4,8,10,12,14,15,16,17,19,21,24,25,26,34,35,36,37,38,40])assert(parts.has(id));
 if(lod<=0)for(const id of [28,31,39])assert(parts.has(id));
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i]*12,b=ix[i+1]*12,c=ix[i+2]*12;
  assert(a<v.length&&b<v.length&&c<v.length);
  assert.equal(v[a+9],v[b+9]);assert.equal(v[b+9],v[c+9]);
  const key=[a,b,c].sort((x,y)=>x-y).join('/');
  assert(!seen.has(key),'repeated indexed face '+key);seen.add(key);
  const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2];
  const X=v[c]-v[a],Y=v[c+1]-v[a+1],Z=v[c+2]-v[a+2];
  const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
  const doubleArea=Math.hypot(nx,ny,nz);
  assert(doubleArea>1e-12);areaMin=Math.min(areaMin,doubleArea/2);
  const dot=nx*(v[a+3]+v[b+3]+v[c+3])+ny*(v[a+4]+v[b+4]+v[c+4])+nz*(v[a+5]+v[b+5]+v[c+5]);
  assert(dot>0,'normal versus face winding '+key);
  const uvArea=(v[b+10]-v[a+10])*(v[c+11]-v[a+11])-(v[c+10]-v[a+10])*(v[b+11]-v[a+11]);
  assert(Math.abs(uvArea)>1e-13,'collapsed UV triangle '+key);
 }
 console.log(JSON.stringify({lod,verts,tris,parts:parts.size,indexBits:ix.BYTES_PER_ELEMENT*8,minArea:areaMin,gpuBytes:v.byteLength+ix.byteLength}));
}
console.log('PASS 220 team/round profiles, 7 mesh levels. Base geometry before shader deformation.');
if(!process.argv[2]){
 console.log('No export directory provided. Skipped GLB verification.');process.exit(0);
}
const root=path.resolve(process.argv[2]),records=JSON.parse(fs.readFileSync(path.join(root,'models.json'),'utf8'));
const shapes=new Map(),hash=x=>crypto.createHash('sha256').update(x).digest('hex');
assert(records.length&&records.length%10===0);
for(const item of records){
 assert.equal(path.basename(item.name),item.name);
 const bytes=fs.readFileSync(path.join(root,item.name));
 assert.equal(hash(bytes),item.sha256);assert.equal(bytes.readUInt32LE(0),0x46546c67);
 assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
 const len=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+len).toString('utf8'));
 const off=len+28,{team,level,name}=doc.extras;
 assert.equal(name,names[team]);assert.equal(doc.buffers[0].byteLength,bytes.length-off);
 const count=doc.accessors[0].count;
 assert.equal(count,nByLevel.get(level));assert.equal(count,item.vertices);
 assert.equal(doc.nodes.length,item.parts);
 const attrs=doc.accessors.map(a=>{
  const view=doc.bufferViews[a.bufferView],n=a.count*({VEC2:2,VEC3:3,VEC4:4,SCALAR:1}[a.type]);
  const Type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType];
  assert.equal(view.byteOffset%4,0);assert.equal(n*Type.BYTES_PER_ELEMENT,view.byteLength);
  assert(off+view.byteOffset+view.byteLength<=bytes.length);
  return new Type(bytes.buffer,bytes.byteOffset+off+view.byteOffset,n);
 });
 const xyz=attrs[0],normal=attrs[1];
 assert(xyz.every(Number.isFinite));
 for(let i=0;i<xyz.length;i+=3)assert(Math.abs(Math.hypot(normal[i],normal[i+1],normal[i+2])-1)<.0001);
 if(!shapes.has(level))shapes.set(level,new Set());shapes.get(level).add(hash(xyz));
 let actual=0;
 for(const node of doc.nodes)for(const p of doc.meshes[node.mesh].primitives){
  assert(doc.materials[p.material]);const ids=attrs[p.indices];
  assert.equal(ids.length%3,0);
  for(const idx of ids)assert(idx<count);
  actual+=ids.length/3;
 }
 assert.equal(actual,item.triangles);
}
for(const set of shapes.values())assert.equal(set.size,10);
assert.equal(shapes.size*10,records.length);
console.log('PASS',records.length,'exported GLB files, 10 distinct position buffers per exported level.');
// Optional round trip through the same glTF reader used by the inspection bay.
// Run separately from the fast topology check since the importer rebuilds
// the live rig for every loaded file, including all MASTER vertices.
if(process.argv.includes('--import'))(async()=>{
 require('../assets');
 for(const item of records){
  const team=names.findIndex(x=>item.name.startsWith(x+'-'));
  const file=new File([fs.readFileSync(path.join(root,item.name))],item.name);
  const m=await Parts10.parse([file],team);
  assert.equal(m.team,team);assert.equal(m.live,m.vertices);
  assert.equal(m.indices.length/3,item.triangles);
  assert.equal(m.maxDelta,0,'unmodified GLB should have zero edit offset');
  assert(m.data.every(Number.isFinite)&&m.edits.every(Number.isFinite));
  console.log('PASS live import',item.name,m.live,'bound vertices');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
