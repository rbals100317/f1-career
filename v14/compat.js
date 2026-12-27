// WebGL 1 devices retain a lightweight perspective renderer.
globalThis.CompatView=(()=>{
 const {unit,cross,sub,add,scale,Mesh}=Model,{clamp,mix}=Grid;
 const vert=`
 precision highp float;
 attribute vec3 pos,nor,col,tag;
 uniform vec3 eye,right,up,forward,base,axisX,axisY,axisZ;
 uniform vec2 lens;
 uniform vec3 paint,stripe,accent,rubber;
 uniform float flap;
 varying vec3 world,N,color,uv;
 varying float depth;
 void main(){
  mat3 m=mat3(axisX,axisY,axisZ);
  vec3 p=pos;float part=floor(tag.x/32.);
  if(part==3.&&flap>.5){
    vec2 q=pos.yz-vec2(.949,-2.539);
    p.yz=vec2(.949,-2.539)+mat2(.6,-.8,.8,.6)*q;
  }
  world=base+m*p;
  N=m*nor;color=col.r< -3.5?rubber:col.r< -2.5?accent:col.r< -1.5?stripe:col.r<-.5?paint:col;
  if(color.g>8.)color.g-=16.;
  uv=vec3(mod(tag.x,32.),tag.yz);
  vec3 d=world-eye;
  depth=dot(d,forward);
  gl_Position=vec4(dot(d,right)*lens.x,dot(d,up)*lens.y,depth*1.00018-.124,depth);
 }`;
 const common=`
 precision highp float;
 uniform float rain,night,dusk,time;
 uniform vec3 sunDir;
 float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p) {
  vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
 }
 vec3 haze(){
  return mix(mix(mix(vec3(.84,.89,.94),vec3(.995,.59,.37),dusk),vec3(.13,.14,.25),night),mix(vec3(.54,.59,.64),vec3(.13,.15,.2),night),rain);
 }`;
 const skyVS=`attribute vec2 pos;varying vec2 v;
 void main(){v=pos;gl_Position=vec4(pos,.999,1.);}`;
 const skyFS=common+`
 varying vec2 v;
 uniform vec3 right,up,forward;
 uniform vec2 lens;
 void main(){
  vec3 d=normalize(forward+right*v.x/lens.x+up*v.y/lens.y);
  float y=clamp(d.y,0.,1.);
  vec3 top=mix(mix(vec3(.14,.43,.74),vec3(.235,.28,.52),dusk),vec3(.017,.018,.07),night);
  vec3 col=mix(haze(),mix(top,vec3(.22,.25,.3)*(1.-.8*night),rain),pow(y,.54));
  vec2 p=d.xz/(y+.09)*1.85+time*.0015;
  float cloud=noise(p)*.5+.26*noise(p*2.6)+.14*noise(p*6.2)+.1*noise(p*11.);
  col+=smoothstep(.43,.72,cloud)*(.36-.25*night)*smoothstep(.01,.25,y)*mix(vec3(.94,.92,.9),vec3(1.,.5,.2),dusk);
  float s=max(0.,dot(normalize(sunDir),d));
  col+=(pow(s,16.)*.24+pow(s,480.)*.62+step(.99971,s)*.98)*(1.-rain)*(1.-night)*vec3(1.,.86,.66);
  gl_FragColor=vec4(col,1.);
 }`;
 function init(canvas,s){
  const quality=0;
  let gl=canvas.getContext('webgl',{alpha:!!s.garage,antialias:quality>0,powerPreference:'high-performance'});
  if(!gl)return null;
  const resources=[],arr=gl.ARRAY_BUFFER;
  function shader(type,src){
   let sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;
  }
  function program(v,f){
   let p=gl.createProgram(),a=shader(gl.VERTEX_SHADER,v),b=shader(gl.FRAGMENT_SHADER,f);
   gl.attachShader(p,a);gl.attachShader(p,b);
   ['pos','nor','col','tag'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);
   gl.deleteShader(a);gl.deleteShader(b);
   if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
   let u={p};for(let n of 'eye right up forward lens base axisX axisY axisZ rain night dusk time sunDir lamp sheet ghost paint stripe accent rubber flap'.split(' '))u[n]=gl.getUniformLocation(p,n);
   return u;
  }
  const cheap=quality===0;
  const lite=`precision highp float;
  varying vec3 world,N,color,uv;varying float depth;
  uniform sampler2D sheet;uniform float rain,night,dusk,lamp,ghost;uniform vec3 eye,sunDir;
  void main(){
   float m=uv.x;
   vec3 n=normalize(N+vec3(.0001));vec3 c=color;
   float brightness=(.75+.33*abs(dot(n,normalize(sunDir))))*(1.-night*.36);
   if(m>.5&&m<1.5){
    c*=.78+.25*abs(uv.y-.5)*2.;
    c+=.025*fract(dot(floor(world.xz*23.),vec2(.269,.794)))+rain*.1;
   }else if(m>2.5&&m<3.5)brightness=1.2;
   else if(m>3.5&&m<4.5){c+=vec3(.11,.125,.14)*max(0.,reflect(normalize(world-eye),n).y);brightness=max(brightness,.8);}
   else if(m>5.5&&m<6.5){c=texture2D(sheet,uv.yz).rgb;brightness=.96;}
   else if(m>6.5&&m<7.5)brightness=.46+lamp;
   else if(m>7.5&&m<8.5){gl_FragColor=vec4(.012,.013,.02,.73*(1.-smoothstep(.32,.5,max(abs(uv.y-.5),abs(uv.z-.5)))));return;}
   else if(m>8.5&&m<9.5){vec2 p=uv.yz*vec2(42.,16.);float t=fract(dot(floor(p),vec2(.378,.773)));c=mix(vec3(.15,.18,.25),vec3(.71,.19,.12),step(.5,t));if(t>.84)c=vec3(.9);}
   else if(m>9.5&&m<10.5){c*=.63+.32*step(.59,fract(uv.z));}
   else if(m>10.5&&m<11.5)c*=.15+.82*mod(floor(uv.y*32.)+floor(uv.z*2.),2.);
   else if(m>11.5&&m<12.5)brightness=1.15;
   else if((m>12.5&&m<13.5)||(m>18.5&&m<21.5))discard;
   vec3 fog=mix(mix(vec3(.84,.89,.94),vec3(.995,.59,.37),dusk),vec3(.13,.14,.25),night);
   vec3 result=mix(c*brightness,fog,clamp((depth-15.)*(.0023+.003*rain),0.,.96));
   if(ghost>.5)result=mix(result,vec3(.11,.88,1.),.63);
   gl_FragColor=vec4(result,ghost>.5?.32:1.);
  }`;
  const liteSky=skyFS.replace('float cloud=noise(p)*.5+.26*noise(p*2.6)+.14*noise(p*6.2)+.1*noise(p*11.);','float cloud=noise(p)*.66+.24*noise(p*2.6);');
  let prog=program(vert,lite),sky=program(skyVS,liteSky);
  function upload(a,div=12){
   let buffer=gl.createBuffer();resources.push(buffer);gl.bindBuffer(arr,buffer);gl.bufferData(arr,new Float32Array(a),gl.STATIC_DRAW);
   return {buffer,n:a.length/div};
  }
  let screen=upload([-1,-1,3,-1,-1,3],2);
  const env=s.garage?{}:World.makeTrack(s.t,0,true);
  for(let k in env){
   const m=env[k];env[k]=upload(m.data);
   if(m.sections)env[k].ranges=m.sections.map((v,i)=>({...v,end:m.sections[i+1]?.start??env[k].n}));
  }
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,World.atlas(s.opts.number));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const sm=new Mesh();sm.quad([-1.33,.028,-2.92],[1.33,.028,-2.92],[1.33,.028,2.8],[-1.33,.028,2.8],'#000000',8);
  let shadow=upload(sm.data);
  const models=[upload(Model.formula(2,1,false,0,false,1).data),upload(Model.formula(2,1,true,0,false,2).data)];
  function getCar(v){
   const tones=Model.palette(v.team,v.tire,v.player?s.opts.paint:0);
   ['paint','stripe','accent','rubber'].forEach((key,i)=>gl.uniform3fv(prog[key],tones[i]));
   gl.uniform1f(prog.flap,+!!v.drs);return models[v.player?0:1];
  }
  function model(base=[0,0,0],x=[1,0,0],y=[0,1,0],z=[0,0,1]){
   gl.uniform3fv(prog.base,base);gl.uniform3fv(prog.axisX,x);gl.uniform3fv(prog.axisY,y);gl.uniform3fv(prog.axisZ,z);
  }
  let eyeX=0,eyeZ=0,lookX=0,lookZ=0,range=cheap?385:quality===2?850:590;
  function draw(mesh){
   gl.bindBuffer(arr,mesh.buffer);for(let i=0;i<4;i++)gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,12*i);
   if(!mesh.ranges){gl.drawArrays(gl.TRIANGLES,0,mesh.n);return}
   let start=-1,end=0;
   for(const v of mesh.ranges){
    if(v.start===v.end)continue;
    const dx=v.x-eyeX,dz=v.z-eyeZ;
    if(!v.permanent&&(dx*lookX+dz*lookZ < -v.pad||dx*dx+dz*dz > (range+v.pad)**2))continue;
    if(v.start!==end&&start>=0){gl.drawArrays(gl.TRIANGLES,start,end-start);start=-1}
    if(start<0)start=v.start;end=v.end;
   }
   if(start>=0)gl.drawArrays(gl.TRIANGLES,start,end-start);
  }
  const worldUp=[0,1,0],night=+(s.t.scene==='night'),dusk=s.t.scene==='dusk'?1:s.t.scene==='desert'?.82:0;
  const sun=[.86,dusk?.14:.53,-.44],xyz=a=>[a.x,a.y,a.z];
  let density=1;
  function adapt(fps){if(quality===2)return;if(fps<33&&density>.67)density=Math.max(.65,density-.13);else if(fps>56&&density<1)density=Math.min(1,density+.05)}
  function render(cam=0,guide=true,rear=false){
   const ratio=density*Math.min(window.devicePixelRatio||1,[.82,1.25,1.8][quality],(quality===0?1152:quality===1?1800:2400)/Math.max(1,canvas.clientWidth));
   let W=Math.max(1,Math.round(canvas.clientWidth*ratio)),H=Math.max(1,Math.round(canvas.clientHeight*ratio));
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
   const {me:c,t}=s;
   let h=cam===0?2.35:cam===1?1.33:.971,back=cam===0?6.65:cam===1?.276:-.325;
   if(rear){h=1.29;back=2.31}
   const at=t.sample(c.d,c.x),a=t.sample(c.d-back,c.x),f=t.sample(c.d+(rear?-25:14),c.x*.91);
   let eye=xyz(a);eye[1]+=h;
   const turn=rear?-1:1;
   const aim=add(xyz(at),[at.dx*17*turn,(rear?.86:cam===0?-.82:.14)+at.slope*17*turn,at.dz*17*turn]);
   let forward=unit(sub([mix(aim[0],f.x,.25),aim[1],mix(aim[2],f.z,.25)],eye));
   let right=unit(cross(forward,worldUp)),up=cross(right,forward);eyeX=eye[0];eyeZ=eye[2];lookX=forward[0];lookZ=forward[2];
   let zoom=(cam===0?1.79:1.58)-c.v*.0018-(c.boost?.048:0);
   if(W/H<1.3)zoom*=Math.max(.56,W/H*.79);
   function commonUniforms(u){
    gl.useProgram(u.p);
    gl.uniform3fv(u.forward,forward);gl.uniform3fv(u.up,up);gl.uniform3fv(u.right,right);gl.uniform3fv(u.sunDir,sun);
    gl.uniform2f(u.lens,zoom*H/W,zoom);gl.uniform1f(u.night,night);gl.uniform1f(u.rain,s.wet);gl.uniform1f(u.dusk,dusk);gl.uniform1f(u.time,s.time);
   }
   gl.clearColor(.15,.18,.22,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
   commonUniforms(sky);gl.bindBuffer(arr,screen.buffer);gl.enableVertexAttribArray(0);
   for(let j=1;j<4;j++)gl.disableVertexAttribArray(j);
   gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);gl.drawArrays(gl.TRIANGLES,0,3);
   commonUniforms(prog);gl.enable(gl.DEPTH_TEST);
   gl.uniform3fv(prog.eye,eye);gl.uniform1i(prog.sheet,0);gl.uniform1f(prog.lamp,0);gl.uniform1f(prog.ghost,0);
   for(let j=1;j<4;j++)gl.enableVertexAttribArray(j);
   model();draw(env.mesh);draw(env.detail);draw(env.trees);draw(env.horizon);if(guide)draw(env.line);
   for(const v of (s.ghost?[...s.cars,s.ghost]:s.cars)){
    if(v.out&&!v.player||rear&&v.player)continue;
    let gap=Racing.delta(v.d,c.d,t.length)*turn;
    if(!v.player&&(gap< -13||gap>380))continue;
    let a=t.sample(v.d,v.x),y=clamp(v.lateral*.008,-.102,.102);
    const z=unit([a.dx-a.dz*y,a.slope,a.dz+a.dx*y]),x=unit(cross(z,worldUp));
    model(xyz(a),x,cross(x,z),z);
    gl.uniform1f(prog.lamp,v.brake>.05?1.1:s.wet>.4&&s.time%1<.55?.98:.04);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);if(!v.ghost)draw(shadow);
    gl.depthMask(true);if(!v.ghost)gl.disable(gl.BLEND);gl.uniform1f(prog.ghost,v.ghost?1:0);draw(getCar(v));gl.disable(gl.BLEND);
   }
  }
  function studio(team,paint,angle=.96,elev=.245,design,cfg,vehicle,lens=1){
   const W=canvas.width=Math.max(1,Math.floor(canvas.clientWidth*1.5)),H=canvas.height=Math.max(1,Math.floor(canvas.clientHeight*1.5));
   gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.enable(gl.DEPTH_TEST);gl.useProgram(prog.p);
   for(let j=0;j<4;j++)gl.enableVertexAttribArray(j);
   const pos=[Math.sin(angle)*11*Math.cos(elev),.44+11*Math.sin(elev),Math.cos(angle)*11*Math.cos(elev)],dir=unit(sub([0,.44,0],pos)),right=unit(cross(dir,worldUp));
   gl.uniform3fv(prog.eye,pos);gl.uniform3fv(prog.forward,dir);gl.uniform3fv(prog.up,cross(right,dir));gl.uniform3fv(prog.right,right);
   gl.uniform3fv(prog.sunDir,[.5,1,.44]);gl.uniform1f(prog.lamp,.3);
   const zoom=lens*Math.min(3.21,6.68*H/W);gl.uniform2f(prog.lens,zoom,zoom*W/H);
   gl.uniform1i(prog.sheet,0);model();
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);draw(shadow);gl.depthMask(true);gl.disable(gl.BLEND);
   draw(getCar({team,tire:0,player:true}));
  }
  function destroy(){
   for(let b of resources)gl.deleteBuffer(b);
   gl.deleteTexture(tex);gl.deleteProgram(prog.p);gl.deleteProgram(sky.p);gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return {render,destroy,studio,adapt,kind:'3D · WebGL 1'};
 }
 return {init};
})();
