// APEX SHIFT 14  •  Immutable geometry. The racing simulation never receives a mesh reference.
"use strict";
globalThis.Fleet14=(()=>{
 const teams=['MCL60','SF23','RB19','W14','FW45','AMR23','VF23','AT04','A523','C43'];
 const late=[8,6,10,5,7,7,17,14,14,14],early=new Set([1,3,6]);
 const stage=(team,r)=>r<0?0:Number((r>=late[team])===early.has(team));
 const livery=[],raw=new Map(),jobs=new Map(),miss=new Set(),source=/*FLEET14*/null;
 // Defaults remain resident. Every renderer keeps an independent table of the
 // sheets it has actually uploaded, so hidden or re-opened views catch up
 // on their next draw without callbacks into a destroyed GL/GPU context.
 const baseInk=[];
 function replaceInk(t,map){
  const old=livery[t],next=map||baseInk[t];
  if(old===next)return;
  livery[t]=next;
  if(old&&old!==baseInk[t])old.close();
 }
 function trackInk(upload){
  const seen=livery.slice();
  return t=>{
   const map=livery[t];
   if(map===seen[t])return;
   upload(map,t);seen[t]=map;
  }
 }
 let done=0,fault=null;
 const progress=()=>{const bar=document.getElementById('v14load');if(bar)bar.value=done};
 function asset(p){
  if(source){
   const encoded=source[p];if(!encoded)throw Error('Missing embedded part '+p);
   const v=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),x=>x.charCodeAt(0));
   return Promise.resolve(new Blob([v],{type:p.endsWith('.webp')?'image/webp':'application/octet-stream'}));
  }
  return fetch(p).then(r=>{if(!r.ok)throw Error(p+' '+r.status);return r.blob()})
 }
 const slug=(t,s,l)=>teams[t]+'.s'+s+'.L'+l;
 const token=(t,s,l)=>t*64+s*8+l;
 // Compressed row residuals + octahedral normals. Includes all game bindings.
 function decode(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u32=o=>view.getUint32(o,true);
  const contact=u32(0)===0x43315341;
  if(!contact&&u32(0)!==0x34315341)throw Error('AS14 signature');
  const count=u32(4),vertices=u32(8),faces=u32(12);
  if(vertices>2000000||faces>3000000||count>70000)throw Error('AS14 extent');
  const data=new Float32Array(vertices*12),indices=vertices<65535?new Uint16Array(faces*3):new Uint32Array(faces*3);
  let cursor=16+count*5,start=0,at=0,point=0;
  for(let b=0;b<count;b++){
   const off=16+5*b,tag=view.getUint16(off,true),fr=tag>>11,kind=tag&31;
   let r=bytes[off+2]/255,g=bytes[off+3]/255,h=bytes[off+4]/255;
   if(fr===14)r=-4;
   const n=u32(cursor),k=u32(cursor+4),stride=bytes[cursor+8];cursor+=9;
   let x=0,y=0,z=0,a=0,d=0,u=0,v=0;
   const high=cursor+n*7;
   if(start+n>vertices||at+k>indices.length||high+7*n+stride*k>bytes.length)throw Error('AS14 index');
   for(let i=0;i<n;i++){
    const q=cursor+i,w=high+i;
    x=(x+bytes[q]+(bytes[w]<<8))<<16>>16;
    y=(y+bytes[q+n]+(bytes[w+n]<<8))<<16>>16;
    z=(z+bytes[q+2*n]+(bytes[w+2*n]<<8))&65535;
    a=(a+bytes[q+3*n]+(bytes[w+3*n]<<8))<<16>>16;
    d=(d+bytes[q+4*n]+(bytes[w+4*n]<<8))<<16>>16;
    u=(u+bytes[q+5*n]+(bytes[w+5*n]<<8))<<16>>16;
    v=(v+bytes[q+6*n]+(bytes[w+6*n]<<8))<<16>>16;
    let nx=a/511,ny=d/511,nz=1-Math.abs(nx)-Math.abs(ny);
    if(nz<0){const tx=nx;nx=(1-Math.abs(ny))*(nx<0?-1:1);ny=(1-Math.abs(tx))*(ny<0?-1:1)}
    const il=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
    // The driver's right is +X in the historical renderer, -X in the glTF frame.
    data[point++]=-x/16384;data[point++]=y/16384;data[point++]=(z-32768)/8192;
    data[point++]=-nx*il;data[point++]=ny*il;data[point++]=nz*il;
    data[point++]=r;data[point++]=g;data[point++]=h;data[point++]=tag;data[point++]=u/32767;data[point++]=v/32767;
   }
   cursor+=14*n;
   let j=0;
   for(let i=0;i<k;i++){
    const p=cursor+i;let delta=bytes[p]|(bytes[p+k]<<8);
    j+=stride===2?(delta<<16>>16):delta|(bytes[p+2*k]<<16)|(bytes[p+3*k]<<24);
    if(j<0||j>=n)throw Error('AS14 face');
    indices[at++]=start+j;
   }
   cursor+=k*stride;
   if(contact){
    for(let i=0;i<n;i++)data[(start+i)*12+9]+=bytes[cursor+i]/160;
    cursor+=n;
   }
   start+=n;
  }
  if(at!==indices.length||point!==data.length||cursor!==bytes.byteLength)throw Error('AS14 length');
  for(let i=0;i<indices.length;i+=3){const b=indices[i+1];indices[i+1]=indices[i+2];indices[i+2]=b;}
  return {data,indices,revision:14,components:count,reflected14:true};
 }
 async function uncompress(blob){
  const b=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return new Uint8Array(b);
 }
 async function initTeam(t){
  const batch=await asset('fleet/'+teams[t]+'.core');
  const toc=new DataView(await batch.slice(0,32).arrayBuffer());let cursor=32;
  const tasks=[];
  for(let s=0;s<2;s++)for(let l=2;l<=5;l++){
   const length=toc.getUint32(((s*4)+(l-2))*4,true);
   tasks.push(uncompress(batch.slice(cursor,cursor+length)).then(x=>raw.set(token(t,s,l),x)));
   cursor+=length;
  }
  if(cursor!==batch.size)throw Error('AS14 core length');await Promise.all(tasks);done++;progress();
 }
 async function detailed(t,s,l){
  const key=token(t,s,l);if(raw.has(key))return;
  if(jobs.has(key))return jobs.get(key);
  const work=(async()=>{
   try{
    const b=await asset('fleet/'+slug(t,s,l)+'.a14');
    raw.set(key,await uncompress(b));miss.delete(key);
    // High detail decoded packets have their own LRU, separate from GPU meshes.
    const h=[...raw.keys()].filter(x=>(x&7)===0);
    if(h.length>4)raw.delete(h[0]);
   }catch(e){miss.add(key);console.warn('A14 high detail unavailable',teams[t],s,l,String(e))}
   finally{jobs.delete(key)}
  })();jobs.set(key,work);return work;
 }
 function ensure(t,s,l){const key=token(t,s,l);if(!raw.has(key)&&!jobs.has(key)&&!miss.has(key))detailed(t,s,l)}
 // Near rivals get a head start while the lower-detail packet remains drawable.
 function anticipate(t,r){
  if(jobs.size<3)ensure(t,stage(t,r),1);
 }
 function resolve(t,r,l){
  const s=stage(t,r);
  if(l<=0){ensure(t,s,0);if(raw.has(token(t,s,0)))return 0;l=1}
  if(l===1){ensure(t,s,1);if(!raw.has(token(t,s,1)))l=2}
  return Math.min(5,l);
 }
 function geometry(l,t,r){
  const s=stage(t,r);l=resolve(t,r,l);
  const key=token(t,s,l),a=raw.get(key);
  if(!a)throw Error('A14 model not prepared '+slug(t,s,l));
  if(l===0){raw.delete(key);raw.set(key,a)}
  const m=decode(a);m.stage=s;m.lod=l;m.team=t;return m;
 }
 async function load(){
  const el=document.getElementById('app');
  if(el)el.innerHTML='<div style="height:100vh;display:grid;place-content:center;background:#0b0d10;color:#f5f7fc;gap:18px;font:italic 800 36px system-ui"><div>APEX <span style="color:#ff3b3b">SHIFT</span></div><progress style="width:100%;height:4px;accent-color:#ff363b" max="20" value="0" id="v14load"></progress><div style="font:500 13px system-ui;color:#bac1cc">2023　/　차량 불러오는 중　·　14.0</div></div>';
  try{
   await Promise.all([...teams.map((_,t)=>initTeam(t)),...teams.map(async (name,t)=>{
    const blob=await asset('paint/'+name+'.webp');
    baseInk[t]=await createImageBitmap(blob,{premultiplyAlpha:'none'});
    livery[t]??=baseInk[t];done++;progress();
   })]);
   return true
  }catch(e){
   fault=String(e);console.error('APEX SHIFT 14',fault);
   if(el){
    el.innerHTML='<div style="height:100vh;display:grid;place-content:center;gap:22px;color:white"><strong>차량 파일을 불러오지 못했어.</strong><div>네트워크를 확인하거나 단일 HTML 파일을 열어 줘.</div><button>다시 시도</button></div>';
    el.querySelector('button').onclick=()=>location.reload()
   }
   throw e
  }
 }
 const loading=typeof document==='undefined'?Promise.resolve():load();
 let restored;
 return {teams,get ready(){
  const models=globalThis.Parts10?.ready;
  return models?(restored??=Promise.all([loading,models]).then(([ok])=>ok)):loading
 },replaceInk,trackInk,anticipate,stage,token,resolve,geometry,decode,livery,get missing(){return [...miss]},get status(){return {done,fault,packets:raw.size,loading:jobs.size}},preload:(t,r,l)=>detailed(t,stage(t,r),l)};
})();

