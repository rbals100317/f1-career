'use strict';
// Offline, lossless cache/fetch reorder for the GLBs emitted by export10.cjs.
// Without an output path everything happens in memory, including the reload.
// node tools/reorder11.cjs ../models11 [../fresh-directory]
// JS/Wasm encoder and license: https://github.com/zeux/meshoptimizer/tree/v1.3/js
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto'),sha=a=>crypto.createHash('sha256').update(a).digest('hex');
for(const f of ['venues','grid','engineering','model','assets'])require('../'+f);
// Count cache loads in a simple FIFO surrogate with a cold start per primitive.
// This is a locality metric, not a GPU timing model.
function misses(ix,count,cap=16){
 const last=new Int32Array(count);let clock=cap+1;
 for(let i=0;i<ix.length;i++){
  const v=ix[i];
  if(clock-last[v]>cap)last[v]=clock++;
 }
 return clock-cap-1;
}
// Match all triples including their winding and multiplicity, without packing
// them into a 53-bit JS number. Every source triangle must be consumed once.
function sameFaces(before,after,count){
 assert.equal(before.length,after.length);
 const head=new Uint32Array(count),next=new Uint32Array(before.length/3);
 for(let i=0;i<before.length;i+=3){
  next[i/3]=head[before[i]];head[before[i]]=i/3+1;
 }
 for(let i=0;i<after.length;i+=3){
  const a=after[i],b=after[i+1],c=after[i+2];
  let prev=0,node=head[a];
  while(node){
   const j=3*(node-1);
   if(before[j+1]===b&&before[j+2]===c)break;
   prev=node;node=next[node-1];
  }
  assert(node,'Triangle missing or winding changed');
  if(prev)next[prev-1]=next[node-1];else head[a]=next[node-1];
 }
 assert(!head.some(Boolean));
}
function reorder(src,encoder){
 const out=Buffer.from(src);
 assert.equal(src.readUInt32LE(0),0x46546c67);assert.equal(src.readUInt32LE(4),2);
 assert.equal(src.readUInt32LE(8),src.byteLength);
 const n=src.readUInt32LE(12),doc=JSON.parse(src.subarray(20,20+n));
 assert(['AS10.1','AS11.1'].includes(doc.extras?.binding));
 assert(!doc.extensionsRequired?.length&&doc.buffers.length===1);
 const offset=28+n,attrs=doc.meshes[0].primitives[0].attributes;
 for(const a of ['POSITION','NORMAL','COLOR_0','TEXCOORD_0','TEXCOORD_1','TEXCOORD_2','TEXCOORD_3'])assert(Number.isInteger(attrs[a]));
 const N=doc.accessors[attrs.POSITION].count;assert(N>0&&N<1000000);
 const global=new Uint32Array(N),local=new Uint32Array(N),source=new Uint32Array(N);
 let used=0,before=0,after=0,changed=0,primitives=0;
 function view(id){
  const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
  assert(!a.byteOffset&&!a.sparse&&!v.byteStride&&v.buffer===0);
  assert(v.byteOffset>=0&&offset+v.byteOffset+v.byteLength<=src.length);
  const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
  const T={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  assert.equal(width*a.count*T.BYTES_PER_ELEMENT,v.byteLength);
  const at=buf=>new T(buf.buffer,buf.byteOffset+offset+v.byteOffset,width*a.count);
  return [at(src),at(out),width];
 }
 for(const mesh of doc.meshes)for(const p of mesh.primitives){
  assert.deepEqual(p.attributes,attrs);
  const [ix,result,width]=view(p.indices);
  assert(width===1&&ix.length%3===0);
  // Dense local indices avoid allocating a full car per fastener.
  let m=0;
  const compact=new Uint32Array(ix.length);
  for(let j=0;j<ix.length;j++){
   const i=ix[j];assert(i<N);
   if(!local[i]){source[m]=i;local[i]=++m}
   compact[j]=local[i]-1;
  }
  const trial=compact.slice(),[remap,unique]=encoder.reorderMesh(trial,true,false);
  assert.equal(unique,m);
  const inverse=new Uint32Array(m);
  for(let i=0;i<m;i++)inverse[remap[i]]=i;
  for(let i=0;i<trial.length;i++)trial[i]=inverse[trial[i]];
  sameFaces(compact,trial,m);
  const a=misses(compact,m),b=misses(trial,m);
  before+=a;after+=Math.min(a,b);primitives++;
  const selected=b<a?trial:compact;
  if(b<a)changed++;
  for(let j=0;j<ix.length;j++){
   const i=source[selected[j]];
   if(!global[i])global[i]=++used;
   result[j]=global[i]-1;
   assert(result[j]===global[i]-1);
  }
  for(let j=0;j<m;j++)local[source[j]]=0;
 }
 // Retain invisible team-specific records and preserve all accessor counts.
 const visible=used;
 for(let j=0;j<N;j++)if(!global[j])global[j]=++used;
 assert.equal(used,N);
 for(const id of Object.values(attrs)){
  const [a,b,width]=view(id);assert.equal(a.length,N*width);
  for(let i=0;i<N;i++){
   const k=(global[i]-1)*width;
   for(let j=0;j<width;j++)b[k+j]=a[i*width+j];
  }
  // Bitwise round trip, including signed zero in all UV binding channels.
  const A=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),B=new Uint8Array(b.buffer,b.byteOffset,b.byteLength),s=A.length/N;
  for(let i=0;i<N;i++)for(let j=0;j<s;j++)assert(A[i*s+j]===B[(global[i]-1)*s+j]);
 }
 return {out,team:doc.extras.team,old:doc.extras.binding==='AS10.1',level:doc.extras.level,visible,changed,primitives,before,after};
}
async function main(){
 const root=path.resolve(process.argv[2]||'../models11');
 const dest=process.argv[3]?path.resolve(process.argv[3]):null;
 const records=JSON.parse(fs.readFileSync(path.join(root,'models.json'),'utf8'));
 if(dest)fs.mkdirSync(dest,{recursive:false});
 const {MeshoptEncoder}=await import('./meshoptimizer/meshopt_encoder.mjs');
 await MeshoptEncoder.ready;
 const report={files:0,vertices:0,primitives:0,reordered:0,before:0,after:0},updated=[];
 for(const f of records){
  assert.equal(path.basename(f.name),f.name);
  const src=fs.readFileSync(path.join(root,f.name));assert.equal(sha(src),f.sha256);
  const r=reorder(src,MeshoptEncoder);
  const car=await Parts10.parse([new File([r.out],f.name)],r.team);
  assert(car.live===car.vertices&&car.maxDelta===0);
  assert(car.lod===r.level&&car.binding===(r.old?10010:11010));
  assert.equal(car.indices.length,f.triangles*3);
  assert.equal(r.visible,car.vertices);
  assert.equal(sha(src),f.sha256);
  if(dest){
   fs.writeFileSync(path.join(dest,f.name),r.out,{flag:'wx'});
   updated.push({...f,sha256:sha(r.out)});
  }
  report.files++;report.vertices+=car.live;report.primitives+=r.primitives;
  report.reordered+=r.changed;report.before+=r.before;report.after+=r.after;
  console.log('PASS',f.name,car.live,'live vertices',r.before,'->',r.after,'FIFO16');
 }
 if(dest)fs.writeFileSync(path.join(dest,'models.json'),JSON.stringify(updated,null,2),{flag:'wx'});
 report.missReductionPercent=+(100*(1-report.after/report.before)).toFixed(3);
 console.log(JSON.stringify(report));
}
module.exports={reorder,misses,sameFaces};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
