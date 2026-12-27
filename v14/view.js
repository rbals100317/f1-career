// APEX SHIFT · renderer, frame resources and draw queues. No simulation writes.
"use strict";
globalThis.RaceView=(()=>{
 const {unit,cross,sub,add,scale,Mesh}=Model,{clamp,mix,wrap,teams}=Grid;
 // Scored cars stop integrating at the timing loop. Continue their visual
 // travel on the road, using the actual crossing time before time penalties.
 // The shared speed curve keeps the order stable. No change to race state.
 function runOut14(s,v){
  if(v.player||v.ghost||v.out)return 0;
  const line=v.finish?v.lapStart:v.crossing14;
  if(!(line>0))return 0;
  const seconds=Math.max(0,s.time-line);
  return 47*seconds+102*(1-Math.exp(-seconds/3));
 }
 const presets=[
  {width:1280,dpr:.86,range:335,tree:136,depth:0,radius:0,mirror:0,budget:72},
  {width:1600,dpr:1,range:515,tree:225,depth:1024,radius:32,mirror:.33,budget:155},
  {width:1920,dpr:1.25,range:736,tree:325,depth:2048,radius:44,mirror:.5,budget:260},
  {width:3200,dpr:2,range:1025,tree:495,depth:3072,radius:64,mirror:.67,budget:480},
  {width:3840,dpr:2,range:1240,tree:668,depth:4096,radius:83,mirror:.83,budget:690},
  {width:4096,dpr:2.5,range:1390,tree:780,depth:4096,radius:90,mirror:1,budget:960}
 ];
 const worldUp=[0,1,0],xyz=a=>[a.x,a.y,a.z],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 // The cache stores immutable CPU records, keyed by the production revision
 // rather than individual events. Track-specific ducts remain on the live rig.
 const geometry=new Map();
 let bytes12=0;
 function saveMesh12(key,m){
  if(!geometry.has(key)){
   geometry.set(key,m);bytes12+=m.data.byteLength+m.indices.byteLength;
   while(bytes12>152*1048576&&geometry.size>1){
    const [k,v]=geometry.entries().next().value;
    geometry.delete(k);bytes12-=v.data.byteLength+v.indices.byteLength;
   }
  }
  return m;
 }
 function meshFor(lod,team,round=0){
  team??=2;
  lod=Fleet14.resolve(team,round,lod);
  const key=key12(lod,team,round);
  if(geometry.has(key)){
   const g=geometry.get(key);geometry.delete(key);geometry.set(key,g);return g;
  }
  return saveMesh12(key,Fleet14.geometry(lod,team,round));
 }
 const key12=(lod,team,round)=>Fleet14.token(team,Fleet14.stage(team,round),lod);
 const attributes='ink14 bank13 detail13 bankMask13 focus13 aggregate12 grain12 plane12 hotel11 samples11 scanReady nearMap nearArea hdr11 probeHDR probeCenter flow11 cameraOffset wallHit noseShift benchLight bayLight eye right up forward lens rain night dusk time sunDir dash sheet ghost radius shadowMap albedoMap normalMap foliage crowd reflectionMap resolution shadowStep lightX lightY shadowOrigin forest desert mirrored mirrorY wetPlane studio camMode environmentMap chassis surfaceState liveries courseLength useProbe lights[0]'.split(' ');
 function init(canvas,s,quality=2){
  if(!Number.isInteger(quality)||!presets[quality])quality=2;
  const cinema=quality===5;
  if(cinema&&!s.garage&&!s.photo9)quality=4;
  const cfg={...presets[quality]} ,studioOnly=!!s.garage;
  const display9=s.vision||{};
  if(display9.shadow9){
   cfg.depth=[0,0,1024,2048,4096][display9.shadow9];cfg.radius=cfg.radius||34;
  }
  if(display9.reflection9)cfg.mirror=[0,0,.5,.75][display9.reflection9];
  if(display9.distance9)cfg.range=[0,330,520,740,1025][display9.distance9];
  cfg.budget=Math.round(cfg.budget*([1,0,.5,1][display9.particles9]??1));

  const requested13=globalThis.engine13??display9.engine13??globalThis.GPU13?.preference??0;
  const native13=requested13>0&&globalThis.GPU13?.ready&&canvas.getContext('webgpu');
  let gl=!native13&&canvas.getContext('webgl2',{alpha:studioOnly,antialias:display9.aa9?display9.aa9===2:quality!==0,powerPreference:'high-performance',premultipliedAlpha:false});
  if(!gl&&!native13)return legacy(canvas,s,quality);
  const G=gl,arr=G.ARRAY_BUFFER,T=G.TEXTURE_2D,A=G.TEXTURE_2D_ARRAY;
  let closeWorker=null,disposed=false,stats={draws:0,triangles:0,cars:0,trees:0,buffers:0,textureMiB:0};
  const gpu=native13?GPU13.create(native13,s,quality,cfg,stats,requested13===2):null;
  if(!gpu){
   stats.engine13='WebGL 2';
   if(requested13>0)stats.fallback13=globalThis.GPU13?.reason||'GPU 초기화 대기 중';
  }
  let surfaces13;
  const keep=[],allocate=(name)=>{
   const object=G['create'+name]();keep.push([name,object]);return object;
  };
  function destroy(){
   if(disposed)return;
   disposed=true;closeWorker?.terminate();closeWorker=null;
   if(gpu){gpu.destroy();return}
   surfaces13?.stop();
   for(let [k,r] of keep.reverse())G['delete'+k](r);
   keep.length=0;stats.buffers=0;stats.textureMiB=0;
   G.getExtension('WEBGL_lose_context')?.loseContext();
  }
  function shader(kind,src,defs){
   const sh=G.createShader(kind);
   G.shaderSource(sh,src.replace('#version 300 es','#version 300 es\n#define QUALITY '+quality+'\n'+defs));
   G.compileShader(sh);return sh;
  }
  function link(v,f,defs=''){
   const p=allocate('Program'),a=shader(G.VERTEX_SHADER,v,defs),b=shader(G.FRAGMENT_SHADER,f,defs);
   G.attachShader(p,a);G.attachShader(p,b);G.linkProgram(p);return {p,a,b};
  }
  function finish(u){
   if(!G.getProgramParameter(u.p,G.LINK_STATUS)){
    const reason=G.getShaderInfoLog(u.a)+' '+G.getShaderInfoLog(u.b)+' '+G.getProgramInfoLog(u.p);
    G.deleteShader(u.a);G.deleteShader(u.b);destroy();throw Error(reason);
   }
   G.deleteShader(u.a);G.deleteShader(u.b);G.useProgram(u.p);
   for(const id of attributes)u[id]=G.getUniformLocation(u.p,id);
   u.place=G.getUniformLocation(u.p,'place');if(u.ink14)G.uniform1i(u.ink14,5);
   for(const [index,id] of ['sheet','albedoMap','normalMap','shadowMap','foliage','crowd','reflectionMap','environmentMap','chassis','surfaceState','liveries','samples11','aggregate12','bank13','nearMap','detail13'].entries())if(id)G.uniform1i(u[id],index);
   return u;
  }
  if(!gpu){
  var linkStart13=performance.now(),L=Lighting,scene=link(L.vert,L.frag),car=link(L.vert,L.frag,'#define CAR'),
   sky=link(L.skyVS,L.skyFS),leaf=link(L.vert,L.frag,'#define LEAVES'),fx=link(L.fxVS,L.fxFS),
   cast=link(L.vert,L.shadowFS,'#define SHADOW'),castLeaf=link(L.vert,L.shadowFS,'#define SHADOW\n#define LEAVES'),castCar=link(L.vert,L.shadowFS,'#define SHADOW\n#define CAR');
  stats.shaderSubmit13=performance.now()-linkStart13;var textureStart13=performance.now();
  // Leave compilation running while preparing static textures.
  var anisotropic=G.getExtension('EXT_texture_filter_anisotropic');
  var bind=function(n,texture,type=T){
   G.activeTexture(G.TEXTURE0+n);G.bindTexture(type,texture);
  }
  var sampler=function(n,type=T){
   const tex=allocate('Texture');bind(n,tex,type);return tex;
  }
  var param=function(name,val,type=T){G.texParameteri(type,G[name],G[val])}
  var filter=function(type,mip=true,clampEdge=false){
   param('TEXTURE_MAG_FILTER','LINEAR',type);param('TEXTURE_MIN_FILTER',mip?'LINEAR_MIPMAP_LINEAR':'LINEAR',type);
   if(clampEdge)for(const axis of ['S','T'])param('TEXTURE_WRAP_'+axis,'CLAMP_TO_EDGE',type);
   if(mip&&anisotropic&&quality>0)G.texParameterf(type,anisotropic.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(G.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT),[1,2,8,12,16,16][quality]));
  }
  var bitmap=function(i,b){
   sampler(i);G.texImage2D(T,0,G.RGBA8,G.RGBA,G.UNSIGNED_BYTE,b);
   G.generateMipmap(T);filter(T);stats.textureMiB+=b.width*b.height*4/786432;
  }
  // Allocate a complete neutral sampler before the decoded bundle becomes available.
  var scanned=sampler(11,A);
  var mapsReady=false,linear=false,probePass=false,probeCenter=[0,0,0],phase=null,offset11=[0,0],localWater=0;
  G.texImage3D(A,0,G.RGBA8,1,1,1,0,G.RGBA,G.UNSIGNED_BYTE,null);filter(A,false);
  var uploadScans=function(){
   if(disposed||!quality||mapsReady||!globalThis.Scan11?.bitmaps)return;
   const images=Scan11.bitmaps;
   const size=quality===1?512:1024;
   const staging=document.createElement('canvas');staging.width=staging.height=size;
   const ctx=staging.getContext('2d');
   bind(11,scanned,A);
   G.texImage3D(A,0,G.RGBA8,size,size,images.length,0,G.RGBA,G.UNSIGNED_BYTE,null);
   for(let i=0;i<images.length;i++){
    let source=images[i];if(size<1024){ctx.drawImage(source,0,0,size,size);source=staging}
    G.texSubImage3D(A,0,0,0,i,size,size,1,G.RGBA,G.UNSIGNED_BYTE,source);
   }
   G.generateMipmap(A);filter(A);mapsReady=true;stats.scans=images.length;stats.textureMiB+=size*size*images.length*4/786432;
  }
  uploadScans();
  surfaces13=Surface.stream13(G,quality,s,allocate,stats);
  var tex=Surface.materials();
  for(let k=1;k<=2;k++){
   sampler(k,A);G.texImage3D(A,0,G.RGBA8,tex.dim,tex.dim,tex.layers,0,G.RGBA,G.UNSIGNED_BYTE,k===1?tex.albedo:tex.packed);
   G.generateMipmap(A);filter(A);stats.textureMiB+=tex.dim*tex.dim*tex.layers*4/786432;
  }
  var typeScale12=quality>=3&&G.getParameter(G.MAX_TEXTURE_SIZE)>=4096?2:1;
  bitmap(0,World.atlas(s.opts.number,typeScale12));stats.typePixels=1024*typeScale12;
  var marks=Detail12.print(G.getParameter(G.MAX_TEXTURE_SIZE)>=4096?quality:Math.min(quality,2),s.opts);bitmap(10,marks);stats.decal12=marks.width;
  // Unit five is a regular 2-D crowd map in the world pass and an
  // independent 2-D array in the car pass. There is no additional sampler cost.
  var print14=sampler(5,A),pw14=quality>=2?2048:1024,ph14=pw14/2;
  G.texImage3D(A,0,G.RGBA8,pw14,ph14,10,0,G.RGBA,G.UNSIGNED_BYTE,null);
  const uploadInk14=(map,i)=>{
   if(map.width!==pw14){let c=document.createElement('canvas');c.width=pw14;c.height=ph14;c.getContext('2d').drawImage(map,0,0,pw14,ph14);map=c}
   G.texSubImage3D(A,0,0,0,i,pw14,ph14,1,G.RGBA,G.UNSIGNED_BYTE,map);
  };
  Fleet14.livery.forEach(uploadInk14);
  var syncInk14=Fleet14.trackInk((map,i)=>{
   const active=G.getParameter(G.ACTIVE_TEXTURE);
   bind(5,print14,A);uploadInk14(map,i);G.generateMipmap(A);
   G.activeTexture(active);
  });
  G.generateMipmap(A);filter(A,true,true);stats.wrap14=pw14;stats.textureMiB+=pw14*ph14*40/786432;
  var pump12=Detail12.surfaces(G,quality,studioOnly,allocate,stats);var grain12=0;
  if(!studioOnly){bitmap(4,Surface.foliage());bitmap(5,Surface.crowd())}
  // Fallback textures keep all active samplers complete during the offscreen passes.
  var blank=sampler(6);G.texImage2D(T,0,G.RGBA,1,1,0,G.RGBA,G.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));filter(T,false);
  if(studioOnly){bind(4,blank);bind(5,blank)}
  var dim=!cfg.depth?2:Math.min(studioOnly?Math.min(3072,cfg.depth):cfg.depth,G.getParameter(G.MAX_TEXTURE_SIZE));
  var shadowTex=sampler(3);G.texImage2D(T,0,G.DEPTH_COMPONENT24,dim,dim,0,G.DEPTH_COMPONENT,G.UNSIGNED_INT,null);
  filter(T,false,true);param('TEXTURE_COMPARE_MODE','COMPARE_REF_TO_TEXTURE');param('TEXTURE_COMPARE_FUNC','LEQUAL');
  var shadowFbo=allocate('Framebuffer');G.bindFramebuffer(G.FRAMEBUFFER,shadowFbo);
  G.framebufferTexture2D(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,T,shadowTex,0);G.drawBuffers([G.NONE]);G.readBuffer(G.NONE);
  var canCast=G.checkFramebufferStatus(G.FRAMEBUFFER)===G.FRAMEBUFFER_COMPLETE&&dim>2;
  stats.textureMiB+=dim*dim/262144;
  G.bindFramebuffer(G.FRAMEBUFFER,null);
  var nearSize=canCast&&!studioOnly&&quality>=2?Math.min(dim,[2,2,1024,2048,3072,4096][quality]):2;
  var nearTex=sampler(14),nearFB=allocate('Framebuffer');
  G.texImage2D(T,0,G.DEPTH_COMPONENT24,nearSize,nearSize,0,G.DEPTH_COMPONENT,G.UNSIGNED_INT,null);
  filter(T,false,true);param('TEXTURE_COMPARE_MODE','COMPARE_REF_TO_TEXTURE');param('TEXTURE_COMPARE_FUNC','LEQUAL');
  G.bindFramebuffer(G.FRAMEBUFFER,nearFB);G.framebufferTexture2D(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,T,nearTex,0);
  G.drawBuffers([G.NONE]);G.readBuffer(G.NONE);
  var nearLive=nearSize>2&&G.checkFramebufferStatus(G.FRAMEBUFFER)===G.FRAMEBUFFER_COMPLETE;
  G.bindFramebuffer(G.FRAMEBUFFER,null);stats.textureMiB+=nearSize*nearSize/262144;
  var nearRadius=quality>2?10:7.5;
  var nearOrigin=[0,0,0];
  stats.shadowMaps=[dim,nearLive?nearSize:0];
  // Environment capture. Initial six faces are followed by one amortized
  // update per frame. Vehicle paint samples mip levels by roughness.
  var cube=G.TEXTURE_CUBE_MAP,side0=G.TEXTURE_CUBE_MAP_POSITIVE_X;
  var probeSize=[null,1,128,256][display9.reflection9]??[1,64,128,256,384,512][quality];
  var probeHDR=quality>=2&&!!G.getExtension('EXT_color_buffer_float');
  stats.cube=probeSize;stats.probeHDR=probeHDR;
  var probe=sampler(7,cube),probeDepth=allocate('Renderbuffer'),probeFB=allocate('Framebuffer');
  for(let i=0;i<6;i++)G.texImage2D(side0+i,0,probeHDR?G.RGBA16F:G.RGBA8,probeSize,probeSize,0,G.RGBA,probeHDR?G.HALF_FLOAT:G.UNSIGNED_BYTE,null);
  G.generateMipmap(cube);filter(cube,true,true);
  G.bindRenderbuffer(G.RENDERBUFFER,probeDepth);
  G.renderbufferStorage(G.RENDERBUFFER,G.DEPTH_COMPONENT16,probeSize,probeSize);
  G.bindFramebuffer(G.FRAMEBUFFER,probeFB);
  G.framebufferRenderbuffer(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,G.RENDERBUFFER,probeDepth);
  G.framebufferTexture2D(G.FRAMEBUFFER,G.COLOR_ATTACHMENT0,side0,probe,0);
  var useProbe=probeSize>1&&G.checkFramebufferStatus(G.FRAMEBUFFER)===G.FRAMEBUFFER_COMPLETE;
  G.bindFramebuffer(G.FRAMEBUFFER,null);
  stats.textureMiB+=probeSize*probeSize*(probeHDR?66:34)/1048576;
  var waterFbo=allocate('Framebuffer'),waterTex=allocate('Texture'),waterDepth=allocate('Renderbuffer');
  var rw=0,rh=0,canReflect=false;
  var resizeWater=function(w,h){
   if(rw===w&&rh===h)return;
   stats.textureMiB+=(w*h-rw*rh)*7.34/1048576;rw=w;rh=h;
   G.bindFramebuffer(G.FRAMEBUFFER,waterFbo);bind(6,waterTex);
   G.texImage2D(T,0,G.RGBA8,rw,rh,0,G.RGBA,G.UNSIGNED_BYTE,null);filter(T,true,true);
   G.framebufferTexture2D(G.FRAMEBUFFER,G.COLOR_ATTACHMENT0,T,waterTex,0);
   G.bindRenderbuffer(G.RENDERBUFFER,waterDepth);G.renderbufferStorage(G.RENDERBUFFER,G.DEPTH_COMPONENT16,rw,rh);
   G.framebufferRenderbuffer(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,G.RENDERBUFFER,waterDepth);
   canReflect=G.checkFramebufferStatus(G.FRAMEBUFFER)===G.FRAMEBUFFER_COMPLETE;
   bind(6,blank);G.bindFramebuffer(G.FRAMEBUFFER,null);
  }
  }else{
   canCast=!!cfg.depth;dim=cfg.depth||1;nearSize=1;nearRadius=1;nearOrigin=[0,0,0];localWater=0;
  }
  // Static vertex arrays, dynamic per-instance streams reused across all passes.
  function ptr(i,n,stride,offset,div=0){
   G.enableVertexAttribArray(i);G.vertexAttribPointer(i,n,G.FLOAT,false,stride*4,offset*4);G.vertexAttribDivisor(i,div);
  }
  function buffer(data,dynamic=false){
   const b=allocate('Buffer');G.bindBuffer(arr,b);stats.buffers++;
   G.bufferData(arr,data,dynamic?G.DYNAMIC_DRAW:G.STATIC_DRAW);return b;
  }
  function upload(input,type='world',count=0){
   if(gpu)return gpu.upload(input,type,count);
   const vao=allocate('VertexArray');G.bindVertexArray(vao);
   const data=input.data||input,screen=type==='screen',n=input.indices?.length??data.length/(screen?2:12);
   let indexType=0,elem,edits,axisBuffer,pbrBuffer;
   if(input.indices){
    elem=allocate('Buffer');G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,elem);stats.buffers++;
    G.bufferData(G.ELEMENT_ARRAY_BUFFER,input.indices,G.STATIC_DRAW);
    indexType=input.indices instanceof Uint16Array?G.UNSIGNED_SHORT:G.UNSIGNED_INT
   }
   const buf=buffer(data instanceof Float32Array?data:new Float32Array(data));
   if(screen)ptr(0,2,2,0);else for(let i=0;i<4;i++)ptr(i,3,12,i*3);
   if(input.edits){edits=buffer(input.edits);ptr(12,4,4,0)}
   if(input.axes){axisBuffer=buffer(input.axes);ptr(13,3,3,0)}
   if(input.pbr){pbrBuffer=buffer(input.pbr);ptr(14,3,3,0)}
   let instances;
   if(count){
    const blocks=type==='tree'?2:8;
    instances=buffer(count*blocks*16,true);
    for(let j=0;j<blocks;j++)ptr(4+j,4,blocks*4,4*j,1);
   }
   let ranges=input.sections?.map((v,i)=>({...v,end:input.sections[i+1]?.start??n}));
   G.bindVertexArray(null);return {vao,n,ranges,elem,edits,axisBuffer,pbrBuffer,instances,buf,count:0,indexType};
  }
  if(!gpu){stats.textureSetup13=performance.now()-textureStart13;const now=performance.now();[scene,car,sky,leaf,fx,cast,castLeaf,castCar].forEach(finish);stats.shaderWait13=performance.now()-now}
  const quad=!gpu&&upload([-1,-1,3,-1,-1,3],'screen'),env={};
  const film=!gpu&&globalThis.Film11?.create(G,allocate,quality,quad,display9,stats);
  function begin(){
   linear=!!film?.start(W,H,!!phase);
   bind(14,nearTex);
   if(phase&&!linear)throw Error('HDR accumulation unavailable');
  }
  // Object-space sampling avoids transforming extra vertices in the moving depth pass.
  const fx12={centers:new Float32Array(32),motion:new Float32Array(32),pipes:new Float32Array(32),n:0,air:0,t:0};
  function project12(a,z,h,v){
   const rel=sub(a,eye);rel[1]+=.48;
   const D=dot(rel,forward);
   if(D<.48||D>62.){h.age=-1;return}
   const u=.5+.5*lx*dot(rel,right)/D,w=.5+.5*ly*dot(rel,up)/D;
   const skip=dt<.001||dt>.066||Math.abs(h.age-last)>.002||!Number.isFinite(h.u);
   const rate=.005/Math.max(.006,dt);
   const du=skip?0:clamp((u-h.u)*rate,-.003,.003),dv=skip?0:clamp((w-h.w)*rate,-.004,.004);
   h.u=u;h.w=w;h.age=s.time+visualDT;
   if(u<-.22||w<-.2||u>1.22||w>1.2)return;
   let j=fx12.n;
   if(j===8){let far=D;
    for(let i=0;i<8;i++)if(fx12.centers[4*i+2]>far){j=i;far=fx12.centers[i*4+2]}
    if(j===8)return;
   }else fx12.n++;
   const k=j*4;
   fx12.centers.set([u,w,D,Math.abs(dot(z,forward))],k);
   fx12.motion.set([du,dv,lx*.64/D,ly*.387/D],k);
   // Position the plume slightly downstream. Health, fuel flow and rpm gate heat.
   const plume=sub(rel,scale(z,2.94));plume[1]+=.088;
   const dp=Math.max(.1,dot(plume,forward)),p=v.powertrain;
   const heat=dp>1&&p&&v.fuel>0?clamp((p.rpm-2800)/8200,0,1)*(.2+.8*(v.throttle||0))*(v.health?.ice??1)*(1-.7*s.wet):0;
   fx12.pipes.set([.5+.5*lx*dot(plume,right)/dp,.5+.5*ly*dot(plume,up)/dp,dp,heat],k);
  }
  function finishFilm(){
   if(linear)film.finish(studioOnly?1.01:1.01+night*.11+underground*.43-.037*dusk,
    studioOnly||s.photo9||s.review||camMode===2?0:clamp(((s.me?.v||0)-49)/44,0,1),ly,dt,phase,studioOnly||s.photo9||quality<2?null:fx12);
   linear=false;bind(14,nearTex);
  }
  let grove=[],lux=[],biome11;
  const site=CircuitSite.sites[s.t.code];
  let roadN=worldUp,roadD=0,oldView12=null;
  let portMirror=false,underground=0;
  if(!studioOnly){
   const build=performance.now(),map=World.makeTrack(s.t,quality);stats.circuitCPU13=performance.now()-build;const copy13=performance.now();
   grove=map.trees.sites;lux=map.detail.lights;biome11=map.trees.biome11;
   for(let k in map)env[k]=upload(map[k]);stats.circuitUpload13=performance.now()-copy13;
  }
  const shadowGeo=new Mesh();
  shadowGeo.quad([-1.415,.024,-3.08],[1.415,.024,-3.08],[1.415,.024,3.03],[-1.415,.024,3.03],'#000000',8);
  const treeGeo=new Mesh();
  treeGeo.quad([-.5,1,0],[.5,1,0],[.5,0,0],[-.5,0,0],'#eeeeee',23);
  const maxCars=24,group=(raw,level)=>({level,mesh:upload(raw,'car',maxCars),data:new Float32Array(maxCars*32),n:0});
  // Generate and upload the close mesh before the first driving frame. When two
  // cars first cross the 4 m threshold, generating L0 in collect() stalls the grid.
  const nearEnabled=quality>1&&display9.detail9!==1;
  const roster=new Set((s.cars||[]).map(v=>v.team).filter(Number.isInteger));
  const home=s.me?.team??2,event=s.t?.i??0;
  const models=[],base=new Map(),custom=new Map(),loading=new Set();
  let gpuBytes=0,noWorker=false;
  function release(g){
   const m=g.mesh;
   if(gpu){gpu.release(m);models.splice(models.indexOf(g),1);return}
   for(const r of [m.vao,m.elem,m.edits,m.axisBuffer,m.pbrBuffer,m.instances,m.buf]){
    if(!r)continue;
    const i=keep.findIndex(x=>x[1]===r);
    if(i>=0){const [[k,obj]]=keep.splice(i,1);G['delete'+k](obj);if(k==='Buffer')stats.buffers--}
   }
   models.splice(models.indexOf(g),1);
  }
  function buildCar(team,lod,round,key){
   const start13=performance.now(),m=meshFor(lod,team,round),copy13=performance.now(),g=group(m,lod);stats.mesh13=(stats.mesh13||0)+copy13-start13;stats.upload13=(stats.upload13||0)+performance.now()-copy13;
   g.bytes=m.data.byteLength+m.indices.byteLength;g.team=team;gpuBytes+=g.bytes;
   g.source14=m.revision;g.stage14=m.stage;stats.asset14={team,round,lod,stage:m.stage,revision:m.revision,components:m.components,triangles:m.indices.length/3};
   stats.fleet14??={};stats.fleet14[team+'-'+m.stage+'-'+lod]=m.indices.length/3;
   models.push(g);base.set(key,g);
   // Studio turntables may visit 10 teams × 22 rounds without reloading.
   const budget=(studioOnly?130:258)*1048576;
   if(gpuBytes>budget)for(const [id,last]of base){
    if(last!==g&&(!last.n&&(studioOnly||last.level<2&&last.team!==home))){
     base.delete(id);release(last);gpuBytes-=last.bytes;
     if(gpuBytes<=budget)break;
    }
   }
   stats.vehicleMiB=gpuBytes/1048576;
   return g;
  }
  if(!studioOnly){
   const start=performance.now();
   for(const team of roster){
    if(globalThis.Parts10?.get(team))continue;
    if(team===home)Fleet14.preload(team,event,nearEnabled&&quality>=3?0:1);
    for(const lod of [2,3,4,5])buildCar(team,lod,event,key12(lod,team,event));
   }
   stats.carInitMs=performance.now()-start;
  }
  function useCar(team,lod,round=event,dist=Infinity){
   team??=home;
   (gpu?gpu.syncInk14:syncInk14)(team);
   const imported=globalThis.Parts10?.get(team);
   let pool=custom.get(team);
   if(pool&&pool.source!==imported){
    for(const group of pool.lods.values())release(group);
    custom.delete(team);pool=null;
   }
   if(imported){
    if(!pool){pool={source:imported,lods:new Map()};custom.set(team,pool)}
    const asset=globalThis.Parts10.get(team,lod),k=asset.lod??0;
    if(!pool.lods.has(k)){
     const g=group(asset,k);g.source14=asset.revision;g.stage14='custom';g.team=team;
     models.push(g);pool.lods.set(k,g);
    }
    return pool.lods.get(k);
   }
   if(!studioOnly&&team!==home&&nearEnabled&&dist<10)lod=Math.min(lod,1);
   // GPU storage outlives the raw high-detail LRU. Reuse it after camera cuts.
   if(lod<=1){
    const cached=base.get(key12(lod,team,round));
    if(cached){base.delete(key12(lod,team,round));base.set(key12(lod,team,round),cached);return cached;}
   }
   lod=Fleet14.resolve(team,round,lod);
   const key=key12(lod,team,round);
   const priorMesh=base.get(key);
   if(priorMesh&&studioOnly){base.delete(key);base.set(key,priorMesh)}
   return priorMesh||buildCar(team,lod,round,key);
  }
  const shadeMesh=upload(shadowGeo,'car',maxCars),shadeData=new Float32Array(maxCars*32),ghostModel=studioOnly?null:upload(meshFor(1,home,event),'car',1),ghostData=new Float32Array(32);
  const trees=upload(treeGeo,'tree',Math.max(grove.length,1)),leaves=new Float32Array(grove.length*8);

  const crownDistance11=[0,40,64,82,109,128][quality],bladeDistance11=[0,23,34,47,58,64][quality];
  function botany11(kind,n){
   if(!n||!quality||studioOnly)return null;
   const mesh=upload(World.botany11(kind,quality),'tree',n);
   return {mesh,raw:new Float32Array(8*n),n:0};
  }
  const crowns11=[botany11(0,grove.length),botany11(1,grove.length)];
  const meadow11=botany11(2,Math.min(32768,biome11?.blades||0));
  const rocks11=botany11(3,Math.min(16384,biome11?.stones||0));
  function undergrowth11(g,list,portion,rear){
   if(!g)return 0;
   const limit=bladeDistance11+1,range2=limit*limit,dst=g.raw;
   let n=0;
   if(!rear||W>530)for(const cell of list){
    if(!visible(cell.x-eye[0],cell.z-eye[2],32,limit))continue;
    const src=cell.raw;
    for(let j=0;j<src.length&&n<dst.length;j+=8){
     const dx=src[j]-eye[0],dz=src[j+2]-eye[2],dy=src[j+1]-eye[1];
     if(src[j+7]>portion||dx*dx+dz*dz+dy*dy>=range2||!visible(dx,dz,1,limit))continue;
     for(let b=0;b<8;b++)dst[n++]=src[j+b];
    }
   }
   stream(g.mesh,dst,n/8,8);return n/8;
  }
  function drawCanopies11(){
   if(!quality)return;
   for(const g of crowns11)if(g?.mesh.count)drawInst(g.mesh);
  }
  const fxData=new Float32Array(cfg.budget*11),fxVAO=!gpu&&allocate('VertexArray');
  if(!gpu){
  G.bindVertexArray(fxVAO);var fxBuffer=buffer(fxData.byteLength,true);
  ptr(0,3,11,0,1);ptr(1,4,11,3,1);ptr(2,4,11,7,1);G.bindVertexArray(null);
  }
  function stream(m,data,n,step=32){
   if(gpu)return gpu.stream(m,data,n,step);
   m.count=n;if(!n)return;
   G.bindBuffer(arr,m.instances);G.bufferSubData(arr,0,data,0,n*step);
  }
  function drawInst(m){
   if(!m.count)return;
   G.bindVertexArray(m.vao);
   if(m.indexType)G.drawElementsInstanced(G.TRIANGLES,m.n,m.indexType,0,m.count);
   else G.drawArraysInstanced(G.TRIANGLES,0,m.n,m.count);
   stats.draws++;stats.triangles+=m.n*m.count/3;
  }
  function draw(m,light=false,short=false){
   if(!m.n)return;
   if(!gpu)G.bindVertexArray(m.vao);
   const emit=(lo,n)=>{if(gpu)return gpu.draw(m,lo,n);G.drawArrays(G.TRIANGLES,lo,n);stats.draws++;stats.triangles+=n/3};
   if(!m.ranges){emit(0,m.n);return}
   let start=-1,stop=0;
   for(let section of m.ranges){
    if(section.start===section.end)continue;
    if(!section.permanent){
     const dx=section.x-eye[0],dz=section.z-eye[2],pad=section.pad;
     if(light){
      if((section.x-origin[0])**2+(section.z-origin[2])**2>(radius*1.72+pad)**2)continue;
     }else if(!visible(dx,dz,pad,short?152:cfg.range))continue;
    }
    if(start>=0&&section.start!==stop){emit(start,stop-start);start=-1}
    if(start<0)start=section.start;stop=section.end;
   }
   if(start>=0)emit(start,stop-start);
  }
  const reflectedCars=studioOnly||quality<2&&!gpu?null:group(meshFor(3,home,event),3); // Low-cost planar reflection proxy.
  stats.frame14=0;
  if(!gpu){
  var proxyCube=sampler(7,cube);
  for(let i=0;i<6;i++)G.texImage2D(side0+i,0,G.RGBA8,1,1,0,G.RGBA,G.UNSIGNED_BYTE,null);
  filter(cube,false,true);bind(7,probe,cube);
  }
  let firstProbe=true,nextFace=0;
  const basis=[
   [[1,0,0],[0,0,-1],[0,-1,0]],[[-1,0,0],[0,0,1],[0,-1,0]],
   [[0,1,0],[1,0,0],[0,0,1]],[[0,-1,0],[1,0,0],[0,0,-1]],
   [[0,0,1],[1,0,0],[0,-1,0]],[[0,0,-1],[-1,0,0],[0,-1,0]]
  ];
  function captureProbe(point,bay=null){const time13=performance.now();
   if(!useProbe)return;
   const save=[eye,forward,right,up,lx,ly];eye=add(point,[0,bay?.74:1.03,0]);lx=ly=1;
   probeCenter=eye;probePass=true;linear=probeHDR;bind(7,proxyCube,cube);
   G.bindFramebuffer(G.FRAMEBUFFER,probeFB);G.viewport(0,0,probeSize,probeSize);
   for(let j=0;j<(firstProbe||s.photo9&&!phase?6:quality>=4?2:1);j++){
    const face=nextFace;nextFace=(nextFace+1)%6;
    [forward,right,up]=basis[face];
    G.framebufferTexture2D(G.FRAMEBUFFER,G.COLOR_ATTACHMENT0,side0+face,probe,0);
    G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT);
    if(bay){
     stats.triangles+=drawBay(bay,eye,forward,right,up,1,1,s.time,probeSize,probeSize,false,linear);stats.draws++;continue;
    }
    G.disable(G.DEPTH_TEST);uniforms(sky);draw(quad);G.enable(G.DEPTH_TEST);
    uniforms(scene);draw(env.mesh,false,true);draw(env.detail,false,true);draw(env.trees,false,true);
    if(trees.count&&face!==3){uniforms(leaf);drawInst(trees);if(quality>=3)drawCanopies11()}
    if(reflectedCars?.n){uniforms(car);drawInst(reflectedCars.mesh)}
   }
   G.bindFramebuffer(G.FRAMEBUFFER,null);bind(7,probe,cube);G.generateMipmap(cube);
   [eye,forward,right,up,lx,ly]=save;firstProbe=false;linear=probePass=false;stats.firstProbeSubmit13??=performance.now()-time13;
  }
  let night=+(s.t.scene==='night'),dusk=s.t.scene==='dusk'?1:s.t.scene==='desert'?.82:0;
  let sun=unit(studioOnly?[.5,1,.44]:night?[.41,1,-.25]:dusk?[.86,.272,-.44]:[.682,.973,-.47]);
  let lightX=unit(cross(sun,worldUp)),lightY=unit(cross(lightX,sun)),radius=canCast?(studioOnly?4.25:cfg.radius):1;
  const closest=new Float32Array(24);
  const hotel11=s.t.code==='UAE'&&!studioOnly?s.t.sample(4356):null;
  let eye=[0,0,0],right,up,forward,origin=[0,0,0],W=0,H=0,lx,ly,height,camMode=0,reflect=false,fxCount=0,density=1;
  function visible(dx,dz,pad,range){
   const f=dx*forward[0]+dz*forward[2];
   return f> -pad&&dx*dx+dz*dz<(range+pad)**2&&Math.abs(dx*right[0]+dz*right[2])*lx<Math.max(f,0)+pad*(lx+1);
  }
  function uniforms(u,mirror=false){
   G.useProgram(u.p);
   const planeN=portMirror?worldUp:roadN,planeD=portMirror?height:roadD;
   const flip=v=>sub(v,scale(planeN,2*dot(planeN,v)));
   G.uniform4f(u.plane12,...planeN,planeD);
   G.uniform3fv(u.forward,mirror?flip(forward):forward);G.uniform3fv(u.up,mirror?flip(up):up);
   if(u.noseShift)G.uniform1f(u.noseShift,s.noseShift||0);
   if(u.benchLight)G.uniform1f(u.benchLight,s.lightMode||0);
   if(u.wallHit){const h=s.wallHit;G.uniform4f(u.wallHit,h?.[0]||0,h?.[1]||0,h?.[2]||0,h?Math.max(0,h[3]-s.time):0)}
   if(u.place)G.uniform4f(u.place,site?.ridge??.05,site?.cloud??.4,site?.haze??1,underground);
   G.uniform3fv(u.right,mirror?flip(right):right);G.uniform3fv(u.sunDir,sun);
   G.uniform3fv(u.eye,mirror?sub(eye,scale(planeN,2*(dot(eye,planeN)-planeD))):eye);
   G.uniform2f(u.lens,lx,ly);G.uniform1f(u.night,studioOnly?0:night);G.uniform1f(u.dusk,studioOnly?0:dusk);
   G.uniform1f(u.courseLength,s.t.length);G.uniform1f(u.rain,s.wet||0);G.uniform1f(u.time,s.time||0);
   G.uniform1f(u.studio,s.bay?2: +studioOnly);if(u.bayLight){const d=s.bay,f=d?(.64+.36*d.light/100)*(.92+d.pit[7]*.024):1,b=d?(d.temp-5300)/5300:0;G.uniform3f(u.bayLight,f*(1-.18*b),f,f*(1+.32*b))}G.uniform1f(u.forest,+(s.t.scene==='forest'));G.uniform1f(u.desert,+!!dusk);
   G.uniform1f(u.useProbe,+(useProbe&&!probePass&&(!studioOnly||!!s.bay)));
   G.uniform1f(u.probeHDR,+probeHDR);G.uniform3fv(u.probeCenter,probeCenter);
   G.uniform1f(u.hdr11,+linear);G.uniform1f(u.scanReady,+mapsReady);G.uniform1f(u.grain12,grain12);surfaces13.bind(u);
   G.uniform4f(u.nearArea,...nearOrigin,nearLive?nearRadius:0);
   if(hotel11)G.uniform4f(u.hotel11,hotel11.x,hotel11.y+12,hotel11.z,night);
   G.uniform4f(u.flow11,s.windX||0,s.windZ||0,s.me?.v||0,localWater);
   G.uniform2f(u.cameraOffset,...(linear&&!probePass?offset11:[0,0]));
   G.uniform1f(u.camMode,camMode);G.uniform1f(u.radius,radius);
   G.uniform3fv(u.lightX,lightX);G.uniform3fv(u.lightY,lightY);G.uniform3fv(u.shadowOrigin,origin);
   G.uniform1f(u.shadowStep,canCast?1/dim:0);G.uniform1f(u.mirrored,+mirror);G.uniform1f(u.mirrorY,height||0);
   G.uniform1f(u.wetPlane,reflect?(portMirror?2:1):0);G.uniform2f(u.resolution,W,H);G.uniform3fv(u['lights[0]'],closest);
   if(u.dash){
    const v=s.me?.v||0,gear=v<.1?0:s.me?.powertrain?.gear||Racing.gear(v),thresholds=[0,0,22,32,42,51,62,73,85,99];
    const rpm=s.me?.powertrain?.rpm?clamp((s.me.powertrain.rpm-6200)/6100,0,1):gear?clamp((v-thresholds[gear])/(thresholds[gear+1]-thresholds[gear]),0,1):0;
    G.uniform4f(u.dash,gear,rpm,Math.round(v*3.6),Math.round(s.me?.ers||0));
   }
  }

  const histories=new Map(),smoke=[],rng=Grid.seeded(1211);
  let last=-100,dt=0,visualDT=0;
  // The simulation runs at 120 Hz. Interpolate only the remaining fraction of
  // one tick for the camera and meshes. Never write this into the save state.
  const interpolate=(a,b)=>Math.abs(a-b)<2.1?mix(a,b,Math.min(1,visualDT*120)):b;
  const distance=v=>interpolate(v.prevD,v.d||0);
  const offset=v=>interpolate(v.prevX,v.x||0);
  // 31 texels per car, with tyre history in columns 26–29 and driver ID in 30.
  stats.textureMiB+=(7*256*4+31*24*16)/1048576;
  const states=new Float32Array(31*4*24),rigTex=!gpu&&sampler(8),roadPixels=new Uint8Array(7*256*4);
  if(!gpu){
  G.texImage2D(T,0,G.RGBA32F,31,24,0,G.RGBA,G.FLOAT,null);
  param('TEXTURE_MIN_FILTER','NEAREST');param('TEXTURE_MAG_FILTER','NEAREST');
  var roadMap=sampler(9);
  G.texImage2D(T,0,G.RGBA8,7,256,0,G.RGBA,G.UNSIGNED_BYTE,roadPixels);filter(T,false);
  }
  let lastMap=-1;
  function rig(v,row){
   const D=v.design||Engineering.profile(v.team??2,s.t,v.cfg||{rw:22}),d=D.a,k=row*124,h=v.health||{},u=v.cfg,p=v.powertrain;
   const codes={NOR:4,PIA:81,LEC:16,SAI:55,VER:1,PER:11,RUS:63,HAM:44,ALB:23,SAR:2,ALO:14,STR:18,HUL:27,MAG:20,TSU:22,DEV:21,GAS:10,OCO:31,BOT:77,ZHO:24,RIC:3,LAW:40};
   states[k+120]=v.player?clamp(+s.opts?.number||27,1,99):codes[v.id]||codes[v.code]||v.start||1;
   // Preserve all tyre and driver channels. One float carries a two-bit paint
   // selector, two bits of studio light state, and a fractional deposit term.
   // Distance runs continuously through tyre changes and can rewind in replays.
   const km14=Math.max(0,v.d||0)*.001,age14=v.exposure14??(km14/(km14+49));
   const livery14=v.player?clamp(Math.floor(s.opts?.paint||0),0,3):0;
   states[k+123]=livery14+4*(s.lightMode||0)+.25*clamp(age14,0,1);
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
   for(let j=0;j<4;j++){
    const w=v.wheels?.[j],i=k+16+j*4;
    states.set([w?.grain||0,w?.blister||0,w?.flat||0,w?.pickup||0],k+104+j*4);
    states[i]=(w?.travel||0)-(w?.flex||0)-.004-(w?.puncture?.084*(1-w.pressure/w.nominal):0);
    states[i+1]=(w?.camber||0)*-.0174533+(w?.arm<.15?.79:(1-(w?.arm??1))*.17);
    states[i+2]=(w?.flex||0)+(w?.puncture?.086*(1-w.pressure/w.nominal):0);
    const coast=runOut14(s,v);
    const spin=w?.spin??wrap(distance(v)/.36,Math.PI*2);
    states[i+3]=coast?wrap(spin+coast/.357,Math.PI*2):spin;
    states[i+16]=(w?.toe||0)*.0174533+(w?.steerAngle??(j<2?v.roadAngle||0:0));
    states[k+84+j]=clamp((w?.fy||0)/Math.max(500,w?.load||0),-2.8,2.8);
    states[k+88+j]=clamp((w?.fx||0)/Math.max(500,w?.load||0),-2.8,2.8);
    states[i+17]=w?.disc??0;states[i+18]=w?1-w.wear:v.tread??1;
    states[i+19]=(w?.shift||0)+(w?.bend||0)+(w?.arm<.16?.127:0);
   }
  }
  function updateRig(){
   if(!gpu){bind(8,rigTex);G.texSubImage2D(T,0,0,0,31,24,G.RGBA,G.FLOAT,states)}
   if(s.cells&&(Math.abs(s.time-lastMap)>.15||s.time<lastMap)){
    localWater=0;
    const here=Math.floor(wrap(s.me.d,s.t.length)*256/s.t.length);
    for(let r=-6;r<=9;r++)for(let lane=0;lane<7;lane++)localWater=Math.max(localWater,s.cells[((here+r)&255)*7+lane].water*.6);
    lastMap=s.time;
    for(let i=0;i<s.cells.length;i++){
     const cell=s.cells[i];
     roadPixels[4*i]=255*cell.rubber;roadPixels[4*i+1]=Math.min(255,cell.water*85);
     roadPixels[4*i+2]=255*cell.marbles;roadPixels[4*i+3]=255;
    }
    if(gpu)return gpu.road(roadPixels);
    bind(9,roadMap);G.texSubImage2D(T,0,0,0,7,256,G.RGBA,G.UNSIGNED_BYTE,roadPixels);
   }
  }
  function record(data,n,vehicle,where,X,Y,Z,steer,drs){
   const v=vehicle,at=n*32,tire=v.pit===2&&v.pitTire>=0&&globalThis.PitLane?.animation?.(v)?.newTyre?v.pitTire:v.tire,color=Model.palette(v.team,tire,v.player?s.opts.paint:0);
   data.set(X,at);data[at+3]=tire;
   data.set(Y,at+4);data[at+7]=((v.moist??s.wet)>.28||(v.powertrain?.regen||0)>42000)&&(s.time%1)<.48?.94:.017;
   data.set(Z,at+8);data[at+11]=drs;
   data.set(where,at+12);data[at+15]=steer;
   data.set(color[0],at+16);data[at+19]=wrap(distance(v)/.36,Math.PI*2);
   data.set(color[1],at+20);data[at+23]=v.tread??1;
   data.set(color[2],at+24);const row=v.ghost?22:(v.start||1);
   data[at+27]=(v.player?1:-1)*row;
   if(data!==shadeData)rig(v,row);
   data.set(color[3],at+28);data[at+31]=+!!v.ghost;
  }
  function particle(p,w,h,rot,mode,r,g,b,a){
   if(fxCount>=cfg.budget||a<.005)return;
   const i=11*fxCount++;fxData.set(p,i);
   fxData[i+3]=w;fxData[i+4]=h;fxData[i+5]=rot;fxData[i+6]=mode;
   fxData[i+7]=r;fxData[i+8]=g;fxData[i+9]=b;fxData[i+10]=a;
  }
  function emit(v,a,x,z,kind){
   if(smoke.length>=cfg.budget)return;
   const side=rng()<.5?-1:1,dust=kind===1,spark=kind===2;
   const gravel=dust&&v.wheels?.some(w=>w.ground===7),grass=dust&&v.wheels?.some(w=>w.ground===3);
   const fragment=dust&&rng()<(gravel?.54:grass?.31:.12);
   const spray=kind===0;
   let origin=add(add(a,scale(x,spark?(v.fx?.x??0):side*.811)),scale(z,spark?(v.fx?.z??-1.34):-1.92));origin[1]+=spark?.026:.11;
   if(kind===6){
    const j=v.wheels.findIndex(w=>w.disc>1070);
    origin=add(add(a,scale(x,j%2?.808:-.808)),scale(z,j>1?-1.78:1.78));origin[1]+=.35
   }else if(kind>3){origin=add(add(a,scale(x,(v.fx.side||1)*.51)),scale(z,kind===4?0:-1.29));origin[1]+=.61}
   let velocity=add(scale(x,(rng()-.37)*(spark?6:2)*side),scale(z,v.v*(spark?.51:.18)));
   velocity[1]=spark?1.8+rng()*2.51:.44+rng()*1.73;
   if(spray){velocity[1]*=.59+clamp(v.v/84,0,1)*1.2;velocity=add(velocity,scale(x,side*rng()*.94))}if(fragment)velocity[1]+=1.65*rng();
   smoke.push({kind,fragment,grass,chip:spark&&rng()<.38,ground:a[1]+.018,p:origin,v:velocity,life:0,duration:spark?.31+rng()*.34:dust?.864:.74,spin:rng()*3,size:.21+rng()*.45});
  }
  function particles(){
   for(let j=smoke.length-1;j>=0;j--){
    let b=smoke[j],spark=b.kind===2;
    b.life+=dt;
    if(b.life>b.duration){smoke[j]=smoke[smoke.length-1];smoke.pop();continue}
    if(spark||b.fragment)b.v[1]-=dt*9.81;
    else{
     const drag=b.kind===0?1.32:.88;
     b.v[0]+=((s.windX||0)-b.v[0])*drag*dt;b.v[2]+=((s.windZ||0)-b.v[2])*drag*dt;
     b.v[1]+=dt*(b.kind===0?-2.74:b.kind===5?.81:.087);
     if(b.p[1]<b.ground)b.p[1]=b.ground;
    }
    b.p=add(b.p,scale(b.v,dt));
    let f=b.life/b.duration,alpha=(1.-f)**1.4,w=b.size*(.68+2.2*f);
    if((spark||b.fragment)&&b.p[1]<b.ground){b.p[1]=b.ground;b.v[1]=Math.abs(b.v[1])*.31;b.v[0]*=.73;b.v[2]*=.76}
    if(b.fragment){const col=b.grass?[.32,.42,.16]:[.47,.42,.36];particle(b.p,b.size*.047,.012,b.spin+f*8.,3,...col,.96*alpha)}
    else if(b.chip)particle(b.p,.018+b.size*.043,.026,b.spin+f*12.,3,.098,.108,.131,.95*alpha);
    else if(spark)particle(b.p,.016,.104,b.spin,1,1.,.545,.112,.94*alpha);
    else if(b.kind===1)particle(b.p,w,w*.74,b.spin*.29,0,.67,.561,.403,alpha*.44);
    else if(b.kind===5)particle(b.p,w,w*.87,b.spin,0,.19,.21,.25,alpha*.58);
    else if(b.kind===3||b.kind===4)particle(b.p,w,w*.83,b.spin,0,.831,.859,.886,alpha*.4);
    else particle(b.p,w,w*.792,b.spin,0,.815,.873,.96,alpha*.27);
   }
   stats.particles=smoke.length;
  }
  // A single indexed stream for the local driver's deforming garment and hands.
  // No game-state writes. Keep proxy drivers on distant or imported cars.
  const pilot13=!gpu&&!studioOnly&&globalThis.People13?.driver();
  const body13=pilot13?upload(pilot13.mesh,'car',1):null;
  function outfit13(v,g,steer,dist){
   const time=s.time||0,close=quality>0&&(dist<4.8||s.photo9);
   const shape=pilot13.update(People13.driverPose(v,steer,time),time,!!close);
   states[(v.start||1)*124+122]=1;
   G.bindBuffer(arr,body13.buf);G.bufferSubData(arr,0,shape.data);
   stream(body13,g.data.subarray((g.n-1)*32,g.n*32),1);
   stats.skin13=shape.data.length/12;stats.clothSteps13=pilot13.cloth.steps;
  }
  const ahead14=nearEnabled&&!globalThis.navigator?.connection?.saveData;
  function collect(c,rear){
   if(body13)body13.count=0;
   for(let g of models)g.n=0;if(reflectedCars)reflectedCars.n=0;
   let contact=0,count=0;stats.offscreen12=0;fx12.n=0;fx12.t=s.time;
   fx12.air=clamp(((s.asphalt||0)-32)/16,0,1)*(1-s.wet)*(1-night);
   ghostModel.count=0;
   for(let v of s.ghost?[...s.cars,s.ghost]:s.cars){
    if(!v.player&&['garage','queue','done'].includes(v.run))continue;
    if(v.out&&!v.player&&(!v.lastHit||s.time-v.lastHit.time>7)||rear&&v.player)continue;
    const after=runOut14(s,v);
    if(after>475||!v.player&&Math.abs(Racing.delta(v.d+after,c.d,s.t.length))>470)continue;
    const a=YasExit.at(s.t,v,distance(v)+after,offset(v)),dx=a.x-eye[0],dz=a.z-eye[2];
    if(ahead14&&!rear&&!v.ghost&&!v.player&&dx*dx+dz*dz<48*48&&!globalThis.Parts10?.get(v.team)){
     Fleet14.anticipate(v.team,event);
    }
    const hidden=!v.player&&!visible(dx,dz,4.82,quality===0?215:390);
    const inProbe=reflectedCars&&!v.player&&!v.ghost&&(a.x-nearOrigin[0])**2+(a.z-nearOrigin[2])**2<68*68;
    if(hidden&&!inProbe)continue;
    let dist=Math.hypot(dx,dz),yaw=(v.body?.spin||0)+(v.body?.yaw||0)+clamp((v.lateral||0)/Math.max(v.v||32,22),-.133,.133);
    const sy=Math.sin(yaw),cy=Math.cos(yaw),Z=unit([a.dx*cy-a.dz*sy,a.slope,a.dz*cy+a.dx*sy]),X=unit(cross(Z,worldUp)),Y=cross(X,Z);
    let pos=xyz(a);
    const turn=v.roadAngle??clamp((v.steer||0)*.068,-.352,.352);
    let h=histories.get(v.id||'ghost');
    if(!h||last<0)h={flap:+!!v.drs,steer:turn,pitch:0,roll:0,rate:0};
    h.flap=mix(h.flap,+!!v.drs,1-Math.exp(-dt*24));h.steer=turn;
    h.pitch=-(v.body?.pitch||0);h.roll=(a.bank||0)-(v.body?.roll||0);
    histories.set(v.id||'ghost',h);
    const flight=v.airborne||{},roll=h.roll+(flight.roll||0),pitch=h.pitch+(flight.pitch||0);
    const attitudeZ=unit(add(scale(Z,Math.cos(pitch)),scale(Y,Math.sin(pitch)))),attitudeX=unit(add(scale(X,Math.cos(roll)),scale(cross(X,attitudeZ),Math.sin(roll))));
    pos[1]+=flight.y||0;
    pos[1]+=.009-(v.body?.h||0);
    if(hidden){
     record(reflectedCars.data,reflectedCars.n++,v,pos,attitudeX,cross(attitudeX,attitudeZ),attitudeZ,h.steer,h.flap);
     stats.offscreen12++;continue;
    }
    if(quality>=2&&!s.photo9&&!v.ghost)project12(pos,attitudeZ,h,v);
    const bias=display9.detail9===1?.68:display9.detail9===2?1.32:1;
    const range=[.66,.84,1,1.24,1.49,1.72][quality]*bias,threshold=[0,14,41,97,192,Infinity];
    let lod=h.lod||1;
    while(lod<5&&dist>threshold[lod]*range*1.08)lod++;
    while(lod>1&&dist<threshold[lod-1]*range*.92)lod--;
    h.lod=lod;
    if(v.player)lod=1;
    if(!rear&&nearEnabled&&(dist<4||v.player&&(quality>=3||s.photo9)))lod=0;
    if(v.ghost){
     record(ghostData,0,v,pos,X,Y,Z,h.steer,h.flap);stream(ghostModel,ghostData,1);continue;
    }
    const g=useCar(v.team,lod,event,dist);
    if(!rear){
     if(globalThis.testTrace13){
      stats.visible14??={};
      stats.visible14[v.id??v.start??v.team]=[v.team,g.level,g.stage14,g.source14,g.mesh.n??0,dist,!!v.player];
     }
     if(v.player){stats.frame14++;stats.player14=[v.team,g.level,g.stage14,g.source14];}
    }
    count++;record(g.data,g.n++,v,pos,attitudeX,cross(attitudeX,attitudeZ),attitudeZ,h.steer,h.flap);
    if(body13&&v.player&&!globalThis.Parts10?.get(v.team))outfit13(v,g,h.steer,dist);
    if(inProbe){
      const k=reflectedCars.n++*32;
      reflectedCars.data.set(g.data.subarray((g.n-1)*32,g.n*32),k);
    }
    if(dist<132)record(shadeData,contact++,v,xyz(a),X,Y,Z,0,0);
    if(dist<76&&v.v>6&&dt>0){
     let kind=v.fx?.spark>0?2:v.wheels?.some(w=>w.ground===3||w.ground===4||w.ground===7)?1:(v.moist??s.wet)>.18?0:v.wheels?.some(w=>w.slip<-.36)&&v.v>18?3:v.wheels?.some(w=>w.disc>1070)?6:-1;
     if(v.fx?.smoke>.08||v.fx?.steam>.09){h.vapor=(h.vapor||0)+dt*28*Math.max(v.fx.smoke,v.fx.steam);while(h.vapor>=1){emit(v,pos,X,Z,v.fx.smoke>.12?5:4);h.vapor--}}
     if(kind>=0){
      h.rate+=dt*(kind===2?35*(v.fx.intensity??.5):kind===1?15:kind===3?8:kind===6?5:35*(v.moist??s.wet))*Math.min(1,v.v*.037);
      while(h.rate>=1){emit(v,pos,X,Z,kind);h.rate--}
     }else h.rate=0;
    }
    if((v.moist??s.wet)>.18&&dist<58+36*(v.moist??s.wet)&&(s.time%1)<.54){
     let lamp=add(pos,scale(Z,-2.64));lamp[1]+=.246;
     particle(lamp,.245,.24,0,2,1,.084,.024,.47);
    }
   }
   for(let g of models)stream(g.mesh,g.data,g.n);
   stats.motionObjects=fx12.n;
   if(reflectedCars)stream(reflectedCars.mesh,reflectedCars.data,reflectedCars.n);stream(shadeMesh,shadeData,contact);stats.cars=count;stats.lod=[0,0,0,0,0,0];for(const g of models)stats.lod[Math.max(0,g.level)]+=g.n;
   let n=0;

   const portion=[1,.35,.65,1][display9.trees9]??1;
   for(const g of crowns11)if(g)g.n=0;
   // Include off-camera trees in the near ring for the sun and reflection
   // camera. Entire cells are culled before touching individual sites.
   const halo11=quality>=2?Math.max(crownDistance11,Math.min(122,radius*1.63)):0;
   for(const cell of biome11?.stands||[]){
    const dx=cell.x-eye[0],dz=cell.z-eye[2];
    if(dx*dx+dz*dz>(halo11+40)**2&&!visible(dx,dz,68,cfg.tree))continue;
    for(const id of cell.ids){
     if(((id*137)%100)/100>=portion)continue;
     const site=grove[id],x=site[0]-eye[0],z=site[2]-eye[2],d2=x*x+z*z;
     if(d2>halo11*halo11&&!visible(x,z,site[3],cfg.tree))continue;
     leaves.set(site,n++*8);
     if(quality&&site[5]!==7&&site[3]>3.6&&d2+(site[1]-eye[1])**2<crownDistance11**2){
      const g=crowns11[site[5]<3?0:1];
      g.raw.set(site,g.n++*8);
     }
    }
   }
   for(const g of crowns11)if(g)stream(g.mesh,g.raw,g.n,8);
   stats.crowns11=(crowns11[0]?.n||0)+(crowns11[1]?.n||0);
   stats.tufts11=undergrowth11(meadow11,biome11?.clumps,portion,rear);
   stats.stoneClusters11=undergrowth11(rocks11,biome11?.shale,1,rear);
   stream(trees,leaves,n,8);stats.trees=n;
   closest.fill(10000);
   if((night||dusk)&&lux.length){
    const candidates=[];
    for(const p of lux){
     const dx=p[0]-eye[0],dz=p[2]-eye[2],d=dx*dx+dz*dz;
     if(d>165*165)continue;
     if(d<103*103)candidates.push({p,d});
     if(visible(dx,dz,4,152))particle(p,2.74,1.94,0,2,1.,.931,.811,(.12+.28*night+.08*dusk)*(1-Math.sqrt(d)/181));
    }
    candidates.sort((a,b)=>a.d-b.d);
    for(let i=0;i<Math.min(candidates.length,8);i++)closest.set(candidates[i].p,i*3);
   }
   for(const a of s.debris||[]){
    const q=s.t.sample(a.d,a.x);
    particle([q.x,q.y+a.y,q.z],a.major?.63:.087,a.major?.17:.05,a.spin,3,.08,.084,.094,.99);
   }
   updateRig();particles();
  }
  function blend(yes){
   if(yes){G.enable(G.BLEND);G.blendFuncSeparate(G.SRC_ALPHA,G.ONE_MINUS_SRC_ALPHA,G.ONE,G.ONE_MINUS_SRC_ALPHA)}
   else G.disable(G.BLEND);
   G.depthMask(!yes);
  }
  // Dynamic world mesh. Vertices use exactly the same sampled centreline as the field.
  const recovery=upload(new Float32Array(0));
  let serviceStamp='',pitBuffer;
  function service(){
   const r=s.control;
   if(!r)return;
   const workers=s.cars.filter(v=>PitBay.servicing(s,v));
   const bay=s.me?.pit&&s.opts.bay;
   const key=[!!bay,s.flag,!!r.formation,workers.length?s.time:Math.floor((s.time+r.paused)*24),workers.length,r.sc?.phase].join('/');
   if(key===serviceStamp)return;
   serviceStamp=key;
   if(!bay&&!workers.length&&!r.formation&&!r.sc&&s.flag==='green'){recovery.n=0;return}
   const m=new Mesh();
   const block=(d,x,h,w,b,l,col,mat=0)=>{
    const p=s.t.sample(d,x);
    m.box(p.x,p.y+h,p.z,w,b,l,col,mat,Math.atan2(p.dx,p.dz));
   };
   if(bay){
    const d=s.me.boxD??s.me.pitEnd-183,x=s.t.at(d).half+(s.me.boxD==null?5.08:9.83);
    block(d,x+.36,1.38,.15,2.74,6.44,'#232833');
    block(d,x+.24,2.46,.17,.33,6.49,bay.paint,4);
    for(let i=0;i<bay.pit[9];i++)block(d+(i-(bay.pit[9]-1)*.5)*1.13,x+.2,1.64,.13,.55,1.06,i%2?bay.second:'#172333',4);
    for(let i=0;i<bay.pit[0];i++){
     const z=d+(i-(bay.pit[0]-1)*.5)*1.16;
     block(z,x,.54,.57,.97,1.08,bay.cab===1?'#16171b':bay.paint,4);
     block(z,x,1.05,.61,.07,1.11,bay.trim)
    }
   }
   if(r.formation)for(const c of s.cars)if(!c.pitStart){
    block(c.gridD+2.15,c.gridX,.033,3,.021,.13,'#fffcdd');
    for(let j of [-1,1])block(c.gridD+.78,c.gridX+j*1.48,.035,.1,.02,2.65,'#fffcee');
   }
   for(const v of [r.sc,r.rescue&&!r.rescue.clear?r.rescue:null])if(v){
    const {d,x}=v,tow=v!==r.sc,col=tow?'#ff9026':'#047967',black='#121723';
    block(d,x,.55,2.06,.63,4.85,col,4);
    block(d+.24,x,.89,1.93,.26,3.75,col,4);
    block(d+(tow?1:0),x,1.19,1.7,.55,tow?1.53:2.23,black,4);
    block(d+(tow?1:0),x,1.48,1.72,.1,tow?1.57:2.04,col,4);
    if(tow)block(d-1,x,1.13,.38,.4,2.7,'#ffb62d');
    block(d,x,1.63,1.29,.18,.32,v.phase==='복귀'?'#242731':s.time% .5<.25?'#ffb000':'#ffeb80',31);
    for(const side of [-1,1]){
     for(const z of [-1.46,1.46])block(d+z,x+side*.945,.358,.33,.696,.75,'#11131b');
     block(d-2.44,x+side*.68,.721,.56,.148,.07,'#ff2715',31);
    }
    if(!tow)block(d-1.93,x,1.12,2.13,.104,.34,'#171819');
   }
   if(s.flag!=='green'){
    const col=s.flag==='red'?'#f5241a':'#ffdd05';
    for(let i of [0,72,170]){
     let d=r.at-i,x=s.t.at(d).half+.7;
     block(d,x,1.45,.52,1.03,.39,'#fc6019');block(d,x,2.15,.34,.35,.33,'#f4eeee');
     block(d,x-.48,2.48,.083,1.74,.066,'#51576b');
     block(d,x-1.08,2.92+Math.sin(s.time*8)*.17,1.23,.71,.09,col,31);
     block(d-3,x,3.15,1.56,.85,.16,col,31);
    }
   }
   const mesh=workers.length?(pitBuffer??=PitBay.batch())(m.data,s,workers):new Float32Array(m.data);
   if(gpu)return gpu.dynamic(recovery,mesh);
   G.bindBuffer(arr,recovery.buf);G.bufferData(arr,mesh,G.DYNAMIC_DRAW);
   recovery.n=mesh.length/12;
  }
  let initialDraw12=true;
  function display(mirror,guide){
   blend(false);G.clearColor(.076,.09,.11,1);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT);
   G.disable(G.DEPTH_TEST);uniforms(sky,mirror);draw(quad);G.enable(G.DEPTH_TEST);
   uniforms(scene,mirror);
   if(!mirror)draw(env.mesh);if(recovery.n)draw(recovery);
   draw(env.detail,false,mirror);draw(env.trees,false,mirror);

   if(trees.count||meadow11?.mesh.count||rocks11?.mesh.count){
    uniforms(leaf,mirror);drawInst(trees);drawCanopies11();
    if(!mirror&&meadow11?.mesh.count)drawInst(meadow11.mesh);
    if(!mirror&&rocks11?.mesh.count)drawInst(rocks11.mesh);
   }
   uniforms(car,mirror);
   for(let g of models)drawInst(g.mesh);
   if(body13)drawInst(body13);
   if(!mirror){
    blend(true);drawInst(shadeMesh);drawInst(ghostModel);
    uniforms(scene);if(guide)draw(env.line);draw(env.fence);
    if(initialDraw12&&!fxCount&&cfg.budget>0){
     // Zero-area particle starts the instanced blend pipeline before lights out.
     fxData.fill(0,0,11);fxCount=1;
    }
    if(fxCount){
     uniforms(fx);
     G.bindVertexArray(fxVAO);G.bindBuffer(arr,fxBuffer);G.bufferSubData(arr,0,fxData,0,fxCount*11);
     G.drawArraysInstanced(G.TRIANGLE_FAN,0,4,fxCount);stats.draws++;stats.triangles+=fxCount*2;
    }
    blend(false);
   }
  }
  function resize(show=false){
   if(!gpu){uploadScans();grain12=pump12();surfaces13.pump();}const cw=canvas.clientWidth||1,ch=canvas.clientHeight||1;
   const scaleFactor=show?(s.bay?Math.min([.77,1,1.22,1.48,1.67,2][quality],(quality>=4?3840:2400)/cw):Math.min(quality===5?2.1:1.5,4096/cw)):density*Math.min((devicePixelRatio||1)*(quality>=4?1.1667:1),cfg.dpr,cfg.width/cw);
   const chosen=(!show&&[null,.70,.85,1,1.25][display9.density9])||scaleFactor;
   W=s.photo9?.width||Math.max(1,Math.round(cw*chosen));H=s.photo9?.heightPx||Math.max(1,Math.round(ch*chosen));
   if(W!==canvas.width||H!==canvas.height){canvas.width=W;canvas.height=H;}
  }
  function adapt(fps){
   if(quality>1)return;
   if(fps<32)density=Math.max(.68,density-.095);else if(fps>55)density=Math.min(1,density+.046);
  }
  // Separate left/right eyes, painted into a small scissored area before the main pass.
  // Avoid readPixels and never step physics or spawn fresh spray on these secondary views.
  let mirrorTime=-1e5;
  function mirrors9(c,p,at){
   const now=performance.now();
   if(!s.mirrors9?.length||now-mirrorTime<1000/[10,20,40][p.hz??1])return;
   mirrorTime=now;
   const old=[eye,forward,right,up,lx,ly,camMode,dt,reflect,W,H];
   const w=Math.min(W,[160,320,512][p.mirror??1]),h=Math.min(H,Math.round(w*.32));
   W=w;H=h;dt=0;reflect=false;camMode=0;
   if(!gpu){G.enable(G.SCISSOR_TEST);G.scissor(0,0,w,h);G.viewport(0,0,w,h);}
   const Z=unit([at.dx,at.slope,at.dz]),X=unit(cross(Z,worldUp));
   for(let j=0;j<2;j++){
    const side=j?1:-1,target=s.mirrors9[j];
    if(!target)continue;
    eye=add(add(xyz(at),scale(X,side*.79)),[0,.84+((p.seat??1)-1)*.048,0]);
    const skew=side*(.308+((p.mirrorYaw??1)-1)*.145)+.11*(s.head||0);
    forward=unit(add(add(scale(Z,-1),scale(X,skew)),[0,-.042,0]));
    right=unit(cross(forward,worldUp));up=cross(right,forward);
    lx=[1.62,1.22,.94][p.mirrorFov??1];ly=lx*w/h;
    fxCount=0;collect(c,true);if(gpu){render13(false,null,j);continue}display(false,false);
    if(target.width!==w||target.height!==h){target.width=w;target.height=h}
    const pen=target.getContext('2d');pen.setTransform(-1,0,0,1,w,0);
    pen.drawImage(canvas,0,canvas.height-h,w,h,0,0,w,h);
   }
   if(!gpu)G.disable(G.SCISSOR_TEST);fxCount=0;
   [eye,forward,right,up,lx,ly,camMode,dt,reflect,W,H]=old;
  }
  function render(cam=0,guide=true,rear=false,remainder=0){
   if(disposed||!gpu&&G.isContextLost())return;
   service();
   if(s.t.code==='UAE'&&s.night!=null){
    night=s.night;dusk=1-night;
    sun=unit([.86-.49*night,.31-.226*night,-.44-.31*night]);
    lightX=unit(cross(sun,worldUp));lightY=unit(cross(lightX,sun));
   }
   resize();camMode=rear?0:cam;fxCount=0;stats.draws=0;stats.triangles=0;
   if(s.time+1/60<last||s.time-last>1){firstProbe=true;histories.clear();smoke.length=0;last=-100}
   visualDT=s.lights<=0?clamp(remainder,0,1/120):0;
   const visualTime=s.time+visualDT;
   dt=last<0?0:clamp(visualTime-last,0,.09);
   const {me:c,t}=s;
   let h=cam===0?2.35:cam===1?1.33:.894,back=cam===0?6.65:cam===1?.276:.042;
   const prefs=s.vision||{};
   if(cam===2){
    h+=[.006,-.008,.004,.012,0,-.005,.008,.002,.011,-.003][c.team]||0;
    back+=[-.01,.006,.002,-.017,.009,-.007,-.002,.011,.013,-.008][c.team]||0;
    h+=((prefs.seat??1)-1)*.065;back+=((prefs.seatZ??1)-1)*.072}
   if(rear){h=1.29;back=2.31}
   const dist=distance(c),x=offset(c);
   const chain=wrap(dist,t.length);
   underground=t.code==='UAE'&&c.pit===3?clamp(Math.min(chain-198,387-chain)/34,0,1):
    t.code==='MON'?clamp(Math.min(chain-1525,2050-chain)/44,0,1):0;
   portMirror=s.wet<=.045&&localWater<=.09&&((t.code==='UAE'&&chain>3680&&chain<4710)||(t.code==='MON'&&chain>1860&&chain<3020));
   const at=YasExit.at(t,c,dist,x),a=YasExit.at(t,c,dist-back,x),f=YasExit.at(t,c,dist+(rear?-25:14),x*.91);
   height=at.y;eye=xyz(a);
   const gradeZ=unit([at.dx,at.slope||0,at.dz]),gradeX=unit(cross(gradeZ,worldUp));
   roadN=unit(sub(cross(gradeX,gradeZ),scale(gradeX,Math.tan(at.bank||0))));
   roadD=dot(roadN,xyz(at));
   let kerb=c.pit?0:clamp((Math.abs(c.x)-at.half)/.45,0,1)*Math.min(1,c.v/36);
   const impact=(c.flash||0)*.026;
   eye[1]+=h-(cam>0?(c.body?.h||0):0)+(kerb*.0048*Math.sin(dist*3.2)+impact*Math.sin(visualTime*61.4))*((prefs.shake??1)*.8);
   const turn=rear?-1:1;
   const aim=add(xyz(at),[at.dx*17*turn,(rear?.86:cam===0?-.82:.14)+at.slope*17*turn,at.dz*17*turn]);
   forward=unit(sub([mix(aim[0],f.x,.25),aim[1],mix(aim[2],f.z,.25)],eye));
   if(s.photo9){
    const ph=s.photo9,r=ph.radius*.01,a=ph.angle*Math.PI/180;
    eye=add(xyz(at),[r*(at.dx*Math.cos(a)-at.dz*Math.sin(a)),ph.height*.01,r*(at.dz*Math.cos(a)+at.dx*Math.sin(a))]);
    forward=unit(sub(add(xyz(at),[0,ph.target*.01,0]),eye));
   }else if(s.review===4||s.review===5){
    const low=s.review===4;
    const side=t.sample(s.reviewAt??dist,low?-at.half-.88:at.half+1.55);
    eye=xyz(side);eye[1]+=low?.29:2.55;
    forward=unit(sub(add(xyz(at),[0,.46,0]),eye));
   }else if(s.review>=2&&s.review<4){
    const aerial=s.review===3,side=t.sample(dist+(aerial?-4:14),aerial?x:at.half+5);
    eye=xyz(side);eye[1]+=aerial?24:5;forward=unit(sub(add(xyz(at),[0,.45,0]),eye));
   }
   if(cam===2&&s.head)forward=unit(add(forward,scale(unit(cross(forward,worldUp)),s.head*.57)));
   right=unit(cross(forward,worldUp));up=cross(right,forward);
   ly=(cam===0?1.79:cam===2?1.306:1.58)-c.v*.00076;
   if(cam===2)ly*=1.16-(prefs.fov??1)*.16;
   if(W/H<1.3)ly*=Math.max(.56,W/H*.79);
   if(s.photo9){
    const tilt=s.photo9.tilt*Math.PI/180;
    right=add(scale(right,Math.cos(tilt)),scale(up,Math.sin(tilt)));up=cross(right,forward);
    ly=(s.photo9.lens/18)*W/H
   }else if(s.review===4||s.review===5)ly=clamp(Math.hypot(...sub(eye,xyz(at)))*.198,1.8,10);
   lx=ly*H/W;
   origin=add(xyz(at),scale(forward,radius*.43));
   nearOrigin=xyz(at);
   for(let axis of [lightX,lightY]){
    let span=2*nearRadius/nearSize,value=dot(axis,nearOrigin);
    nearOrigin=add(nearOrigin,scale(axis,Math.round(value/span)*span-value));
   }
   phase=s.photo9?.phase||null;offset11=[0,0];
   if(phase){
    // A shifted entrance pupil and asymmetric frustum keep the subject in focus.
    const focus=Math.max(.8,s.photo9.focus*.01||Math.hypot(...sub(eye,add(xyz(at),[0,s.photo9.target*.01,0]))));
    const angle=phase.index*2.39996323,rad=Math.sqrt((phase.index+.5)/phase.total);
    const aperture=s.photo9.lens*.0005/Math.max(1.2,(s.photo9.aperture||80)*.1);
    const X=rad*Math.cos(angle)*aperture,Y=rad*Math.sin(angle)*aperture;
    eye=add(eye,add(scale(right,X),scale(up,Y)));
    offset11=[X*lx/focus+2*phase.dx/W,Y*ly/focus+2*phase.dy/H];
   }
   // Round orthographic coordinates to texels to suppress shadow crawling.
   const pitch=2*radius/dim;
   for(const ax of [lightX,lightY]){
    const q=dot(origin,ax);origin=add(origin,scale(ax,Math.round(q/pitch)*pitch-q));
   }
   if(cam===2&&!rear&&!s.photo9)mirrors9(c,prefs,at);
   if(oldView12&&dot(oldView12,forward)<.62)firstProbe=true;
   oldView12=forward;
   collect(c,rear);last=visualTime;stats.pending13=loading.size;
   if(gpu){render13(guide);return}
   G.enable(G.DEPTH_TEST);G.depthFunc(G.LEQUAL);blend(false);
   const shadow13=initialDraw12?performance.now():0;if(canCast&&(!phase||phase.index===0)){
    G.bindFramebuffer(G.FRAMEBUFFER,shadowFbo);G.viewport(0,0,dim,dim);G.clear(G.DEPTH_BUFFER_BIT);
    G.enable(G.POLYGON_OFFSET_FILL);G.polygonOffset(1.25,2.);
    uniforms(cast);draw(env.detail,true);draw(env.trees,true);
    if(trees.count&&quality>1){uniforms(castLeaf);drawInst(trees);drawCanopies11()}
    uniforms(castCar);for(let g of models)drawInst(g.mesh);
    if(body13)drawInst(body13);
    if(nearLive){
     const far=origin,wide=radius;origin=nearOrigin;radius=nearRadius;
     G.bindFramebuffer(G.FRAMEBUFFER,nearFB);G.viewport(0,0,nearSize,nearSize);G.clear(G.DEPTH_BUFFER_BIT);
     uniforms(cast);draw(env.detail,true);draw(env.trees,true);if(recovery.n)draw(recovery);
     if(trees.count){uniforms(castLeaf);drawInst(trees);drawCanopies11()}
     uniforms(castCar);for(let g of models)if(g.level<3)drawInst(g.mesh);
     if(body13)drawInst(body13);
     origin=far;radius=wide;
    }
    G.disable(G.POLYGON_OFFSET_FILL);G.bindFramebuffer(G.FRAMEBUFFER,null);if(shadow13)stats.firstShadowSubmit13=performance.now()-shadow13;
   }
   reflect=false;
   if(!phase||phase.index===0)captureProbe(xyz(at));
   if(localWater>.09)portMirror=false;
   if(cfg.mirror&&(s.wet>.045||localWater>.09||portMirror)){
    if(portMirror)height=t.code==='UAE'?-2.3:-6.13;
    resizeWater(Math.max(2,Math.round(W*cfg.mirror)),Math.max(2,Math.round(H*cfg.mirror)));
    if(canReflect){
     bind(6,blank);G.bindFramebuffer(G.FRAMEBUFFER,waterFbo);G.viewport(0,0,rw,rh);display(true,false);
     G.bindFramebuffer(G.FRAMEBUFFER,null);bind(6,waterTex);G.generateMipmap(T);reflect=true;
    }
   }
   stats.reflected=reflect;stats.localWater=localWater;begin();G.viewport(0,0,W,H);display(false,guide);finishFilm();G.bindVertexArray(null);
   if(initialDraw12){
    initialDraw12=false;
    // One synchronisation during the static loading frame. Never read back in motion.
    const t0=performance.now();
    if(G.readPixels&&!G.isContextLost?.())G.readPixels(0,0,1,1,G.RGBA,G.UNSIGNED_BYTE,new Uint8Array(4));
    stats.firstDrawMs=performance.now()-t0;
   }
  }
  function render13(guide,studioCar,mirror=-1,bay){
   gpu.render({eye,forward,right,up,sun,lightX,lightY,lx,ly,origin,radius,camMode,night,dusk,underground,
    W,H,phase,offset11,localWater,closest,states,stats,roadN,roadD,fxCount,fxData,guide,mirror,draw,studioOnly,bay,
    env,trees,crowns11,meadow11,rocks11,models,studioCar,reflectedCars,ghostModel,recovery,shadeMesh,meshFor,event});
  }
  function studioCast(g){
   if(!canCast)return;
   origin=[0,.46,0];
   G.bindFramebuffer(G.FRAMEBUFFER,shadowFbo);G.viewport(0,0,dim,dim);G.clear(G.DEPTH_BUFFER_BIT);
   G.enable(G.POLYGON_OFFSET_FILL);G.polygonOffset(1.2,1.5);uniforms(castCar);drawInst(g.mesh);
   G.disable(G.POLYGON_OFFSET_FILL);G.bindFramebuffer(G.FRAMEBUFFER,null);G.viewport(0,0,W,H);
  }
  let latest14=0;
  function studio(team,paint,angle=.96,elev=.245,design,cfg,vehicle,zoom=1){
   if(disposed)return;
   resize(true);if(!gpu){G.viewport(0,0,W,H);G.clearColor(0,0,0,0);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT);
   G.enable(G.DEPTH_TEST)}
   s.noseShift=vehicle?.explode?.[6]||0;
   const aim=vehicle?.target10||[0,.44,0];stats.draws=stats.triangles=0;
   eye=add(aim,[Math.sin(angle)*11*Math.cos(elev),11*Math.sin(elev),Math.cos(angle)*11*Math.cos(elev)]);forward=unit(sub(aim,eye));
   right=unit(cross(forward,worldUp));up=cross(right,forward);
   lx=Math.min(3.36,6.52*H/W)*(Math.abs(Math.cos(angle))>.92&&Math.abs(elev)<.15?1.49:1)*zoom;ly=lx*W/H;
   const request=++latest14,want=vehicle?.meshLevel??0,round14=design?.round12??vehicle?.design?.round12??event;
   const g=useCar(team,want,round14);
   if(g.stage14!=='custom'&&g.level>want&&want<=1&&!Fleet14.missing.includes(Fleet14.token(team,Fleet14.stage(team,round14),want))){
    Fleet14.preload(team,round14,want).then(()=>{
     if(!disposed&&request===latest14&&Fleet14.resolve(team,round14,want)===want)
      studio(team,paint,angle,elev,design,cfg,vehicle,zoom);
    });
   }
   stats.player14=[team,g.level,g.stage14,g.source14];record(g.data,0,vehicle||{team,tire:0,player:true,design,cfg},[0,.012,0],[-1,0,0],[0,1,0],[0,0,1],vehicle?.roadAngle||0,vehicle?.flap10??+!!vehicle?.drs);
   updateRig();stream(g.mesh,g.data,1);stream(shadeMesh,g.data,1);
   if(gpu){
    origin=[0,.46,0];render13(false,g);
    // The independent comparison panel still accepts its original transform-feedback input.
    stats.study12=()=>{
     const proxy=document.createElement('canvas');proxy.style='width:64px;height:64px';
     const backup=globalThis.engine13;
     try{
      globalThis.engine13=0;
      const other=init(proxy,s,1);
      try{other.studio(team,paint,angle,elev,design,cfg,vehicle,zoom);return other.stats.study12()}
      finally{other.destroy()}
     }finally{globalThis.engine13=backup}
    };
    return;
   }
   studioCast(g);begin();G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT);uniforms(car);
   blend(true);if(elev>0)drawInst(shadeMesh);blend(false);drawInst(g.mesh);finishFilm();G.bindVertexArray(null);
   if(globalThis.Study12)stats.study12=()=>Study12.capture(G,g.mesh,rigTex,s.noseShift);
  }
  let drawBay;
  function workshop(d,pose,clock){
   if(disposed||!studioOnly)return;
   latest14++;
   s.bay=d;s.time=clock;s.opts.paint=d.livery||0;s.opts.number=d.no||1;
   drawBay??=PitBay.create(gpu?null:G,allocate);
   resize(true);if(!gpu){G.viewport(0,0,W,H);G.clearColor(.044,.052,.063,1);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT);
   G.enable(G.DEPTH_TEST);G.disable(G.BLEND)}
   const [angle,h,r,center,z,y,scaleF,pan=0,walk=0]=pose;
   const ox=center+pan,oz=z+walk;
   eye=[clamp(ox+Math.sin(angle)*r,-4.65,4.65),h,clamp(oz+Math.cos(angle)*r,-4.31,5.9)];
   forward=unit(sub([ox,y,oz],eye));right=unit(cross(forward,worldUp));up=cross(right,forward);
   lx=Math.min(scaleF,scaleF*1.87*H/W);ly=lx*W/H;
   stats.triangles=0;stats.draws=0;
   if(!d.car&&gpu){render13(false,null,-1,drawBay(d,clock));return}
   if(!d.car){bind(6,blank);stats.triangles=drawBay(d,eye,forward,right,up,lx,ly,clock,W,H,false);stats.draws++;return}
   const cfg=d.cfg||Engineering.setup(null,0),design=Engineering.profile(d.team,Grid.circuits[d.track||0],cfg);
   const v={team:d.team,tire:d.tire??1,player:true,design,cfg,d:0,tread:1,roadAngle:0};
   const g=useCar(d.team,0,d.track||0),face=d.facing===1?-1:1;record(g.data,0,v,[0,.012,0],[-face,0,0],[0,1,0],[0,0,face],0,0);
   updateRig();stream(g.mesh,g.data,1);stream(shadeMesh,g.data,1);
   if(gpu){origin=[0,.46,0];render13(false,g,-1,drawBay(d,clock));return}
   studioCast(g);bind(6,blank);captureProbe([0,0,0],d);G.viewport(0,0,W,H);
   const polished=quality>0&&d.finish!==1;
   bind(6,blank);
   if(polished){
    resizeWater(Math.ceil(W*.55),Math.ceil(H*.55));
    if(canReflect){
     height=0;G.bindFramebuffer(G.FRAMEBUFFER,waterFbo);G.viewport(0,0,rw,rh);
     G.clearColor(0,0,0,0);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT);
     uniforms(car,true);drawInst(g.mesh);
     G.bindFramebuffer(G.FRAMEBUFFER,null);bind(6,waterTex);G.generateMipmap(T);
     G.viewport(0,0,W,H)
    }
   }
   begin();G.clearColor(.012,.017,.021,1);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT);
   stats.triangles+=drawBay(d,eye,forward,right,up,lx,ly,clock,W,H,polished&&canReflect,linear);stats.draws++;
   uniforms(car);blend(true);drawInst(shadeMesh);blend(false);drawInst(g.mesh);finishFilm();G.bindVertexArray(null);
  }
  // Warm the full draw paths against isolated simulation state (incl. foliage,
  // billboards and dynamically visible LODs). Real session and clocks stay paused.
  function preview13(clone,cam,guide){
   const live=s;s=clone;try{render(cam,guide,false,0)}finally{s=live}
  }
  return {render,preview13,destroy,studio,workshop,adapt,stats,cinema,film:!!film||!!gpu,kind:'3D'};
 }
 function legacy(canvas,s){return globalThis.CompatView?.init(canvas,s)??(s.garage?null:flat(canvas,s))}
 // A tactical overhead renderer keeps races playable on browsers without WebGL.
 function flat(canvas,s){
  const ctx=canvas.getContext('2d');
  function render(cam,guide=true){
   const W=canvas.width=canvas.clientWidth,H=canvas.height=canvas.clientHeight,c=s.me,t=s.t,p=t.sample(c.d,c.x);
   ctx.fillStyle='#263e36';ctx.fillRect(0,0,W,H);
   const size=clamp(H/95,4,12);ctx.save();ctx.translate(W*.5,H*.74);ctx.scale(size,size);
   ctx.rotate(-Math.atan2(p.dz,p.dx)-Math.PI*.5);ctx.translate(-p.x,-p.z);
   ctx.beginPath();for(let v of t.path)ctx.lineTo(v.x,v.z);ctx.closePath();
   for(let [col,w] of [['#e94230',t.width*2+1.6],['#ece9e0',t.width*2+.52],['#414249',t.width*2]]){
    ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();
   }
   if(guide)for(let d=c.d;d<c.d+120;d+=5){
    let v=t.sample(d,t.at(d).line);ctx.fillStyle=v.limit<c.v?'#ed4135':'#78ebca';ctx.fillRect(v.x,v.z,.44,.44);
   }
   for(let v of s.cars){
    const after=runOut14(s,v);if(after>475)continue;
    const a=t.sample(v.d+after,v.x);
    ctx.save();ctx.translate(a.x,a.z);ctx.rotate(Math.atan2(a.dz,a.dx));ctx.fillStyle='#111';
    for(let k of [-1,1])for(let l of [-1,1])ctx.fillRect(k*1.46-.43,l*.84-.24,.86,.48);
    ctx.fillStyle=teams[v.team].color;ctx.fillRect(-2,-.63,3.4,1.26);ctx.fillRect(1,-.22,1.3,.44);
    ctx.fillRect(-2.15,-1,.33,2);ctx.fillRect(2,-1,.42,2);ctx.fillStyle='#fff';ctx.fillRect(-.23,-.22,.46,.44);ctx.restore();
   }
   ctx.restore();
  }
  return {render,destroy(){},kind:'2D'};
 }
 return {init,runOut14};
})();



