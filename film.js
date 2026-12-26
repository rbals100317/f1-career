// APEX SHIFT 11 • Offline PBR maps. Source and licensing in art/materials11.json.
// Decodes are shared between views. When a file is unavailable the procedural set stays valid.
'use strict';
globalThis.Scan11=(()=>{
 const ids=['Asphalt010','Grass004','Gravel004','Concrete008','Ground003','Metal006','Rock001'];
 const paths=ids.flatMap(id=>['-c','-nr'].map(s=>'art/'+id+s+'.webp'));
 const source=/*PACK11*/null;
 const library={bitmaps:null};
 const decode=async url=>{const im=new Image();im.decoding='async';im.src=url;await im.decode();if(im.naturalWidth!==1024)throw Error('surface size');return im};
 library.ready=typeof Image==='undefined'?Promise.resolve():Promise.all((source||paths).map(decode)).then(b=>library.bitmaps=b).catch(()=>null);
 return library;
})();

// All light contributions in the main camera remain scene-linear until the final transfer.
// Other cameras take the direct-to-SDR path unless explicitly configured for linear capture.
globalThis.Film11=(()=>{
 const vs=`#version 300 es
 layout(location=0)in vec2 pos;out vec2 uv;
 void main(){gl_Position=vec4(pos,0.,1.);uv=pos*.5+.5;}`;
 const fs=`#version 300 es
 precision highp float;
 uniform highp sampler2D hdr,zbuf,history;
 uniform vec2 texel;
 uniform vec4 optics; // exposure, speed, tan half diagonal scale, scene alpha
 uniform float sampleWeight;
 uniform int mode;
 uniform vec4 centers12[8],velocity12[8],exhaust12[8];
 uniform vec3 env12;
 in vec2 uv;out vec4 color;
 float Y(vec3 a){return dot(a,vec3(.2126,.7152,.0722));}
 float depth(vec2 q){return .062/(1.000078-texture(zbuf,q).r);}
 vec3 film(vec3 c){
   c=max(vec3(0.),c*optics.x);
   vec3 x=c*(1.52*c+.154)/(c*(1.44*c+.588)+.147);
   // Desaturate only the shoulder, preserve strong team colours and low-light detail.
   x=mix(x,vec3(Y(x)),.105*smoothstep(1.5,6.,Y(c)));
   return clamp(1.055*pow(max(vec3(.00001),x),vec3(.41666667))-.055,0.,1.);
 }
 float occ(vec2 p,float z,float scale){
    float a=z-depth(uv+p),b=z-depth(uv-p);
    // Symmetric pairs cancel first derivatives on sloping road surfaces.
    vec2 k=vec2(a,b)/scale;
    vec2 valid=1.-smoothstep(vec2(.51),vec2(1.36),abs(k));
    vec2 weight=smoothstep(vec2(.042),vec2(.39),k);
    return max(weight.x*valid.x,weight.y*valid.y)*smoothstep(.04,.32,dot(k,valid));
 }
 vec3 bright(vec2 q){vec3 x=texture(hdr,q).rgb;return min(x,vec3(5.))*smoothstep(.88,2.25,Y(x));}
 void main(){
   vec4 src=texture(hdr,uv);
   if(mode==1){color=mix(texture(history,uv),src,sampleWeight);return;}
   vec3 c=src.rgb;
   float z=depth(uv);
   #if QUALITY>=2
   if(env12.z>0.){
    vec2 blur=vec2(0.),heat=vec2(0.);
    float gust=sin(uv.y*461.+env12.x*11.7+sin(uv.x*219.+env12.x*5.1)*3.6);
    for(int i=0;i<8;i++){
     if(float(i)>=env12.z)break;
     vec4 p=centers12[i],motion=velocity12[i],e=exhaust12[i];
     if(abs(z-p.z)<1.3+1.67*p.w){
      vec2 off=(uv-p.xy)/motion.zw;
      off.x/=1.+1.25*(1.-p.w);
      blur+=motion.xy*(1.-smoothstep(.28,1.1,dot(off,off)));
     }
     if(e.w>.01&&z>e.z-.12){
      vec2 r=(uv-e.xy)*e.z/(optics.z*texel*vec2(.17,.21));
      heat+=vec2(.71*gust,.46*sin(env12.x*15.6+r.x*6.))*e.w*(1.-smoothstep(.07,1.,dot(r,r)))*clamp(16./e.z,0.,1.);
     }
    }
    heat.y+=.48*gust*env12.y*smoothstep(44.,97.,z)*(1.-smoothstep(184.,330.,z))*(1.-smoothstep(.05,.24,abs(uv.y-.5)));
    if(dot(heat,heat)>.002)c=mix(c,texture(hdr,uv+texel*heat*1.45).rgb,.77);
    if(dot(blur,blur)>2.e-8){
     vec2 front=uv+blur,back=uv-blur;
     float guard=1.-smoothstep(.3,1.42,max(abs(depth(front)-z),abs(depth(back)-z)));
     c=mix(c,.5*(texture(hdr,back).rgb+texture(hdr,front).rgb),.47*guard);
    }
   }
   #endif
   if(z<60.){
    float r=clamp(.075+z*.032,.075,1.18);
    vec2 d=texel*clamp(optics.z*r/z,2.1,23.);
    float o=occ(d*vec2(.76,.34),z,r)+occ(d*vec2(-.28,.61),z,r)+occ(d*vec2(.25,-.15),z,r*.51);
    #if QUALITY>=3
     o+=occ(d*vec2(.1,.38),z,r*.64)+occ(d*vec2(.69,-.73),z,r*1.3);o*=.6;
     // Depth-bounded diffuse bleed. Limit energy and suppress silhouette halos.
     vec2 q1=uv+d*vec2(.71,.53),q2=uv-d*vec2(.71,.53);
     vec3 bounce=min(texture(hdr,q1).rgb,vec3(1.55))*(1.-smoothstep(.02,r,abs(depth(q1)-z)))+
                 min(texture(hdr,q2).rgb,vec3(1.55))*(1.-smoothstep(.02,r,abs(depth(q2)-z)));
     c+=.036*min(1.,o)*bounce*sqrt(max(c,vec3(.01))); 
    #endif
    c*=1.-.113*o*(1.-smoothstep(24.,60.,z));
   }
   // Mild directional smoothing, restricted to high contrast subpixel edges.
   #ifndef NOAA
   vec3 a=texture(hdr,uv+texel*vec2(0.,1.)).rgb,b=texture(hdr,uv-texel*vec2(0.,1.)).rgb;
   vec3 l=texture(hdr,uv-texel*vec2(1.,0.)).rgb,h=texture(hdr,uv+texel*vec2(1.,0.)).rgb;
   float lo=min(min(Y(a),Y(b)),min(Y(l),Y(h))),hi=max(max(Y(a),Y(b)),max(Y(l),Y(h)));
   vec2 grad=vec2(Y(a)-Y(b),Y(l)-Y(h));
   if(hi-lo>max(.07,hi*.32)&&dot(grad,grad)>.0001){
    vec2 off=texel*normalize(grad)*.74;
    vec3 f=(texture(hdr,uv+off).rgb+texture(hdr,uv-off).rgb)*.5;
    if(Y(f)>=lo&&Y(f)<=hi)c=mix(c,f,.23);
   }
   #endif
   vec2 q=uv-.5;
   if(optics.y>.01&&abs(q.x)>.3&&z<54.){
    vec2 travel=texel*q*optics.y*6.;
    c=mix(c,.5*(texture(hdr,uv+travel).rgb+texture(hdr,uv-travel).rgb),smoothstep(.30,.51,abs(q.x))*.33);
   }
   vec2 v=texel*max(1.,.0016/texel.y);
   vec3 bloom=bright(uv+v)+bright(uv-v)+bright(uv+v*vec2(-1.,1.))+bright(uv+v*vec2(1.,-1.));
   #if QUALITY>=3
    v*=3.6;bloom+=.5*(bright(uv+v*vec2(.24,1.))+bright(uv-v*vec2(.24,1.))+bright(uv+v*vec2(1.,-.24))+bright(uv-v*vec2(1.,-.24)));
   #endif
   c+=.018*bloom;
   float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
   color=vec4(film(c)+noise/255.,src.a);
 }`;
 function create(g,alloc,quality,quad,pref,stats){
  if(quality<2||!g.getExtension('EXT_color_buffer_float'))return null;
  const prog=alloc('Program'),F=g.FRAMEBUFFER,R=g.RENDERBUFFER,T=g.TEXTURE_2D,C=g.COLOR_ATTACHMENT0,D=g.DEPTH_ATTACHMENT;
  for(let [kind,body] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
   const s=g.createShader(kind);g.shaderSource(s,body.replace('#version 300 es','#version 300 es\n#define QUALITY '+quality+(pref.aa9===1?'\n#define NOAA':'')));g.compileShader(s);
   g.attachShader(prog,s);g.deleteShader(s);
  }
  g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))return null;
  const loc={};for(const a of 'hdr zbuf history texel optics mode sampleWeight env12 centers12[0] velocity12[0] exhaust12[0]'.split(' '))loc[a]=g.getUniformLocation(prog,a);
  const fbo=alloc('Framebuffer'),ms=alloc('Framebuffer'),msCol=alloc('Renderbuffer'),msZ=alloc('Renderbuffer');
  const rgb=alloc('Texture'),z=alloc('Texture'),acc=[alloc('Texture'),alloc('Texture')],targets=[alloc('Framebuffer'),alloc('Framebuffer')];
  let w=0,h=0,n=0,live=false,aw=0,ah=0,ok=false,exposure=1;
  const samples=g.getInternalformatParameter(R,g.RGBA16F,g.SAMPLES),ds=g.getInternalformatParameter(R,g.DEPTH_COMPONENT24,g.SAMPLES);
  const max=pref.aa9===1?0:[...samples].find(v=>v<=4&&ds.includes(v))||0;
  function tex(t,isZ){
   g.activeTexture(g.TEXTURE0+14);g.bindTexture(T,t);
   g.texImage2D(T,0,isZ?g.DEPTH_COMPONENT24:g.RGBA16F,w,h,0,isZ?g.DEPTH_COMPONENT:g.RGBA,isZ?g.UNSIGNED_INT:g.HALF_FLOAT,null);
   g.texParameteri(T,g.TEXTURE_MIN_FILTER,isZ?g.NEAREST:g.LINEAR);g.texParameteri(T,g.TEXTURE_MAG_FILTER,isZ?g.NEAREST:g.LINEAR);
   for(let p of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(T,p,g.CLAMP_TO_EDGE);
   g.framebufferTexture2D(F,isZ?D:C,T,t,0);
  }
  const complete=()=>g.checkFramebufferStatus(F)===g.FRAMEBUFFER_COMPLETE;
  function start(W,H,accum=false){
   const k=accum||W*H>6300000?0:max;
   if(w!==W||h!==H||k!==n){
    w=W;h=H;n=k;
    g.bindFramebuffer(F,fbo);tex(rgb,false);tex(z,true);ok=complete();
    if(n){
     g.bindFramebuffer(F,ms);
     for(let [r,m,a] of [[msCol,g.RGBA16F,C],[msZ,g.DEPTH_COMPONENT24,D]]){
      g.bindRenderbuffer(R,r);g.renderbufferStorageMultisample(R,n,m,w,h);g.framebufferRenderbuffer(F,a,R,r);
     }
     if(!complete())n=0;
    }
   }
   if(accum&&ok&&(aw!==w||ah!==h)){
    aw=w;ah=h;
    for(let i=0;i<2;i++){g.bindFramebuffer(F,targets[i]);tex(acc[i],false);if(!complete()){ok=false;break}}
   }
   live=ok;stats.hdr=live;stats.samples=n;stats.filmMiB=((w*h*(12+12*n)+aw*ah*16)/1048576).toFixed(1);
   g.bindFramebuffer(F,live?n?ms:fbo:null);
   return live;
  }
  function finish(ev,speed,lens,dt,phase,fx){
   if(!live)return;
   if(n){
    g.bindFramebuffer(g.READ_FRAMEBUFFER,ms);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,fbo);
    g.blitFramebuffer(0,0,w,h,0,0,w,h,g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT,g.NEAREST);
   }
   g.bindFramebuffer(F,null);g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.useProgram(prog);g.bindVertexArray(quad.vao);
   function bind(id,slot,t){g.activeTexture(g.TEXTURE0+slot);g.bindTexture(T,t);g.uniform1i(loc[id],slot)}
   bind('hdr',14,rgb);bind('zbuf',15,z);bind('history',11,rgb);
   g.uniform2f(loc.texel,1/w,1/h);
   g.uniform3f(loc.env12,fx?.t||0,fx?.air||0,fx?.n||0);
   if(fx?.n){
    g.uniform4fv(loc['centers12[0]'],fx.centers);g.uniform4fv(loc['velocity12[0]'],fx.motion);g.uniform4fv(loc['exhaust12[0]'],fx.pipes);
   }
   exposure=dt>0?exposure+(ev-exposure)*(1-Math.exp(-dt*2.48)):ev;
   g.uniform4f(loc.optics,exposure,speed,h*lens*.5,1);
   if(phase){
    let i=phase.index%2;g.bindFramebuffer(F,targets[i]);bind('history',11,acc[1-i]);
    g.uniform1i(loc.mode,1);g.uniform1f(loc.sampleWeight,1/(1+phase.index));g.drawArrays(g.TRIANGLES,0,3);
    g.bindFramebuffer(F,null);bind('hdr',14,acc[i]);stats.draws++;
   }
   g.uniform1i(loc.mode,0);g.drawArrays(g.TRIANGLES,0,3);stats.draws++;g.enable(g.DEPTH_TEST);
   g.bindVertexArray(null);live=false;
  }
  return {start,finish};
 }
 return {create}
})();
