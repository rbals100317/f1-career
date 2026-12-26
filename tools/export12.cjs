'use strict';
// APEX SHIFT 12.0 • Editable inspection meshes from the production CAR vertex shader.
// node tools/export12.cjs [output directory] [round 1..22] [LOD list -1,0,1,2,3,4,5]
// Open the printed loopback URL in a WebGL 2 browser. No external packages or network.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[2]||'cars'),round=Number(process.argv[3]||1);
const levels=[...new Set((process.argv[4]||'-1,0,1,2,3,4,5').split(',').map(Number))];
if(!levels.length||levels.some(i=>![-1,0,1,2,3,4,5].includes(i))||!Number.isInteger(round)||round<1||round>22)throw Error('Invalid round/LOD');
const source=name=>fs.readFileSync(path.join(root,name+'.js'),'utf8');
const read=['venues','grid','engineering','body12','model','lighting'].map(source).join('\n');
const view=source('view'),rig=view.slice(view.indexOf('  function rig(v,row)'),view.indexOf('  function updateRig()'));
if(!rig.includes('states.set('))throw Error('Update the fixture for the new renderer interface.');
const key=crypto.randomBytes(18).toString('hex');
const names=['MCL60','SF-23','RB19','W14','FW45','AMR23','VF-23','AT04','A523','C43'];
const pending=new Set(levels.flatMap(l=>names.map(n=>n+(l===-1?'-MASTER':'-L'+l)+'.glb')));
const report=[],claimed=new Set();
fs.mkdirSync(out,{recursive:true});
for(const name of [...pending,'models.json'])if(fs.existsSync(path.join(out,name)))throw Error('Choose a new output directory: '+name);
function inspect(bytes,name){
 if(bytes.length<1024||bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length)throw Error('Invalid GLB '+name);
 const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString('utf8'));
 if(doc.asset.version!=='2.0'||doc.buffers.length!==1||doc.buffers[0].uri||!doc.nodes.length)throw Error('Invalid model '+name);
 const positions=doc.accessors[0],size=positions.max.map((m,i)=>m-positions.min[i]);
 if(!(size[0]>1.93&&size[0]<2.1&&size[1]>1&&size[1]<1.28&&size[2]>5.25&&size[2]<5.73))throw Error('Invalid bounds '+name+JSON.stringify(size));
 const triangles=doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices].count/3,0);
 if(!Number.isInteger(triangles)||triangles<220)throw Error('Invalid triangles '+name);
 return {name,round,bytes:bytes.length,vertices:positions.count,triangles,parts:doc.nodes.length,metres:size.map(n=>+n.toFixed(4)),sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
}
const server=http.createServer(async(req,res)=>{
 const send=(code,message)=>{res.writeHead(code,{'content-type':'text/plain;charset=utf-8'});res.end(message)};
 try{
  if(req.headers.host!=='127.0.0.1:'+server.address().port||!req.url.startsWith('/'+key+'/'))return send(404,'Not found');
  const name=req.url.slice(key.length+2);
  if(!name&&req.method==='GET'){
   res.writeHead(200,{'content-type':'text/html;charset=utf-8','cache-control':'no-store'});
   res.end('<!doctype html><meta charset="utf-8"><title>APEX SHIFT • GLB</title><body style="background:#101318;color:#eee;font:15px system-ui;padding:24px"><h1>APEX SHIFT 2023 / MODEL EXPORT</h1><pre id="log">Checking WebGL 2…\n</pre><script>\n'+read+'\n;(async()=>{const states=new Float32Array(124),s={time:0},clamp=Grid.clamp,wrap=Grid.wrap,distance=()=>0;\n'+rig+'\nawait ('+run.toString()+')('+round+','+JSON.stringify(levels)+',states,rig)})().catch(e=>document.getElementById("log").textContent+="ERROR "+e.stack);</script>');
   return;
  }
  if(req.method!=='POST'||req.headers.origin!=='http://'+req.headers.host||!pending.has(name)||claimed.has(name))return send(403,'Unrecognised mesh');
  claimed.add(name);
  const chunks=[];let size=0;
  for await(const bytes of req){size+=bytes.length;if(size>75000000)throw Error('Payload too large');chunks.push(bytes)}
  const bytes=Buffer.concat(chunks),record=inspect(bytes,name);
  fs.writeFileSync(path.join(out,name),bytes,{flag:'wx'});report.push(record);pending.delete(name);console.log(name,record.triangles,'triangles',record.metres);
  if(!pending.size){
   fs.writeFileSync(path.join(out,'models.json'),JSON.stringify(report,null,2),{flag:'wx'});
   console.log('PASS',report.length,'models');server.close();
  }
  send(200,'OK '+name+' • '+record.triangles+' triangles');
 }catch(e){console.error(e);send(500,e.message)}
});
if(!process.env.APEX_EXPORT_OFFLINE)server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'+key+'/'));
server.on('close',()=>clearTimeout(timeout));
module.exports={read,rig,run,inspect,round,levels,out,pending,report};
const timeout=process.env.APEX_EXPORT_OFFLINE?null:setTimeout(()=>{console.error('Export incomplete',Array.from(pending));process.exitCode=1;server.close()},900000);

async function run(round,levels,states,rig){
 const log=t=>document.getElementById('log').textContent+=t+'\n';
 const gl=document.createElement('canvas').getContext('webgl2');
 if(!gl)throw Error('WebGL 2 required');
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
  for(let team=0;team<10;team++){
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
   const reply=await fetch(name,{method:'POST',body:glb}),text=await reply.text();
   if(!reply.ok)throw Error(text);log(text);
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
}
