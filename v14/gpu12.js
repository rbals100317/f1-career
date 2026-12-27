// APEX SHIFT / 2023  ·  12.0   Vehicle inspection renderers
// Called only after an explicit lab action. Never changes game physics or saved preferences.
"use strict";
globalThis.Study12=(()=>{
 const {unit,cross,scale,sub,add}=Model, raf=()=>new Promise(requestAnimationFrame);

 function capture(gl,m,rig,nose){
  // Use the active team's real VAO and chassis table. Transform feedback reads
  // posed vertices from the same vertex program as the inspection viewport.
  const save=a=>gl.getParameter(a),program=gl.createProgram(),parts=[],buffer=gl.createBuffer();
  const active=save(gl.ACTIVE_TEXTURE),prev=save(gl.CURRENT_PROGRAM),vao=save(gl.VERTEX_ARRAY_BINDING),vbo=save(gl.ARRAY_BUFFER_BINDING),tf=save(gl.TRANSFORM_FEEDBACK_BUFFER_BINDING);
  gl.activeTexture(gl.TEXTURE8);const old=save(gl.TEXTURE_BINDING_2D);
  try{
   gl.bindVertexArray(m.vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
   const n=gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)/48;
   if(n>900000||m.n>3600000)throw Error('분석용 정점 한도 초과 · 기본 차량 또는 L0를 사용해 줘.');
   const ids=m.indexType===gl.UNSIGNED_SHORT?new Uint16Array(m.n):new Uint32Array(m.n);
   if(m.elem)gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER,0,ids);else for(let i=0;i<m.n;i++)ids[i]=i;
   const vs=Lighting.vert.replace('#version 300 es','#version 300 es\n#define QUALITY 3\n#define CAR');
   for(const [stage,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 f;void main(){f=vec4(0.);}']]){
    const s=gl.createShader(stage);parts.push(s);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
   }
   gl.transformFeedbackVaryings(program,['world','mat','N','visibleMesh','color','rigId','uv'],gl.INTERLEAVED_ATTRIBS);
   gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);gl.bindTexture(gl.TEXTURE_2D,rig);
   gl.uniform1i(gl.getUniformLocation(program,'chassis'),8);
   gl.uniform1f(gl.getUniformLocation(program,'noseShift'),nose||0);
   const raw=new Float32Array(n*14),ints=new Int32Array(raw.buffer),data=new Float32Array(n*12);
   gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buffer);
   gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,raw.byteLength,gl.STREAM_READ);
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffer);
   gl.enable(gl.RASTERIZER_DISCARD);
   gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,n);gl.endTransformFeedback();
   gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,raw);
   if(gl.getError()||!raw.every(Number.isFinite))throw Error('정점 읽기 실패');
   let low=10;
   for(let i=0;i<n;i++){
    const a=i*14,b=i*12;
    for(let j=0;j<3;j++){data[b+j]=raw[a+j];data[b+j+4]=raw[a+j+4];data[b+j+8]=Math.min(1,Math.max(0,raw[a+j+8]))}
    data[b+3]=ints[a+3]+32*ints[a+11];
    data[b+7]=raw[a+12];data[b+11]=raw[a+13];
    if(raw[a+7]>.5)low=Math.min(low,raw[a+1]);
   }
   const idx=new Uint32Array(ids.length);let k=0;
   for(let i=0;i<ids.length;i+=3){
    const x=ids[i],y=ids[i+1],z=ids[i+2];
    if(raw[x*14+7]+raw[y*14+7]+raw[z*14+7]<1.5||[8,19].includes(ints[x*14+3]))continue;
    idx[k++]=x;idx[k++]=y;idx[k++]=z;
   }
   if(!k||low>3)throw Error('선택된 형상을 확인해 줘.');
   for(let i=1;i<data.length;i+=12)data[i]-=low-.0015;
   return {data,idx:idx.slice(0,k),rise:-low+.0015};
  }finally{
   gl.disable(gl.RASTERIZER_DISCARD);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);
   gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,tf);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bindVertexArray(vao);
   gl.useProgram(prev);gl.bindTexture(gl.TEXTURE_2D,old);gl.activeTexture(active);
   gl.deleteProgram(program);parts.forEach(s=>gl.deleteShader(s));gl.deleteBuffer(buffer);
  }
 }
 // Midpoint BVH with a median fallback. Each node is two vec3 bounds and
 // two u32 offsets. A nonzero count denotes a contiguous triangle leaf.
 function hierarchy(data,idx){
  const count=idx.length/3,center=new Float32Array(idx.length),order=new Uint32Array(count);
  for(let j=0;j<count;j++){
   order[j]=j;
   for(let a=0;a<3;a++)center[j*3+a]=(data[idx[j*3]*12+a]+data[idx[j*3+1]*12+a]+data[idx[j*3+2]*12+a])/3;
  }
  const bounds=new Float32Array(count*16),meta=new Uint32Array(bounds.buffer);
  let used=1,maxDepth=0;
  const swap=(i,j)=>{const n=order[i];order[i]=order[j];order[j]=n};
  function build(id,start,end,depth){
   maxDepth=Math.max(maxDepth,depth);
   const base=8*id;
   let x=1e8,y=x,z=x,X=-x,Y=-x,Z=-x;
   for(let j=start;j<end;j++){
    const t=3*order[j];
    for(let v=t;v<t+3;v++){
     const p=12*idx[v];
     x=Math.min(x,data[p]);y=Math.min(y,data[p+1]);z=Math.min(z,data[p+2]);
     X=Math.max(X,data[p]);Y=Math.max(Y,data[p+1]);Z=Math.max(Z,data[p+2]);
    }
   }
   bounds[base]=x-1e-6;bounds[base+1]=y-1e-6;bounds[base+2]=z-1e-6;
   bounds[base+4]=X+1e-6;bounds[base+5]=Y+1e-6;bounds[base+6]=Z+1e-6;
   if(end-start<=6||depth>=33){meta[base+3]=start;meta[base+7]=end-start;return}
   const axis=X-x>=Math.max(Y-y,Z-z)?0:Y-y>=Z-z?1:2;
   const cut=(axis===0?x+X:axis===1?y+Y:z+Z)*.5;
   let mid=start;
   for(let j=start;j<end;j++)if(center[order[j]*3+axis]<cut)swap(mid++,j);
   if(mid<=start||mid>=end||depth>22){
    mid=(start+end)>>1;
    order.subarray(start,end).sort((a,b)=>center[a*3+axis]-center[b*3+axis]);
   }
   const child=used;used+=2;meta[base+3]=child;
   build(child,start,mid,depth+1);build(child+1,mid,end,depth+1);
  }
  build(0,0,count,0);
  const indices=new Uint32Array(idx.length);
  for(let i=0;i<count;i++){const j=order[i]*3;indices[3*i]=idx[j];indices[3*i+1]=idx[j+1];indices[3*i+2]=idx[j+2]}
  return {nodes:bounds.slice(0,8*used),indices,maxDepth};
 }
 function digitSheet(v,number){
  const cv=document.createElement('canvas');cv.width=2048;cv.height=1536;
  const g=cv.getContext('2d');g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='black';g.fillRect(0,0,1024,512);g.fillStyle='white';
  const print=(txt,y,sz,w)=>{g.font='italic 900 '+sz+'px Arial';g.fillText(txt,512,y,w)};
  print(Grid.teams[v.team].en.toUpperCase(),115,177,966);
  print(String(number||27),364,226,448);
  g.drawImage(Surface.foliage(),0,512,2048,1024);
  return cv;
 }
 // Align the chosen circuit's local tangent, slope and camber to the car.
 function scene(course){
  const road=new Model.Mesh(),tree=new Model.Mesh(),sites=[];
  if(!course){
   road.quad([-100,0,-100],[100,0,-100],[100,0,100],[-100,0,100],'#90969d',60);
  }else{
   const track=World.makeTrack(course,1),p=course.sample(course.code==='BEL'?1055:0);
   const fwd=unit([p.dx,p.slope,p.dz]),side=unit([p.dz,-p.bank,-p.dx]),up=unit(cross(fwd,side));
   const dot=(u,x,y,z)=>u[0]*x+u[1]*y+u[2]*z;
   const to=(x,y,z)=>[dot(side,x-p.x,y-p.y,z-p.z),dot(up,x-p.x,y-p.y,z-p.z),dot(fwd,x-p.x,y-p.y,z-p.z)];
   for(const batch of [track.mesh,track.detail,track.trees,track.horizon]){
    const a=batch.data;
    for(let j=0;j<a.length;j+=36){
     const k=a[j+9]|0;if([8,12,13,23,38].includes(k))continue;
     const r=batch===track.horizon?530:150;
     if((a[j]-p.x)**2+(a[j+2]-p.z)**2>r*r)continue;
     for(let i=j;i<j+36;i+=12){
      const n=[side,up,fwd].map(axis=>dot(axis,a[i+3],a[i+4],a[i+5]));
      const color=k===6?[.135,.19,.25]:k===1?[.26,.265,.27]:k===10?[.22,.29,.34]:[a[i+6],a[i+7],a[i+8]];
      road.vert(to(a[i],a[i+1],a[i+2]),n,color,k===1?61:62,a[i+10],a[i+11]);
     }
    }
   }
   for(const [x,y,z,h,wide,species] of track.trees.sites){
    const v=to(x,y,z);
    if(v[0]*v[0]+v[2]*v[2]<170**2)sites.push(...v,h+64*species);
   }
   // A physical trunk and boughs remain visible between four intersecting,
   // alpha-tested branch layers. The same site's species selects its atlas cell.
   tree.rod([0,0,0],[0,.8,0],.021,'#614f40',63,8,.008);
   for(let n=0;n<20;n++){
    const a=n*2.39,h=.28+.024*n,w=.24-.0042*n;
    tree.rod([0,h,0],[Math.cos(a)*w,h+.04,Math.sin(a)*w],.006,'#65513d',63,4,.002);
   }
   for(let n=0;n<4;n++){
    const a=n*Math.PI*.25,x=.417*Math.cos(a),z=.417*Math.sin(a);
    tree.quad([-x,1,z],[x,1,-z],[x,0,-z],[-x,0,z],'#ffffff',64,.012,.012,.988,.988);
   }
  }
  const remap=a=>{
   const f=new Float32Array(a.length);
   for(let i=0;i<a.length;i+=12){
    for(let j=0;j<3;j++){f[i+j]=a[i+j];f[i+4+j]=a[i+j+3];f[i+8+j]=a[i+j+6]}
    f[i+3]=a[i+9];f[i+7]=a[i+10];f[i+11]=a[i+11];
   }
   return f;
  };
  return {road:remap(road.data),tree:remap(tree.data),sites:new Float32Array(sites)};
 }
 function camera(cfg,w,h,sample=0){
  const {yaw,pitch,dist,center,track,run,lights,rain}=cfg;
  const ray=[Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw)];
  const eye=add(center,scale(ray,dist)),fwd=scale(ray,-1),rt=unit(cross(fwd,[0,1,0])),up=cross(rt,fwd);
  const sun=unit([Math.cos(lights),1.4,Math.sin(lights)]),lx=unit(cross(sun,[0,1,0])),ly=cross(lx,sun);
  return new Float32Array([...eye,2.72,...fwd,w/h,...rt,run,...up,sample,...sun,+track,...lx,w,...ly,h,
   +rain,cfg.vehicle.team,+cfg.vehicle.clay,cfg.car.rise,...Model.palette(cfg.vehicle.team,1)[1],0]);
 }
 const sharedWGSL=`
struct Frame {
 eye:vec4f, fwd:vec4f, right:vec4f, up:vec4f, sun:vec4f,
 sx:vec4f, sy:vec4f, flags:vec4f, trim:vec4f
}
@group(0) @binding(0) var<uniform> F:Frame;
struct Vertex{ p:vec4f, n:vec4f, c:vec4f }
@group(0) @binding(1) var mark:texture_2d<f32>;
fn lab(d:vec3f)->vec3f{
 if F.sun.w>0.5 {
  let sky=mix(vec3f(0.92,1.06,1.16),vec3f(0.11,0.37,0.77),sqrt(max(0.,d.y)));
  let s=max(dot(d,F.sun.xyz),0.);
  return sky+vec3f(1.,0.82,0.58)*(pow(s,16.)*0.59+pow(s,490.)*4.8);
 }
 let a=abs(dot(d,F.sx.xyz));
 let top=smoothstep(.8,.85,d.y)*(1.-smoothstep(.22,.235,a));
 let side=(smoothstep(.78,.993,a))*(1.-smoothstep(.04,.15,abs(d.y-.185)));
 let rim=smoothstep(.308,.313,d.y)*(1.-smoothstep(.474,.498,d.y))*
         smoothstep(.89,.912,abs(d.z));
 let grad=smoothstep(-.21,.27,d.y);
 return mix(vec3f(.37,.4,.44),vec3f(.028,.047,.083),grad)+
  vec3f(1.,.967,.931)*(top*4.5+side*2.4)+vec3f(.64,.84,1.)*rim*4.;
}
fn display(x:vec3f)->vec3f{
 let c=max(x,vec3f(0.));
 let y=c*(1.+.092*c)/(1.+.95*c);
 return pow(clamp(y,vec3f(0),vec3f(1)),vec3f(.45455));
}
fn pigment(p:vec3f,m:u32,col:vec3f,uv:vec2f)->vec3f{
 let role=m/32u;
 let k=m%32u;
 var c=clamp(col,vec3f(.008),vec3f(1.));
 if m==60u{return vec3f(.17,.184,.211);}
 if m==61u{
  let grain=fract(sin(dot(floor(p.xz*263.),vec2f(19.213,71.782)))*2131.01);
  return c*c*(.75+.41*grain);
 }
 if m>=62u&&m<=64u{return c*c;}
 if k==19u{return vec3f(.05);}
 if k==6u{return vec3f(.016,.019,.027);}
 if k==4u&&F.flags.z<.5{
  let y=p.y-F.flags.w;let z=p.z;let x=abs(p.x);
  if role==22u||role==10u{
   let dist=abs(y-.728-.29*(z+.75));
   let wide=select(.036,.1,F.flags.y==2.);
   c=mix(c,F.trim.xyz,(1.-smoothstep(wide,wide+.002,dist))*smoothstep(.44,.67,-z));
  }
  if (role==11u||role==29u)&&F.flags.y==2.&&z>2.25{c=vec3f(1.,.76,.068);}
  if role==9u&&x>.43&&y<.64{
   let band=y- .54-.092*z+.084*z*z;
   if F.flags.y!=2.&&abs(band)<.035{c=F.trim.xyz;}
   if y<.252+.061*z-.057*z*z{c=vec3f(.065,.071,.086);}
  }
  var t=vec2f(-1.);
  if role==9u&&x>.45&&abs(z+.343)<.456 {
   t=vec2f( .5-sign(p.x)*(z+.295)*1.14,.23-(y-.416-.054*(z+.34))*2.68);
   if t.y>.49{t.x=-1.;}
  }else if (role==10u||role==22u)&&z<-.45{
   t=vec2f(.5-sign(p.x)*(z+.727)*1.61,.727-(y-.716-.178*(z+.724))*2.51);
   if t.y<.48{t.x=-1.;}
  }else if (role==11u||role==29u)&&y>.414{
   t=vec2f(.5+p.x*2.21,.49+(z-1.14)*1.19);
   if t.y<.49{t.x=-1.;}
  }
  if all(t>=vec2f(0.))&&all(t<vec2f(1.)){
   c=mix(c,vec3f(.96),textureLoad(mark,vec2i(t*vec2f(1024.,512.)),0).r);
  }
 }
 if k==14u&&F.flags.z<.5{
  let d=sin((p.x+p.z+p.y)*820.)*cos((p.z-p.x-p.y)*840.);
  c=clamp(c*(1.+.035*d),vec3f(.061),vec3f(.4));
 }
 return c*c;
}
fn polish(m:u32)->vec2f{
 let k=m%32u;
 if m==60u{return vec2f(.28,.22);}
 if m>=61u&&m<=64u{return vec2f(.67,.036);}
 if k==15u||k==16u{return vec2f(.14,.65);}
 if k==4u||k==6u{return select(vec2f(.165,.231),vec2f(.28,.15),F.flags.y==2.);}
 if k==14u{return vec2f(.326,.111);}
 return vec2f(.61,.04);
}
`;
 const screenWGSL=`
@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(select(-1.,3.,i==1u),select(-1.,3.,i==2u),0.,1.);
}
`;
 const rasterWGSL=sharedWGSL+screenWGSL+`
@group(0) @binding(2) var depth:texture_depth_2d;
@group(0) @binding(3) var pcf:sampler_comparison;
@group(0) @binding(4) var hdr:texture_2d<f32>;
struct In{
 @location(0) p:vec4f,@location(1) n:vec4f,@location(2) c:vec4f
}
struct Out{
 @builtin(position) clip:vec4f,@location(0) pos:vec3f,@location(1) n:vec3f,
 @location(2) col:vec3f,@location(3) uv:vec2f,@location(4) @interpolate(flat) m:u32
}
fn light(p:vec3f)->vec3f{
 return vec3f(dot(p,F.sx.xyz)/4.5,dot(p,F.sy.xyz)/4.5,.5-dot(p,F.sun.xyz)/11.);
}
@vertex fn depthPass(v:In)->@builtin(position) vec4f{return vec4f(light(v.p.xyz),1.);}
fn project(v:In)->Out{
 let d=v.p.xyz-F.eye.xyz;
 let z=dot(d,F.fwd.xyz);
 let uv=vec2f(dot(d,F.right.xyz)/F.fwd.w,dot(d,F.up.xyz))*F.eye.w;
 return Out(vec4f(uv,z*1.00007-.04,z),v.p.xyz,v.n.xyz,v.c.xyz,vec2f(v.n.w,v.c.w),u32(v.p.w+.5));
}
@vertex fn surface(v:In)->Out{return project(v);}
@vertex fn grove(v:In,@location(3) i:vec4f)->Out{
 var tree=v;
 let species=floor(i.w/64.);
 let rotation=i.x*2.17+i.z*.69;
 let r=mat2x2f(cos(rotation),sin(rotation),-sin(rotation),cos(rotation));
 let xz=r*v.p.xz*select(1.,.81,species<3.);
 tree.p=vec4f(i.xyz+vec3f(xz.x,v.p.y,xz.y)*(i.w%64.),v.p.w);
 tree.n.w=v.n.w+species%4.;
 tree.c.w=v.c.w+floor(species*.25);
 return project(tree);
}
@fragment fn coat(v:Out)->@location(0) vec4f{
 let p=v.pos;
 let view=normalize(F.eye.xyz-p);
 let n=normalize(select(v.n,-v.n,dot(v.n,view)<0.));
 let l=F.sun.xyz;
 let r=reflect(-view,n);
 var base=pigment(p,v.m,v.col,v.uv);
 if v.m==64u{let leaf=textureLoad(mark,vec2i(v.uv*512.)+vec2i(0,512),0);if leaf.a<.395{discard;}base=leaf.rgb*leaf.rgb;}
 let gloss=polish(v.m);
 let a=light(p+n*.0015);
 var shade=1.;
 if all(abs(a.xy)<vec2f(.999))&&a.z<1.&&a.z>0.{
  let t=a.xy*vec2f(.5,-.5)+.5;
  shade=0.;
  for(var j=-1;j<=1;j++){
   for(var k=-1;k<=1;k++){shade+=textureSampleCompareLevel(depth,pcf,t+vec2f(f32(j),f32(k))/2048.,a.z-.00022);}
  }
  shade/=9.;
 }
 let fres=gloss.y+(1.-gloss.y)*pow(1.-max(0.,dot(n,view)),5.);
 var env=mix(lab(r),vec3f(.34,.396,.48),gloss.x);
 let direct=shade*max(dot(n,l),0.);
 let spec=pow(max(0.,dot(n,normalize(view+l))),2./(gloss.x*gloss.x))*shade;
 var c=base*(vec3f(.279,.33,.39)*(.68+.32*n.y)+direct*vec3f(1.54,1.45,1.388))+
   env*fres*.47+spec*gloss.y*1.15;
 if v.m==60u||v.m==61u{
  let a=clamp(abs(p.xz)-vec2f(.88,2.24),vec2f(0.),vec2f(7.));
  let contact=1.-.78*exp(-dot(a,a)*6.);
  c*=contact;
 }
 let fog=smoothstep(40.,148.,distance(p,F.eye.xyz));
 return vec4f(mix(c,lab(-view),fog),1.);
}
@fragment fn sky(@builtin(position) pix:vec4f)->@location(0) vec4f{
 let xy=(pix.xy/vec2f(F.sx.w,F.sy.w)-.5)*vec2f(2.*F.fwd.w,-2.);
 let d=normalize(F.fwd.xyz*F.eye.w+F.right.xyz*xy.x+F.up.xyz*xy.y);
 return vec4f(lab(d),1.);
}
@fragment fn tone(@builtin(position) pix:vec4f)->@location(0) vec4f{
 let p=vec2i(pix.xy);
 let center=textureLoad(hdr,p,0).rgb;
 let mx=vec2i(textureDimensions(hdr))-1;
 var bloom=vec3f(0.);
 for(var i=0;i<8;i++){
  let off=vec2i(round(vec2f(cos(f32(i)*.7854),sin(f32(i)*.7854))*3.));
  bloom+=max(vec3f(0.),textureLoad(hdr,clamp(p+off,vec2i(0),mx),0).rgb-1.);
 }
 return vec4f(display(center+.008*bloom),1.);
}
struct Args{n:u32,count:atomic<u32>,base:u32,first:u32}
@group(0) @binding(5) var<storage,read> sites:array<vec4f>;
@group(0) @binding(6) var<storage,read_write> visible:array<vec4f>;
@group(0) @binding(7) var<storage,read_write> args:Args;
@compute @workgroup_size(64) fn cull(@builtin(global_invocation_id) id:vec3u){
 if id.x>=arrayLength(&sites){return;}
 let i=sites[id.x];
 let r=(i.w%64.)*.75;
 let d=i.xyz+vec3f(0.,(i.w%64.)*.5,0.)-F.eye.xyz;
 let z=dot(d,F.fwd.xyz);let fy=z/F.eye.w;
 if z+r>0.&&abs(dot(d,F.right.xyz))<fy*F.fwd.w+2.*r&&abs(dot(d,F.up.xyz))<fy+2.*r{
  visible[atomicAdd(&args.count,1u)]=i;
 }
}
@group(0) @binding(8) var<storage,read_write> drops:array<vec4f>;
fn hash(x:f32)->f32{return fract(sin(x)*15231.13);}
@compute @workgroup_size(64) fn shower(@builtin(global_invocation_id) id:vec3u){
 let x=f32(id.x)+2.;
 let t=F.right.w;
 let fall=fract(hash(x*8.2)-t*(1.46+hash(x*12.3)));
 let push=(1.-fall)*(.6+.4*hash(x*1.385));
 drops[id.x]=vec4f(hash(x*4.12)*22.-11.+push,fall*7.,hash(x*5.34)*22.-11.,.032+.055*hash(x*7.99));
}
@vertex fn streak(@location(3) d:vec4f,@builtin(vertex_index) v:u32)->@builtin(position) vec4f{
 let s=vec3f(-.12,1.,.076)*d.w;
 let p=d.xyz+select(vec3f(0.),s,v==1u)+select(vec3f(0.),.008*F.right.xyz,v==2u);
 return project(In(vec4f(p,0.),vec4f(0.),vec4f(0.))).clip;
}
@fragment fn rain()->@location(0) vec4f{return vec4f(.68,.799,1.,.34);}
`;
 const traceWGSL=sharedWGSL+screenWGSL+`
struct Node{ lo:vec3f,start:u32,hi:vec3f,count:u32 }
@group(0) @binding(2) var<storage,read> nodes:array<Node>;
@group(0) @binding(3) var<storage,read> geometry:array<Vertex>;
@group(0) @binding(4) var<storage,read> order:array<u32>;
@group(0) @binding(5) var<storage,read_write> sum:array<vec4f>;
@group(0) @binding(6) var<storage,read> plate:array<vec4f>;
@group(0) @binding(7) var<uniform> tile:vec4u;
@group(0) @binding(8) var<storage,read_write> guides:array<vec2u>;
@group(0) @binding(9) var<storage,read> guide:array<vec2u>;
var<private> primary:vec2u;
var<private> rng:u32;
fn rand()->f32{
 rng^=rng<<13u;rng^=rng>>17u;rng^=rng<<5u;
 return f32(rng&16777215u)/16777216.;
}
struct Hit{ d:f32, first:u32, b:vec2f }
fn bounds(node:Node,o:vec3f,inv:vec3f)->vec2f{
 let t1=(node.lo-o)*inv;let t2=(node.hi-o)*inv;
 let a=min(t1,t2);let b=max(t1,t2);
 return vec2f(max(max(a.x,a.y),max(0.,a.z)),min(min(b.x,b.y),b.z));
}
fn closest(o:vec3f,d:vec3f,shadow:bool)->Hit{
 var out=Hit(1e5,0xffffffffu,vec2f(0.));
 let inv=1./select(d,vec3f(1e-9),abs(d)<vec3f(1e-9));
 var pending:array<u32,36>;
 var sp=1u;pending[0]=0u;
 loop{
  if sp==0u{break;}
  sp-=1u;
  let node=nodes[pending[sp]];
  let range=bounds(node,o,inv);
  if range.x>range.y||range.x>=out.d{continue;}
  if node.count==0u{
   let a=node.start;
   let b=a+1u;
   let an=bounds(nodes[a],o,inv);
   let bn=bounds(nodes[b],o,inv);
   let hitA=an.x<=min(an.y,out.d);let hitB=bn.x<=min(bn.y,out.d);
   if hitA&&hitB{
    pending[sp]=select(a,b,an.x<bn.x);sp++;
    pending[sp]=select(b,a,an.x<bn.x);sp++;
   }else if hitA||hitB{
    pending[sp]=select(b,a,hitA);sp++;
   }
   continue;
  }
  for(var k=node.start;k<node.start+node.count;k++){
   let i=3u*k;
   let a=geometry[order[i]].p.xyz;
   let e=geometry[order[i+1u]].p.xyz-a;
   let f=geometry[order[i+2u]].p.xyz-a;
   let h=cross(d,f);let det=dot(e,h);
   if abs(det)<1e-11{continue;}
   let s=o-a;let u=dot(s,h)/det;
   if u<0.||u>1.{continue;}
   let q=cross(s,e);let v=dot(d,q)/det;
   if v<0.||u+v>1.{continue;}
   let t=dot(f,q)/det;
   if t>.00008&&t<out.d{
    out=Hit(t,i,vec2f(u,v));
    if shadow{return out;}
   }
  }
 }
 return out;
}
fn diffuse(n:vec3f)->vec3f{
 let q=select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),abs(n.y)>.981);
 let tangent=normalize(cross(q,n));
 let r=rand();let phi=rand()*6.283185;
 return sqrt(r)*(tangent*cos(phi)+cross(n,tangent)*sin(phi))+n*sqrt(1.-r);
}
fn path(o:vec3f,d:vec3f)->vec3f{
 var origin=o;var dir=d;var weight=vec3f(1.);var radiance=vec3f(0.);
 for(var bounce=0;bounce<4;bounce++){
  let hit=closest(origin,dir,false);
  var ground=1e6;
  if dir.y<-.0001{ground=-origin.y/dir.y;}
  let floorHit=ground>.00008&&ground<hit.d;
  if !floorHit&&hit.first==0xffffffffu{
   radiance+=weight*lab(dir);
   break;
  }
  let p=origin+dir*select(hit.d,ground,floorHit);
  var n=vec3f(0.,1.,0.);var g=n;var color=vec3f(.17,.184,.211);var m=60u;
  if !floorHit{
   let a=geometry[order[hit.first]];
   let b=geometry[order[hit.first+1u]];
   let c=geometry[order[hit.first+2u]];
   let u=hit.b.x;let v=hit.b.y;let w=1.-u-v;
   let nc=a.n*w+b.n*u+c.n*v;
   let tint=a.c*w+b.c*u+c.c*v;
   g=normalize(cross(b.p.xyz-a.p.xyz,c.p.xyz-a.p.xyz));
   g=select(g,-g,dot(dir,g)>0.);
   n=select(g,normalize(nc.xyz),dot(nc.xyz,nc.xyz)>.01);
   n=select(n,-n,dot(n,g)<0.);
   if dot(dir,n)>0.{n=g;}
   m=u32(a.p.w+.5);
   color=pigment(p,m,tint.xyz,vec2f(nc.w,tint.w));
  }
  if bounce==0{primary=vec2u(pack4x8unorm(vec4f(n*.5+.5,1.)),pack4x8unorm(vec4f(sqrt(color),1.)));}
  let gloss=polish(m);let fres=gloss.y+(1.-gloss.y)*pow(clamp(1.+dot(dir,n),0.,1.),5.);
  origin=p+g*.00022;
  // Next event estimation from a rectangular softbox in directional space.
  let light=normalize(F.sun.xyz+(rand()-.5)*.65*F.sx.xyz+(rand()-.5)*.177*F.sy.xyz);
  let ndl=dot(n,light);
  if ndl>0.&&dot(g,light)>0.&&closest(origin,light,true).first==0xffffffffu{
   let spec=pow(max(dot(n,normalize(light-dir)),0.),2./(gloss.x*gloss.x));
   let direct=color*(1.-fres)*ndl+spec*gloss.y;
   radiance+=weight*direct*vec3f(1.5,1.41,1.33);
  }
  let prob=clamp(fres,.12,.88);
  if rand()<prob{
   dir=normalize(mix(reflect(dir,n),diffuse(n),gloss.x*gloss.x));
   weight*=fres/prob;
  }else{
   dir=diffuse(n);weight*=color*((1.-fres)/(1.-prob));
  }
  if dot(dir,g)<=0.{break;}
  if bounce>0{
   let rr=clamp(max(weight.x,max(weight.y,weight.z)),.15,.95);
   if rand()>rr{break;}
   weight/=rr;
  }
 }
 return min(radiance,vec3f(12.));
}
@compute @workgroup_size(8,8) fn render(@builtin(global_invocation_id) id:vec3u){
 let pix=id.xy+tile.xy;
 let dims=vec2u(u32(F.sx.w),u32(F.sy.w));
 if any(pix>=dims){return;}
 let k=pix.x+pix.y*dims.x;
 rng=(k*747796405u+u32(F.up.w)*2891336453u+37u)|1u;
 let jitter=vec2f(rand(),rand());
 let xy=((vec2f(pix)+jitter)/vec2f(dims)-.5)*vec2f(2.*F.fwd.w,-2.);
 let dir=normalize(F.fwd.xyz*F.eye.w+F.right.xyz*xy.x+F.up.xyz*xy.y);
 let value=path(F.eye.xyz,dir);
 if F.up.w==0.{guides[k]=primary;}
 let prior=select(sum[k],vec4f(0.),F.up.w==0.);
 sum[k]=prior+vec4f(value,1.);
}
@fragment fn resolve(@builtin(position) pix:vec4f)->@location(0) vec4f{
 let width=u32(F.sx.w);
 let pos=u32(pix.x)+u32(pix.y)*width;
 let value=plate[pos];
 let here=guide[pos];
 let normal=unpack4x8unorm(here.x);
 let color=unpack4x8unorm(here.y);
 let raw=value.xyz/max(value.w,1.);
 if here.x==0u{return vec4f(display(raw),1.);}
 // Feature-guided spatial reconstruction, using first-hit normal and pigment.
 // More samples bring back high frequencies without biasing subsequent paths.
 var total=vec3f(0.);
 var weight=0.;
 for(var j=-2;j<=2;j++){for(var i=-2;i<=2;i++){
  let q=vec2i(pix.xy)+vec2i(i,j);
  if any(q<vec2i(0))||any(q>=vec2i(i32(width),i32(F.sy.w))){continue;}
  let index=u32(q.x)+u32(q.y)*width;
  let G=guide[index];
  let dn=unpack4x8unorm(G.x)-normal;
  let dc=unpack4x8unorm(G.y)-color;
  let sample=plate[index];
  let c=sample.xyz/max(sample.w,1.);
  let delta=(c-raw)/(.2+raw);
  let luma=dot(delta,delta)*min(sample.w*.006,.33);
  let w=exp(-dot(dn,dn)*64.-dot(dc,dc)*110.-f32(i*i+j*j)*.238-luma);
  total+=w*c;weight+=w;
 }}
 let filtered=total/max(weight,.00001);
 return vec4f(display(mix(filtered,raw,.045+.74*smoothstep(10.,220.,value.w))),1.);
}
`;
 // All native resources belong to one viewer activation. Device destruction
 // cancels queued work on close. No compute background loop between frames.
 async function webgpu(cv,cfg,stop,message,failed){
  if(!navigator.gpu)throw Error('WebGPU가 지원되지 않아.');
  const adapter=await navigator.gpu.requestAdapter();
  if(stop())return;
  if(!adapter||adapter.info?.isFallbackAdapter)throw Error('WebGPU 장치를 찾지 못했어.');
  const device=await adapter.requestDevice();
  const q=device.queue,U=GPUBufferUsage,T=GPUTextureUsage;
  const fmt=navigator.gpu.getPreferredCanvasFormat(),ctx=cv.getContext('webgpu');
  let closed=false,w=cv.width,h=cv.height;
  const destroy=()=>{if(!closed){closed=true;device.destroy();ctx?.unconfigure()}};
  device.lost.then(info=>{if(!closed&&!stop())failed(Error('장치 연결 해제 · '+info.message))});
  device.onuncapturederror=e=>{if(!closed&&!stop()){e.preventDefault();failed(Error(e.error.message))}};
  try{
   if(stop()){destroy();return}
   if(!ctx)throw Error('WebGPU 캔버스 생성 실패');
   ctx.configure({device,format:fmt,alphaMode:'opaque'});
   function data(a,usage=U.STORAGE){
    const buffer=device.createBuffer({size:a.byteLength,usage:usage|U.COPY_DST});
    q.writeBuffer(buffer,0,a);return buffer;
   }
   const uniform=data(new Float32Array(36),U.UNIFORM);
   const marks=device.createTexture({size:[2048,1536],format:'rgba8unorm',usage:T.COPY_DST|T.TEXTURE_BINDING|T.RENDER_ATTACHMENT});
   q.copyExternalImageToTexture({source:cfg.sheet},{texture:marks},[2048,1536]);
   const bind=(p,items)=>device.createBindGroup({layout:p.getBindGroupLayout(0),entries:Object.entries(items).map(([n,v])=>({binding:+n,resource:v instanceof GPUBuffer?{buffer:v}:v}))});
   const module=device.createShaderModule({code:cfg.trace?traceWGSL:rasterWGSL});
   const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error');
   if(stop()){destroy();return}
   if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join(' / '));
   const compute=entryPoint=>device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint}});
   const render=(vs,fs,buffers=[],depth=false,format=fmt,count=1,blend)=>device.createRenderPipelineAsync({
    layout:'auto',vertex:{module,entryPoint:vs,buffers},
    fragment:fs?{module,entryPoint:fs,targets:[{format,blend}]}:undefined,
    depthStencil:depth?{format:'depth32float',depthWriteEnabled:depth!==2,depthCompare:'less'}:undefined,
    primitive:{topology:'triangle-list'},multisample:{count}
   });
   const out=()=>ctx.getCurrentTexture().createView();
   const pass=(enc,view,resolveTarget,depthTex,clear='clear')=>enc.beginRenderPass({colorAttachments:view?[{view,resolveTarget,loadOp:clear,storeOp:resolveTarget?'discard':'store',clearValue:[.36,.41,.52,1]}]:[],depthStencilAttachment:depthTex?{view:depthTex,depthLoadOp:'clear',depthStoreOp:'store',depthClearValue:1}:undefined});
   function full(enc,p,g){
    const top=pass(enc,out());top.setPipeline(p);top.setBindGroup(0,g);top.draw(3);top.end();
   }
   const verts=data(cfg.car.data,U.STORAGE|U.VERTEX);
   if(cfg.trace){
    const [r,p]=await Promise.all([compute('render'),render('screen','resolve')]);
    if(stop()){destroy();return}
    const bvh=cfg.tree,tri=data(bvh.indices),bounds=data(bvh.nodes);
    const sum=device.createBuffer({size:w*h*16,usage:U.STORAGE});
    const guides=device.createBuffer({size:w*h*8,usage:U.STORAGE});
    const dest=bind(p,{0:uniform,6:sum,9:guides});
    const tiles=[];
    // Small tiles and a bounded submit queue keep the UI responsive on
    // slower adapters, including at the largest still resolution.
    for(let y=0;y<h;y+=128)for(let x=0;x<w;x+=256){
     const offset=data(new Uint32Array([x,y,0,0]),U.UNIFORM);
     const group=bind(r,{0:uniform,1:marks.createView(),2:bounds,3:verts,4:tri,5:sum,7:offset,8:guides});
     tiles.push({group,nx:Math.ceil(Math.min(256,w-x)/8),ny:Math.ceil(Math.min(128,h-y)/8)});
    }
    return {destroy,copy(){const enc=device.createCommandEncoder();full(enc,p,dest);q.submit([enc.finish()])},async frame(sample){
     q.writeBuffer(uniform,0,camera(cfg,w,h,sample));
     for(let j=0;j<tiles.length;j+=4){
      if(stop()||closed)return;
      const enc=device.createCommandEncoder(),c=enc.beginComputePass();c.setPipeline(r);
      for(const o of tiles.slice(j,j+4)){
       c.setBindGroup(0,o.group);c.dispatchWorkgroups(o.nx,o.ny);
      }
      c.end();if(j+4>=tiles.length)full(enc,p,dest);
      q.submit([enc.finish()]);await q.onSubmittedWorkDone();
     }
    }};
   }
   const vec=(shaderLocation,offset=0)=>({format:'float32x4',offset,shaderLocation});
   const surface={arrayStride:48,attributes:[vec(0),vec(1,16),vec(2,32)]};
   const site={arrayStride:16,stepMode:'instance',attributes:[vec(3)]};
   const hdr='rgba16float',alpha={operation:'add',srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'};
   const [shadow,lit,leaves,sky,tone,cull,shower,rain]=await Promise.all([
    render('depthPass',null,[surface],true),
    render('surface','coat',[surface],true,hdr,4),
    render('grove','coat',[surface,site],true,hdr,4),
    render('screen','sky',[],2,hdr,4),render('screen','tone'),
    compute('cull'),compute('shower'),render('streak','rain',[null,site],2,hdr,4,{color:alpha,alpha})]);
   if(stop()){destroy();return}
   const image=(format,size=[w,h],sampleCount=1)=>device.createTexture({format,size,sampleCount,usage:T.RENDER_ATTACHMENT|(sampleCount===1?T.TEXTURE_BINDING:0)}).createView();
   const z=image('depth32float',[w,h],4),color=image(hdr,[w,h],4),resolved=image(hdr);
   const shadowMap=image('depth32float',[2048,2048]),sampler=device.createSampler({compare:'less-equal',magFilter:'linear',minFilter:'linear'});
   const bg=bind(sky,{0:uniform}),fg=bind(tone,{4:resolved}),light=bind(shadow,{0:uniform});
   const material={0:uniform,1:marks.createView(),2:shadowMap,3:sampler};
   const surf=bind(lit,material),wood=bind(leaves,material);
   const index=data(cfg.car.idx,U.INDEX);
   const {tree,sites,road}=cfg.map;
   const land=data(road,U.VERTEX);
   const argsInit=new Uint32Array([tree.length/12,0,0,0]);
   const grove=sites.length?data(tree,U.VERTEX):null;
   const plants=sites.length?data(sites,U.VERTEX|U.STORAGE):null;
   const args=data(argsInit,U.INDIRECT|U.STORAGE);
   const table=plants?bind(cull,{0:uniform,5:data(sites),6:plants,7:args}):null;
   const drops=data(new Float32Array(4096*4),U.VERTEX|U.STORAGE);
   const weather=bind(shower,{0:uniform,8:drops}),streaks=bind(rain,{0:uniform});
   const car=pass=>{pass.setVertexBuffer(0,verts);pass.setIndexBuffer(index,'uint32');pass.drawIndexed(cfg.car.idx.length)};
   let lastLight=null;
   return {destroy,copy(){const enc=device.createCommandEncoder();full(enc,tone,fg);q.submit([enc.finish()])},async frame(){
    q.writeBuffer(uniform,0,camera(cfg,w,h));
    const enc=device.createCommandEncoder();
    if(table||cfg.rain){
     const c=enc.beginComputePass();
     if(table){q.writeBuffer(args,0,argsInit);c.setPipeline(cull);c.setBindGroup(0,table);c.dispatchWorkgroups(Math.ceil(sites.length/256))}
     if(cfg.rain){c.setPipeline(shower);c.setBindGroup(0,weather);c.dispatchWorkgroups(64)}
     c.end();
    }
    if(lastLight!==cfg.lights){
     const cast=pass(enc,null,null,shadowMap);
     cast.setPipeline(shadow);cast.setBindGroup(0,light);car(cast);cast.end();lastLight=cfg.lights;
    }
    const base=pass(enc,color,resolved,z);
    base.setPipeline(sky);base.setBindGroup(0,bg);base.draw(3);
    base.setPipeline(lit);base.setBindGroup(0,surf);car(base);
    base.setVertexBuffer(0,land);base.draw(road.length/12);
    if(table){base.setPipeline(leaves);base.setBindGroup(0,wood);base.setVertexBuffer(0,grove);base.setVertexBuffer(1,plants);base.drawIndirect(args,0)}
    if(cfg.rain){base.setPipeline(rain);base.setBindGroup(0,streaks);base.setVertexBuffer(1,drops);base.draw(3,4096)}
    base.end();full(enc,tone,fg);q.submit([enc.finish()]);await q.onSubmittedWorkDone();
   }};
  }catch(e){destroy();throw e}
 }
 // A second *comparison pass*, never run alongside WebGPU or a live race.
 // Matching vertices, lens and 2048-depth map. Simplified GL lighting.
 function webgl(cv,cfg){
  const gl=cv.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true,alpha:false});
  if(!gl)throw Error('WebGL 2 장치 없음');
  const tracked=[];
  const own=(kind,obj)=>{tracked.push([kind,obj]);return obj};
  const destroy=()=>{for(const [kind,obj] of tracked)gl['delete'+kind](obj);tracked.length=0;gl.getExtension('WEBGL_lose_context')?.loseContext()};
  try{
   const program=own('Program',gl.createProgram());
   const head='#version 300 es\nprecision highp float;\nuniform vec4 f[9];uniform highp int phase;\n';
   for(const [stage,src] of [[gl.VERTEX_SHADER,`
layout(location=0) in vec4 P;
layout(location=1) in vec4 N;
layout(location=2) in vec4 C;
layout(location=3) in vec4 inst;
out vec3 p,n,col,d;
out vec2 cell;
flat out int m;
void main(){
 p=P.xyz;cell=vec2(N.w,C.w);
 if(phase==2){
  float species=floor(inst.w/64.),a=inst.x*2.17+inst.z*.69;
  p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*P.xz*(species<3.?.81:1.);
  p=p*mod(inst.w,64.)+inst.xyz;
  cell+=vec2(mod(species,4.),floor(species*.25));
 }
 n=N.xyz;col=C.xyz;m=int(P.w+.5);
 d=p-f[0].xyz;
 float z=dot(d,f[1].xyz);
 vec2 xy=vec2(dot(d,f[2].xyz)/f[1].w,dot(d,f[3].xyz))*f[0].w;
 gl_Position=phase==1?vec4(dot(p,f[5].xyz)/4.5,dot(p,f[6].xyz)/4.5,-dot(p,f[4].xyz)/5.5,1.):vec4(xy,z*1.00014-.08,z);
}`],[gl.FRAGMENT_SHADER,`
in vec3 p,n,col,d;
in vec2 cell;
flat in int m;
out vec4 result;
uniform sampler2D ink;
uniform highp sampler2DShadow depth;
void main(){
 if(phase==1){result=vec4(1.);return;}
 vec3 v=normalize(-d),L=f[4].xyz,N=normalize(dot(n,v)<0.?-n:n);
 vec3 R=reflect(-v,N),color=col;
 int role=m/32,k=m%32;
 if(m==64){vec4 leaf=texelFetch(ink,ivec2(cell*512.)+ivec2(0,512),0);if(leaf.a<.395)discard;color=leaf.rgb;}
 if(k==4&&f[7].z<.5){
  float y=p.y-f[7].w;
  if((role==22||role==10)&&p.z<-.48&&abs(y-.728-.29*(p.z+.75))<(f[7].y==2.?.1:.036))color=f[8].xyz;
  if((role==11||role==29)&&f[7].y==2.&&p.z>2.25)color=vec3(1.,.76,.068);
  vec2 a=vec2(-1.);
  if(role==9&&abs(p.x)>.45&&abs(p.z+.343)<.501){
   a=vec2(.5-sign(p.x)*(p.z+.343),.23-(y-.416-.054*(p.z+.34))*2.68);
   if(a.y>.49)a.x=-1.;
  }else if((role==10||role==22)&&p.z<-.45){
   a=vec2(.5-sign(p.x)*(p.z+.727)*1.61,.727-(y-.716-.178*(p.z+.724))*2.51);
   if(a.y<.48)a.x=-1.;
  }else if((role==11||role==29)&&y>.414){
   a=vec2(.5+p.x*2.21,.49+(p.z-1.14)*1.19);
   if(a.y<.49)a.x=-1.;
  }
  if(all(greaterThanEqual(a,vec2(0)))&&all(lessThan(a,vec2(1))))color=mix(color,vec3(.96),texture(ink,a*vec2(.5,.33333333)).r);
 }
 if(k==6)color=vec3(.13,.14,.17);
 vec3 base=m==60?vec3(.17,.184,.211):color*color;
 vec3 q=p+N*.0015;
 vec3 a=vec3(dot(q,f[5].xyz)/4.5,dot(q,f[6].xyz)/4.5,.5-dot(q,L)/11.);
 float shade=1.;
 if(max(abs(a.x),abs(a.y))<.999&&a.z>0.&&a.z<1.){
  shade=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)shade+=texture(depth,vec3(a.xy*.5+.5+vec2(i,j)/2048.,a.z-.00022))/9.;
 }
 float b=abs(dot(R,f[5].xyz));
 float lamp=4.5*smoothstep(.8,.85,R.y)*(1.-smoothstep(.22,.235,b))+2.4*smoothstep(.92,.934,b)*(1.-smoothstep(.074,.087,abs(R.y-.17)));
 vec3 env=f[4].w>.5?mix(vec3(.92,1.06,1.16),vec3(.11,.37,.77),sqrt(max(0.,R.y))):mix(vec3(.37,.4,.44),vec3(.061,.079,.118),smoothstep(-.3,.45,R.y))+lamp;
 vec2 gloss=k==4||k==6?vec2(.19,.21):k==14?vec2(.326,.111):k==15||k==16?vec2(.14,.65):m==60?vec2(.28,.22):vec2(.64,.04);
 float fres=gloss.y+(1.-gloss.y)*pow(max(0.,1.-dot(N,v)),5.);
 float spec=pow(max(0.,dot(N,normalize(v+L))),2./(gloss.x*gloss.x))*shade;
 vec3 c=base*(vec3(.279,.33,.39)*(.68+.32*N.y)+shade*max(dot(N,L),0.)*vec3(1.54,1.45,1.388))+
  mix(env,vec3(.34,.396,.48),gloss.x)*fres*.47+spec*gloss.y*1.15;
 if(m==60||m==61){
  vec2 o=max(vec2(0.),abs(p.xz)-vec2(.88,2.24));
  c*=1.-.66*exp(-dot(o,o)*6.);
 }
 c=mix(c,vec3(.75,.84,.92),smoothstep(40.,148.,length(d)));
 result=vec4(pow(c*(1.+.092*c)/(1.+.95*c),vec3(.45455)),1.);
}`]]){
    const s=own('Shader',gl.createShader(stage));gl.shaderSource(s,head+src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);
   }
   gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   const loc=n=>gl.getUniformLocation(program,n);
   const f=loc('f'),phase=loc('phase');
   function buffer(a,e=gl.ARRAY_BUFFER){
    const b=own('Buffer',gl.createBuffer());gl.bindBuffer(e,b);gl.bufferData(e,a,gl.STATIC_DRAW);return b;
   }
   const attr=(i,stride,offset)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,stride,offset)};
   const vertices=a=>{
    const vao=own('VertexArray',gl.createVertexArray());gl.bindVertexArray(vao);buffer(a);
    for(let i=0;i<3;i++)attr(i,48,i*16);return vao;
   };
   const {car,map}=cfg;
   const mesh=vertices(car.data);buffer(car.idx,gl.ELEMENT_ARRAY_BUFFER);
   const road=vertices(map.road);
   let trees;
   if(map.sites.length){trees=vertices(map.tree);buffer(map.sites);attr(3,16,0);gl.vertexAttribDivisor(3,1)}
   const tex=gl.TEXTURE_2D;
   const texture=()=>{const t=own('Texture',gl.createTexture());gl.bindTexture(tex,t);gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,gl.LINEAR);return t};
   gl.uniform1i(loc('ink'),0);gl.uniform1i(loc('depth'),1);
   texture();gl.texImage2D(tex,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cfg.sheet);
   gl.activeTexture(gl.TEXTURE1);const depth=texture();gl.texImage2D(tex,0,gl.DEPTH_COMPONENT32F,2048,2048,0,gl.DEPTH_COMPONENT,gl.FLOAT,null);
   gl.texParameteri(tex,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
   const fb=own('Framebuffer',gl.createFramebuffer());gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,tex,depth,0);
   gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('그림자 설정 실패');
   gl.enable(gl.DEPTH_TEST);
   const draw=v=>{gl.uniform1i(phase,v);gl.bindVertexArray(mesh);gl.drawElements(gl.TRIANGLES,car.idx.length,gl.UNSIGNED_INT,0)};
   let last=null;
   return {destroy,async frame(){
    gl.uniform4fv(f,camera(cfg,cv.width,cv.height));
    if(cfg.lights!==last){
     gl.bindTexture(tex,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);draw(1);
     gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(tex,depth);last=cfg.lights;
    }
    gl.viewport(0,0,cv.width,cv.height);gl.clearColor(...(cfg.track?[.765,.8,.86,1]:[.41,.45,.49,1]));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    draw(0);gl.bindVertexArray(road);gl.drawArrays(gl.TRIANGLES,0,map.road.length/12);
    if(trees){gl.uniform1i(phase,2);gl.bindVertexArray(trees);gl.drawArraysInstanced(gl.TRIANGLES,0,map.tree.length/12,map.sites.length/4)}
    gl.finish();if(gl.getError())throw Error('WebGL 출력 오류');
   }};
  }catch(e){destroy();throw e}
 }
 function open(captureFn,vehicle,index,number,pose,resume){
  const el=document.createElement('dialog');
  el.id='lens12';
  el.innerHTML=`<style>
  #lens12{width:min(1320px,96vw);max-width:96vw;max-height:97dvh;padding:0;border:1px solid #4a525e;background:#11151a;color:white;box-shadow:0 20px 80px #000a;border-radius:12px;overflow:auto;font:14px system-ui,sans-serif;}
  #lens12::backdrop{background:#020407d9}
  #lens12 header,#lens12 footer,#lens12 .lens12opts{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 18px;background:#171c23;}
  #lens12 b{font-size:18px;margin-right:auto;letter-spacing:.025em}
  #lens12 button,#lens12 select{height:35px;min-height:35px;color:#fafbff;background:#27303b;border:1px solid #414955;padding:0 10px;font:600 13px system-ui,sans-serif;border-radius:5px;cursor:pointer;}
  #lens12 button:disabled,#lens12 select:disabled{opacity:.55;cursor:auto}
  #lens12 button:hover:not(:disabled){background:#405164}
  #lens12 #snapshot12{background:#bef0df;color:#092c29;border-color:#bef0df}
  #lens12 label{display:flex;gap:7px;align-items:center;color:#bfcbdc;font-weight:500;font-size:12px}
  #lens12 .stage12{position:relative;display:grid;place-items:center;background:#090c10;min-height:230px;}
  #lens12 canvas{display:block;width:min(100%,107vh);height:auto;aspect-ratio:16/9;touch-action:none;cursor:grab}
  #lens12 .caption12{display:block;padding:12px 18px;line-height:1.6;color:#adbac8;font-size:12px}
  #lens12 output{color:#e3edf3;font-size:13px;font-variant-numeric:tabular-nums}
  #lens12 .load12{height:3px;background:#38424f}
  #lens12 #bar12{display:block;height:100%;background:#9ad5c2;transition:width .12s linear}
  #lens12 .status12{display:flex;flex-direction:column;gap:5px;flex:1;min-width:195px;}
  #lens12 small{color:#a3b4c5;font:12px system-ui,sans-serif}
  @media(max-width:650px){#lens12 .stage12{min-height:0}#lens12 header,#lens12 footer,#lens12 .lens12opts{padding:8px;gap:6px}#lens12 b{font-size:14px}}
  </style>
  <header><b></b><button id="leave12" autofocus>분석실로 돌아가기</button></header>
  <div class="lens12opts">
  <label>렌더러<select id="engine12"><option value="gpu">WebGPU</option><option value="gl">WebGL 2</option><option value="pt">WebGPU · 경로 추적</option></select></label>
  <label>배경<select id="scene12"><option value="lab">스튜디오</option><option value="circuit">서킷</option></select></label>
  <label>해상도<select id="size12"><option value="640">640 × 360</option><option value="1280" selected>1280 × 720</option><option value="1920">1920 × 1080</option></select></label>
  <label>샘플<select id="spp12"><option>4</option><option selected>16</option><option>64</option><option>256</option></select></label>
  <label>주광<input type="range" min="-180" max="180" step="1" id="light12" value="33" style="width:95px"></label>
  <label><input type="checkbox" id="rain12">빗방울</label>
  </div>
  <div class="stage12"></div><div class="load12"><span id="bar12"></span></div>
  <footer><div class="status12"><output id="status12" aria-live="polite"></output><small id="count12"></small></div>
  <button id="reset12">시점 초기화</button><button id="move12">회전</button><button id="snapshot12">PNG 저장</button></footer>
  <small class="caption12"></small>`;
  document.body.appendChild(el);el.showModal();
  const get=id=>el.querySelector('#'+id+'12'),status=t=>get('status').textContent=t;
  const eng=get('engine'),back=get('scene'),res=get('size'),samples=get('spp'),light=get('light'),rain=get('rain'),snap=get('snapshot'),move=get('move');
  const course=Grid.circuits[index];
  back.options[1].textContent='서킷 · '+course.city;
  el.querySelector('b').textContent=vehicle.design.name+'　/　렌더러 비교';
  let ended=false,job=0,ticket=0,renderer,cv,running=false,paused=false,requested=false;
  let spins=false,clock=0,last=0,traceCount=0,hold=false,bench=[];
  const cfg={vehicle,track:false,rain:false,run:0,trace:false,lights:.57,car:null};
  const supported=!!navigator.gpu;
  if(!supported){eng.value='gl';eng.options[0].disabled=eng.options[2].disabled=true}
  const framing=()=>{
   const b=vehicle.explode||[],spread=Math.max(0,...b);
   cfg.yaw=pose[0];cfg.pitch=Grid.clamp(pose[1],.015,1.51);
   cfg.dist=6.35+3.57*spread;
   cfg.center=[0,.5+.41*(b[1]||0)+.44*(b[3]||0),0];
  };
  framing();
  function clear(){
   job++;cancelAnimationFrame(ticket);ticket=0;renderer?.destroy();renderer=null;running=false;requested=false;
   snap.disabled=true;move.disabled=true;
  }
  function close(){
   if(ended)return;ended=true;clear();
   cfg.car=cfg.map=cfg.tree=cfg.sheet=cfg.paddock=null;
   if(el.open)el.close();el.remove();resume();
  }
  function fail(e,current=job){
   if(ended||current!==job)return;
   clear();
   console.warn('Study12',e.message);
   status('렌더링 중단 · '+e.message.slice(0,168));
   if(eng.value!=='gl'){
    eng.value='gl';begin(true);
   }else get('count').textContent='분석실로 돌아간 후 다시 시도해 줘.';
  }
  el.oncancel=e=>{e.preventDefault();close()};
  el.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}};
  get('leave').onclick=close;
  const fresh=()=>{traceCount=0;bench=[];paused=false;last=0;get('bar').style.width='0';buttons()};
  function buttons(){
   move.textContent=cfg.trace?traceCount>=+samples.value?'재촬영':paused?'계속 계산':'계산 중지':spins?'회전 멈춤':'회전';
  }
  function queue(){
   if(!renderer||ended||ticket)return;
   if(running){requested=true;return}
   ticket=requestAnimationFrame(frame);
  }
  async function frame(t){
   const current=job;ticket=0;
   if(!renderer||ended)return;
   const dt=Math.min(.06,(t-(last||t))/1000);
   if(spins)cfg.yaw+=dt*.3;
   if(last&&bench.length>=120)bench.shift();
   if(last&&t-last<160)bench.push(t-last);
   last=t;running=true;requested=false;
   cfg.run+=dt;
   const began=performance.now();
   const sample=traceCount;
   try{
    await renderer.frame(sample);
    if(ended||current!==job)return;
    running=false;
    if(requested){queue();return}
    snap.disabled=false;
    cv.dataset.frames=String((+cv.dataset.frames||0)+1);
    if(cfg.trace){
     if(!sample)clock=began;
     traceCount++;
     const done=traceCount>=+samples.value;
     get('bar').style.width=100*traceCount/+samples.value+'%';
     status((done?'계산 완료':paused?'계산 중지':'경로 추적')+'　'+traceCount+' / '+samples.value+' spp　·　'+((performance.now()-clock)/1000).toFixed(1)+'초');
     buttons();if(!done&&!paused)queue();
    }else{
     const fps=bench.length>8?'　·　'+(1000*bench.length/bench.reduce((a,b)=>a+b,0)).toFixed(1)+' fps':'';
     status((eng.value==='gl'?'WebGL 2':'WebGPU')+'　·　'+cv.width+' × '+cv.height+fps);
     get('bar').style.width='100%';
     if(spins||cfg.rain)queue();
    }
   }catch(e){fail(e,current)}
  }
  function refresh(){
   if(!renderer)return;
   fresh();snap.disabled=true;
   if(!hold||!cfg.trace)queue();
  }
  get('reset').onclick=()=>{framing();refresh()};
  move.onclick=()=>{
   if(cfg.trace){
    if(traceCount>=+samples.value)fresh();
    else paused=!paused;
    if(!paused)queue();else if(ticket){cancelAnimationFrame(ticket);ticket=0}
    if(paused)status('계산 중지　'+traceCount+' / '+samples.value+' spp');
   }else{spins=!spins;last=0;bench=[];queue()}
   buttons();
  };
  snap.onclick=async()=>{
   const v=cv,current=job;
   try{
    const copy=document.createElement('canvas');copy.width=v.width;copy.height=v.height;
    renderer.copy?.();copy.getContext('2d').drawImage(v,0,0);
    const blob=await new Promise(ok=>copy.toBlob(ok,'image/png'));
    if(ended||current!==job)return;
    if(!blob)throw Error('내보낼 수 없어.');
    const a=document.createElement('a');a.download='APEX-'+vehicle.design.name+'-'+eng.value+(cfg.trace?'-'+traceCount+'spp':'')+'.png';
    a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   }catch(e){status('저장 실패 · '+e.message)}
  };
  light.oninput=()=>{cfg.lights=+light.value*Math.PI/180;refresh()};
  rain.onchange=()=>{cfg.rain=rain.checked;refresh()};
  function controls(v){
   v.onpointerdown=e=>{v.setPointerCapture(e.pointerId);hold=true};
   v.onpointermove=e=>{
    if(!v.hasPointerCapture(e.pointerId))return;
    cfg.yaw+=e.movementX*.008;cfg.pitch=Grid.clamp(cfg.pitch+e.movementY*.008,.015,1.51);
    if(!cfg.trace)refresh();
   };
   v.onlostpointercapture=()=>{hold=false;refresh()};
   v.onwheel=e=>{e.preventDefault();cfg.dist=Grid.clamp(cfg.dist*Math.exp(e.deltaY*.001),1.35,12);refresh()};
  }

  async function begin(fallback=false){
   clear();const current=job,stopped=()=>ended||current!==job;
   cfg.trace=eng.value==='pt';
   if(cfg.trace)back.value='lab';
   cfg.track=back.value==='circuit';cfg.rain=rain.checked&&cfg.track&&eng.value==='gpu';
   if(!cfg.rain)rain.checked=false;
   back.disabled=cfg.trace;samples.disabled=!cfg.trace;rain.disabled=eng.value!=='gpu'||!cfg.track;
   spins=false;fresh();hold=false;
   const message=msg=>{if(!stopped())status(msg)};
   const notice=fallback||!supported?'WebGPU를 쓸 수 없어 WebGL 2로 전환했어. ':'';
   el.querySelector('.caption12').textContent=notice+(cfg.trace?
    '현재 차량 형상의 삼각형을 따라 빛을 최대 4회 추적해. 샘플 수가 높을수록 노이즈가 줄어들어. 드래그를 놓으면 새 구도로 계산을 시작해.':
    '드래그로 회전 · 휠로 확대. 두 모드가 같은 차량과 카메라를 사용해. 서킷은 선택 지역 일부만 표시해. 가동 부품은 입장 당시 자세로 고정돼. 회전 중 수치는 이 화면의 표시 속도야.');
   const v=cv=document.createElement('canvas');v.width=+res.value;v.height=v.width*9/16;
   v.setAttribute('aria-label','차량 렌더링 결과');controls(v);
   el.querySelector('.stage12').replaceChildren(v);
   message('형상 준비 중…');get('count').textContent='';
   await raf();await raf();if(stopped())return;
   try{
    cfg.car??=captureFn();
    cfg.sheet??=digitSheet(vehicle,number);
    await raf();if(stopped())return;
    if(cfg.track){
     message('서킷 메시 준비 중…');cfg.map=cfg.paddock??=scene(Grid.course(index));
    }else cfg.map=scene(null);
    if(cfg.trace&&!cfg.tree){
     message('광선 교차 구조 생성 중…');await raf();if(stopped())return;
     cfg.tree=hierarchy(cfg.car.data,cfg.car.idx);
    }
    const tri=cfg.car.idx.length/3;
    get('count').textContent='차량 '+tri.toLocaleString()+' TRI'+(cfg.trace?'　·　BVH '+(cfg.tree.nodes.length/8).toLocaleString()+' 노드':cfg.track?'　·　서킷 '+(cfg.map.road.length/36).toLocaleString()+' TRI　·　수목 '+cfg.map.sites.length/4:'');
    message('렌더링 시작 중…');
    const engine=eng.value==='gl'?webgl(v,cfg):await webgpu(v,cfg,stopped,message,e=>fail(e,current));
    if(stopped()){engine?.destroy();return}
    renderer=engine;move.disabled=false;queue();
   }catch(e){fail(e,current)}
  }
  eng.onchange=back.onchange=res.onchange=()=>begin();
  samples.onchange=refresh;
  begin();return {close};
 }
 return {capture,open};
})();

