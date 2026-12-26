'use strict';
// node tests/silhouettes12.cjs ../models12 ../silhouettes12 ../../v11/models11
// node tests/silhouettes12.cjs ../models12 ../panels12 ../../v11/models11 --panels
// Renders the baked, unpainted GLB triangles under matched orthographic cameras.
// Standalone offline comparator and all pairwise geometric overlaps. No CSS/JS CDN.
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict');
const panels=process.argv.includes('--panels');
const [current,dest,previous]=process.argv.slice(2).filter(x=>x!=='--panels');
const parts=new Set([11,29,22,26,10,9]); // monocoque, nose, engine cover, airbox, fin, sidepods
if(!dest||!current)throw Error('Use <models12> <new output> [models11]');
fs.mkdirSync(path.resolve(dest));
const W=1728,H=1080,ppm=259;
const names=['MCL60','SF-23','RB19','W14','FW45','AMR23','VF-23','AT04','A523','C43'];
const views=[[0,0],[180,0],[90,0],[-90,0],[90,90],[90,-90],[30,19],[60,19],[90,19],[120,19],[150,19],[-30,19],[-60,19],[-90,19],[-120,19],[-150,19]];
const ids=previous?['11','12']:['12'];
const cameras=views.map(([az,el])=>{
 const a=az*Math.PI/180,e=el*Math.PI/180;
 return [Math.cos(a),-Math.sin(a),Math.sin(a)*Math.sin(e),-Math.cos(e),Math.cos(a)*Math.sin(e)];
});
function load(root,name,team){
 const raw=fs.readFileSync(path.join(root,name+'-L0.glb')),n=raw.readUInt32LE(12),doc=JSON.parse(raw.subarray(20,20+n));
 assert(doc.extras.team===team&&doc.extras.level===0&&doc.extras.round===1);
 assert(doc.nodes.every(o=>!o.matrix&&!o.translation&&!o.scale&&!o.rotation));
 const arr=i=>{
  const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType];
  assert(!v.byteStride&&!a.sparse);
  return new T(raw.buffer,raw.byteOffset+28+n+v.byteOffset+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1));
 };
 const selected=doc.nodes.filter(node=>!panels||parts.has(node.extras.apexPart));
 if(panels)assert.equal(selected.length,parts.size);
 const p=selected.flatMap(o=>doc.meshes[o.mesh].primitives),id=p[0].attributes.POSITION;
 assert(p.every(s=>s.attributes.POSITION===id&&(s.mode??4)===4));
 const pos=arr(id);
 let indices=new Uint32Array(p.reduce((a,b)=>a+doc.accessors[b.indices].count,0)),index=0;
 for(const mesh of p){const ix=arr(mesh.indices);indices.set(ix,index);index+=ix.length}
 return {pos,indices};
}
function raster({pos,indices},[ax,az,bx,by,bz]){
 const x=new Float64Array(pos.length/3),y=new Float64Array(pos.length/3),mask=new Uint8Array(W*H);
 for(let i=0;i<x.length;i++){
  const X=pos[i*3],Y=pos[i*3+1]-.59,Z=pos[i*3+2]-.125;
  x[i]=W*.5+ppm*(ax*X+az*Z);
  y[i]=H*.5+ppm*(bx*X+by*Y+bz*Z);
  if(x[i]<1||y[i]<1||x[i]>=W-1||y[i]>=H-1)throw Error('Geometry left frame');
 }
 // Top and left inclusive. All triangles are double sided. Depth ordering and
 // paint do not affect the union of the projected opaque surface silhouettes.
 for(let i=0;i<indices.length;i+=3){
  let a=indices[i],b=indices[i+1],c=indices[i+2],t;
  if(y[a]>y[b]){t=a;a=b;b=t}
  if(y[b]>y[c]){t=b;b=c;c=t}
  if(y[a]>y[b]){t=a;a=b;b=t}
  const low=Math.ceil(y[a]-.5),high=Math.ceil(y[c]-.5);
  if(high<=low)continue;
  const ac=(x[c]-x[a])/(y[c]-y[a]);
  const ab=(x[b]-x[a])/(y[b]-y[a]),bc=(x[c]-x[b])/(y[c]-y[b]);
  for(let j=low;j<high;j++){
   const u=j+.5,X=x[a]+(u-y[a])*ac,Y=u<y[b]?x[a]+(u-y[a])*ab:x[b]+(u-y[b])*bc;
   const l=Math.ceil(Math.min(X,Y)-.5)+W*j,r=Math.ceil(Math.max(X,Y)-.5)+W*j;
   if(r-l>9)mask.fill(1,l,r);else for(let k=l;k<r;k++)mask[k]=1;
  }
 }
 let area=0;
 const buf=Buffer.alloc(W*H/8);
 for(let i=0;i<mask.length;i++)if(mask[i]){area++;buf[i>>3]|=128>>(i&7)}
 assert(area>(panels?20000:50000));
 return {area,buf};
}
const be=n=>{const x=Buffer.alloc(4);x.writeUInt32BE(n);return x};
function chunk(kind,data){
 const b=Buffer.concat([Buffer.from(kind),data]);
 return Buffer.concat([be(data.length),b,be(z.crc32(b))]);
}
function png(mask){
 const s=W/8,b=Buffer.alloc((s+1)*H);
 for(let j=0;j<H;j++)mask.copy(b,j*(s+1)+1,j*s,(j+1)*s);
 const head=Buffer.concat([be(W),be(H),Buffer.from([1,0,0,0,0])]);
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',z.deflateSync(b)),chunk('IEND',Buffer.alloc(0))]).toString('base64');
}
const pop=Array.from({length:256},(_,i)=>i.toString(2).split('1').length-1);
function score(a,b){
 let diff=0;
 for(let k=0;k<a.buf.length;k++)diff+=pop[a.buf[k]^b.buf[k]];
 const union=(a.area+b.area+diff)/2;
 return {pixelsA:a.area,pixelsB:b.area,xor:diff,union,difference:diff/union,iou:1-diff/union};
}
const data={},images={},versus=[],rollup=[];
for(const v of ids){
 for(let i=0;i<10;i++){
  const key=v+' '+names[i],car=load(v==='12'?current:previous,names[i],i),masks=data[key]=cameras.map(c=>raster(car,c));
  images[key]=masks.map(m=>png(m.buf)); console.log(key,masks.length);
 }
}
for(const key of Object.keys(data)){
 const targets=Object.keys(data).filter(t=>t.slice(0,2)===key.slice(0,2)&&t>key||t.slice(0,2)==='12'&&key.slice(0,2)==='11'&&t.slice(3)===key.slice(3));
 for(const cmp of targets){
  const rows=data[key].map((a,j)=>score(a,data[cmp][j]));
  versus.push({a:key,b:cmp,rows});
  const mean=rows.reduce((a,r)=>a+r.difference,0)/rows.length;
  rollup.push({a:key,b:cmp,mean,least:Math.min(...rows.map(r=>r.difference)),most:Math.max(...rows.map(r=>r.difference))});
 }
}
rollup.sort((a,b)=>a.mean-b.mean);
for(const v of ids){
 const rows=rollup.filter(x=>x.a.startsWith(v)&&x.b.startsWith(v));
 console.log(v,'nearest',rows[0], 'furthest',rows.at(-1));assert.equal(rows.length,45);
}
const summary={width:W,height:H,pixelsPerMetre:ppm,parts:panels?[...parts]:'all',views,rollup,versus};
fs.writeFileSync(path.join(dest,'overlap.json'),JSON.stringify(summary,null,1),{flag:'wx'});
const html=`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>APEX SHIFT · 차체 외곽 비교</title>
<style>
:root{color-scheme:dark;font:16px/1.6 system-ui;background:#0e1620;color:#d7e0eb}
body{max-width:1100px;margin:34px auto;padding:0 18px}
h1{font-size:clamp(23px,4vw,38px);margin:0 0 .2em;letter-spacing:-1px}
nav,.grid{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
select,button{font:inherit;background:#192838;padding:.4em .55em;color:inherit;border:1px solid #486077;border-radius:6px}button{cursor:pointer}
nav{margin:1.2em 0}.a{color:#2be1ea}.b{color:#ff8a49}
canvas{display:block;width:100%;margin:16px 0;background:#101c28}
strong{font-size:1.24em}.small{color:#9fb0c5;font-size:.9em}a{color:#66dedf}
</style>
<h1>${panels?'외장 패널 6종':'차체'} 실루엣 비교</h1>
<div class="small">APEX SHIFT · 2023 바레인 · L0 · 동일 축척 직교 투영 16방향</div>
<nav>
<label class="a">A <select id="left"></select></label>
<label class="b">B <select id="right"></select></label>
<select aria-label="시점" id="angle"></select>
<button id="next">다음 각도 →</button>
</nav>
<div class="grid"><strong id="quality"></strong><span id="avg"></span></div>
<canvas id="canvas" width="${W}" height="${H}"></canvas>
<p><b class="a">■ A에만 포함</b>　<b class="b">■ B에만 포함</b>　<b>■ 공통 영역</b></p>
<p>같은 좌표에 차를 놓고 ${panels?'모노코크, 노즈, 엔진 커버, 에어박스, 핀, 사이드포드만':'GLB 삼각형 전체를'} 그렸습니다. 색, 조명, 그림자, 재질의 투명도는 제외했습니다. 차이율은 한쪽에만 포함된 픽셀 수를 양쪽이 덮는 전체 영역의 픽셀 수로 나눈 값입니다. 각도 평균은 16개 비율의 단순 평균입니다.</p>
<p class="small">1728×1080 · 259 px/m · 약 3.86 mm/px. 모델 간 형상 차이만 측정합니다. 미세한 차이는 래스터화 오차의 영향을 받습니다. 이 자료만으로 실차 재현 정확도나 팀 식별률을 판단할 수 없습니다. <a href="overlap.json">전체 측정값</a></p>
<script>
const images=${JSON.stringify(images)},views=${JSON.stringify(views)},scores=${JSON.stringify(rollup)};
const q=id=>document.getElementById(id),a=q('left'),b=q('right'),c=q('angle');
for(const f of [a,b])for(const k of Object.keys(images).reverse())f.add(new Option(k,k));
a.value='12 RB19';b.value='12 W14';
views.forEach(([az,el],i)=>c.add(new Option((i+1)+' / 16　방위 '+az+'°　고도 '+el+'°',i)));
c.value='4';
const canvas=q('canvas'),g=canvas.getContext('2d',{willReadFrequently:true}),W=canvas.width,H=canvas.height;
let version=0;
async function mask(name,id){const img=new Image;img.src='data:image/png;base64,'+images[name][id];await img.decode();return img}
async function refresh(){
 const v=++version,l=a.value,r=b.value,j=+c.value;
 const [left,right]=await Promise.all([mask(l,j),mask(r,j)]);
 if(v!==version)return;
 const sample=im=>{g.drawImage(im,0,0);return g.getImageData(0,0,W,H)};
 const A=sample(left),B=sample(right),x=A.data,y=B.data;
 let union=0,diff=0;
 for(let i=0;i<x.length;i+=4){
  const u=x[i]>127,t=y[i]>127;
  if(u||t)union++;if(u!==t)diff++;
  const rgb=u?(t?0xd7e0eb:0x2be1ea):(t?0xff8a49:0x101c28);
  x[i]=rgb>>>16;x[i+1]=rgb>>>8&255;x[i+2]=rgb&255;
 }
 g.putImageData(A,0,0);
 const found=scores.find(s=>s.a===l&&s.b===r||s.a===r&&s.b===l);
 q('quality').textContent='현재 차이율 '+(100*diff/union).toFixed(2)+'%';
 q('avg').textContent=found?'16방향 평균 '+(100*found.mean).toFixed(2)+'%':'';
}
for(const f of [a,b,c])f.onchange=refresh;
q('next').onclick=()=>{c.value=(+c.value+1)%16;refresh()};
refresh();
</script></html>`;
fs.writeFileSync(path.join(dest,'compare.html'),html,{flag:'wx'});

