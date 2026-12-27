// Local glTF 2.0 intake. No URL loading, script execution or career save writes.
"use strict";
globalThis.Parts10=(function makeParts10(background=false){
 const parts=['Frame','Front tyres','Rear tyres','DRS','Wheel and gloves','Helmet and harness','Wishbones','Reserved','Rotors','Sidepods','Fin','Monocoque','Suspension links','Front aero','DRS actuator','Uprights','Paddles','Radiators','Tunnels','Front posts','Nose trim','Floor edge','Power unit cover','Rear support','Upper arms','Forearms','Airbox','Rear aero','V6','Nose','Liner','Transaxle','Hybrid','Crash box','Plank','Gloves','Switchgear','Rotaries','Fingers','Pedals','Rockers'];
 const cache=new Map(),decoder=new TextDecoder(),cap=256*1024**2;
 const check=(v,m='손상되었거나 지원하지 않는 glTF야.')=>{if(!v)throw Error(m)};
 const nat=n=>Number.isSafeInteger(n)&&n>=0;
 const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 function compose(a,b){return I.map((_,i)=>{const x=i&3,y=i&12;return a[x]*b[y]+a[x+4]*b[y+1]+a[x+8]*b[y+2]+a[x+12]*b[y+3]})}
 function local(n){
  if(n.matrix){check(vec(n.matrix,16)&&n.matrix[3]===0&&n.matrix[7]===0&&n.matrix[11]===0&&n.matrix[15]===1);return n.matrix}
  check((n.rotation==null||vec(n.rotation,4))&&(n.translation==null||vec(n.translation,3))&&(n.scale==null||vec(n.scale,3)));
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
 // AS14 is independent of the numbered TEXCOORD bindings used by AS10–13.
 // A part follows a node frame. The stable ID survives a rename or retopology.
 // Material boundaries and disconnected objects are separate components.
 const vec=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
 const magnitude=a=>Math.hypot(a[0],a[1],a[2]);
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const transform=(m,p,point)=>[0,1,2].map(j=>m[j]*p[0]+m[j+4]*p[1]+m[j+8]*p[2]+(point?m[j+12]:0));
 const unit=a=>{const l=magnitude(a);check(l>1e-8&&Number.isFinite(l),'부품 회전축을 확인해 줘.');return a.map(v=>v/l)};
 const pack14=(f,p,k)=>f*2048+p*32+k;
 const space14=[0,0,0];
 function check14(v,n,msg){check(nat(v)&&v<n,msg);return v}
 function mechanicalFrame(part,pos,joint){
  const s=/\.FL\b|\.RL\b/i.test(joint)?-1:/\.FR\b|\.RR\b/i.test(joint)?1:pos[0]<0?-1:1;
  const front=part===1||(part!==2&&(/\.F[LR]\b/i.test(joint)||(!/\.R[LR]\b/i.test(joint)&&pos[2]>0)));
  if([1,2,8,15].includes(part))return [[s*(front ? .8175 : .77),.36,front?1.74:-1.82],part===15?[0,1,0]:[s,0,0]];
  if(part===3)return [[0,.949,-2.539],[1,0,0]];
  if(part===14)return [[0,.811,-2.350],[1,0,0]];
  // Secondary steering controls use their own pins, not the wheel's hub.
  // Switches translate along their cap axis and therefore have no hinge.
  if(part===16)return [[s*.058,.657,.504],[0,1,0]];
  if(part===37)return [[Math.round(pos[0]/.056)*.056,.609,.409],[0,0,1]];
  if([4,35,38].includes(part))return [[0,.657,.49],[0,0,1]];
  return [null,[0,0,1]];
 }
 function infer14(joint,label){
  const legacy=parts.indexOf(label.replace(/\.\d+$/,''));
  if(legacy>=0)return legacy;
  const rig=label.match(/^(?:RIG\s+)?(\d{1,2})\s+(?:\/|\s)/);
  if(rig)return +rig[1];
  if(/^wheel\.F[LR]/i.test(joint))return 1;
  if(/^wheel\.R[LR]/i.test(joint))return 2;
  if(/^disc\./i.test(joint))return 8;
  if(/^upright\./i.test(joint))return 15;
  if(/^DRS_Rod\b/i.test(joint))return 14;
  if(/^DRS\b/i.test(joint))return 3;
  if(/^link\./i.test(joint))return /Rod\b/i.test(joint)?12:6;
  return null;
 }
 function srgb14(linear){
  const c=Math.max(0,Math.min(1,linear));
  return c<.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055;
 }
 function material14(doc,id,meta){
  const m=id==null?{}:doc.materials?.[id];check(m,'부품의 재질을 찾을 수 없어.');
  const p=m.pbrMetallicRoughness||{},e=m.extras||{},tex=p.baseColorTexture;
  const metal=p.metallicFactor??1,rough=p.roughnessFactor??1,coat=m.extensions?.KHR_materials_clearcoat?.clearcoatFactor??0;
  const pbr=[rough,metal,coat];check(pbr.every(v=>Number.isFinite(v)&&v>=0&&v<=1),'PBR 재질 값은 0~1이어야 해.');
  const finish=check14(meta.as14_finish??e.as14_finish??(metal>.66?5:30),64);
  const kind=check14(meta.as14_kind??e.as14_kind??(metal>.66?15:4),32);
  const base=p.baseColorFactor||[1,1,1,1];check(vec(base,4));
  const pigment=meta.as14_pigment??e.as14_pigment;
  if(pigment!=null)check(vec(pigment,3)&&pigment.every(v=>v>=0&&v<=255));
  // Issued painted panels have opaque pigment under a white-factor texture.
  // Explicitly edited factors take precedence over that archival swatch.
  const swatch=pigment&&(tex||!p.baseColorFactor)&&base.slice(0,3).every(v=>v===1);
  const color=swatch?pigment.map(c=>c/255):base.slice(0,3).map(srgb14);
  const uv=tex?.extensions?.KHR_texture_transform||{};
  const tc=check14(uv.texCoord??tex?.texCoord??0,32);
  const offset=uv.offset??[0,0],scale=uv.scale??[1,1],rot=uv.rotation??0;
  check(vec(offset,2)&&vec(scale,2)&&Number.isFinite(rot));
  const c=Math.cos(rot),s=Math.sin(rot);
  return {name:String(m.name||'').slice(0,192),id:id??null,finish,kind,color,pbr,texCoord:tc,
   linear:swatch?color.map(c=>c<.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)):base.slice(0,3),
   texture:tex?.index??null,image:doc.textures?.[tex?.index]?.source??null,
   uv:[c*scale[0],-s*scale[1],s*scale[0],c*scale[1],...offset]};
 }
 function triangleNormals14(v,start,count,tri,offset,n){
  // Area-weighted vertex normals when an edited primitive has no NORMAL.
  for(let i=offset;i<offset+n;i+=3){
   const a=tri[i]*12,b=tri[i+1]*12,c=tri[i+2]*12;
   const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2];
   const l=v[c]-v[a],h=v[c+1]-v[a+1],p=v[c+2]-v[a+2];
   const nx=y*p-z*h,ny=z*l-x*p,nz=x*h-y*l;
   for(let j=i;j<i+3;j++){const q=tri[j]*12;v[q+3]+=nx;v[q+4]+=ny;v[q+5]+=nz}
  }
  for(let q=start*12+3;q<(start+count)*12;q+=12){
   const a=Math.hypot(v[q],v[q+1],v[q+2]);
   if(a>1e-13){v[q]/=a;v[q+1]/=a;v[q+2]/=a}
   else{v[q]=0;v[q+1]=1;v[q+2]=0}
  }
 }
 function queue14(doc,read,team){
  check(nat(team)&&team<10);
  let vertices=0,size=0,lod=doc.extras?.level,stage=doc.extras?.stage;
  const queue=[],seen=new Set(),ids=new Set(),hierarchy=[];
  function idFor(value,fallback){
   const base=String(value||fallback).slice(0,157);
   let id=base;
   if(ids.has(id))id=base+'#'+fallback;
   while(ids.has(id))id+='+';
   ids.add(id);return id;
  }
  function meta(e){
   if(e?.as14_team!=null)check(e.as14_team===team,'다른 팀의 모델이야. 해당 팀을 먼저 선택해 줘.');
   if(e?.as14_lod!=null){lod??=e.as14_lod;check(lod===e.as14_lod)}
   if(e?.as14_stage!=null){stage??=e.as14_stage;check(stage===e.as14_stage)}
  }
  if(doc.extras?.team!=null)meta({as14_team:doc.extras.team});
  function visit(id,parent,depth){
   check(nat(id)&&id<doc.nodes.length&&!seen.has(id)&&depth<96,'중복되거나 잘못된 부품 계층이 있어.');seen.add(id);
   const node=doc.nodes[id],mesh=node.mesh==null?null:doc.meshes?.[node.mesh];
   check(node&&(node.mesh==null||mesh));
   const child=node.children||[];check(Array.isArray(child));
   const label=String(node.name||mesh?.name||'').slice(0,192);
   const e={...mesh?.extras,...node.extras};meta(e);
   const world=compose(parent?.world??I,local(node));check(world.every(Number.isFinite));
   const uid=idFor(e.as14_id,'node'+id);
   const ownJoint=String(e.as14_joint||'').slice(0,160);
   const named=infer14(ownJoint,label);
   const part=check14(e.as14_part??named??parent?.part??0,64);
   const joint=ownJoint||(part===parent?.part?parent.joint:'');
   const group=String(e.as14_group??parent?.group??'').slice(0,160);
   const origin=world.slice(12,15);
   const [ref,nominalAxis]=mechanicalFrame(part,origin,joint);
   // Local pivot offsets move with node transforms. A moved Blender origin
   // overrides an unchanged exported rest point. Anonymous children inherit
   // their parent's joint even if the child has its own object translation.
   let pivot=origin;
   if(e.as14_pivot!=null){check(vec(e.as14_pivot,3));pivot=transform(world,e.as14_pivot,true)}
   else if(e.as14_origin!=null){
    check(vec(e.as14_origin,3));
    if(ref&&distance(origin,ref)<1e-6&&distance(e.as14_origin,ref)>1e-6)pivot=e.as14_origin;
   }else if(part===parent?.part&&parent.bound)pivot=parent.pivot;
   else if(ref&&!node.translation&&!node.matrix)pivot=ref;
   let axis;
   if(e.as14_axis!=null){
    check(vec(e.as14_axis,3));axis=unit(transform(world,e.as14_axis,false));
   }else axis=parent?.part===part?parent.axis:nominalAxis;
   const bound=!!mesh||!!(node.translation||node.matrix||e.as14_pivot||e.as14_origin);
   const frame={uid,world,part,joint,pivot,axis,group,bound};
   hierarchy.push({id:uid,parent:parent?.uid??null,name:label,part,joint,pivot,axis,world});
   if(mesh){
    const nm=norm(world);
    const reverse=(world[0]*(world[5]*world[10]-world[6]*world[9])+world[1]*(world[6]*world[8]-world[4]*world[10])+world[2]*(world[4]*world[9]-world[5]*world[8]))<0;
    check(Array.isArray(mesh.primitives)&&mesh.primitives.length>0);
    for(const [i,p] of mesh.primitives.entries()){
     check((p.mode??4)===4&&!p.targets,'고정된 삼각형 메시로 내보내 줘.');
     const attrs=p.attributes,ex={...e,...p.extras};
     const role=check14(p.extras?.as14_part??part,64);
     const material=material14(doc,p.material,ex);
     const pos=read(attrs.POSITION,3);
     const index=p.indices==null?null:read(p.indices,1);
     const count=(index||pos).n;
     check(count%3===0&&(size+=count)<=9000000&&(vertices+=pos.n)<=2000000&&queue.length<70000,
      '게임용 모델은 정점 200만 개, 삼각형 300만 개 이내로 선택해 줘.');
     const attr=(k,n)=>{if(attrs[k]==null)return;const r=read(attrs[k],n);check(r.n===pos.n);return r};
     const pick='TEXCOORD_'+material.texCoord;
     const link=String(p.extras?.as14_joint??joint).slice(0,160);
     let at=pivot,ax=axis;
     if(p.extras?.as14_pivot!=null){check(vec(p.extras.as14_pivot,3));at=transform(world,p.extras.as14_pivot,true)}
     if(p.extras?.as14_axis!=null){check(vec(p.extras.as14_axis,3));ax=unit(transform(world,p.extras.as14_axis,false))}
     const [base,standard]=mechanicalFrame(role,at,link);
     if(role!==part&&!p.extras?.as14_pivot)at=base||pivot;
     if(role!==part&&!p.extras?.as14_axis)ax=standard;
     const delta=base?at.map((v,j)=>v-base[j]):space14;
     check(delta.every(Number.isFinite)&&magnitude(delta)<6,'모델 원점과 피벗을 확인해 줘.');
     const ca=doc.accessors?.[attrs.COLOR_0];
     const cavity=!!(ca&&ca.normalized&&ca.componentType===5121&&ca.type==='VEC4'&&
       doc.extras?.binding==='AS14.frame.1'&&doc.asset?.generator?.startsWith('APEX SHIFT')&&e.as14_id);
     const c={id:i||p.extras?.as14_id?idFor(p.extras?.as14_id,uid+'.p'+i):uid,cavity,
      node:uid,parent:parent?.uid??null,name:label,part:role,joint:link,pivot:at,axis:ax,
      group,material,zone:ex.as14_zone||'',internal:!!ex.as14_internal,
      vertexStart:vertices-pos.n,vertexCount:pos.n,indexStart:size-count,indexCount:count};
     queue.push({world,nm,c,reverse,pos,index,nor:attr('NORMAL',3),color:attr('COLOR_0'),uv:attr(pick,2),
      delta,custom:base&&distance(ax,standard)>1e-6?ax:space14});
    }
   }
   for(const next of child)visit(next,frame,depth+1);
  }
  const roots=doc.scenes?.[doc.scene??0]?.nodes;check(roots?.length);
  for(const id of roots)visit(id,null,0);
  stage??=0;lod??=0;
  check(Number.isInteger(lod)&&lod>=-1&&lod<=5&&(stage===0||stage===1)&&size>0);
  return {queue,hierarchy,vertices,size,lod,stage};
 }
 function allocate14(vertices,size){
  return {data:new Float32Array(vertices*12),edits:new Float32Array(vertices*4),axes:new Float32Array(vertices*3),
   pbr:new Float32Array(vertices*3),indices:vertices<65535?new Uint16Array(size):new Uint32Array(size)};
 }
 function load14(doc,file,read,team){
  const {queue,hierarchy,vertices,size,lod,stage}=queue14(doc,read,team);
  const buffers=allocate14(vertices,size),{data,edits,axes,pbr,indices}=buffers;
  const low=[Infinity,Infinity,Infinity],high=low.map(v=>-v);
  let maxDelta=0;
  for(const packet of queue){
   const {world:m,nm,c,reverse,pos,index,nor,color,uv,delta,custom}=packet;
   const {vertexStart:start,vertexCount:count,indexStart:offset,indexCount:n,material:mat}=c;
   const tag=pack14(mat.finish,c.part,mat.kind),tex=mat.uv;
   const mn=[Infinity,Infinity,Infinity],mx=mn.map(v=>-v);
   for(let j=0;j<n;j+=3){
    const a=index?index(j):j,b=index?index(j+1):j+1,d=index?index(j+2):j+2;
    check(nat(a)&&nat(b)&&nat(d)&&Math.max(a,b,d)<count,'삼각형이 다른 부품의 정점을 가리켜.');
    indices[offset+j]=start+a;indices[offset+j+1]=start+(reverse?d:b);indices[offset+j+2]=start+(reverse?b:d);
   }
   for(let i=0;i<count;i++){
    const j=start+i,h=j*12;
    const x=pos(i),y=pos(i,1),z=pos(i,2);
    for(let k=0;k<3;k++){
     const a=m[k]*x+m[4+k]*y+m[8+k]*z+m[12+k];
     check(Number.isFinite(a)&&Math.abs(a)<=6,'차량 단위와 원점을 확인해 줘.');
     mn[k]=Math.min(mn[k],a);mx[k]=Math.max(mx[k],a);
     data[h+k]=a;
    }
    if(nor){
     const a=nor(i),b=nor(i,1),d=nor(i,2);
     const X=nm[0]*a+nm[3]*b+nm[6]*d,Y=nm[1]*a+nm[4]*b+nm[7]*d,Z=nm[2]*a+nm[5]*b+nm[8]*d;
     const l=Math.hypot(X,Y,Z);check(Number.isFinite(l)&&l>1e-9,'길이가 0인 법선이 있어. 노멀을 다시 계산해 줘.');
     data[h+3]=X/l;data[h+4]=Y/l;data[h+5]=Z/l;
    }
    // On issued GLBs, COLOR_0 contains the quantised diffuse transmission
    // from the cavity bake. Preserve the corresponding game AO separately
    // from pigment. Hand-painted RGB and non-APEX files remain vertex colours.
    let ao=-1;
    if(c.cavity&&color){
     const f=color(i);
     if(f===color(i,1)&&f===color(i,2)&&color(i,3)===1){
      const q=Math.round((1-f)*63/.55);
      if(q>=0&&q<=63&&Math.round(255*(1-.55*q/63))===Math.round(255*f))ao=q;
     }
    }
    for(let k=0;k<3;k++){
     data[h+6+k]=color&&ao<0?srgb14(mat.linear[k]*color(i,k)):mat.color[k];
     // Edits and axes are per vertex. Rigid pivot correction in metres is
     // applied before and after pose evaluation, never as a rest displacement.
     edits[j*4+k]=delta[k];axes[j*3+k]=custom[k];pbr[j*3+k]=mat.pbr[k];
    }
    if(mat.finish===14)data[h+6]=-4; // shader-selected tyre compound
    edits[j*4+3]=14;data[h+9]=tag+Math.max(ao,0)/160;
    if(uv){
     const u=uv(i),v=uv(i,1);
     data[h+10]=tex[0]*u+tex[1]*v+tex[4];data[h+11]=tex[2]*u+tex[3]*v+tex[5];
    }
   }
   if(!nor)triangleNormals14(data,start,count,indices,offset,n);
   for(let k=0;k<3;k++){low[k]=Math.min(low[k],mn[k]);high[k]=Math.max(high[k],mx[k])}
   c.bounds=[mn,mx];maxDelta=Math.max(maxDelta,magnitude(delta));
  }
  const span=high.map((x,j)=>x-low[j]);
  check(data.every(Number.isFinite)&&edits.every(Number.isFinite)&&span[0]<3.4&&span[1]<2.15&&span[2]<7&&span[0]>1&&span[2]>2.5,
   '차량 크기와 좌표를 확인해 줘. +Z가 전방이고 단위는 m야.');
  // Native GLB +X is the driver's left. The game uses +X to the right.
  // Apply that reflection exactly once, after all object-space work. Triangle
  // winding and *axial* vectors (det(R)R) transform differently from points.
  // components and hierarchy stay in the original editable GLB coordinates.
  for(let i=0;i<vertices;i++){
   data[i*12]*=-1;data[i*12+3]*=-1;edits[i*4]*=-1;
   axes[i*3+1]*=-1;axes[i*3+2]*=-1;
  }
  for(let i=0;i<size;i+=3){
   const b=indices[i+1];indices[i+1]=indices[i+2];indices[i+2]=b;
  }
  return {revision:14,reflected14:true,binding:'AS14.frame.1',team,name:file.name,lod,stage,vertices,live:vertices,span,maxDelta,...buffers,
   version:Date.now(),textures:doc.images?.length||0,components:queue.map(p=>p.c),hierarchy,
   inkParts:queue.reduce((n,p)=>n+Number(!!p.uv&&[28,31,32].includes(p.c.material.finish)),0)};
 }
 // Component-local vertex clustering. Original point, UV, pigment, joint and
 // finish are selected together. Never average opposite faces of a thin wing,
 // across a panel boundary or across the wrap seam of a tyre.
 const pitch14=[0,.017,.033,.059,.105,.163];
 const cull14=[0,.010,.020,.043,.093,.165];
 function cluster14(src,lod){
  const step=pitch14[lod],old=src.data,vCount=src.vertices;
  const ids=new Uint32Array(vCount),repr=new Uint32Array(vCount),link=new Int32Array(vCount);
  const chosen=new Uint32Array(vCount),used=new Int32Array(vCount).fill(-1),score=new Float32Array(vCount);
  const tri=src.indices.length,newTri=new Uint32Array(tri),components=[],grid=new Map();
  let ns=0,nt=0;
  for(const c of src.components){
   const {vertexStart:a,vertexCount:n,indexStart:b,indexCount:k}=c;
   const span=distance(c.bounds[0],c.bounds[1]);
   if((span<cull14[lod]||c.internal&&lod>=3)&&src.components.length>1)continue;
   const pos0=ns,idx0=nt;
   grid.clear();
   let bins=0;
   const lock=n<=10&&lod<=2;
   for(let j=a;j<a+n;j++){
    if(lock){ids[j]=bins;repr[bins++]=j;continue}
    const i=j*12;
    // Positions are validated inside ±6 m. Each coordinate occupies 12 bits.
    const x=old[i]/step,y=old[i+1]/step,z=old[i+2]/step;
    const cx=Math.round(x),cy=Math.round(y),cz=Math.round(z);
    const key=cx+4096*(cy+4096*cz);
    const d2=(x-cx)**2+(y-cy)**2+(z-cz)**2;
    const head=grid.get(key)??-1;
    let r=head,attempts=0;
    for(;r!==-1;r=link[r]){
     if(++attempts>24){r=-1;break}
     const h=repr[r]*12;
     const d=old[h+3]*old[i+3]+old[h+4]*old[i+4]+old[h+5]*old[i+5];
     if(d>(lod<=2 ? .79 : .49)&&Math.abs(old[h+10]-old[i+10])<.46&&Math.abs(old[h+11]-old[i+11])<.46)break;
    }
    if(r===-1){
     r=bins++;repr[r]=j;link[r]=head;grid.set(key,r);score[r]=d2;
    }else if(d2<score[r]){repr[r]=j;score[r]=d2}
    ids[j]=r;
   }
   function put(j){
    if(used[j]<0){used[j]=ns;chosen[ns++]=j}
    newTri[nt++]=used[j];
   }
   for(let i=b;i<b+k;i+=3){
    const x=repr[ids[src.indices[i]]],y=repr[ids[src.indices[i+1]]],z=repr[ids[src.indices[i+2]]];
    if(x===y||x===z||y===z)continue;
    const l=x*12,m=y*12,h=z*12;
    const x0=old[m]-old[l],y0=old[m+1]-old[l+1],z0=old[m+2]-old[l+2];
    const x1=old[h]-old[l],y1=old[h+1]-old[l+1],z1=old[h+2]-old[l+2];
    const nx=y0*z1-z0*y1,ny=z0*x1-x0*z1,nz=x0*y1-y0*x1;
    if(nx*nx+ny*ny+nz*nz<1e-22)continue;
    // Prevent inverted backfaces after the collapse. Flat and mirrored
    // primitives have already had their winding fixed at intake.
    const face=nx*(old[l+3]+old[m+3]+old[h+3])+ny*(old[l+4]+old[m+4]+old[h+4])+nz*(old[l+5]+old[m+5]+old[h+5]);
    put(x);put(face<0?z:y);put(face<0?y:z);
   }
   if(nt>idx0)components.push({...c,vertexStart:pos0,vertexCount:ns-pos0,indexStart:idx0,indexCount:nt-idx0});
  }
  if(!ns||!nt)return {...src,lod};
  const out=allocate14(ns,nt);
  out.indices.set(newTri.subarray(0,nt));
  for(const [name,width] of [['data',12],['edits',4],['axes',3],['pbr',3]]){
   const dst=out[name],v=src[name];
   for(let j=0;j<ns;j++){
    const at=chosen[j]*width;
    for(let k=0;k<width;k++)dst[j*width+k]=v[at+k];
   }
  }
  return {...src,...out,lod,vertices:ns,live:ns,components};
 }
 async function parse14(doc,file,read,team){
  const master=load14(doc,file,read,team),levels=[];
  for(let l=0;l<=5;l++){
   if(l<=Math.max(master.lod,0))levels.push(l===master.lod?master:{...master,lod:l});
   else{
    // Let the file dialog close and the renderer finish the preceding frame.
    if(typeof window!=='undefined')await new Promise(resolve=>setTimeout(resolve,0));
    levels.push(cluster14(levels[l-1],l));
   }
  }
  return {...master,levels};
 }

 // Parsing/LOD creation can touch several million vertices. The worker uses
 // only this module's static source and receives local File handles. No strings
 // from the imported file are ever executed or passed to the script loader.
 async function offload(list,team){
  if(background||typeof Worker==='undefined'||!globalThis.URL?.createObjectURL)return;
  const main=list.find(f=>/\.(glb|gltf)$/i.test(f.name));
  if(!main||main.size<512*1024||typeof File==='undefined'||list.some(f=>!(f instanceof File)))return;
  // Avoid loading the historical Model.formula implementation in a worker.
  if(/^.+-(?:L[0-5]|MASTER)\.glb$/i.test(main.name))return;
  const workerBody='const loader=('+makeParts10.toString()+')(true);\n'+
   'self.onmessage=async({data:{files,team}})=>{try{'+
   'const model=await loader.parse(files,team), give=new Set();'+
   "for(const q of model?.levels||[])for(const k of ['data','indices','edits','axes','pbr'])give.add(q[k].buffer);"+
   'self.postMessage({model},Array.from(give))}catch(e){self.postMessage({failure:e.message||String(e)})}}';
  let url,job;
  try{
   url=URL.createObjectURL(new Blob([workerBody],{type:'text/javascript'}));
   job=new Worker(url,{name:'APEX 14 vehicle importer'});
   return await new Promise(resolve=>{
    job.onmessage=e=>resolve(e.data);
    job.onerror=e=>{e.preventDefault();resolve()};
    job.onmessageerror=()=>resolve();
    job.postMessage({files:list,team});
   });
  }catch{return}
  finally{job?.terminate();if(url)URL.revokeObjectURL(url)}
 }
 // IndexedDB can reject a single large structured clone despite ample disk
 // quota. Store the actual geometry in Blob payloads, once per distinct LOD.
 // Every component has one pivot delta, custom axis and material. Re-expand
 // these attributes on read to avoid storing repeated floats for every point.
 function store14(m){
  function pack(q){
   const {data,indices,edits,axes,pbr,levels,ink14,inkIssue,...head}=q;
   const rig=new Float32Array(q.components.length*9);
   for(let i=0;i<q.components.length;i++){
    const j=q.components[i].vertexStart,k=i*9;
    for(let d=0;d<3;d++){
     rig[k+d]=edits[4*j+d];rig[k+3+d]=axes[3*j+d];rig[k+6+d]=pbr[3*j+d];
    }
   }
   return {...head,rig,wide:indices instanceof Uint32Array,faces:indices.length,
    bytes:new Blob([data,indices],{type:'application/octet-stream'})};
  }
  const base=pack(m);
  return {revision:14,team:m.team,format:'AS14.blob.1',base,ink14:m.ink14,
   levels:m.levels.map(q=>q.data===m.data?null:pack(q))};
 }
 async function restore14(record){
  async function expand(q){
   const {bytes,wide,faces,rig,...head}=q;
   const n=q.vertices,C=wide?Uint32Array:Uint16Array;
   check(nat(n)&&n<=2000000&&nat(faces)&&faces<=9000000&&faces%3===0);
   check(bytes instanceof Blob&&bytes.size===48*n+faces*C.BYTES_PER_ELEMENT);
   check(rig.length===q.components.length*9);
   const packed=await bytes.arrayBuffer(),data=new Float32Array(packed,0,n*12),indices=new C(packed,n*48,faces);
   const edits=new Float32Array(n*4),axes=new Float32Array(n*3),pbr=new Float32Array(n*3);
   for(let i=0;i<q.components.length;i++){
    const c=q.components[i],k=i*9,end=c.vertexStart+c.vertexCount;
    check(nat(c.vertexStart)&&nat(c.vertexCount)&&end<=n);
    for(let j=c.vertexStart;j<end;j++){
     for(let d=0;d<3;d++){
      edits[4*j+d]=rig[k+d];axes[3*j+d]=rig[k+3+d];pbr[3*j+d]=rig[k+6+d];
     }
     edits[4*j+3]=14;
    }
   }
   return {...head,data,indices,edits,axes,pbr};
  }
  const main=await expand(record.base),levels=[];
  for(const [i,q]of record.levels.entries())levels.push(q?await expand(q):{...main,lod:i});
  return {...main,levels,ink14:record.ink14};
 }

 // A local, optional RGBA sheet in the team's existing AS14 UV layout.
 // The original compressed Blob shares the car's one IndexedDB transaction.
 // Only the 2048-wide (max game resolution) bitmap is kept live, never sent
 // through the geometry worker or copied into individual LODs.
 const decodedInk=new WeakMap();
 async function inspectInk(file,name){
  const invalid='정상적인 PNG 또는 WebP 정지 이미지를 선택해 줘.';
  check(file instanceof Blob&&file.size>=25&&file.size<=cap&&typeof name==='string',invalid);
  const r=new DataView(await file.slice(0,33).arrayBuffer());
  let width,height,mime;
  const at=i=>r.getUint32(i),u24=i=>r.getUint16(i,true)+65536*r.getUint8(i+2);
  if(/\.png$/i.test(name)){
   check(r.byteLength>=33&&at(0)===0x89504e47&&at(4)===0x0d0a1a0a&&at(8)===13&&at(12)===0x49484452,invalid);
   width=at(16);height=at(20);mime='image/png';
  }else{
   check(/\.webp$/i.test(name)&&at(0)===0x52494646&&at(8)===0x57454250&&r.getUint32(4,true)+8===file.size,invalid);
   mime='image/webp';
   const tag=at(12);
   if(tag===0x56503858){ // VP8X
    check(r.byteLength>=30&&r.getUint32(16,true)===10&&!(r.getUint8(20)&2),invalid);
    width=1+u24(24);height=1+u24(27);
   }else if(tag===0x5650384c){ // VP8L
    check(r.getUint8(20)===0x2f,invalid);
    width=1+(r.getUint32(21,true)&16383);height=1+((r.getUint32(21,true)>>>14)&16383);
   }else{ // VP8
    check(r.byteLength>=30&&tag===0x56503820&&u24(23)===0x2a019d,invalid);
    width=r.getUint16(26,true)&16383;height=r.getUint16(28,true)&16383;
   }
  }
  check(width>0&&width===height*2&&width<=8192,'도색 시트는 가로세로 2:1, 최대 8192×4096이어야 해.');
  return {name,blob:file.slice(0,file.size,mime),width,height};
 }
 async function decodeInk(sheet){
  const old=decodedInk.get(sheet);
  if(old?.width)return old;
  const w=Math.min(2048,sheet.width);
  let map;
  try{
   map=await createImageBitmap(sheet.blob,{premultiplyAlpha:'none',imageOrientation:'none',
    resizeWidth:w,resizeHeight:w/2,resizeQuality:'high'});
   check(map.width===w&&map.height===w/2);
  }catch{
   map?.close();throw Error('도색 시트를 읽을 수 없어. PNG 또는 WebP로 다시 내보내 줘.');
  }
  decodedInk.set(sheet,map);return map;
 }
 async function parse(files,team){
  const list=Array.from(files),maps=list.filter(f=>/\.(png|webp)$/i.test(f.name));
  check(list.every(f=>/\.(glb|gltf|bin|png|webp)$/i.test(f.name)),'GLB 또는 glTF와 BIN, 도색용 PNG나 WebP만 선택해 줘.');
  check(maps.length<=1,'도색 시트는 한 장만 선택해 줘.');
  check(list.length<=32&&list.reduce((a,f)=>a+f.size,0)<=cap,'모델과 도색 시트의 합계는 최대 256 MiB야.');
  if(!maps.length)return parseModel(list,team);
  const [file]=maps;
  const required='도색 시트는 AS14 GLB 한 대와 함께 선택해 줘.';
  check(list.some(f=>/\.glb$/i.test(f.name)),required);
  const sheet=await inspectInk(file,file.name);
  const m=await parseModel(list.filter(f=>f!==file),team);
  check(m.revision===14,required);
  check(m.inkParts,'도색 시트를 읽는 AS14 재질과 UV가 없어. 원본의 재질 28, 31 또는 32를 확인해 줘.');
  await decodeInk(sheet);
  m.ink14=sheet;return m;
 }
 async function parseModel(files,team){
  const list=Array.from(files),main=list.filter(f=>/\.(glb|gltf)$/i.test(f.name));
  check(main.length===1&&list.length<=32&&list.reduce((a,f)=>a+f.size,0)<=cap,'모델 하나와 필요한 BIN 파일을 함께 선택해 줘. 최대 256 MiB까지 가능해.');
  const job=await offload(list,team);
  if(job?.failure)throw Error(job.failure);
  if(job?.model)return job.model;
  const file=main[0],bytes=await file.arrayBuffer(),word=new DataView(bytes);
  let doc,bin;
  check(bytes.byteLength>=12);
  if(word.getUint32(0,true)===0x46546c67){
   check(word.getUint32(4,true)===2&&word.getUint32(8,true)===bytes.byteLength);
   for(let i=12;i<bytes.byteLength;){
    check(i+8<=bytes.byteLength);const n=word.getUint32(i,true),type=word.getUint32(i+4,true);i+=8;check(i+n<=bytes.byteLength&&n%4===0);
    if(type===0x4e4f534a)doc=JSON.parse(decoder.decode(new Uint8Array(bytes,i,n)));
    if(type===0x004e4942)bin=new DataView(bytes,i,n);
    i+=n;
   }
  }else doc=JSON.parse(decoder.decode(bytes));
  check(doc?.asset?.version==='2.0'&&Array.isArray(doc.nodes)&&Array.isArray(doc.buffers)&&doc.buffers.length<=32);
  const declared=doc.extras?.binding||'';
  const modern=/^AS14\./.test(declared)||(!/^AS1[0123]\./.test(declared)&&
   doc.nodes.some(n=>n?.extras?.as14_part!=null||n?.extras?.as14_team!=null||n?.extras?.as14_id!=null||/^RIG \d\d\s/.test(n?.name)));
  check(doc.nodes.length<=(modern?75000:2048),'부품 수가 너무 많아.');
  const supported=['KHR_materials_clearcoat','KHR_texture_transform','KHR_mesh_quantization','KHR_materials_unlit'];
  check((!doc.extensionsRequired?.length||modern&&doc.extensionsRequired.every(k=>supported.includes(k)))&&!doc.skins?.length,'압축과 스킨을 해제한 삼각형 glTF 2.0으로 내보내 줘.');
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
   buffers.push(raw===bin?new DataView(raw.buffer,raw.byteOffset,b.byteLength):new DataView(raw,0,b.byteLength));
  }
  const readers=new Map();
  function read(id,width){
   const a=doc.accessors?.[id],v=doc.bufferViews?.[a?.bufferView],d=buffers[v?.buffer];check(a&&v&&d);
   const n=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4})[a.type];
   const kind=({5120:[1,'getInt8',127],5122:[2,'getInt16',32767],5121:[1,'getUint8',255],5123:[2,'getUint16',65535],5125:[4,'getUint32',4294967295],5126:[4,'getFloat32',1]})[a.componentType];
   check(!a.sparse&&d&&kind&&n&&(width?width===n:n>=3)&&nat(a.count)&&a.count>0&&a.count<=(modern?9000000:3600000));
   if(width===1)check(!a.normalized&&[5121,5123,5125].includes(a.componentType));
   if(readers.has(id))return readers.get(id);
   const [sz,method,max]=kind,start=v.byteOffset??0,offset=a.byteOffset??0,stride=v.byteStride??n*sz;
   check(nat(start)&&nat(offset)&&nat(stride)&&nat(v.byteLength)&&stride>=n*sz&&start+v.byteLength<=d.byteLength&&offset+(a.count-1)*stride+n*sz<=v.byteLength);
   const r=(i,j=0)=>{const z=d[method](start+offset+i*stride+j*sz,true);return a.normalized?Math.max(-1,z/max):z};
   r.n=a.count;readers.set(id,r);return r;
  }
  if(modern)return parse14(doc,file,read,team);
  if(background)return;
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
    const series=code>=13010&&code<=13019?13010:code>=12010&&code<=12019?12010:code>=11010&&code<=11019?11010:code>=10010&&code<=10019?10010:0;
    const match=series&&rest&&ids;
    if(series||/^AS1[0123]\./.test(doc.extras?.binding||'')){
     check(match,'차량의 바인딩 정보가 손상됐어. TEXCOORD_1~3을 유지한 파일을 선택해 줘.');
     check(!binding||binding===series,'다른 버전의 바인딩을 한 파일에 섞을 수 없어.');
    }
    if(match){
     check(code===series+team,'다른 팀의 모델이야. 해당 팀을 먼저 선택해 줘.');
     if(!raw){
      encoded=stamp(i,1);const calendar=series>=12010?Math.floor(encoded/8):0;
      level=encoded-calendar*8-2;check(Number.isInteger(level)&&level>=-1&&level<=5&&calendar>=0&&calendar<22);
      if(series>=12010&&doc.extras?.round!=null)check(doc.extras.round===calendar+1,'차량 사양과 정점 바인딩이 일치하지 않아.');
      binding=series;
      raw=IndexedCar(new Float32Array(Model.formula(2,1,level>0,0,false,level,series===10010,series>=12010?{team,round:calendar,revision:series}:null).data)).data;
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
  const model={revision:1,binding,team,name:file.name,lod:level,vertices,live,span,maxDelta,data:data.slice(0,vertices*12),edits:edits.slice(0,vertices*4),indices:vertices<=65535?new Uint16Array(idsOut):idsOut,version:Date.now(),textures:doc.images?.length||0};
  return model;
 }
 let opening;
 function db(){
  return opening??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('apex-shift-mesh-10',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('cars');
   req.onerror=()=>reject(req.error);
   req.onblocked=()=>reject(Error('차량 저장소를 다른 탭에서 사용 중이야.'));
   req.onsuccess=()=>resolve(req.result);
  });
 }
 async function io(k,value){
  const store=await db();return new Promise((resolve,reject)=>{
   const t=store.transaction('cars',k===null?'readonly':'readwrite'),s=t.objectStore('cars'),r=k===null?s.getAll():value?s.put(value,k):s.delete(k);
   t.oncomplete=()=>resolve(r.result);t.onabort=()=>reject(t.error)
  });
 }
 const ready=background||typeof indexedDB==='undefined'?Promise.resolve():io(null).then(async all=>{
  function valid(m){
   return m&&m.data instanceof Float32Array&&m.edits?.length===m.vertices*4&&m.data.length===m.vertices*12&&
    (m.indices instanceof Uint16Array||m.indices instanceof Uint32Array);
  }
  for(const raw of all){
   let m;
   try{m=raw?.format==='AS14.blob.1'?await restore14(raw):raw}catch{continue}
   if(!valid(m))continue;
   if(m.revision===1||m.revision===14&&m.levels?.length===6&&m.levels.every(v=>valid(v)&&v.axes?.length===v.vertices*3&&v.pbr?.length===v.vertices*3)){
     let map=null;
     if(m.revision===14&&m.ink14){
      try{
       m.ink14=await inspectInk(m.ink14.blob,m.ink14.name);
       map=await decodeInk(m.ink14);
      }catch{
       delete m.ink14;m.inkIssue=true; // Keep a valid car even if its sheet was corrupted.
      }
     }
     activate(m.team,m,map);
    }
  }
 }).catch(()=>{});
 function activate(team,m,map){
  if(m)cache.set(team,m);else cache.delete(team);
  globalThis.Fleet14?.replaceInk?.(team,map);
 }
 async function apply(team,m){
  check(nat(team)&&team<10&&(!m||m.team===team));
  // Serialize writes for the same slot only. A queued replacement must not
  // re-use a bitmap that an earlier replacement is about to dispose.
  const job=(pending[team]||ready).then(()=>commit(team,m));
  pending[team]=job.catch(()=>{});
  return job;
 }
 const pending=[];
 async function commit(team,m){
  const map=m?.revision===14&&m.ink14?await decodeInk(m.ink14):null;
  let saved=true;
  try{
   if(typeof indexedDB==='undefined')saved=false;
   else await io(team,m?.revision===14?store14(m):m);
  }catch(e){saved=false}
  activate(team,m,map);
  return saved;
 }
 function get(k,lod){
  const m=cache.get(k);
  if(m?.revision===14&&Number.isFinite(lod)&&lod>=0)return m.levels[Math.min(5,Math.floor(lod))];
  return m;
 }
 return {parse,apply,get,ready};
})();
