'use strict';
// Deterministic geometry tests. No test creates a browser context, reads a
// player profile or reports the time to generate the track as FPS.
const assert=require('node:assert/strict');
for(const f of ['venues','grid','road','model','world'])require('../'+f);
function evaluate(t,q,compatibility=false){
 const before=JSON.stringify(t.path),w=World.makeTrack(t,q,compatibility),bio=w.trees.biome11;
 assert.equal(JSON.stringify(t.path),before,'rendering changed physics geometry');
 const ids=new Uint8Array(w.trees.sites.length);
 for(const cell of bio.stands)for(const id of cell.ids){
  assert.equal(ids[id]++,0);
  const a=w.trees.sites[id];
  assert(a.every(Number.isFinite)&&Math.abs(a[0]-cell.x)<27.0001&&Math.abs(a[2]-cell.z)<27.0001);
 }
 assert(ids.every(x=>x===1));
 let minimum=Infinity;
 for(const [group,count] of [[bio.clumps,bio.blades],[bio.shale,bio.stones]]){
  let samples=0;
  for(const cell of group){
   const d=cell.raw;
   assert(d instanceof Float32Array&&d.length%8===0&&d.every(Number.isFinite));
   for(let j=0;j<d.length;j+=8){
    const x=d[j],z=d[j+2];
    let margin=Infinity;
    for(let k=cell.id*8;k<=cell.id*8+8;k++){
     const p=t.path[k%t.path.length];
     margin=Math.min(margin,Math.sqrt((p.x-x)**2+(p.z-z)**2)-p.half);
    }
    assert(margin>.7,t.code+' clump setback '+margin);
    assert((x-cell.x)**2+(z-cell.z)**2<32**2,'cluster bound');
    assert(d[j+3]>.25&&d[j+3]<2&&d[j+5]>=0&&d[j+5]<=1&&d[j+7]>=0&&d[j+7]<=1);
    minimum=Math.min(minimum,margin);samples++;
   }
  }
  assert.equal(count,samples);
 }
 assert(q!==0||bio.blades+bio.stones===0);
 const result={q,code:t.code,trees:ids.length,grass:bio.blades,stoneGroups:bio.stones,minimumClumpSetbackM:Number.isFinite(minimum)?+minimum.toFixed(3):null};
 if(t.code==='BEL'){
  const spacing=[52,41,32,26,22,20][q],nx=Math.ceil(1400/spacing),nz=Math.ceil(1760/spacing);
  assert.equal(bio.banks,nx*nz*8);
  const terrain=w.mesh.data,start=terrain.length-36*bio.banks;
  // Project the two road edges and centre onto the actual rendered triangles.
  let minY=Infinity;
  for(const p of t.path)for(const sign of [-1,0,1]){
   const pt=t.sample(p.d,(p.half+1.7)*sign);
   const x=pt.x/spacing+nx,z=pt.z/spacing+nz,X=Math.floor(x),Z=Math.floor(z);
   const f=x-X,g=z-Z,j=start+(X*(nz*2)+Z)*72;
   const y=terrain[j+1]*(1-Math.max(f,g))+terrain[j+25]*Math.min(f,g)+terrain[j+(f>g?61:13)]*Math.abs(f-g);
   assert(y<pt.y-.75,'Spa terrain height '+[q,p.d,sign,y,pt.y]);
   minY=Math.min(minY,pt.y-y);
  }
  result.terrainUnderRoadM=+minY.toFixed(3);result.terrainTriangles=bio.banks;result.distantTrees=bio.spires;
 }
 if(t.code==='ITA'&&q>0)assert(bio.cast>100);
 if(t.code==='UAE'&&q>0){
  result.parkway=w.detail.sections.filter(s=>s.name==='yas-parkway-11').length;
  result.paddock=w.detail.sections.filter(s=>s.name==='yas-paddock-11').length;
  assert(result.paddock>=14&&result.parkway>130);
 }
 if(t.code==='SGP')assert(w.detail.sections.some(s=>s.name==='bay-skyline'));
 for(const m of Object.values(w)){
  assert(m.data.length%36===0&&m.data.every(Number.isFinite));
 }
 return result;
}
const results=[],variants=[];
for(let q=1;q<=5;q++){
 const out=[];
 for(let i=0;i<4;i++){
  const a=World.botany11(i,q).data;
  assert(a.every(Number.isFinite)&&a.length>0&&a.length%36===0);
  assert.deepEqual(a,World.botany11(i,q).data);
  out.push(a.length/36);
 }
 variants.push(out);
}
for(const {i,code} of Grid.circuits){
 const t=Grid.course(i);
 results.push(evaluate(t,2));
 if(code==='BEL'){
  const levels=[0,1,2,3,4,5].map(q=>evaluate(t,q));
  assert.deepEqual(levels[2],results.at(-1));
  for(let j=1;j<6;j++){
   const a=levels[j-1],b=levels[j];
   assert(a.distantTrees<b.distantTrees&&a.terrainTriangles<b.terrainTriangles&&a.grass<b.grass);
  }
  results.push(...levels.filter(r=>r.q!==2));
 }
}
const legacy=evaluate(Grid.course(21),0,true);
assert.equal(legacy.grass+legacy.stoneGroups,0);
console.log(JSON.stringify({variants,results,legacy},null,2));
