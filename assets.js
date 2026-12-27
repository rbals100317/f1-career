// Local glTF 2.0 intake. No URL loading, script execution or career save writes.
"use strict";
globalThis.Parts10=(()=>{
 const parts=['Frame','Front tyres','Rear tyres','DRS','Wheel and gloves','Helmet and harness','Wishbones','Reserved','Rotors','Sidepods','Fin','Monocoque','Suspension links','Front aero','DRS actuator','Uprights','Paddles','Radiators','Tunnels','Front posts','Nose trim','Floor edge','Power unit cover','Rear support','Upper arms','Forearms','Airbox','Rear aero','V6','Nose','Liner','Transaxle','Hybrid','Crash box','Plank','Gloves','Switchgear','Rotaries','Fingers','Pedals','Rockers'];
 const cache=new Map(),decoder=new TextDecoder(),cap=72*1024**2;
 const check=(v,m='손상되었거나 지원하지 않는 glTF야.')=>{if(!v)throw Error(m)};
 const nat=n=>Number.isSafeInteger(n)&&n>=0;
 const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 function compose(a,b){return I.map((_,i)=>{const x=i&3,y=i&12;return a[x]*b[y]+a[x+4]*b[y+1]+a[x+8]*b[y+2]+a[x+12]*b[y+3]})}
 function local(n){
  if(n.matrix){check(n.matrix.length===16&&n.matrix.every(Number.isFinite));return n.matrix}
  const [x,y,z,w]=n.rotation||[0,0,0,1],s=n.scale||[1,1,1];
  return [1-2*y*y-2*z*z,2*x*y+2*z*w,2*x*z-2*y*w,0,2*x*y-2*z*w,1-2*x*x-2*z*z,2*y*z+2*x*w,0,2*x*z+2*y*w,2*y*z-2*x*w,1-2*x*x-2*y*y,0,...(n.translation||[0,0,0]),1].map((k,i)=>i<12?k*s[i>>2]:k);
 }
 function norm(m){
  const n=[];
  for(let j=0;j<3;j++){
   const a=(j+1)%3*4,b=(j+2)%3*4;
   n.push(m[a+1]*m[b+2]-m[a+2]*m[b+1],m[a+2]*m[b]-m[a]*m[b+2],m[a]*m[b+1]-m[a+1]*m[b])
  }
  const d=m[0]*n[0]+m[1]*n[1]+m[2]*n[2];check(Math.abs(d)>1e-10,'크기가 0인 메시가 있어.');return n.map(v=>v/d);
 }
 async function parse(files,team){
  const list=Array.from(files),main=list.filter(f=>/\.(glb|gltf)$/i.test(f.name));
  check(main.length===1&&list.length<=32&&list.reduce((a,f)=>a+f.size,0)<=cap,'모델 하나와 필요한 BIN 파일을 함께 선택해 줘. 최대 72 MiB까지 가능해.');
  const file=main[0],bytes=await file.arrayBuffer(),word=new DataView(bytes);
  let doc,bin;
  if(word.getUint32(0,true)===0x46546c67){
   check(word.getUint32(4,true)===2&&word.getUint32(8,true)===bytes.byteLength);
   for(let i=12;i<bytes.byteLength;){
    const n=word.getUint32(i,true),type=word.getUint32(i+4,true);i+=8;check(i+n<=bytes.byteLength);
    if(type===0x4e4f534a)doc=JSON.parse(decoder.decode(new Uint8Array(bytes,i,n)));
    if(type===0x004e4942)bin=bytes.slice(i,i+n);
    i+=n;
   }
  }else doc=JSON.parse(decoder.decode(bytes));
  check(doc?.asset?.version==='2.0'&&doc.nodes?.length<=2048&&doc.buffers?.length<=32);
  check(!doc.extensionsRequired?.length&&!doc.skins?.length,'압축과 스킨을 해제한 삼각형 glTF 2.0으로 내보내 줘.');
  const buffers=[];let used=0;
  for(const b of doc.buffers){
   let raw=bin;
   if(b.uri){
    if(/^data:application\/(octet-stream|gltf-buffer);base64,/i.test(b.uri))raw=Uint8Array.from(atob(b.uri.split(',')[1]),c=>c.charCodeAt(0)).buffer;
    else{
     const name=decodeURIComponent(b.uri),f=list.find(f=>f.name===name&&/\.bin$/i.test(name));
     check(f,'참조된 로컬 BIN 파일도 함께 선택해 줘. 외부 주소는 읽지 않아.');
     raw=await f.arrayBuffer();
    }
   }
   check(raw&&nat(b.byteLength)&&b.byteLength<=raw.byteLength&&(used+=raw.byteLength)<=cap);
   buffers.push(new DataView(raw,0,b.byteLength));
  }
  const readers=new Map();
  function read(id,width){
   const a=doc.accessors[id],v=doc.bufferViews[a.bufferView],d=buffers[v.buffer],n=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4})[a.type];
   const kind=({5121:[1,'getUint8',255],5123:[2,'getUint16',65535],5125:[4,'getUint32',4294967295],5126:[4,'getFloat32',1]})[a.componentType];
   check(!a.sparse&&d&&kind&&n&&(width?width===n:n>=3)&&nat(a.count)&&a.count>0&&a.count<=3600000);
   if(readers.has(id))return readers.get(id);
   const [sz,method,max]=kind,start=v.byteOffset??0,offset=a.byteOffset??0,stride=v.byteStride??n*sz;
   check(nat(start)&&nat(offset)&&nat(stride)&&nat(v.byteLength)&&stride>=n*sz&&start+v.byteLength<=d.byteLength&&offset+(a.count-1)*stride+n*sz<=v.byteLength);
   const r=(i,j=0)=>d[method](start+offset+i*stride+j*sz,true)/(a.normalized?max:1);
   r.n=a.count;readers.set(id,r);return r;
  }
  const queue=[],seen=new Set();
  let size=0;
  function visit(id,parent,depth){
   const node=doc.nodes[id];check(node&&!seen.has(id)&&depth<72);seen.add(id);
   const m=compose(parent,local(node));check(m.every(Number.isFinite));
   if(node.mesh!==undefined){
    const mesh=doc.meshes[node.mesh],nm=norm(m);
    for(const p of mesh.primitives){
     check((p.mode??4)===4&&!p.targets,'삼각형 메시만 지원해.');
     const attrs=p.attributes,pos=read(attrs.POSITION,3),index=p.indices!=null?read(p.indices,1):null;
     const count=(index||pos).n;check(count%3===0&&(size+=count)<=3600000&&queue.length<4096,'모델을 120만 삼각형 이내로 줄여 줘.');
     const attr=(k,n)=>{if(attrs[k]==null)return;const r=read(attrs[k],n);check(r.n===pos.n);return r};
     const label=(node.name||mesh.name||'').replace(/\.\d+$/,'');
     const part=Math.max(0,parts.indexOf(label)),material=doc.materials?.[p.material],pbr=material?.pbrMetallicRoughness;
     const mat=+(material?.name?.match(/^Surface (\d+)/)?.[1]||((pbr?.metallicFactor||0)>.66?15:4));
     queue.push({m,nm,part,mat,base:pbr?.baseColorFactor||[1,1,1],pos,index,count,nor:attr('NORMAL',3),color:attr('COLOR_0'),uv:attr('TEXCOORD_0',2),rest:attr('TEXCOORD_1',2),ids:attr('TEXCOORD_2',2),stamp:attr('TEXCOORD_3',2)});
    }
   }
   for(const child of node.children||[])visit(child,m,depth+1)
  }
  const roots=doc.scenes?.[doc.scene??0]?.nodes;check(roots?.length);
  for(const id of roots)visit(id,I,0);
  const idsOut=new Uint32Array(size),low=[Infinity,Infinity,Infinity],high=low.map(v=>-v);
  let max=Math.min(size,1000000),data=new Float32Array(max*12),edits=new Float32Array(max*4);
  let vertices=0,cursor=0,live=0,raw,level=0,maxDelta=0,binding=0,encoded=0;
  for(const q of queue){
   const {m,nm,part,mat,base,pos,index,count,nor,color,uv,rest,ids,stamp}=q,map=new Map();
   for(let j=0;j<count;j++){
    const i=index?index(j):j;check(nat(i)&&i<pos.n);
    if(map.has(i)){idsOut[cursor++]=map.get(i);continue}
    check(vertices<max,'정점 수가 100만 개를 넘었어.');
    const dst=vertices*12,k=vertices*4;
    map.set(i,vertices);idsOut[cursor++]=vertices++;
    const x=pos(i),y=pos(i,1),z=pos(i,2);
    const at=[0,1,2].map(j=>m[j]*x+m[j+4]*y+m[j+8]*z+m[12+j]);
    for(let j=0;j<3;j++){
     check(Number.isFinite(at[j])&&Math.abs(at[j])<=6,'미터 단위와 차량 원점을 확인해 줘.');
     low[j]=Math.min(low[j],at[j]);high[j]=Math.max(high[j],at[j]);
    }
    // Changes in generated topology move vertex IDs, even when the visible
    // shell is similar. Never decode a v10 ID against the v11 vertex buffer.
    const code=stamp?stamp(i):0;
    const series=code>=12010&&code<=12019?12010:code>=11010&&code<=11019?11010:code>=10010&&code<=10019?10010:0;
    const match=series&&rest&&ids;
    if(series||/^AS1[012]\./.test(doc.extras?.binding||'')){
     check(match,'차량의 바인딩 정보가 손상됐어. TEXCOORD_1~3을 유지한 파일을 선택해 줘.');
     check(!binding||binding===series,'다른 버전의 바인딩을 한 파일에 섞을 수 없어.');
    }
    if(match){
     check(code===series+team,'다른 팀의 모델이야. 해당 팀을 먼저 선택해 줘.');
     if(!raw){
      encoded=stamp(i,1);const calendar=series===12010?Math.floor(encoded/8):0;
      level=encoded-calendar*8-2;check(Number.isInteger(level)&&level>=-1&&level<=5&&calendar>=0&&calendar<22);
      if(series===12010&&doc.extras?.round!=null)check(doc.extras.round===calendar+1,'차량 사양과 정점 바인딩이 일치하지 않아.');
      binding=series;
      raw=IndexedCar(new Float32Array(Model.formula(2,1,level>0,0,false,level,series===10010,series===12010?{team,round:calendar}:null).data)).data;
     }
     const id=ids(i,1)-1;
     check(nat(id)&&id*12<raw.length&&stamp(i,1)===encoded,'바인딩 UV가 변경됐어. 원본의 TEXCOORD_1~3을 유지해 줘.');
     data.set(raw.subarray(id*12,id*12+12),dst);
     edits.set([rest(i)-at[0],at[1]-rest(i,1),at[2]-ids(i),1],k);
     maxDelta=Math.max(maxDelta,Math.hypot(edits[k],edits[k+1],edits[k+2]));check(maxDelta<2,'바인딩 오차가 너무 커. 원점과 축을 확인해 줘.');
     const flag=data[dst+7]>8,plate=data[dst+7]< -24;
     if(base.some((v,j)=>j<3&&v!==1)){
      for(let j=0;j<3;j++)data[dst+6+j]=Math.sqrt(Math.max(0,(color?color(i,j):1)*base[j]));
      if(flag)data[dst+7]+=16;else if(plate)data[dst+7]-=32;
     }
     live++;
    }else{
     const a=nor?nor(i):0,b=nor?nor(i,1):1,c=nor?nor(i,2):0;
     const n=[0,1,2].map(j=>nm[j]*a+nm[j+3]*b+nm[j+6]*c),len=Math.hypot(...n)||1;
     edits.set([-at[0],at[1]-.006,at[2],2],k);
     data.set([edits[k],edits[k+1],edits[k+2],-n[0]/len,n[1]/len,n[2]/len],dst);
     for(let j=0;j<3;j++)data[dst+6+j]=Math.sqrt(Math.max(0,(color?color(i,j):1)*base[j]));
     data[dst+9]=part*32+(mat>=0&&mat<32?mat:4);
    }
    if(uv){data[dst+10]=uv(i);data[dst+11]=uv(i,1)}
   }
  }
  const span=high.map((x,j)=>x-low[j]);
  check(vertices&&data.every(Number.isFinite)&&edits.every(Number.isFinite)&&span[0]<3.4&&span[1]<2.15&&span[2]<7&&span[0]>1&&span[2]>2.5,'차량 크기와 좌표를 확인해 줘. +Z가 전방이고 단위는 m야.');
  const model={revision:1,binding,calendar:binding===12010?Math.floor(encoded/8):0,team,name:file.name,lod:level,vertices,live,span,maxDelta,data:data.slice(0,vertices*12),edits:edits.slice(0,vertices*4),indices:vertices<=65535?new Uint16Array(idsOut):idsOut,version:Date.now(),textures:doc.images?.length||0};
  return model;
 }
 // A set is stored in one transaction. A failed import leaves its predecessor intact.
 function choices(m){return m?[m,...(m.variants||[])]:[]}
 function resolve(m,lod){
  if(!m||!m.variants||lod==null)return m;
  let best=m;
  for(const item of m.variants){
   const diff=Math.abs(item.lod-lod),prev=Math.abs(best.lod-lod);
   if(diff<prev||diff===prev&&item.lod>best.lod)best=item;
  }
  return best;
 }
 function bundle(models){
  const a=[...models].sort((x,y)=>x.lod-y.lod),top=a[0];
  check(top&&a.length<=6,'LOD 0~5를 선택해 줘.');
  const levels=new Set();
  for(const m of a){
   check(m.team===top.team&&m.binding===top.binding&&m.calendar===top.calendar,'같은 팀과 버전, 같은 경기 사양만 묶을 수 있어.');
   check(m.binding&&m.live===m.vertices&&m.lod>=0&&m.lod<=5,'가동 부품이 연결된 LOD 0~5만 묶을 수 있어. MASTER는 따로 열어 줘.');
   check(!levels.has(m.lod),'같은 LOD가 두 번 선택됐어.');
   levels.add(m.lod);
  }
  return {...top,variants:a.slice(1)};
 }
 async function parseSelection(files,team,progress){
  const list=Array.from(files);
  if(list.filter(f=>/\.(glb|gltf)$/i.test(f.name)).length<2)return parse(list,team);
  check(list.length<=6&&list.every(f=>/\.glb$/i.test(f.name)),'여러 단계는 GLB 파일로 선택해 줘.');
  check(list.reduce((n,f)=>n+f.size,0)<=128*1024**2,'모델 묶음은 최대 128 MiB까지 가능해.');
  const layers=[];let bytes=0;
  for(const file of list){
   progress?.(layers.length+1,list.length);
   if(typeof requestAnimationFrame==='function')await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)));
   const model=await parse([file],team);
   bytes+=model.data.byteLength+model.edits.byteLength+model.indices.byteLength;
   check(bytes<=144*1024**2,'디코딩한 모델이 너무 커. 일부 단계만 선택해 줘.');
   layers.push(model);
   bundle(layers);
  }
  return bundle(layers);
 }
 function valid(m){
  return m?.revision===1&&nat(m.team)&&m.team<10&&Number.isInteger(m.lod)&&m.lod>=-1&&m.lod<=5&&
   m.data instanceof Float32Array&&m.edits instanceof Float32Array&&m.edits.length===m.vertices*4&&
   m.data.length===m.vertices*12&&(m.indices instanceof Uint16Array||m.indices instanceof Uint32Array);
 }
 let opening;
 function db(){
  return opening??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('apex-shift-mesh-10',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('cars');req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
  });
 }
 async function io(k,value){
  const store=await db();return new Promise((resolve,reject)=>{
   const t=store.transaction('cars',k===null?'readonly':'readwrite'),s=t.objectStore('cars'),r=k===null?s.getAll():value?s.put(value,k):s.delete(k);
   t.oncomplete=()=>resolve(r.result);t.onabort=()=>reject(t.error)
  });
 }
 const ready=typeof indexedDB==='undefined'?Promise.resolve():io(null).then(all=>{
  for(const m of all){
   if(!valid(m))continue;
   try{
    if(m.variants){check(Array.isArray(m.variants)&&m.variants.every(valid));bundle(choices(m))}
    cache.set(m.team,m);
   }catch(e){continue}
  }
 }).catch(()=>{});
 async function apply(team,m){
  await ready;check(nat(team)&&team<10&&(!m||m.team===team&&valid(m)));
  if(m?.variants){check(Array.isArray(m.variants)&&m.variants.every(valid));bundle(choices(m))}
  let saved=true;
  try{await io(team,m)}catch(e){saved=false}
  if(m)cache.set(team,m);else cache.delete(team);
  return saved;
 }
 return {parse,parseSelection,apply,choices,resolve,bundle,get:(k,lod)=>resolve(cache.get(k),lod),ready};
})();
