"use strict";
// AS12.1. The browser export uses the same production rig, motion checks and AS12 GLB encoder as tools/export12.cjs.
globalThis.AssetWorkshop121=(()=>{
 const {clamp,wrap}=Grid,s={time:0},distance=()=>0,states=new Float32Array(124);
  function rig(v,row){
   const D=v.design||Engineering.profile(v.team??2,s.t,v.cfg||{rw:22}),d=D.a,k=row*124,h=v.health||{},u=v.cfg,p=v.powertrain;
   const codes={NOR:4,PIA:81,LEC:16,SAI:55,VER:1,PER:11,RUS:63,HAM:44,ALB:23,SAR:2,ALO:14,STR:18,HUL:27,MAG:20,TSU:22,DEV:21,GAS:10,OCO:31,BOT:77,ZHO:24,RIC:3,LAW:40};
   states[k+120]=v.player?clamp(+s.opts?.number||27,1,99):codes[v.id]||codes[v.code]||v.start||1;
   states[k+121]=v.player?2:+[81,55,11,44,2,18,20,21,31,24].includes(states[k+120]);
   if(!v.player&&[3,40].includes(states[k+120]))states[k+121]=states[k+120]===3?3:4;
   states.set([D.wb,D.tf,D.tr,v.team??2,D.ih,D.iw,D.shoulder,D.tip,
    h.podL??1,h.podR??1,h.nose??1,h.wingC??1,h.floorL??1,h.floorR??1,h.diffuser??1,h.drs??1,
    D.vents,D.lips,D.pack,D.posts,
    v.lastHit?.x??0,v.lastHit?.z??0,v.damage??0,s.time||0,D.rake,D.cut,h.halo??1,h.crushR??1],k+48);
   states.set([d[3],d[4],d[5],d[6],d[7],d[8],d[1],d[2],h?.wingL??1,h?.wingR??1,h?.rear??1,h?.body??1,
    ((u?.fw??22)-22)/12,((u?.rw??22)-22)/12,p?.shift?p.up*Math.min(1,p.shift/.014):0,v.clay?1:0],k);
   const b=v.explode||[],svc=v.pit===2?globalThis.PitLane?.animation?.(v):null;
   states.set([b[0]||0,b[1]||0,b[2]||0,b[3]||0,b[4]||svc?.detach||0,svc?.removed?1:0,svc?.lift||0,b[5]||0,
    (v.v||0)/95,(p?.mguk||0)/120000,v.brake||0,v.throttle||0],k+92);
   states.set(D.sections||Engineering.bodySections[v.team??2],k+76);
   // Apply to this draw only. The team template and physics are shared.
   Engineering.fitted(states,k+76,v.fittedParts??v.parts,v.kitBase==null?undefined:v.kitBase+Number(!!v.specNew));
   const refit=svc?.newTyre,replacement=refit?(v.refitTread??PitLane.nextSet(s,v,v.pitTire>=0?v.pitTire:v.tire).tread):null;
   for(let j=0;j<4;j++){
    const w=v.wheels?.[j],i=k+16+j*4;
    if(refit)states.fill(0,k+104+j*4,k+108+j*4);
    else states.set([w?.grain||0,w?.blister||0,w?.flat||0,w?.pickup||0],k+104+j*4);
    states[i]=(w?.travel||0)-(w?.flex||0)-.004-(!refit&&w?.puncture?.084*(1-w.pressure/w.nominal):0);
    states[i+1]=(w?.camber||0)*-.0174533+(w?.arm<.15?.79:(1-(w?.arm??1))*.17);
    states[i+2]=(w?.flex||0)+(!refit&&w?.puncture?.086*(1-w.pressure/w.nominal):0);
    states[i+3]=w?.spin??wrap(distance(v)/.36,Math.PI*2);
    states[i+16]=(w?.toe||0)*.0174533+(w?.steerAngle??(j<2?v.roadAngle||0:0));
    states[k+84+j]=clamp((w?.fy||0)/Math.max(500,w?.load||0),-2.8,2.8);
    states[k+88+j]=clamp((w?.fx||0)/Math.max(500,w?.load||0),-2.8,2.8);
    states[i+17]=w?.disc??0;states[i+18]=refit?replacement:w?1-w.wear:v.tread??1;
    states[i+19]=(w?.shift||0)+(w?.bend||0)+(w?.arm<.16?.127:0);
   }
  }

async function run(round,levels,states,rig,team,accept){
 const log=t=>{};
 const gl=document.createElement('canvas').getContext('webgl2');
 if(!gl)throw Error('WebGL 2 required');
 try{
 const program=gl.createProgram();
 // Transform feedback operates before rasterization. A neutral fragment
 // keeps the geometry export independent of post effects and scene samplers.
 const fragment='#version 300 es\nprecision highp float;out vec4 C;void main(){C=vec4(0.);}';
 for(const [type,src] of [[gl.VERTEX_SHADER,Lighting.vert],[gl.FRAGMENT_SHADER,fragment]]){
  const sh=gl.createShader(type);
  gl.shaderSource(sh,src.replace('#version 300 es','#version 300 es\n#define QUALITY 2\n#define CAR'));
  gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);
 }
 gl.transformFeedbackVaryings(program,['world','N','color','visibleMesh'],gl.INTERLEAVED_ATTRIBS);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 for(const [index,id] of ['sheet','albedoMap','normalMap','shadowMap','foliage','crowd','reflectionMap','environmentMap','chassis','surfaceState','liveries'].entries())gl.uniform1i(gl.getUniformLocation(program,id),index);
 gl.activeTexture(gl.TEXTURE8);const texture=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,texture);
 for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.NEAREST);
 gl.enable(gl.RASTERIZER_DISCARD);
 const inBuf=gl.createBuffer(),outBuf=gl.createBuffer();
 log('CAR shader linked • R'+round);
 for(const level of levels){
  {
  const m=IndexedCar(Model.formula(2,1,level>0,0,false,level,false,{team,round:round-1}).data),count=m.data.length/12;
  const output=new Float32Array(count*10);
  gl.bindBuffer(gl.ARRAY_BUFFER,inBuf);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.STATIC_DRAW);
  for(let a=0;a<4;a++){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,48,12*a)}
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,outBuf);
  gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,output.byteLength,gl.STREAM_READ);
  const cfg=Engineering.setup({});
   // Pass the actual round, including code, so hot-weather louvres match the
   // same team's in-game geometry with the default setup.
   const design=Engineering.profile(team,Grid.circuits[round-1],cfg),vehicle={team,design,cfg};
   states.fill(0);rig(vehicle,0);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,31,1,0,gl.RGBA,gl.FLOAT,states);
   const [body,side,trim,tyre]=Model.palette(team,1);
   const attrs=[[-1,0,0,1],[0,1,0,.01],[0,0,1,0],[0,.006,0,0],[...body,0],[...side,1],[...trim,0],[...tyre,0]];
   attrs.forEach((p,i)=>gl.vertexAttrib4fv(4+i,p));
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,outBuf);
   gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,count);gl.endTransformFeedback();
   gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,output);
   const err=gl.getError();if(err||!output.every(Number.isFinite))throw Error('Invalid GPU readback '+err);
   const name=design.name+(level===-1?'-MASTER':'-L'+level)+'.glb';
   const checks=level===0?checkMotion(m,output):null;
   const glb=encode(m,output,design.name,level,team,checks);
   accept(name,glb);
   await new Promise(done=>requestAnimationFrame(done));
  }
 }
 log('Complete');
 // Check the *same production vertex program* used to generate this model.
 // Read post-shader positions for moving AND stationary parts. Re-upload
 // the initial rig before returning to the next chassis.
 function checkMotion(m,base){
  const source=states.slice(),n=base.length/10,scratch=new Float32Array(base.length);
  const parts=Uint8Array.from({length:n},(_,i)=>m.data[12*i+9]>>5);
  const pose=(flap=0,nose=0)=>{
   gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,31,1,gl.RGBA,gl.FLOAT,states);
   gl.vertexAttrib4f(6,0,0,1,flap);
   gl.uniform1f(gl.getUniformLocation(program,'noseShift'),nose);
   gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,n);gl.endTransformFeedback();
   gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,scratch);
   if(gl.getError()||!scratch.every(Number.isFinite))throw Error('Invalid pose readback');
   const moved=Array(41).fill(0);
   for(let i=0;i<n;i++){
    const j=i*10;
    if(base[j+9]<.5||scratch[j+9]<.5)continue;
    const dx=scratch[j]-base[j],dy=scratch[j+1]-base[j+1],dz=scratch[j+2]-base[j+2];
    moved[parts[i]]=Math.max(moved[parts[i]],dx*dx+dy*dy+dz*dz);
   }
   states.set(source);return moved.map(d=>Math.sqrt(d));
  };
  const hit=(a,k,lo,hi=Infinity)=>{
   if(a[k]<lo||a[k]>hi)throw Error('Unexpected travel of part '+k+': '+a[k]);
  };
  states[32]=states[36]=.22;
  const turn=pose();hit(turn,1,.06,.12);hit(turn,15,.024);hit(turn,2,0,.000001);
  states[16]+=.027;
  const bump=pose();hit(bump,1,.02699,.02701);hit(bump,6,.016);hit(bump,40,.003);hit(bump,2,0,.000001);
  const flap=pose(1);hit(flap,3,.08,.115);hit(flap,14,.07,.11);hit(flap,27,0,.000001);
  states.set([1,1,1,1,.37,0,0,1],92);
  const lift=pose(0,1);
  for(const [k,v] of [[1,.37],[2,.37],[9,.65],[13,Math.hypot(.04,.92)],[22,Math.hypot(1.05,.24)],[27,Math.hypot(.46,.82)],[18,.57],[29,Math.hypot(.21,.44)],[4,Math.hypot(.56,.28)],[28,0]])hit(lift,k,v-.00001,v+.00001);
  const reset=pose();
  if(reset.some(x=>x>.000001))throw Error('Position changed after pose reset');
  return {unit:'m',steerFront:turn[1],travelFront:bump[1],rocker:bump[40],flap:flap[3],actuator:flap[14],sidepod:lift[9],floor:lift[18],nose:lift[29],reset:Math.max(...reset)};
 }
 function encode(m,out,name,level,team,checks){
  const count=m.data.length/12,coords=new Float32Array(count*3),normals=new Float32Array(count*3),colors=new Uint16Array(count*4);
  const min=[1e3,1e3,1e3],max=[-1e3,-1e3,-1e3];
  for(let i=0;i<count;i++){
   const o=i*10,len=Math.hypot(out[o+3],out[o+4],out[o+5]);
   for(let j=0;j<3;j++){
    const v=coords[i*3+j]=out[o+j];min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v);
    normals[i*3+j]=len>1e-6?out[o+3+j]/len:+(j===1);
    colors[i*4+j]=Math.round(Math.min(1,out[o+6+j]**2)*65535);
   }
   colors[i*4+3]=65535;
  }
  const groups=new Map(),ids=m.indices;
  for(let i=0;i<ids.length;i+=3){
   const a=ids[i],b=ids[i+1],c=ids[i+2];
   if(out[10*a+9]+out[10*b+9]+out[10*c+9]<1.56)continue;
   const tag=m.data[a*12+9],part=Math.floor(tag/32),mat=tag%32;
   if(!groups.has(part))groups.set(part,new Map());
   const g=groups.get(part);if(!g.has(mat))g.set(mat,[]);
   const p=a*3,q=b*3,r=c*3;
   const x=coords[q]-coords[p],y=coords[q+1]-coords[p+1],z=coords[q+2]-coords[p+2];
   const X=coords[r]-coords[p],Y=coords[r+1]-coords[p+1],Z=coords[r+2]-coords[p+2];
   const front=(y*Z-z*Y)*normals[p]+(z*X-x*Z)*normals[p+1]+(x*Y-y*X)*normals[p+2];
   if(Math.hypot(y*Z-z*Y,z*X-x*Z,x*Y-y*X)<1e-11)continue;
   if(front<0)g.get(mat).push(a,c,b);else g.get(mat).push(a,b,c);
  }
  const nodes=[],materials=[],meshes=[],accessors=[],bufferViews=[],chunks=[];
  const names=['Frame','Front tyres','Rear tyres','DRS','Wheel and gloves','Helmet and harness','Wishbones','Reserved','Rotors','Sidepods','Fin','Monocoque','Suspension links','Front aero','DRS actuator','Uprights','Paddles','Radiators','Tunnels','Front posts','Nose trim','Floor edge','Power unit cover','Rear support','Upper arms','Forearms','Airbox','Rear aero','V6','Nose','Liner','Transaxle','Hybrid','Crash box','Plank','Gloves','Switchgear','Rotaries','Fingers','Pedals','Rockers'];
  const materialIds=new Map();let total=0;
  function attr(data,type,componentType,count,opts={}){
   const slice=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
   bufferViews.push({buffer:0,byteOffset:total,byteLength:slice.byteLength,target:type==='SCALAR'?34963:34962});
   chunks.push(slice);total+=slice.byteLength;
   if(total%4){chunks.push(new Uint8Array(4-total%4));total+=4-total%4}
   accessors.push({bufferView:bufferViews.length-1,componentType,type,count,...opts});
   return accessors.length-1;
  }
  // Independent UV sets preserve the vertex binding even when a DCC splits vertices.
  const uv=Array.from({length:4},()=>new Float32Array(count*2));
  for(let i=0;i<count;i++){
   uv[0][i*2]=m.data[i*12+10];uv[0][i*2+1]=m.data[i*12+11];
   uv[1][i*2]=coords[i*3];uv[1][i*2+1]=coords[i*3+1];
   uv[2][i*2]=coords[i*3+2];uv[2][i*2+1]=i+1;
   uv[3][i*2]=12010+team;uv[3][i*2+1]=(round-1)*8+level+2;
  }
  const attributes={POSITION:attr(coords,'VEC3',5126,count,{min,max}),NORMAL:attr(normals,'VEC3',5126,count),COLOR_0:attr(colors,'VEC4',5123,count,{normalized:true})};
  uv.forEach((v,i)=>attributes['TEXCOORD_'+i]=attr(v,'VEC2',5126,count));
  for(const [part,group]of groups){
   const primitives=[];
   for(const [mat,indices]of group){
    if(!indices.length)continue;
    if(!materialIds.has(mat)){
     const metallicFactor=mat===15?.82:mat===4?.31:.06;
     const roughnessFactor=mat===16?.12:mat===4?(name==='RB19'?.4:.27):mat===15?.27:mat===5?.78:.47;
     materialIds.set(mat,materials.length);
     materials.push({name:'Surface '+mat,doubleSided:true,pbrMetallicRoughness:{metallicFactor,roughnessFactor}});
    }
    primitives.push({attributes,indices:attr(count<65535?new Uint16Array(indices):new Uint32Array(indices),'SCALAR',count<65535?5123:5125,indices.length),material:materialIds.get(mat)});
   }
   if(!primitives.length)continue;
   const label=names[part]||'Assembly '+part;
   nodes.push({name:label,mesh:meshes.length,extras:{apexPart:part}});meshes.push({name:label,primitives});
  }
  const doc={asset:{version:'2.0',generator:'APEX SHIFT 12 / AS12.1'},extras:{name,team,round,level,binding:'AS12.1',...(checks?{checks}:{})},scene:0,scenes:[{nodes:nodes.map((o,i)=>i)}],nodes,meshes,materials,buffers:[{byteLength:total}],bufferViews,accessors};
  const json=new TextEncoder().encode(JSON.stringify(doc)),size=(json.length+3)&~3;
  const bytes=new Uint8Array(28+size+total),v=new DataView(bytes.buffer);
  [0x46546c67,2,bytes.length,size,0x4e4f534a].forEach((n,i)=>v.setUint32(4*i,n,true));
  bytes.fill(32,20,20+size);bytes.set(json,20);
  v.setUint32(20+size,total,true);v.setUint32(24+size,0x004e4942,true);
  let at=28+size;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length}
  return bytes;
 }
 }finally{gl.getExtension('WEBGL_lose_context')?.loseContext()}
}
return (team,round,levels,accept)=>run(round,levels,states,rig,team,accept);
})();
