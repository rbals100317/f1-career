// APEX SHIFT 13 · Native WebGPU forward renderer and two-level software ray tracer.
// Shared CPU physics + camera + mesh/Lod cache live in view.js. No WebGL readback here.
'use strict';
globalThis.GPU13=(()=>{
 const common=`
struct Frame {
 eye:vec4f, f:vec4f, r:vec4f, u:vec4f, sun:vec4f,
 sx:vec4f, sy:vec4f, origin:vec4f, size:vec4f, mode:vec4f,
 dash:vec4f, motion:vec4f, wall:vec4f,
 lastEye:vec4f, lastR:vec4f, lastU:vec4f, lastF:vec4f,
 lights:array<vec4f,8>, extra:vec4f, options:vec4f,
 neck:array<vec4f,4>, floor:vec4f
}
@group(0) @binding(0) var<uniform> g:Frame;
fn sat(x:f32)->f32{return clamp(x,0.,1.);}
fn hash(x:vec2f)->f32{
 let p=fract(x.xyx*vec3f(.1031,.103,.0973));
 let a=p+dot(p,p.yzx+33.33);return fract((a.x+a.y)*a.z);
}
fn noise(x:vec2f)->f32{
 let q=floor(x);let t=fract(x);let u=t*t*(3.-2.*t);
 return mix(mix(hash(q),hash(q+vec2f(1,0)),u.x),mix(hash(q+vec2f(0,1)),hash(q+1.),u.x),u.y);
}
fn ray(uv:vec2f)->vec3f{
 let xy=(uv*vec2f(2,-2)+vec2f(-1,1)-g.size.zw)/vec2f(g.r.w,g.u.w);
 return g.f.xyz+g.r.xyz*xy.x+g.u.xyz*xy.y;
}
fn horizon()->vec3f{
 return mix(mix(vec3f(.6,.745,.97),vec3f(1.1,.576,.296),g.sun.w),vec3f(.038,.06,.124),g.f.w)*(1.-.53*g.origin.w);
}
fn ambience(dir:vec3f)->vec3f{
 let h=sat(dir.y);let n=g.f.w;let dusk=g.sun.w;
 if(g.mode.x>0.){
  let q=abs(dir.xz);
  let strip=smoothstep(.875,.91,q.x+h*.25)*(1.-smoothstep(.108,.144,q.y));
  let panel=smoothstep(.68,.73,h)*(1.-smoothstep(.23,.28,min(q.x,q.y)));
  return vec3f(.68,.8,1.)*(.09+.19*h+strip*2.+panel*1.8);
 }
 let light=pow(sat(dot(dir,g.sun.xyz)),18.);
 let t=mix(vec3f(.09,.315,.71),vec3f(.11,.142,.334),dusk);
 let blue=mix(horizon(),mix(t,vec3f(.005,.011,.035),n),pow(h,.53));
 let cloud=mix(vec3f(.48,.548,.61),vec3f(.04,.06,.117),n);
 let sun=(.26+1.48*dusk)*vec3f(1.,.61,.33)*(1.-n);
 return mix(blue+light*sun,cloud,g.origin.w*.82)*(.32+.68*smoothstep(-.16,.075,dir.y));
}
fn screenPos(i:u32)->vec4f{return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,1.,1.);}
@vertex fn fullscreen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return screenPos(i);}
`;
 const scene=common+`
@group(0) @binding(1) var<storage,read> rigs:array<vec4f>;
@group(1) @binding(0) var linear:sampler;
@group(1) @binding(1) var board:texture_2d<f32>;
@group(1) @binding(2) var typeMap:texture_2d<f32>;
@group(1) @binding(3) var leaves:texture_2d<f32>;
@group(1) @binding(4) var crowd:texture_2d<f32>;
@group(1) @binding(5) var cells:texture_2d<f32>;
@group(1) @binding(6) var baseMap:texture_2d_array<f32>;
@group(1) @binding(7) var packMap:texture_2d_array<f32>;
@group(1) @binding(8) var sunDepth:texture_depth_2d;
@group(1) @binding(9) var pcf:sampler_comparison;
@group(1) @binding(10) var signs:texture_2d<f32>;
@group(1) @binding(11) var planar:texture_2d<f32>;
@group(1) @binding(12) var edge:sampler;
@group(1) @binding(13) var ink14:texture_2d_array<f32>;
struct Raw { @location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec3f,@location(3) t:vec3f }
struct Car {
 @location(4) x:vec4f,@location(5) y:vec4f,@location(6) z:vec4f,@location(7) b:vec4f,
 @location(8) paint:vec4f,@location(9) stripe:vec4f,@location(10) accent:vec4f,@location(11) tyre:vec4f
}
struct Output {
 @builtin(position) clip:vec4f,
 @location(0) world:vec3f, @location(1) norm:vec3f, @location(2) c:vec4f,
 @location(3) uv:vec2f,@location(4) local:vec3f,@location(5) @interpolate(flat) code:vec4i,
 @location(6) @interpolate(flat) stripe:vec3f, @location(7) @interpolate(flat) accent:vec3f,
 @location(8) power:vec2f, @location(9) info14:vec3f, @location(10) imported14:vec4f
}
fn project(p:vec3f)->vec4f{
 let d=p-g.eye.xyz;let z=dot(d,g.f.xyz);
 return vec4f(vec2f(dot(d,g.r.xyz)*g.r.w,dot(d,g.u.xyz)*g.u.w)+g.size.zw*z,z*1.000039-.062,z);
}
fn sunPos(p:vec3f)->vec4f{
 let q=p-g.origin.xyz;
 return vec4f(vec2f(dot(q,g.sx.xyz),dot(q,g.sy.xyz))/g.sx.w,.5-dot(q,g.sun.xyz)/224.,1.);
}
fn rot(a:f32)->mat2x2f{let c=cos(a);let s=sin(a);return mat2x2f(c,s,-s,c);}
fn basic(v:Raw)->Output{
 var o:Output;o.world=v.p;o.local=v.p;o.norm=v.n;o.c=vec4f(v.c,1);o.uv=v.t.yz;
 o.code=vec4i(i32(v.t.x+.5),0,-1,0);return o;
}
fn terrain(v:Raw)->Output{
 var o=basic(v);var p=v.p;let k=o.code.x;let t=g.eye.w;
 if(k>=300){
  o.code.x=k-300;
  if(g.wall.w>0.){
   let dent=g.wall.z*smoothstep(0.,3.,g.wall.w)*(1.-smoothstep(.1,4.6,distance(p.xz,g.wall.xy)));
   let a=(v.t.x-f32(k))*7.;p+=vec3f(cos(a)*.34,-.081,sin(a)*.34)*dent;
   o.c=vec4f(v.c*(1.-dent*.68),1.);
  }
 }else if(k>=200){
  o.code.x=k-200;p.y+=v.t.z*(.057*sin(t*1.38+v.t.y)+.024*sin(t*2.01+v.t.y*.68));
 }else if(k>=100){
  o.code.x=k-select(100,150,k>=150);
  let a=(v.t.x-f32(k))*7.;let d=rot(t*.015)*o.uv-o.uv;
  p+=vec3f(cos(a)*d.x,d.y,sin(a)*d.x);
 }else if(k==32||k==37||k==26){
  p+=vec3f(.109,.072,.08)*v.t.y*sin(t*2.72+p.x*.34+p.z*.21-v.t.y*4.);
 }else if(k==38){
  p.y+=smoothstep(.19,.93,sin(p.x*.51+p.z*.44+t*2.87))*.14*fract(v.t.z*16.);
 }
 o.world=p;o.clip=project(p);return o;
}
@vertex fn world(v:Raw)->Output{return terrain(v);}
@vertex fn depthWorld(v:Raw)->@builtin(position) vec4f{return sunPos(terrain(v).world);}
@vertex fn workshop(v:Raw)->Output{
 var o=basic(v);let mark=i32(v.t.z+.5);
 o.code=vec4i(500+mark,0,-1,0);o.uv=v.t.xy;
 if((mark>=20 && mark<=23) || (mark>=56 && mark<=59)){
  let i=mark%4;let pivot=g.neck[i].xyz;let q=g.eye.w*(.89+.082*f32(i))+f32(i)*3.14;
  var p=v.p-pivot;
  if(mark>=56){p.y=mix(p.y,v.t.x-pivot.y,.92*(1.-smoothstep(.02,.117,abs(fract(q*.301)*3.3-1.65))));}
  let s=rot(.056*sin(q)+.104*smoothstep(.29,.82,sin(.61*q)))*p.xz;
  o.world=pivot+vec3f(s.x,p.y+.005*sin(q*1.2),s.y);
 }
 o.clip=project(o.world);return o;
}
fn plant(v:Raw,x:vec4f,y:vec4f)->Output{
 var o=basic(v);let k=o.code.x;let spin=rot(y.w*6.2831853);let p=v.p;
 let breeze=sin(x.x*.17+x.z*.14+y.w*2.+g.eye.w*(1.04+y.w));
 if(k>=42 && k<=45){
  let offset=spin*p.xz*x.w;
  o.world=x.xyz+vec3f(offset.x,p.y*x.w+dot(offset,y.xz),offset.y);
  o.norm=normalize(vec3f(-y.x,1.,-y.z));o.c=vec4f(v.c*(.9+.24*y.w),1);
  if((k==43&&y.w>.026)||(k==45&&y.w<.928)){o.c.w=0.;}
 }else{
  if(k==23){
   let across=normalize(vec3f(g.r.x,.001,g.r.z));
   let arch=(1.-min(1.,p.x*p.x*3.8))*sin(p.y*3.14159)*.146;
   o.world=x.xyz+(across*p.x+vec3f(across.z,0.,-across.x)*arch)*x.w*y.x+vec3f(0,p.y*x.w,0);
   o.norm=normalize(vec3f(across.x*p.x+.14,.37+p.y*.43,across.z*p.x+.28));
   o.c=vec4f(vec3f(y.z)*(vec3f(1)+vec3f(.14,-.04,-.18)*(y.w-.5)),1);
  }else{
   let off=spin*p.xz*x.w*y.x;
   o.world=x.xyz+vec3f(off.x,p.y*x.w,off.y);o.c=vec4f(v.c*y.z,1);
  }
  o.uv=(vec2f(y.y-4.*floor(y.y*.25),floor(y.y*.25))+.004+v.t.yz*.992)*vec2f(.25,.5);
 }
 o.world+=vec3f(.009,0.,.004)*x.w*p.y*(.61+.94*g.origin.w)*breeze;
 o.clip=project(o.world);return o;
}
@vertex fn foliage(v:Raw,@location(4) x:vec4f,@location(5) y:vec4f)->Output{return plant(v,x,y);}
@vertex fn depthFoliage(v:Raw,@location(4) x:vec4f,@location(5) y:vec4f)->@builtin(position) vec4f{return sunPos(plant(v,x,y).world);}
struct Edit14 { @location(12) shift14:vec4f, @location(13) axis:vec3f, @location(14) finish:vec3f }
fn twist14(v:vec3f,axis:vec3f,a:f32)->vec3f{
 let c=cos(a);return v*c+cross(axis,v)*sin(a)+axis*dot(axis,v)*(1.-c);
}
fn vehicle(v:Raw,i:Car,binding14:Edit14)->Output{
 var o=basic(v);let part=(o.code.x/32)%64;var mat=o.code.x%32;
 var finish14=o.code.x/2048;let native14=finish14>0;
 let row=31*i32(abs(i.accent.w)+.5);
 let health=rigs[row+2];let config=rigs[row+3];let dims=rigs[row+12];let shell=rigs[row+14];
 let under=rigs[row+15];let panels=rigs[row+23];let service=rigs[row+24];let scar=rigs[row+17];
 let team=i32(dims.w+.5);let player=i.accent.w>0.;let side=sign(v.p.x);
 var p=v.p;var n=v.n;var c=v.c;var alpha=1.-.62*i.tyre.w;
 var lamp=i.y.w;let ax=abs(p.x);
 let custom14=native14&&binding14.shift14.w==14.;
 let axis=binding14.axis;let useAxis=custom14&&dot(axis,axis)>.5;
 let secondary=part==16||part==36||part==37;
 if(custom14){p-=binding14.shift14.xyz;o.imported14=vec4f(binding14.finish,1.);}
 if(c.r<0.){c=select(select(i.paint.xyz,i.stripe.xyz,c.r< -1.5),select(i.accent.xyz,i.tyre.xyz,c.r< -3.5),c.r< -2.5);}
 else if(c.g< -24.){c.g+=32.;}else if(c.g>8.){c.g-=16.;}
 if(part==1||part==2||part==6||part==8||part==12||part==15||part==40){
  let front=p.z>0.;let wi=select(2,0,front)+select(0,1,p.x>0.);
  let w=rigs[row+4+wi];let a=rigs[row+8+wi];
  let hub=vec3f(side*select(.77,.8175,front),.36,select(-1.82,1.74,front));
  var link=select(select(1.,sat((ax-.1)/select(.409,.508,front)),part==6||part==12),0.,part==40);
  if(native14&&(part==6||part==12)){link=smoothstep(.175,select(.470,.570,front),ax);}
  if(!native14&&(part==12||part==40)&&select(rigs[row+1].w,rigs[row+1].z,front)>.5){p.y=.69-p.y;n.y=-n.y;}
  p-=hub;
  if(part==1||part==2||part==8){
   if(useAxis){p=twist14(p,axis,w.w);n=twist14(n,axis,w.w);}
   else{p=vec3f(p.x,rot(w.w)*p.yz);n=vec3f(n.x,rot(w.w)*n.yz);}
   if(part==8){lamp=smoothstep(550.,1030.,a.y);}
  }
  let turn=rot(-a.x*link);let camb=rot(w.y*side*link);
  p=vec3f(turn*p.xz,p.y).xzy;n=vec3f(turn*n.xz,n.y).xzy;
  p=vec3f(camb*p.xy,p.z);n=vec3f(camb*n.xy,n.z);
  if(mat==5||mat==18||mat==19){
   let f=1.-smoothstep(-.29,-.188,p.y);
   p.x+=f*(sign(p.x)*w.z*.45+rigs[row+21][wi]*.0034);p.z+=f*rigs[row+22][wi]*.0037;
   if(native14){
    let df=max(.002,w.z);let bound=-.362+df;let radius14=clamp(.0043+df*.29,.004,.013);
    let contact14=sat(.5+.5*(p.y-bound)/radius14);
    p.y=mix(bound,p.y,contact14)+radius14*contact14*(1.-contact14);
    if(mat==5&&n.y<-.58){n=normalize(mix(vec3f(0.,-1.,0.),n,contact14));}
   }else{p.y=max(p.y,-.362+w.z);}
   if(mat==5&&i.x.w>2.5){mat=22;}
  }
  p+=hub+link*vec3f(side*(a.w+select(dims.z,dims.y,front)-abs(hub.x)),w.x,select(-.5,.5,front)*(dims.x-3.56));
  if(part==1||part==2){p.x+=side*service.x;if(service.y>.5){alpha=0.;}}
 }else if(part==9){
  let hp=select(shell.x,shell.y,p.x>=0.);let dent=(1.-hp)*exp(-3.8*p.z*p.z)*smoothstep(.2,.68,ax);
  p.x+=side*(panels.y*.65-dent*(.108+.027*sin(p.y*52.+p.z*22.)));p.y-=dent*.034;
  if(hp<.14 && p.z>-.98 && p.y<.649){alpha=0.;}
  if(mat==27||mat==28){if(floor(v.t.z)>=rigs[row+16].x){alpha=0.;}mat=14;}
 }else if(part==13||part==19){
  let hp=select(select(health.x,health.y,p.x>=0.),shell.w,ax<.15);
  p.y+=(-.083+.029*sin(scar.w*41.+p.x*4.))*(1.-hp)*smoothstep(.18,.82,ax)+config.x*.026*ax;
  p.z-=.112*(1.-hp)*smoothstep(.22,.98,ax);
  if(hp<.14){alpha=0.;}
  p+=vec3f(0,-.04,.92)*panels.x;
 }else if(part==3||part==14){
  let center=vec2f(.949,-2.539);let spin=rot(-i.z.w*select(.49,.41,native14));
  if(part==3){
   if(useAxis){
    let pin=vec3f(0.,center);p=twist14(p-pin,axis,-.41*i.z.w)+pin;n=twist14(n,axis,-.41*i.z.w);
   }else{p=vec3f(p.x,spin*(p.yz-center)+center);n=vec3f(n.x,spin*n.yz);}
   if(under.w<.14){alpha=0.;}
  }else{
   let pin=vec2f(.811,-2.443);p+=vec3f(0.,spin*(pin-center)+center-pin)*smoothstep(2.353,2.428,-p.z);
  }
 }else if(part==4||part==16||(part>=35&&part<=38)){
  if(native14){
   if(part==16&&sign(p.x)==sign(config.z)){
    let point=vec3f(sign(p.x)*.058,.657,.504);
    let haxis=select(vec3f(0.,1.,0.),axis,useAxis);
    let lever=.156*sign(p.x)*sat(abs(config.z));
    p=twist14(p-point,haxis,lever)+point;n=twist14(n,haxis,lever);
   }
   if(part==36){p+=select(vec3f(0.,0.,1.),axis,useAxis)*.0032*select(rigs[row+19].y,i.z.w,p.x>0.);}
   if(part==37){
    let idx=round(v.p.x/.056);let turn=select(select(rigs[row+19].y,config.y,idx>.5),config.x,idx<-.5)*1.0472;
    let point=vec3f(idx*.056,.609,.409);let dax=select(vec3f(0.,0.,1.),axis,useAxis);
    p=twist14(p-point,dax,turn)+point;n=twist14(n,dax,turn);
   }
  }
  if(custom14&&secondary){p+=binding14.shift14.xyz;}
  if(useAxis&&!secondary){
   let center=vec3f(0.,.657,.49);p=center+twist14(p-center,axis,-i.b.w*4.67);n=twist14(n,axis,-i.b.w*4.67);
  }
  let hub=vec2f(0,.657);let pin=vec2f(.657,.49);let turn=rot(select(-i.b.w*4.67,0.,useAxis&&!secondary));
  p=vec3f(turn*((p.xy-hub)*vec2f(.84+.18*rigs[row+18].y,.8+.25*rigs[row+18].y))+hub,p.z);
  p=vec3f(p.x,rot(.369)*(p.yz-pin)+pin);p.y-=.017;
  n=vec3f(turn*n.xy,n.z);n=vec3f(n.x,rot(.369)*n.yz);
  p+=service.w*vec3f(0,.56,.28);
 }else if(part==5){
  p=vec3f(rot(-clamp(i.b.w*.9,-.25,.25))*p.xz,p.y).xzy;
  if(player&&g.mode.y>1.5){alpha=0.;}
 }else if(part==11||part==29){
  if(!native14&&part==11){p.y-=.224*smoothstep(-.4,-.17,p.z)*(1.-smoothstep(.45,.68,p.z))*(1.-smoothstep(.146,.268,ax))*smoothstep(.315,.558,p.y);}
  p.z-=(1.-shell.z)*.397*smoothstep(1.55,2.66,p.z);
  if(part==29){p+=g.extra.w*vec3f(0.,.21,.44);}
 }
 if(custom14&&!secondary){p+=binding14.shift14.xyz;}
 if(player&&g.options.x>.5&&(part==24||part==25||part==35||part==38)){alpha=0.;}
 if(part==22||part==26||part==10){p+=vec3f(0,1.05,.24)*panels.y;}
 if(part==27||part==3||part==14||part==23){p+=vec3f(0,.46,-.82)*panels.z;}
 if(part==18||part==21||part==34){p.y-=panels.w*.57;}
 if(v.p.z< -2.008 && v.p.y>.56 && part!=2){
  p.y+=.19*v.p.x*(1.-health.z)+.14*config.y*(-p.z-2.22);p.z+=.13*(1.-rigs[row+18].w);
  if(health.z<.14){alpha=0.;}
 }
 if(v.p.y<.215&&v.p.z<1.1&&(part==0||part==18||part==21)){
  let hp=select(under.x,under.y,p.x>=0.);
  if(p.z< -1.83){p.y-=(1.-under.z)*.09;}else if(ax>.38){p.y-=(1.-hp)*.041;}
  if(hp<.14&&ax>.66){alpha=0.;}
 }
 if(mat==4&&scar.z>0.&&distance(p.xz,scar.xy)<.66&&abs(sin(p.y*125.+p.z*21.+sin(p.z*94.)*2.))<.32){c=vec3f(.038,.041,.053);}
 if(native14&&config.w>.5){c=vec3f(.66,.69,.72);mat=14;if(finish14==28){alpha=0.;}finish14=0;}
 o.info14=vec3f(i.stripe.w,rigs[row+30].w,fract(v.t.x)*(160./63.));
 if(config.w>.5&&(mat==4||mat==6||mat==18||mat==19||mat==24)){c=vec3f(.66,.69,.72);mat=14;}
 let basis=mat3x3f(i.x.xyz,i.y.xyz,i.z.xyz);
 o.world=i.b.xyz+basis*(p+vec3f(0.,service.z,0.));o.norm=basis*n;
 o.local=p;o.c=vec4f(c,alpha);o.clip=project(o.world);
 o.code=vec4i(mat,part+64*finish14,team,select(1,-1,player)*i32(rigs[row+30].x));o.stripe=i.stripe.xyz;o.accent=i.accent.xyz;
 o.power=vec2f(lamp,i.x.w);return o;
}
@vertex fn carEdit14(v:Raw,i:Car,e:Edit14)->Output{return vehicle(v,i,e);}
@vertex fn depthEdit14(v:Raw,i:Car,e:Edit14)->@builtin(position) vec4f{
 let o=vehicle(v,i,e);return select(sunPos(o.world),vec4f(2.,2.,2.,1.),o.c.w<.01);
}
@vertex fn car(v:Raw,i:Car)->Output{return vehicle(v,i,Edit14());}
@vertex fn depthCar(v:Raw,i:Car)->@builtin(position) vec4f{
 let o=vehicle(v,i,Edit14());return select(sunPos(o.world),vec4f(2.,2.,2.,1.),o.c.w<.01);
}

struct Pixel{@location(0) color:vec4f,@location(1) normal:vec4f}
fn shade(worldPos:vec3f,n:vec3f)->f32{
 let light=sunPos(worldPos+n*.012);let coord=light.xy*vec2f(.5,-.5)+.5;
 if(any(coord<vec2f(.001))||any(coord>vec2f(.999))||g.sy.w<1.5){return 1.;}
 let z=light.z-.000064;let d=.71/g.sy.w;
 return .25*(textureSampleCompareLevel(sunDepth,pcf,coord+vec2f(d,d),z)+textureSampleCompareLevel(sunDepth,pcf,coord-vec2f(d,d),z)+textureSampleCompareLevel(sunDepth,pcf,coord+vec2f(d,-d),z)+textureSampleCompareLevel(sunDepth,pcf,coord+vec2f(-d,d),z));
}
@fragment fn sky(@builtin(position) pos:vec4f)->Pixel{
 let d=normalize(ray(pos.xy/g.size.xy));let uv=d.xz*2.4/max(.08,d.y+.13)+g.eye.w*vec2f(.002,.004);
 let a=noise(uv);let b=noise(uv*2.12);let c=noise(uv*4.4);
 let cloud=smoothstep(.51-.27*g.origin.w,.74,.56*a+.27*b+.17*c)*smoothstep(.01,.17,d.y);
 let light=sat(dot(d,g.sun.xyz));let v=mix(vec3f(1.3,1.27,1.22),vec3f(1.45,.66,.348),g.sun.w);
 let fog=mix(v*(.69+.31*b),vec3f(.293,.331,.41),g.origin.w)*(1.-.91*g.f.w);
 let hdr=mix(ambience(d),fog,cloud)+v*(pow(light,950.)*4.+pow(light,59.)*.54)*(1.-cloud)*(1.-g.origin.w)*(1.-g.f.w);
 return Pixel(vec4f(hdr,1),vec4f(0));
}
@fragment fn surface(o:Output)->Pixel{
 if(o.c.w<.01){discard;}
 let p=o.world;let obj=o.local;let uv=o.uv;let k=o.code.x;let part=o.code.y%64;let z14=o.code.y/64;let team=o.code.z;
 let d=distance(g.eye.xyz,p);let v=(g.eye.xyz-p)/max(d,.001);
 let wet=g.origin.w;let night=g.f.w;let dusk=g.sun.w;let sun=g.sun.xyz;
 var C=max(o.c.rgb,vec3f(.001));var n=normalize(o.norm+vec3f(.0000001));
 if(dot(v,n)<0.){n=-n;}
 var rough=.69;var metal=.04;var refl=0.;var ao=1.;var glow=vec3f(0);var alpha=o.c.a;
 var layer=-1;var st=p.xz*.437;var micro=.23;var avg=vec3f(1.);
 if(g.extra.z<-.5 && dot(g.floor.xyz,p)-g.floor.w<.024){discard;}
 let lod=clamp(log2(max(.25,d*.045)),0.,6.);
 if(k==8){
  let q=obj.xz/vec2f(1.415,3.08);let a=1.-smoothstep(.42,1.28,length(q*vec2f(1.79,1.12)));
  let wheel=(abs(q)-vec2f(.59,.581))*vec2f(4.21,5.4);
  alpha=.88*max(a,1.-smoothstep(.05,1.27,dot(wheel,wheel)));
  return Pixel(vec4f(.001,.003,.006,alpha),vec4f(0));
 }
 if(k==12){return Pixel(vec4f(C*C*1.3,.51),vec4f(0));}
 if(k==13){
  let q=uv*vec2f(21.,18.);let m=vec2f(q.x+q.y,q.x-q.y);
  let span=fwidth(m);
  let steel=1.-smoothstep(vec2f(.008),vec2f(.039)+min(span,vec2f(.64))*.6,abs(fract(m)-.5));
  alpha=mix(.56*max(steel.x,steel.y),.093,smoothstep(.12,1.01,max(span.x,span.y)))*(1.-smoothstep(72.,162.,d));
  return Pixel(vec4f(C*C,alpha),vec4f(0));
 }
 if(k==1||k==2||k==30||k==34||k==36||k==17){
  layer=select(1,0,k==1);avg=vec3f(166,162,155)/255.;
  if(k==2){layer=4;avg=vec3f(85,104,50)/255.;C*=.79+.31*noise(p.xz*.08);}
  if(k==30){layer=5;avg=vec3f(149,141,125)/255.;}
  if(k==36){layer=2;avg=vec3f(205,201,192)/255.;C*=1.-.21*smoothstep(.47,.5,abs(fract(uv.y*.5)-.5));}
  if(k==1){
   avg=vec3f(82,83,86)/255.;st=p.xz*.609;
   let lane=abs(uv.x-.5);let tread=1.-smoothstep(.018,.049,abs(lane-.109));
   let m=textureSampleLevel(cells,linear,vec2f((sat(uv.x)*6.+.5)/7.,uv.y/max(g.extra.x,1.)),0.);
   let pool=noise(p.xz*.22)*.48+noise(p.xz*1.16)*.33+noise(p.xz*5.32)*.19;
   let water=sat(max(wet*.7,m.g*1.75)*(.57+.46*smoothstep(.27,.79,pool)));
   C*=.97-.32*water-.14*m.r-.18*tread-.087*(1.-smoothstep(.11,.37,lane))+.09*(noise(p.xz*.138)-.45);
   C*=1.-.091*smoothstep(.485,.5,abs(fract(uv.x*3.)-.5));
   micro*=1.-.84*water;refl=.015+.72*water;rough=.87-.68*water;
   if(wet>.12&&d<35.){
    let drop=p.xz*1.83;let age=fract(g.eye.w*1.67+hash(floor(drop)));let r=fract(drop)-.5;
    let dist=length(r)-age*.4;
    n=normalize(n+vec3f(r.x,0.,r.y)*(.256*sin(147.*dist)*exp(-1600.*dist*dist)*(1.-age)*water));
   }
  }
 }else if(k==47){rough=.52-.22*wet;refl=.042+.2*wet;C*=.95+.087*noise(p.xz*123.);}
 else if(k==48||k==49){
  let facade=vec2f(p.x+p.z,p.y)*vec2f(.43,.82);let seams=smoothstep(vec2f(.474),vec2f(.499),abs(fract(facade)-.5));
  C*=1.-.28*max(seams.x,seams.y);refl=.081;rough=.42;metal=.21;
 }else if(k==23||k==46){
  let tex=textureSample(leaves,linear,uv);if(tex.a<.35){discard;}C*=tex.rgb/max(.58,.62+.38*tex.a);
  ao=.67+.38*obj.y;n=normalize(n+vec3f(0,.36,0));
 }else if(k==31||k==3||k==502){glow=C*C*(1.5+3.*night);C*=.63;}
 else if(k==6){
  if(team<0){C=textureSample(board,linear,uv).rgb;}
  else{C=mix(vec3f(.038,.05,.079),vec3f(.97),textureSample(typeMap,linear,vec2f(3136.+(uv.x-.5)*1900.,f32(team)*352.+fract(uv.y*16.)*332.)/4096.).r);}
  glow=C*C*(.1+.41*night);rough=.42;
 }else if(k==11){C*=select(.12,1.,(i32(floor(uv.x*32.)+floor(uv.y*2.))%2)==1);}
 else if(k==9||k==38){let f=textureSample(crowd,linear,vec2f(uv.x,1.-uv.y));if(k==38&&f.a<.36){discard;}C=mix(vec3f(.22,.242,.289),f.rgb,f.a);}
 else if(k==7){glow=vec3f(6.,.068,.011)*o.power.x;refl=.33;}
 else if(k==5||k==22||k==18||k==19){
  if(k==19&&textureSample(board,linear,vec2f(.004+uv.x*.992,(10.014+.972*uv.y)/16.)).r<.35){discard;}
  if(k==22){let tread=abs(fract(uv.y*32.+abs(uv.x-.5)*1.18)-.5);C*=.39+.61*smoothstep(.06,.11+fwidth(tread),tread);}
  if(k==5||k==22){C*=.91+.21*noise(obj.xy*671.);rough=.65-.28*wet;refl=.023+.08*wet;}
 }else if(k==4){
  rough=.197;refl=.41;metal=.16;
  let ax=abs(obj.x);let az=-obj.z;
  if(team>=0&&z14==0){
   if(part==9&&ax>.296&&obj.z<.456&&obj.y<.614){
    let band=obj.y-(.579+.094*obj.z-.079*obj.z*obj.z)+.035*sin(obj.z*5.2+f32(team)*.55);
    let wide=array<f32,10>(.076,.014,.034,.014,.062,.008,.056,.089,.075,.071)[team];
    let w=smoothstep(.54,.684,ax)*(1.-smoothstep(.36,.446,obj.z));
    C=mix(C,o.stripe,(1.-smoothstep(wide,wide+.005,abs(band)))*w);
    C=mix(C,o.accent,(1.-smoothstep(.004,.008,abs(band-wide-.009)))*w);
    C=mix(vec3f(.061,.067,.097),C,smoothstep(.246,.26,obj.y-.061*obj.z+.057*obj.z*obj.z));
    let badge=vec2f(.5+sign(obj.x)*(.915-2.5*(uv.x-4.)+select(0.,.074,team==3))/.938,(.591-uv.y)/.17);
    if(uv.x>=4.&&all(badge>vec2f(0.))&&all(badge<vec2f(1.))){
     let ink=textureSample(typeMap,linear,(vec2f(36.,f32(team)*352.+9.)+badge*vec2f(2088.,328.))/4096.).r;
     C=mix(C,select(vec3f(.978),vec3f(.053,.091,.24),team==8),ink);
    }
   }
   if(part==22||part==10||part==9){
    let h=obj.y-.729+.29*(az-.75);
    if(part!=9){
     let amp=select(.069,.127,team==2);
     C=mix(C,o.stripe,(1.-smoothstep(amp,amp+.008,abs(h)))*smoothstep(.42,.71,az));
     C=mix(C,o.accent,(1.-smoothstep(.007,.012,abs(h-amp)))*smoothstep(.42,.71,az));
    }
    let unit=vec2f(select(1.,-1.,obj.x<0.)*(obj.z+.76),.75-obj.y-.21*(az-.66))/vec2f(.85,.195)+.5;
    if(all(unit>vec2f(0.))&&all(unit<vec2f(1.))&&ax>.135 && part!=9){
     let mask=textureSample(typeMap,linear,(vec2f(50.,f32(team)*352.)+unit*vec2f(2050.,343.))/4096.).r;
     C=mix(C,vec3f(.967),mask);
    }
   }
   if(part==13){
    let stripe=obj.y-.161-.091*(obj.z-2.24);
    C=mix(C,o.accent,(1.-smoothstep(.01,.014,abs(stripe)))*smoothstep(.87,.96,ax));
   }
   if((part==11||part==29)&&obj.z>.69){
    let seam=ax-.076+.027*smoothstep(.78,2.56,obj.z);
    if(team==2){C=mix(C,o.accent,smoothstep(2.198,2.227,obj.z));}
    C=mix(C,select(o.accent,o.stripe,team==2),(1.-smoothstep(.004,.008,abs(seam)))*(1.-smoothstep(2.08,2.22,obj.z)));
   }
   if((part==11||part==29)&&obj.z>1.26&&obj.z<2.1&&n.y>.324){
    let u=vec2f(obj.x/.208+.5,(obj.z-1.44)/.394);
    if(all(u>vec2f(0.))&&all(u<vec2f(1.))){
     let no=abs(o.code.w);
     let pos=select(u.x,u.x*2.,no>9);let digit=select(no%10,no/10,pos<1.&&no>9);
     let ink=textureSample(typeMap,linear,vec2f((f32(digit)+fract(pos))*238.,3500.+u.y*340.)/4096.).r;
     C=mix(C,vec3f(.978),ink);
    }
   }
  }
 }else if(k==14||k==24||k==560||k==504){
  let m=(obj.xz+vec2f(.59,-.79)*obj.y)*vec2f(612.,602.);
  let show=1.-smoothstep(.25,2.,length(fwidth(m)));let twill=sin(m.x)*cos(m.y);
  C*=.96+.12*show*twill;rough=select(.54,.396,k==14);refl=select(.02,.133,k==14);metal=.18;
 }else if(k==15||k==16||k==25){rough=select(.31,.093,k==16);refl=.62;metal=.58;if(k==25){glow=vec3f(3.79,.56,.04)*o.power.x;}}
 else if(k==20){
  let u=uv;
  let coords=vec2f((g.dash.x+clamp((u.x-.5)*3.36+.5,.01,.99))/16.,.875+u.y*.0624);
  C=textureSample(board,linear,coords).rgb;
  let lhs=u.x<.5;
  let speed=lhs!=(team==3||team==5||team==8);
  let x=clamp((u.x-select(.687,.024,lhs))*10.23,0.,2.99);
  let val=select(g.dash.w,g.dash.z,speed);
  let num=floor(max(0.,val)/pow(10.,2.-floor(x)))%10.;
  let symbol=textureSampleLevel(board,linear,vec2f((num+.041+fract(x)*.918)/16.,.8125+clamp((u.y-.295)*2.65,.017,.98)*.0624),0.).rgb;
  if(z14==24&&abs(u.x-.5)>.164){
   let tint14=array<vec3f,10>(vec3f(.95,.5,.07),vec3f(1.,.8,.09),vec3f(.14,.64,.98),vec3f(.09,.94,.85),vec3f(.1,.68,1.),vec3f(.6,.96,.33),vec3f(.99,.41,.32),vec3f(.7,.87,1.),vec3f(.97,.44,.76),vec3f(.12,.64,.98))[clamp(team,0,9)];
   C=vec3f(.043,.074,.087);
   if(u.y>.295&&u.y<.668){C+=symbol*select(vec3f(.4,1.,.838),vec3f(.921,.972,1.),speed);}
   if(u.y>.757&&u.y<.816&&x<select(val*.03,val/115.,speed)){C=select(vec3f(.214,.964,.818),vec3f(.985,.205,.217),speed);}
   let tall=team==2||team==7||team==4;let bar=select(.19,.155,tall);
   if(u.y>bar&&u.y<bar+.052&&abs(fract(x*4.)-.5)<.41){C+=tint14*(.17+.8*step(x,select(g.dash.w*.01,g.dash.y,speed)*3.));}
   if(tall&&u.y>.92&&u.x>.018&&u.x<.982){C=tint14*.77;}
   if(!tall&&abs(abs(u.x-.5)-.18)<.005){C=tint14*.71;}
  }
  glow=C*C*.88;
 }
 else if(k==21){glow=C*C*select(.07,4.,obj.x*.44+.55<g.dash.y);}
 else if(k==27||k==29){
  let wave=sin(.184*p.x-.138*p.z+.381*p.y+g.eye.w*.57);
  glow=mix(vec3f(.037,.234,1.16),vec3f(.83,.08,.526),smoothstep(-.94,.83,wave));
  glow*=.46+night*(.85+.19*sin(13.*p.y));rough=.33;refl=.26;
 }else if(k==28){
  n=normalize(n+vec3f(noise(p.xz*1.67+g.eye.w*.27)-.5,0.,noise(p.zx*.74-g.eye.w*.24)-.5)*.262);rough=.152;refl=.819;
 }else if(k==503){C=textureSample(signs,linear,vec2f(1.-uv.x,uv.y)).rgb;glow=C*C*.384;}
 else if(k==501){rough=.289;refl=.32;C*=.98-.25*smoothstep(.489,.5,max(abs(fract(p.x*.5)-.5),abs(fract(p.z*.5)-.5)));}
 if(layer>=0){
  if((u32(g.motion.y)&(1u<<u32(layer)))!=0u){
   let base=textureSample(baseMap,linear,st,layer);let packed=textureSample(packMap,linear,st,layer);
   C*=clamp(base.rgb/avg,vec3f(.5),vec3f(1.59));ao*=base.a;
   n=normalize(n+vec3f(packed.r-.5,0.,packed.g-.5)*micro);
   rough=clamp(rough+(packed.b-.71)*.14,.067,.95);metal=max(metal,packed.a);
  }else{C*=.94+.12*noise(p.xz*49.);}
 }
 if(z14>0&&team>=0){
  ao*=1.-.55*sat(o.info14.z);
  let grain=vec2f(obj.z+obj.x*.73,obj.y-obj.x*.57+obj.z*.17);
  let age14=fract(o.info14.y)*4.;
  let style14=floor(o.info14.y)%4.;
  let dirty=age14*(1.-.918*smoothstep(.08,.5,obj.y));
  if(z14==1||z14>=28){
   let bling=array<f32,10>(.27,.19,.09,.47,.29,.89,.34,.22,.79,.72)[team];
   rough=array<f32,10>(.31,.35,.44,.29,.33,.205,.31,.35,.238,.263)[team];
   metal=array<f32,10>(.19,.08,.08,.37,.26,.61,.15,.12,.54,.49)[team];
   refl=.17+bling*.53;
   if(style14>.5&&(z14==31||z14==1)){
    let sweep=smoothstep(.11,.132,abs(obj.x)-.09*sin(2.3*obj.z+f32(team)));
    C=mix(C,select(o.stripe,o.accent,style14>=1.5),sweep*(.27+.44*step(1.5,style14)));
   }
   if(z14==31||z14==28||z14==32){
    var ink=textureSample(ink14,linear,uv,team);
    if(z14==28&&ink.a<.41){discard;}
    let xy=uv*vec2f(2048.,1024.);
    let target14=select((xy-vec2f(1172.,94.))/vec2f(102.,163.),(xy-vec2f(733.,371.))/vec2f(283.,157.),part==10||part==22);
    if(z14==31&&(part==10||part==22||part==11||part==29)&&all(target14>=vec2f(0.))&&all(target14<=vec2f(1.))){
     let no=abs(o.code.w);
     let pos=select(target14.x,target14.x*2.,no>9);let digit=select(no%10,no/10,pos<1.&&no>9);
     let digit14=textureSample(typeMap,linear,vec2f((f32(digit)+fract(pos))*238.,3500.+target14.y*340.)/4096.).r;
     ink=vec4f(select(vec3f(.98),o.stripe,team==3),digit14);
    }
    C=mix(C,ink.rgb,ink.a);rough=mix(rough,.278,ink.a*.41);
   }
   let salt=smoothstep(.61,.81,noise(vec2f(obj.z*144.,obj.y*132.+obj.x*117.)));
   let fleck=noise(grain*527.)-.5;
   C=mix(C*(1.+fleck*.041*metal),vec3f(.21,.198,.188),salt*dirty*.62);
   rough+=.135*salt*dirty+.056*fleck;
   if(age14>.001&&d<27.){
    let stone14=vec2f(obj.z*421.+obj.x*45.,obj.y*692.-obj.x*270.);
    let af14=1.-smoothstep(.8,3.,length(fwidth(stone14)));
    let hits14=af14*smoothstep(.818,.923,noise(stone14))*smoothstep(.17,2.29,obj.z)*age14;
    C=mix(C,vec3f(.13,.128,.139),.76*hits14);rough+=.18*hits14;
   }
  }else if(z14>=2&&z14<=4){
   let axis=select(grain,obj.xz,z14==4);
   let bias=vec2f(axis.x-axis.y,axis.x+axis.y)*192.;let phase=cos(6.2831853*bias);
   let screen=1.-smoothstep(.26,1.42,length(fwidth(bias)));
   let twill=mix(phase.x,phase.y,step(0.,sin(1.5707963*(floor(bias.x)+floor(bias.y))+.6)));
   C=o.c.rgb*(1.+.25*twill*screen);
   rough=select(select(.388,.49,z14==4),.213,z14==3)+.043*screen*twill;metal=.185;
   refl=select(.119,.49,z14==3);
   let edge14=smoothstep(.731,.957,abs(obj.x))*(1.-smoothstep(.035,.149,obj.y));
   let scuff14=noise(vec2f(obj.z*39.,obj.x*908.+obj.y*673.));
   C+=vec3f(dirty*(.14*smoothstep(.703,.96,abs(obj.x))*smoothstep(.46,.91,noise(axis*vec2f(78.,349.)))+.206*edge14*smoothstep(.47,.849,scuff14)));
   rough+=.122*edge14*age14;
  }else if(z14>=5&&z14<=10){
   let brush=(1.-smoothstep(.1,.59,fwidth(obj.z*370.)))*sin(obj.z*2308.+185.*obj.y);
   C*=1.+.086*brush;rough=select(.261,.129,z14==7)+.034*brush;metal=.912;
   if(z14==8||z14==9){
    let heat=.56+.29*sin(obj.z*26.+noise(grain*43.)*3.14);
    C*=mix(vec3f(.56,.69,1.18),vec3f(1.108,.858,.67),heat);
   }
  }else if(z14==11||z14==22||z14==23||z14==25||z14==27){
   C*=.89+.22*noise(uv*521.);rough=select(.82,.67,z14==11);metal=.012;refl=.02;
  }else if(z14==12||z14==13){
   let pebbles=uv*vec2f(171.,823.);
   let level=1.-smoothstep(.13,2.64,length(fwidth(pebbles)));let chip=noise(pebbles);
   C*=.927+level*.48*(chip-.41);
   C+=vec3f(smoothstep(.73,.86,chip)*level*sat((1.-o.info14.x)*1.29)*.083);
  }else if(z14==15){
   let dust14=age14*(.38+.61*noise(uv*132.));
   rough=.226+dust14*.185;metal=.71;refl=.46;C=mix(C,vec3f(.145,.128,.11),dust14*.46);
  }
  else if(z14==16||z14==17){rough=.58;metal=.31;}
  else if(z14==18||z14==19){rough=.071;metal=select(.32,.76,z14==19);refl=.78;}
 }
 if(o.imported14.w>.5&&z14>0){
  rough=clamp(o.imported14.x,.055,1.);metal=sat(o.imported14.y);refl=mix(refl,sat(o.imported14.z),.56);
 }
 let L=sun;let H=normalize(v+L);let R=reflect(-v,n);
 let nv=sat(dot(n,v));let nl=sat(dot(n,L));let nh=sat(dot(n,H));let vh=sat(dot(v,H));
 let fres=pow(1.-nv,5.);let base=C*C;let specColor=mix(vec3f(.045),base,metal);
 let spec=specColor+(1.-specColor)*pow(1.-vh,5.);
 let a2=max(.002,pow(rough,4.));let nd=nh*nh*(a2-1.)+1.;
 let kVis=(rough+1.)*(rough+1.)*.125;
 let GGX=a2/(3.14159*nd*nd*4.*max(.01,mix(nv,1.,kVis)*mix(nl,1.,kVis)));
 let shadows=shade(p,n);
 let key=mix(vec3f(1.24,1.16,1.09),vec3f(1.49,.746,.434),dusk)*(1.-night*.747)*(1.-wet*.76);
 var hemi=mix(vec3f(.13,.119,.124),vec3f(.391,.457,.56),sat(.54+.46*n.y))*(1.-.71*night)*(1.-.28*wet);
 var rimLight=vec3f(0.);
 if(g.mode.x>.5){hemi=vec3f(.45,.47,.52);}
 if(night+dusk>.01&&g.mode.x<.5){
  for(var j=0;j<8;j++){
   let delta=g.lights[j].xyz-p;let r2=dot(delta,delta);
   let towards=normalize(delta);
   let fall=sat(dot(n,towards))*min(.784,178./(r2+112.))*(night+.38*dusk);
   hemi+=vec3f(.938,.968,1.08)*fall;
   let lobe=pow(sat(dot(towards,R)),mix(143.,9.,rough));
   rimLight+=vec3f(.94,.97,1.)*fall*lobe*(.047+refl*.69);
  }
 }
 let shadeRad=(hemi+key*nl*shadows)*(1.-g.mode.z*.6)+vec3f(.21,.177,.11)*g.mode.z;
 let env=ambience(R)*(specColor+(.92-specColor)*fres)*refl*(1.47-.87*rough);
 var lit=(base*(1.-.69*metal)*shadeRad+env+key*min(spec*GGX,vec3f(4.))*nl*shadows)*ao+glow+rimLight;
 if(z14>0&&team>=0){
  if(z14==18||z14==19){
   let lip14=1.-smoothstep(.014,.112,abs(R.y-.082));
   let tint14=mix(vec3f(.76,.943,1.17),vec3f(1.153,.957,.714),pow(1.-nv,2.));
   lit=lit*tint14+lip14*ao*(.039+.088*(1.-nv))*vec3f(1.,1.071,1.104);
  }
  if(z14==1||z14>=28||z14==3){
   // Dielectric top layer. Narrow secondary GGX lobe respects the underlying paint.
   let top14=sat((refl-.17)*1.89);
   let cr14=mix(.29,.114,top14);let a14=pow(cr14,4.);
   let den14=nh*nh*(a14-1.)+1.;
   let G14=.25/max(.01,mix(nv,1.,.185)*mix(nl,1.,.185));
   let f14=.04+.96*pow(1.-vh,5.);
   let hi14=min(2.8,a14/(3.14159*den14*den14)*G14*f14);
   lit=lit*(1.-.08*top14)+key*hi14*nl*shadows*top14;
  }
  if(g.mode.x>.5&&g.mode.x<1.5){
   let mode14=i32(floor(o.info14.y*.25));
   let shape14=normalize(R+.041*obj);
   let strip14=(1.-smoothstep(.04,.082+rough*.35,abs(abs(shape14.x)-.53)))*smoothstep(.02,.68,shape14.y);
   lit+=strip14*vec3f(1.8,1.89,1.99)*ao*refl*(specColor+vec3f(fres*.49));
   if(mode14==1){lit*=vec3f(1.32,1.076,.831);}
   if(mode14==2){lit=lit*.37+vec3f(.95,1.16,1.49)*smoothstep(.65,.93,-shape14.z)*(specColor+vec3f(.45*fres))*refl;}
  }
 }
 if(team>=0&&g.mode.x>.5&&g.mode.x<1.5&&i32(floor(o.info14.y*.25))==3){
  let stripe14=sin(39.*R.x+R.y*6.);
  let aa14=min(1.,fwidth(stripe14));
  lit=vec3f(mix(.032,1.025,smoothstep(-.06-aa14,.06+aa14,stripe14)));
 }
 if(g.extra.z>.5 && (k==1||k==34||k==501||k==47)){
  let offset=vec2f(noise(p.xz*2.13)-.5,noise(p.zx*5.7)-.5);
  let at=o.clip.xy/g.size.xy+offset*.009+n.xz*.026;
  let delta=vec2f(.00078,.00152);
  let a=textureSampleLevel(planar,edge,at,0.);
  let b=textureSampleLevel(planar,edge,at+delta,0.);
  let c=textureSampleLevel(planar,edge,at-delta,0.);
  let reflectance=select(.34*wet,refl,k==1||k==501);
  let image=(2.*a+b+c)*.25;
  let grain=noise(p.xz*63.)-.5;
  lit=mix(max(lit-env*.81,vec3f(.001)),image.xyz,reflectance*(.172+.512*fres)*image.w*(.953+.199*grain));
 }
 if(g.mode.x>1.5){
  let kelvin=(g.extra.x-5300.)/5300.;
  lit*=vec3f(1.-kelvin*.18,1.,1.+kelvin*.37)*g.extra.y;
 }
 let fog=select(1.-exp(-max(d-14.,0.)*(.00132+.0063*wet)),0.,g.mode.x>.5);
 // Encode the player separately so instrumentation identifies true self-hits.
 var weight=select(min(.438,refl),refl*.44+.46,team>=0);
 if(team>=0&&o.code.w<0){weight=.744+refl*.252;}
 if(k==1||k==34||k==501){weight=.023+refl*.39;}
 let air=mix(horizon(),vec3f(.342,.394,.448)*(1.-.72*night),wet);
 return Pixel(vec4f(mix(lit,air,fog),alpha),vec4f(n*.5+.5,weight));
}
struct Spark {
 @builtin(position) pos:vec4f,@location(0) uv:vec2f,@location(1) color:vec4f,@location(2) kind:f32
}
@vertex fn spark(@builtin(vertex_index) j:u32,@location(0) p:vec3f,@location(1) data:vec4f,@location(2) c:vec4f)->Spark{
 let q=vec2f(f32(j%2u),f32(j/2u))*2.-1.;let offset=rot(data.z)*(q*data.xy);
 return Spark(project(p+g.r.xyz*offset.x+g.u.xyz*offset.y),q,c,data.w);
}
@fragment fn particle(v:Spark)->Pixel{
 var op=select(1.-smoothstep(.02,.94,dot(v.uv,v.uv)),.93,v.kind>2.5);
 if(v.kind<.5){
  let seed=v.uv*4.4+g.eye.w*.61;
  let cloud=noise(seed)+noise(seed*2.17)*.62+noise(seed*4.63)*.37;
  op*=.119+1.33*smoothstep(.61,1.52,cloud);
 }
 if(v.kind>1.5&&v.kind<2.5){op=.34*exp(-4.56*dot(v.uv,v.uv));}
 return Pixel(vec4f(v.color.xyz*v.color.xyz*select(1.,3.,v.kind>.5&&v.kind<2.5),op*v.color.w),vec4f(0));
}
`;

 const trace=common+`
struct Node{lo:vec3f,escape:f32,hi:vec3f,payload:f32}
struct Triangle{a:vec3f,r:f32,b:vec3f,g:f32,c:vec3f,b2:f32}
struct Instance{x:vec4f,y:vec4f,z:vec4f,b:vec4f,paint:vec4f,stripe:vec4f,accent:vec4f,tyre:vec4f}
struct Contact{radiance:vec3f,t:f32,id:i32,normal:vec3f}
struct Metrics{casts:atomic<u32>,blocked:atomic<u32>,bounce:atomic<u32>,hidden:atomic<u32>,same:atomic<u32>}
@group(1) @binding(0) var<storage,read> blas:array<Node>;
@group(1) @binding(1) var<storage,read> triangles:array<Triangle>;
@group(1) @binding(2) var<storage,read> tlas:array<Node>;
@group(1) @binding(3) var<storage,read> fleet:array<Instance>;
@group(1) @binding(4) var depth:texture_depth_2d;
@group(1) @binding(5) var normals:texture_2d<f32>;
@group(1) @binding(6) var history:texture_2d<f32>;
@group(1) @binding(7) var response:texture_storage_2d<rgba16float,write>;
@group(1) @binding(8) var<storage,read_write> count:Metrics;
fn box(o:vec3f,inv:vec3f,n:Node,t:f32)->bool{
 let a=(n.lo-o)*inv;let b=(n.hi-o)*inv;let lo=min(a,b);let hi=max(a,b);
 return max(max(lo.x,lo.y),max(lo.z,.001))<=min(min(hi.x,hi.y),min(hi.z,t));
}
fn rayScene(origin:vec3f,dir:vec3f,maxD:f32,shadow:bool)->Contact{
 var hit=Contact(vec3f(0),maxD,-1,vec3f(0.));
 let invD=sign(dir)/max(abs(dir),vec3f(.00000001));
 var j=0u;let end=u32(tlas[0].escape);
 while(j<end){
  let a=tlas[j];
  if(!box(origin,invD,a,hit.t)){j=u32(a.escape);continue;}
  j++;
  if(a.payload==0.){continue;}
  let id=i32(a.payload)-1;
  let car=fleet[id];let objectToWorld=mat3x3f(car.x.xyz,car.y.xyz,car.z.xyz);
  let local=(origin-car.b.xyz)*objectToWorld;
  let D=dir*objectToWorld;let inv=sign(D)/max(abs(D),vec3f(.00000001));
  var k=u32(car.x.w);
  while(k<u32(car.y.w)){
   let node=blas[k];
   if(!box(local,inv,node,hit.t)){k=u32(node.escape);continue;}
   k++;
   let payload=u32(node.payload);let stop=payload/8u+(payload%8u);
   for(var t=payload/8u;t<stop;t++){
    let f=triangles[t];
    let p=cross(D,f.c);let determinant=dot(f.b,p);
    if(abs(determinant)<.00000001){continue;}
    let s=local-f.a;let u=dot(s,p)/determinant;
    if(u<0.||u>1.){continue;}
    let q=cross(s,f.b);let v=dot(D,q)/determinant;
    if(v<0.||u+v>1.){continue;}
    let distance=dot(f.c,q)/determinant;
    if(distance<=.026||distance>=hit.t){continue;}
    hit.t=distance;hit.id=id;
    if(shadow){return hit;}
    let normal=normalize(objectToWorld*cross(f.b,f.c))*sign(determinant);
    hit.normal=normal;
    var C=vec3f(f.r,f.g,f.b2);
    if(f.r<0.){C=select(select(car.paint.xyz,car.stripe.xyz,f.r< -1.5),select(car.accent.xyz,car.tyre.xyz,f.r< -3.5),f.r< -2.5);}
    hit.radiance=C*C*(.244+.203*sat(normal.y)+.79*sat(dot(normal,g.sun.xyz)))*(1.-g.f.w*.46)+.044*ambience(reflect(dir,normal));
   }
  }
 }
 return hit;
}
@compute @workgroup_size(8,8) fn traceRays(@builtin(global_invocation_id) id:vec3u){
 let sz=textureDimensions(response);
 if(any(id.xy>=sz)){return;}
 let uv=(vec2f(id.xy)+.5)/vec2f(sz);
 let ip=vec2i(uv*g.size.xy);
 let z=textureLoad(depth,ip,0);let data=textureLoad(normals,ip,0);
 let d=.062/(1.000039-z);
 if(z>=1.||data.a<.009||d>59.){
  textureStore(response,id.xy,vec4f(0.));return;
 }
 let view=ray(uv);let p=g.eye.xyz+view*d;
 let n=normalize(data.xyz*2.-1.);let r=normalize(view);
 let start=p+n*.029;let car=data.w>.448;
 let jitter=vec3f(hash(vec2f(id.xy)+g.motion.x),hash(vec2f(id.yx)+g.motion.x*2.),hash(vec2f(id.xy)+g.motion.x*3.))-.5;
 var bounce=vec3f(0.);
 let countRays=g.options.y>.5;
 if(countRays){atomicAdd(&count.casts,1u);}
 let sun=normalize(g.sun.xyz+.014*jitter);
 if(dot(n,sun)>.02){
  let block=rayScene(start,sun,17.,true);
  if(block.id>=0){
   bounce-=vec3f(.129,.127,.132)*(1.-.6*g.f.w);
   if(countRays){atomicAdd(&count.blocked,1u);}
  }
 }
 if(data.w>.051){
  let direction=normalize(reflect(r,n)+jitter*select(.02,.009,car));
  let hit=rayScene(start,direction,51.,false);
  let F=pow(1.-sat(dot(-r,n)),4.);
  let own=data.w>.736;
  let gloss=select((data.w-.46)/.44,(data.w-.744)/.252,own);
  let weight=select(data.w*1.39,clamp(gloss*.31,.012,.31),car)*(.29+F);
  if(hit.id>=0){
   var responseLight=hit.radiance;
   if(g.options.z>.5){
    let origin=start+direction*hit.t+hit.normal*.019;
    let second=normalize(reflect(direction,hit.normal)+.057*jitter);
    let ricochet=rayScene(origin,second,18.,false);
    let energy=select(ambience(second),ricochet.radiance,ricochet.id>=0);
    responseLight+=energy*(.093+.27*pow(1.-sat(-dot(direction,hit.normal)),4.));
    if(rayScene(origin,sun,18.,true).id>=0){responseLight*=.61;}
   }
   bounce+=weight*(responseLight-ambience(direction)*.42);
   if(countRays){
    atomicAdd(&count.bounce,1u);
    if(fleet[hit.id].b.w>.5){atomicAdd(&count.hidden,1u);}
    if(own&&fleet[hit.id].z.w>.5){atomicAdd(&count.same,1u);}
   }
  }else if(car&&direction.y<-.025){
   let h=(g.floor.w-dot(g.floor.xyz,start))/dot(g.floor.xyz,direction);
   if(h>.01&&h<15.){bounce+=vec3f(.041,.043,.049)*weight;}
  }
 }
 // A cosine-biased secondary visibility sample produces low frequency diffuse bleed and contact.
 if(d<13.&&(car||g.options.z>.5)){
  let dir=normalize(n+normalize(jitter+.0001));
  let indirect=rayScene(start,dir,1.35,false);
  if(indirect.id>=0){bounce+=(indirect.radiance*.036-.021)*(1.-indirect.t/1.35);}
 }
 if(g.lastEye.w>.5){
  let q=p-g.lastEye.xyz;let prevD=dot(q,g.lastF.xyz);
  let prevUV=vec2f(dot(q,g.lastR.xyz)*g.lastR.w,-dot(q,g.lastU.xyz)*g.lastU.w)*.5/max(.01,prevD)+.5;
  if(all(prevUV>vec2f(0))&&all(prevUV<vec2f(1))){
   let old=textureLoad(history,vec2i(prevUV*vec2f(sz)),0);
   if(abs(old.w-prevD)<.021+.01*d){
    bounce=mix(bounce,clamp(old.xyz,bounce-.152,bounce+.152),select(.68,.42,car));
   }
  }
 }
 textureStore(response,id.xy,vec4f(bounce,d));
}
`;
 const finish=common+`
@group(1) @binding(0) var hdr:texture_2d<f32>;
@group(1) @binding(1) var reflection:texture_2d<f32>;
@group(1) @binding(2) var zbuf:texture_depth_2d;
@group(1) @binding(3) var history:texture_2d<f32>;
@group(1) @binding(4) var bilerp:sampler;
fn sampleAt(uv:vec2f)->vec3f{return textureSampleLevel(hdr,bilerp,uv,0.).rgb;}
fn luminance(c:vec3f)->f32{return dot(c,vec3f(.213,.715,.072));}
@fragment fn compose(@builtin(position) pos:vec4f)->@location(0) vec4f{
 let p=vec2i(pos.xy);let uv=pos.xy/g.size.xy;let center=textureLoad(hdr,p,0);
 var col=center.rgb;let pixel=1./g.size.xy;
 let a=sampleAt(uv+vec2f(0.,pixel.y));let b=sampleAt(uv-vec2f(0.,pixel.y));
 let c=sampleAt(uv+vec2f(pixel.x,0.));let e=sampleAt(uv-vec2f(pixel.x,0.));
 let m=(a+b+c+e)*.25;
 let contrast=abs(luminance(m)-luminance(col));
 if(contrast>.024&&g.options.w>.5){
  let axis=normalize(vec2f(luminance(a-b),luminance(e-c))+.00001)*pixel*.51;
  col=mix(col,(sampleAt(uv+axis)+sampleAt(uv-axis))*.5,.69);
 }
 if(g.mode.w>.5){
  let z=textureLoad(zbuf,p,0);let depth=.062/(1.000039-z);
  let q=uv*vec2f(textureDimensions(reflection))-.5;
  let offset=fract(q);let low=vec2i(floor(q));var weight=.017;var light=vec3f(0.);
  if(depth<59.){
   for(var j=0;j<4;j++){
    let step2=vec2i(j%2,j/2);let s=textureLoad(reflection,low+step2,0);
    let delta=(s.w-depth)/(.063+.019*depth);
    let w=1.-abs(vec2f(step2)-offset);
    let k=w.x*w.y/(1.+delta*delta);weight+=k;light+=s.xyz*k;
   }
   let change=light/weight;
   let maxGain=.026+vec3f(.25,.25,.25)*sqrt(max(col,vec3f(0.)));
   col+=clamp(change,-.37*col,maxGain);
  }
 }
 if(g.f.w+g.sun.w>.01||g.mode.x>0.){
  let q=pixel*vec2f(4.36,3.23);
  let bloom=(sampleAt(uv+q)+sampleAt(uv-q)+sampleAt(uv+vec2f(-q.x,q.y))+sampleAt(uv+vec2f(q.x,-q.y)))*.25;
  col+=max(bloom-.486,vec3f(0))*.219;
 }
 var color=vec4f(col,center.a);
 if(g.motion.w>0.){color=mix(textureLoad(history,p,0),color,1./(1.+g.motion.w));}
 return color;
}
@fragment fn present(@builtin(position) pos:vec4f)->@location(0) vec4f{
 let uv=pos.xy/g.size.xy;let x=textureLoad(hdr,vec2i(pos.xy),0);
 let q=2.*uv-1.;let v=1.-.129*dot(q,q);
 let c=max(vec3f(0),x.xyz)*v*(.932+g.f.w*.31+g.mode.z*.36);
 let film=(c*(2.31*c+.032))/(c*(2.19*c+.54)+.167);
 return vec4f(pow(clamp(film,vec3f(0),vec3f(1)),vec3f(.455))*x.w,x.w);
}
@fragment fn mip(@builtin(position) pos:vec4f)->@location(0) vec4f{
 return textureSampleLevel(hdr,bilerp,2.*pos.xy/vec2f(textureDimensions(hdr)),0.);
}
`;
 const clipTrees=common+`
struct Item{a:vec4f,b:vec4f}
struct Params{vertices:u32,count:atomic<u32>,first:u32,instance:u32}
@group(1) @binding(0) var<storage,read> src:array<Item>;
@group(1) @binding(1) var<storage,read_write> dst:array<Item>;
@group(1) @binding(2) var<storage,read_write> cmd:Params;
@compute @workgroup_size(64) fn compact(@builtin(global_invocation_id) gid:vec3u){
 let j=gid.x;if(j>=u32(g.extra.y)){return;}
 let a=src[j];let rel=a.a.xyz-g.eye.xyz;let z=dot(rel,g.f.xyz);let pad=a.a.w;
 if(z< -pad||abs(dot(rel,g.r.xyz))*g.r.w>max(z,0.)+pad*(1.+g.r.w)){return;}
 dst[atomicAdd(&cmd.count,1u)]=a;
}
`;
// END13

 const service={ready:false,reason:'WebGPU 초기화',preference:0,create,errors:[],live:0};
 let device,format,layouts={},pipes={};
 // Keep renderer pipelines immutable across track changes. Bind groups are per view.
 function group(layout,resources){
  return device.createBindGroup({layout,entries:resources.map((r,binding)=>r?{binding,resource:r instanceof GPUBuffer?{buffer:r}:r}:null).filter(Boolean)});
 }
 async function prepare(){
  if(!navigator.gpu){service.reason='WebGPU 미지원';return false}
  const start=performance.now();
  try{
   const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
   if(!adapter)throw Error('GPU 어댑터 없음');
   const d=device=await adapter.requestDevice({requiredLimits:{maxBufferSize:Math.min(536870912,adapter.limits.maxBufferSize)}});
   format=navigator.gpu.getPreferredCanvasFormat();service.info=adapter.info?.architecture||'';
   d.addEventListener('uncapturederror',e=>{if(service.errors.length<8){service.errors.push(e.error.message);console.error('GPU13',e.error.message)}});
   d.lost.then(info=>{service.ready=false;service.reason=info.message||'GPU 장치 분리';});
   const module=(label,source)=>d.createShaderModule({label,code:'diagnostic(off, derivative_uniformity);\n'+source});
   const main=module('APEX forward',scene),post=module('Post',finish),rt=module('BLAS + TLAS',trace),cull=module('Frustum',clipTrees);
   const attr=(stride,dimensions,base=0,stepMode=base?'instance':'vertex')=>{
    let offset=0;
    return {arrayStride:stride*4,stepMode,attributes:dimensions.map((n,i)=>{const a={shaderLocation:i+base,format:'float32x'+n,offset};offset+=4*n;return a})};
   };
   const xyz=attr(12,[3,3,3,3]),matrix=attr(32,Array(8).fill(4),4),plant=attr(8,[4,4],4),fx=attr(11,[3,4,4],0,'instance');
   const make=(label,visibility,bindings)=>d.createBindGroupLayout({label,entries:bindings.map((r,binding)=>r?{binding,visibility,...r}:null).filter(Boolean)});
   const ro={buffer:{type:'read-only-storage'}},rw={buffer:{type:'storage'}},smp={sampler:{}},tex={texture:{}},depth={texture:{sampleType:'depth'}},arr={texture:{viewDimension:'2d-array'}};
   layouts.frame=make('Frame',7,[{buffer:{type:'uniform'}},ro]);
   layouts.surf=make('Surface',2,[smp,tex,tex,tex,tex,tex,arr,arr,depth,{sampler:{type:'comparison'}},tex,tex,smp,arr]);
   layouts.rt=make('Rays',4,[ro,ro,ro,ro,depth,tex,tex,{storageTexture:{format:'rgba16float'}},rw]);
   layouts.clip=make('Plant compaction',4,[ro,rw,rw]);
   layouts.post=make('Resolve',2,[tex,tex,depth,tex,smp]);
   layouts.copy=make('Present',2,[tex,null,null,null,smp]);
   const layout=key=>d.createPipelineLayout({bindGroupLayouts:key?[layouts.frame,layouts[key]]:[layouts.frame]});
   const alpha={color:{operation:'add',srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{operation:'add',srcFactor:'one',dstFactor:'one-minus-src-alpha'}};
   const jobs=[];
   const render=(name,module,buffers,key,vert,frag,blend=false,fmt=null)=>{
    const config={layout:layout(key),vertex:{module,buffers,entryPoint:vert},label:name,primitive:{topology:vert==='spark'?'triangle-strip':'triangle-list'}};
    if(!fmt)config.depthStencil={format:'depth24plus',depthWriteEnabled:!blend&&name!=='sky',depthCompare:'less-equal',depthBias:frag?0:3,depthBiasSlopeScale:frag?0:1.5};
    if(frag)config.fragment={module,entryPoint:frag,targets:fmt?[{format:fmt}]:[{format:'rgba16float',blend:blend?alpha:undefined},{format:'rgba8unorm',writeMask:blend?0:15}]};
    jobs.push(d.createRenderPipelineAsync(config).then(p=>pipes[name]=p));
   };
   for(const [v,b] of [['world',[xyz]],['car',[xyz,matrix]],['foliage',[xyz,plant]],['workshop',[xyz]]]){
    render(v,main,b,'surf',v,'surface');
    if(v==='workshop')continue;
    const depthName='depth'+v[0].toUpperCase()+v.slice(1);
    render(depthName,main,b,null,depthName,null);
    if(v!=='foliage')render(v+'Alpha',main,b,'surf',v,'surface',true);
   }
   const custom14=[xyz,matrix,attr(10,[4,3,3],12,'vertex')];
   render('carEdit14',main,custom14,'surf','carEdit14','surface');
   render('depthEdit14',main,custom14,null,'depthEdit14',null);
   render('sky',main,[],null,'fullscreen','sky');
   render('spark',main,[fx],null,'spark','particle',true);
   render('compose',post,[],'post','fullscreen','compose',false,'rgba16float');
   render('present',post,[],'copy','fullscreen','present',false,format);
   render('mip',post,[],'copy','fullscreen','mip',false,'rgba8unorm');
   for(const [name,module,key] of [['traceRays',rt,'rt'],['compact',cull,'clip']]){
    jobs.push(d.createComputePipelineAsync({label:name,layout:layout(key),compute:{module,entryPoint:name}}).then(p=>pipes[name]=p));
   }
   await Promise.all(jobs);service.ready=true;service.reason='';service.ms=performance.now()-start;return true;
  }catch(e){service.reason=e.message;console.warn('GPU13 unavailable',e);return false}
 }
 // Depth-first, stackless BVH. Escape always points beyond this complete subtree.
 // Internal records use payload=0. BLAS leaves store first*8 + triangle count.
 function buildBlas(items){
  const nodes=[],triangles=[],roots=new Map();
  function visit(primitives,lower,upper){
   const slot=nodes.length;
   let a=Infinity,b=a,c=a,x=-a,y=x,z=x;
   for(let i=lower;i<upper;i++){
    const t=primitives[i];
    a=Math.min(a,t.ax);b=Math.min(b,t.ay);c=Math.min(c,t.az);
    x=Math.max(x,t.bx);y=Math.max(y,t.by);z=Math.max(z,t.bz);
   }
   nodes.push(a-.0001,b-.0001,c-.0001,0,x+.0001,y+.0001,z+.0001,0);
   if(upper-lower<=6){
    nodes[slot+7]=triangles.length/12*8+upper-lower;
    for(let j=lower;j<upper;j++)triangles.push(...primitives[j].raw);
   }else{
    const dx=x-a,dy=y-b,dz=z-c,axis=dx>dy&&dx>dz?'x':dy>dz?'y':'z';
    const center=axis==='x'?a+x:axis==='y'?b+y:c+z;
    let split=lower;
    for(let j=lower;j<upper;j++)if(primitives[j][axis]<center){
     const t=primitives[split];primitives[split++]=primitives[j];primitives[j]=t;
    }
    if(split===lower||split===upper)split=(lower+upper)>>1;
    visit(primitives,lower,split);visit(primitives,split,upper);
   }
   nodes[slot+3]=nodes.length/8;
  }
  for(const [team,{data:v,indices}] of items){
   const primitives=[];
   for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*12,b=indices[i+1]*12,c=indices[i+2]*12;
    const ax=Math.min(v[a],v[b],v[c]),ay=Math.min(v[a+1],v[b+1],v[c+1]),az=Math.min(v[a+2],v[b+2],v[c+2]);
    const bx=Math.max(v[a],v[b],v[c]),by=Math.max(v[a+1],v[b+1],v[c+1]),bz=Math.max(v[a+2],v[b+2],v[c+2]);
    const area=(bx-ax)*(bz-az)+(by-ay)*(bx-ax+bz-az);
    if(area<.000009||v[a+9]%32===8)continue;
    const raw=[v[a],v[a+1],v[a+2],v[a+6],v[b]-v[a],v[b+1]-v[a+1],v[b+2]-v[a+2],v[a+7]+(v[a+7]<-24?32:v[a+7]>8?-16:0),v[c]-v[a],v[c+1]-v[a+1],v[c+2]-v[a+2],v[a+8]];
    primitives.push({ax,ay,az,bx,by,bz,x:ax+bx,y:ay+by,z:az+bz,raw});
   }
   let first=nodes.length/8;visit(primitives,0,primitives.length);
   roots.set(team,[first,nodes.length/8]);
  }
  return {nodes:new Float32Array(nodes),triangles:new Float32Array(triangles),roots};
 }
 function topLevel(){
  const nodes=new Float32Array(48*8),data=new Float32Array(24*32),list=new Int32Array(24),seen=new Uint8Array(32);
  let count=0,size=0;
  function add(samples,i,team,roots,hidden){
   const a=i*32,b=count*32,id=Math.abs(samples[a+27]);
   if(seen[id]||count>=24||!roots.has(team))return;
   seen[id]=1;data.set(samples.subarray(a,a+32),b);
   const [first,end]=roots.get(team);data[b+3]=first;data[b+7]=end;
   data[b+11]=+(samples[a+27]>0);data[b+15]=+hidden;
   list[count]=count;count++;
  }
  function split(lo,hi){
   const j=size++*8;let axis=0,span=-1;
   for(let k=0;k<3;k++){
    let a=Infinity,b=-Infinity;
    for(let i=lo;i<hi;i++){
     const t=32*list[i]+k;
     const center=data[t+12]+data[t+4]*.63,extent=1.15*Math.abs(data[t])+.78*Math.abs(data[t+4])+3.13*Math.abs(data[t+8]);
     a=Math.min(a,center-extent);b=Math.max(b,center+extent);
    }
    nodes[j+k]=a;nodes[j+4+k]=b;
    if(b-a>span){axis=k;span=b-a;}
   }
   if(hi-lo===1)nodes[j+7]=list[lo]+1;
   else{
    nodes[j+7]=0;
    list.subarray(lo,hi).sort((a,b)=>data[a*32+12+axis]-data[b*32+12+axis]);
    const mid=(lo+hi)>>1;split(lo,mid);split(mid,hi);
   }
   nodes[j+3]=size;
  }
  return {nodes,data,update(f,roots){
   count=size=0;seen.fill(0);nodes[3]=0;
   for(const g of f.models)for(let i=0;i<g.n;i++)add(g.data,i,g.team,roots,false);
   const other=f.reflectedCars;
   for(let i=0;i<(other?.n||0);i++){
    const row=Math.abs(other.data[i*32+27]);add(other.data,i,f.states[row*124+51],roots,true);
   }
   if(count)split(0,count);
   f.stats.tlasNodes13=size;f.stats.rayCars13=count;
  }};
 }

 function create(context,s,quality,cfg,stats,requested){
  const d=device,q=d.queue,B=GPUBufferUsage,T=GPUTextureUsage;
  const studio=!!s.garage,rt=requested&&!studio;
  const t0=performance.now();
  service.live++;
  Object.assign(stats,{engine13:rt?'WebGPU + RT':'WebGPU',pipelineMs13:service.ms,frames13:0,textureMiB:0,bufferMiB:0,buffers:0,textures13:0});
  context.configure({device:d,format,alphaMode:studio?'premultiplied':'opaque'});
  const hold=new Map();
  function drop(obj){
   if(!obj||!hold.has(obj))return;
   if(obj instanceof GPUBuffer){stats.bufferMiB-=obj.size/1048576;stats.buffers--;}
   else{stats.textureMiB-=hold.get(obj);stats.textures13--;}
   obj.destroy();hold.delete(obj);
  }
  function buffer(input,usage,label){
   const typed=typeof input!=='number';const length=typed?input.byteLength:input;
   const size=Math.max(4,Math.ceil(length/4)*4);
   const buf=d.createBuffer({label,size,usage:usage|B.COPY_DST,mappedAtCreation:typed});
   if(typed){
    new Uint8Array(buf.getMappedRange()).set(new Uint8Array(input.buffer,input.byteOffset,input.byteLength));buf.unmap();
   }
   stats.bufferMiB+=size/1048576;stats.buffers++;hold.set(buf,0);return buf;
  }
  function texture(w,h,fmt='rgba8unorm',layers=1,mips=1,flags=T.RENDER_ATTACHMENT|T.TEXTURE_BINDING){
   const tex=d.createTexture({size:[w,h,layers],format:fmt,usage:flags,mipLevelCount:mips});
   const size=w*h*layers*(fmt==='rgba16float'?8:4)*(mips>1?4/3:1)/1048576;
   stats.textureMiB+=size;stats.textures13++;hold.set(tex,size);return tex;
  }
  function upload(raw,type,count){
   const data=raw.data||raw,n=raw.indices?.length??data.length/12;
   let arr=data instanceof Float32Array?data:Float32Array.from(data);
   let edited14=null;
   if(raw.edits&&raw.revision===14){
    const a=new Float32Array(arr.length/12*10);
    for(let v=0;v<arr.length/12;v++){
     const j=v*10;
     for(let k=0;k<4;k++)a[j+k]=raw.edits[v*4+k];
     for(let k=0;k<3;k++){
      a[j+4+k]=raw.axes?.[v*3+k]??0;
      a[j+7+k]=raw.pbr?.[v*3+k]??(k===0?.38:0);
     }
    }
    edited14=buffer(a,B.VERTEX,'Custom AS14');
   }else if(raw.edits){
    arr=arr.slice();
    for(let i=0;i<arr.length/12;i++){
     let delta=raw.edits[i*4+3];if(!delta)continue;
     for(let j=0;j<3;j++)arr[12*i+j]=(delta===2?0:arr[12*i+j])+raw.edits[4*i+j];
    }
   }
   const buf=buffer(arr,B.VERTEX,type);
   const elem=raw.indices&&buffer(raw.indices,B.INDEX,type+' indices');
   const instances=count&&buffer(count*(type==='tree'?32:128),B.VERTEX|(type==='tree'?B.STORAGE:0),'Instances');
   const ranges=raw.sections?.map((v,i)=>({...v,end:raw.sections[i+1]?.start??n}));
   return {buf,n,ranges,elem,instances,edited14,count:0,indexType:raw.indices instanceof Uint16Array?'uint16':'uint32'};
  }
  function release(m){if(m.edited14)drop(m.edited14);drop(m.buf);drop(m.elem);drop(m.instances)}
  function dynamic(m,data){
   if(m.buf.size<data.byteLength){drop(m.buf);m.buf=buffer(Math.ceil(data.byteLength/65536)*65536,B.VERTEX,'Dynamic geometry');}
   if(data.byteLength)q.writeBuffer(m.buf,0,data);m.n=data.length/12;
  }
  function stream(m,data,n,step){m.count=n;if(n)q.writeBuffer(m.instances,0,data,0,n*step);}
  const uniforms=buffer(512,B.UNIFORM,'Camera and time'),rigs=buffer(31*24*16,B.STORAGE,'Vehicle rig');
  const frame=group(layouts.frame,[uniforms,rigs]);
  const clamp=d.createSampler({minFilter:'linear',magFilter:'linear',mipmapFilter:'linear'});
  const repeat=d.createSampler({minFilter:'linear',magFilter:'linear',mipmapFilter:'linear',addressModeU:'repeat',addressModeV:'repeat',maxAnisotropy:quality>1?4:1});
  const compare=d.createSampler({minFilter:'linear',magFilter:'linear',compare:'less-equal'});
  const clear=(view,a=0)=>({view,clearValue:[0,0,0,a],loadOp:'clear',storeOp:'store'});
  function full(encoder,name,target,source){
   const pp=encoder.beginRenderPass({colorAttachments:[clear(target)]});
   pp.setPipeline(pipes[name]);pp.setBindGroup(0,frame);pp.setBindGroup(1,source);
   pp.draw(3);pp.end();stats.draws++;
  }
  function bitmap(b){
   if(!b)return texture(1,1);
   const count=1+Math.floor(Math.log2(Math.max(b.width,b.height)));
   const tex=texture(b.width,b.height,'rgba8unorm',1,count,T.TEXTURE_BINDING|T.COPY_DST|T.RENDER_ATTACHMENT);
   q.copyExternalImageToTexture({source:b},{texture:tex},[b.width,b.height]);
   const encoder=d.createCommandEncoder();
   const view=i=>tex.createView({baseMipLevel:i,mipLevelCount:1});
   let from=view(0);
   for(let i=1;i<count;i++){const to=view(i);full(encoder,'mip',to,group(layouts.copy,[from,null,null,null,clamp]));from=to;}
   q.submit([encoder.finish()]);return tex;
  }
  const t=performance.now();
  const board=bitmap(World.atlas(s.opts.number,quality>=3?2:1)),type=bitmap(Detail12.print(quality,s.opts));
  const leaves=bitmap(!studio&&Surface.foliage()),crowd=bitmap(!studio&&Surface.crowd());
  const roadTex=texture(7,256,'rgba8unorm',1,1,T.TEXTURE_BINDING|T.COPY_DST);
  const dim=cfg.depth?Math.min(studio?2048:4096,cfg.depth):1;
  const shadow=texture(dim,dim,'depth24plus'),depthShadow=shadow.createView();stats.shadowMaps=[dim];
  const res=studio?1:[256,512,512,1024,1024,1024][quality],layers=studio?1:6;
  const maps=[0,1].map(()=>texture(res,res,'rgba8unorm',layers,1+Math.log2(res),T.COPY_DST|T.TEXTURE_BINDING));
  let readyMask=0,disposed=false;
  const job=!studio&&Surface.batch13?.(res,[0,1,2,4,5],({id,n,mips})=>{
   if(disposed)return;
   for(let j=0;j<2;j++)for(const [level,pixels] of mips[j].entries()){
    const w=n>>level;
    q.writeTexture({texture:maps[j],origin:[0,0,id],mipLevel:level},pixels,{bytesPerRow:w*4},[w,w,1]);
   }
   readyMask|=1<<id;stats.pbr13=readyMask;
  },true);
  function road(pixels){q.writeTexture({texture:roadTex},pixels,{bytesPerRow:28},[7,256]);}
  const inkSize=quality>=2?2048:1024,steps=1+Math.log2(inkSize);
  const print14=texture(inkSize,inkSize/2,'rgba8unorm',10,steps,T.COPY_DST|T.TEXTURE_BINDING|T.RENDER_ATTACHMENT);
  function uploadInk14(cmd,b,layer){
    if(b.width!==inkSize){const c=document.createElement('canvas');c.width=inkSize;c.height=inkSize/2;c.getContext('2d').drawImage(b,0,0,c.width,c.height);b=c}
    q.copyExternalImageToTexture({source:b},{texture:print14,origin:[0,0,layer]},[inkSize,inkSize/2]);
    const view=i=>print14.createView({dimension:'2d',baseMipLevel:i,mipLevelCount:1,baseArrayLayer:layer,arrayLayerCount:1});
    let from=view(0);
    for(let i=1;i<steps;i++){const to=view(i);full(cmd,'mip',to,group(layouts.copy,[from,null,null,null,clamp]));from=to;}
  }
  {
   const cmd=d.createCommandEncoder();
   Fleet14.livery.forEach((b,layer)=>uploadInk14(cmd,b,layer));
   q.submit([cmd.finish()]);stats.wrap14=inkSize;
  }
  const syncInk14=Fleet14.trackInk((b,layer)=>{
   const cmd=d.createCommandEncoder();
   uploadInk14(cmd,b,layer);q.submit([cmd.finish()]);
  });
  let signs=bitmap(null);
  const dummy=bitmap(null).createView();
  function surfaces(planar=dummy){
   return group(layouts.surf,[repeat,board.createView(),type.createView(),leaves.createView(),crowd.createView(),roadTex.createView(),
    ...maps.map(x=>x.createView({dimension:'2d-array'})),depthShadow,compare,signs.createView(),planar,clamp,print14.createView({dimension:'2d-array'})]);
  }
  let materials=surfaces();stats.materialInitMs13=performance.now()-t;
  const effects=buffer(Math.max(1,cfg.budget)*44,B.VERTEX,'Spray');
  const driver=globalThis.People13?.driver?.();
  const pilot=driver&&upload(driver.mesh,'car',1);
  let pilotOn=false,bayProp,bayPeople,baySource;
  function character(f){
   pilotOn=false;
   if(!driver||(!f.studioCar&&f.studioOnly)||s.me?.explode?.some(x=>x>.001))return;
   let src;
   for(const g of f.studioCar?[f.studioCar]:f.models){
    for(let j=0;j<(f.studioCar?1:g.n);j++)if(g.data[j*32+27]>0)src=g.data.subarray(j*32,j*32+32);
   }
   if(!src)return;
   const pose=People13.driverPose(s.me||{team:f.studioCar?.team??2},src[15],s.time||0);
   const m=driver.update(pose,s.time||0,true);
   q.writeBuffer(pilot.buf,0,m.data);stream(pilot,src,1,32);pilotOn=true;
   stats.skin13=m.data.length/12;stats.clothSteps13=driver.cloth.steps;
  }
  function workshop(b){
   if(!b)return;
   if(baySource!==b.mesh){
    if(bayProp)release(bayProp);
    bayProp=upload(b.mesh,'workshop');baySource=b.mesh;
    drop(signs);signs=bitmap(b.texture);materials=surfaces();
   }
   bayPeople??=upload(new Float32Array(0),'workshop');
   dynamic(bayPeople,b.personMesh||new Float32Array(0));
  }
  const uniform=new Float32Array(128);let prev=null;
  function frameState(f,active,mirrorSurface){
   const u=uniform;
   u.set(f.eye);u[3]=s.time||0;u.set(f.forward,4);u[7]=studio?0:f.night;
   u.set(f.right,8);u[11]=f.lx;u.set(f.up,12);u[15]=f.ly;
   u.set(f.sun,16);u[19]=studio?0:f.dusk;u.set(f.lightX,20);u[23]=f.radius;
   u.set(f.lightY,24);u[27]=dim;u.set(f.origin,28);u[31]=Math.min(1,Math.max(f.localWater||0,s.wet||0));
   u[32]=f.W;u[33]=f.H;u.set(f.offset11||[0,0],34);
   u[36]=f.bay?2:+studio;u[37]=f.camMode;u[38]=f.underground;u[39]=+active;
   const v=s.me;u[40]=v?.powertrain?.gear||0;u[41]=Math.max(0,((v?.powertrain?.rpm||0)-6200)/6100);u[42]=(v?.v||0)*3.6;u[43]=v?.ers||0;
   u[44]=stats.frames13%41;u[45]=readyMask;u[46]=s.time||0;u[47]=f.phase?.index||0;
   u.set(s.wallHit||[0,0,0,0],48);u[51]=Math.max(0,u[51]-u[3]);
   if(prev){
    u.set(prev.eye,52);u.set(prev.r,56);u[59]=prev.lx;u.set(prev.u,60);u[63]=prev.ly;
    u.set(prev.f,64);u[55]=+(prev.cam===f.camMode&&Math.abs(prev.t-u[3])<.12);
   }else u[55]=0;
   if(active)prev={eye:f.eye,f:f.forward,r:f.right,u:f.up,lx:f.lx,ly:f.ly,t:u[3],cam:f.camMode};
   for(let i=0;i<8;i++)u.set(f.closest.subarray(3*i,3*i+3),68+4*i);
   u[100]=s.t?.length||0;u[101]=f.trees.count;u[102]=+mirrorSurface;u[103]=s.noseShift||0;
   if(f.bay){u[100]=s.bay?.temp??5300;u[101]=.64+.36*(s.bay?.light??100)/100;}
   u[104]=+pilotOn;u[105]=+!!globalThis.testTrace13;u[106]=+!!s.photo9;u[107]=+(quality>0&&s.vision?.aa9!==1);
   const neck=f.bay?.poses12?.neck12;
   if(neck)for(let j=0;j<4;j++)u.set(neck.slice(j*3,j*3+3),108+4*j);
   u.set(f.roadN,124);u[127]=f.roadD;
   q.writeBuffer(uniforms,0,u);q.writeBuffer(rigs,0,f.states);
  }
  let geometry,resources,readback,reading=false;
  const acc=rt&&topLevel();
  function prepareRT(f){
   if(geometry)return;
   const t=performance.now(),mesh=new Map();
   for(const team of new Set(s.cars.map(c=>c.team)))if(Number.isInteger(team))mesh.set(team,f.meshFor(4,team,f.event));
   const {nodes,triangles,roots}=buildBlas(mesh);
   geometry=roots;
   const metrics=buffer(20,B.STORAGE|B.COPY_SRC,'Ray counts');
   resources=[buffer(nodes,B.STORAGE,'BLAS'),buffer(triangles,B.STORAGE,'Triangle edges'),buffer(acc.nodes.byteLength,B.STORAGE,'TLAS'),buffer(acc.data.byteLength,B.STORAGE,'Ray transforms'),metrics];
   stats.blasNodes13=nodes.length/8;stats.blasTriangles13=triangles.length/12;stats.blasMs13=performance.now()-t;
  }
  function updateRT(f){
   acc.update(f,geometry);q.writeBuffer(resources[2],0,acc.nodes);q.writeBuffer(resources[3],0,acc.data);
  }
  function metrics(){
   if(!readback||reading)return;
   reading=true;
   readback.mapAsync(GPUMapMode.READ).then(()=>{
    const a=Array.from(new Uint32Array(readback.getMappedRange()));
    [stats.casts13,stats.blocks13,stats.bounces13,stats.hiddenHits13,stats.carHits13]=a;
    readback.unmap();
   }).catch(()=>{}).finally(()=>{reading=false;});
  }
  const slots=[null,null,null];
  function targets(f,active){
   const idx=f.mirror+1,w=f.W,h=f.H;let old=slots[idx];
   if(old&&old.w===w&&old.h===h)return old;
   if(old)old.all.forEach(drop);
   const depth=texture(w,h,'depth24plus'),hdr=texture(w,h,'rgba16float'),norm=texture(w,h),z=depth.createView();
   const step=s.photo9?2:quality>=4?3:4;
   const rw=active?Math.ceil(w/step):1,rh=active?Math.ceil(h/step):1;
   const hits=[0,1].map(()=>texture(rw,rh,'rgba16float',1,1,T.TEXTURE_BINDING|T.STORAGE_BINDING));
   const result=[0,1].map(()=>texture(w,h,'rgba16float'));
   const all=[depth,hdr,norm,...hits,...result];
   const hv=hdr.createView(),nv=norm.createView(),accum=result.map(t=>t.createView());
   const pair=[0,1].map(i=>({
    rt:active&&group(layouts.rt,[...resources.slice(0,4),z,nv,hits[1-i].createView(),hits[i].createView(),resources[4]]),
    compose:group(layouts.post,[hv,hits[i].createView(),z,accum[1-i],clamp]),
    present:group(layouts.copy,[accum[i],null,null,null,clamp]),dest:accum[i]
   }));
   if(active){prev=null;stats.rayWidth13=rw;stats.rayHeight13=rh;}
   return slots[idx]={w,h,rw,rh,z,hv,nv,pair,index:0,all};
  }
  let pass,plantDst,indirect,clip;
  const args=new Uint32Array(4);
  function compact(e,trees){
   if(!trees.count)return;
   if(!clip){
    plantDst=buffer(trees.instances.size,B.STORAGE|B.VERTEX,'Visible trees');
    indirect=buffer(16,B.STORAGE|B.INDIRECT,'Indirect command');
    clip=group(layouts.clip,[trees.instances,plantDst,indirect]);
   }
   args[0]=trees.n;q.writeBuffer(indirect,0,args);
   const cp=e.beginComputePass();cp.setPipeline(pipes.compact);cp.setBindGroup(0,frame);cp.setBindGroup(1,clip);
   cp.dispatchWorkgroups(Math.ceil(trees.count/64));cp.end();
  }
  function draw(m,first,n){
   pass.setVertexBuffer(0,m.buf);pass.draw(n,1,first);stats.draws++;stats.triangles+=n/3;
  }
  function modelBatch(m,light){
   if(!m?.edited14)return batch(m);
   pass.setPipeline(light?pipes.depthEdit14:pipes.carEdit14);pass.setVertexBuffer(2,m.edited14);
   batch(m);pass.setPipeline(light?pipes.depthCar:pipes.car);
  }
  function batch(m,cull=false){
   if(!m?.count||!m.n)return;
   pass.setVertexBuffer(0,m.buf);pass.setVertexBuffer(1,cull?plantDst:m.instances);
   if(cull)pass.drawIndirect(indirect,0);
   else if(m.elem){pass.setIndexBuffer(m.elem,m.indexType);pass.drawIndexed(m.n,m.count);}
   else pass.draw(m.n,m.count);
   stats.draws++;stats.triangles+=m.n*m.count/3;
  }
  function objects(f,light){
   const used=f.studioCar?[f.studioCar]:f.models;
   if(!studio){
    pass.setPipeline(light?pipes.depthWorld:pipes.world);
    if(!light)f.draw(f.env.mesh);
    f.draw(f.env.detail,light);f.draw(f.env.trees,light);
    if(f.recovery.n)f.draw(f.recovery);
    pass.setPipeline(light?pipes.depthFoliage:pipes.foliage);
    if(!light)batch(f.trees,true);
    for(const g of f.crowns11)batch(g?.mesh);
    if(!light){batch(f.meadow11?.mesh);batch(f.rocks11?.mesh);}
   }else if(f.bay&&!light){
    pass.setPipeline(pipes.workshop);f.draw(bayProp);f.draw(bayPeople);
   }
   pass.setPipeline(light?pipes.depthCar:pipes.car);
   if(!studio||f.studioCar)for(const g of used)modelBatch(g.mesh,light);
   if(pilotOn)batch(pilot);
   if(light)return;
   pass.setPipeline(pipes.carAlpha);
   if(!studio||f.studioCar)batch(f.shadeMesh);if(!studio)batch(f.ghostModel);
   if(!studio){
    pass.setPipeline(pipes.worldAlpha);if(f.guide)f.draw(f.env.line);f.draw(f.env.fence);
    if(f.fxCount){
     q.writeBuffer(effects,0,f.fxData,0,f.fxCount*11);
     pass.setPipeline(pipes.spark);pass.setVertexBuffer(0,effects);pass.draw(4,f.fxCount);stats.draws++;
    }
   }
  }

  const mirrors=[];
  let pond=null;
  function planarPass(f,e){
   const w=Math.max(1,Math.floor(f.W*.5)),h=Math.max(1,Math.floor(f.H*.5));
   if(!pond||pond.w!==w||pond.h!==h){
    if(pond)pond.all.forEach(drop);
    const color=texture(w,h,'rgba16float'),normal=texture(w,h),depth=texture(w,h,'depth24plus');
    const camera=buffer(512,B.UNIFORM,'Reflected camera');
    const a=color.createView();
    pond={w,h,all:[camera,color,normal,depth],camera,a,b:normal.createView(),depth:depth.createView(),bind:group(layouts.frame,[camera,rigs]),materials:surfaces(a)};
   }
   const u=uniform.slice();u[32]=w;u[33]=h;u[102]=-1;
   const plane=f.bay?[0,1,0]:f.roadN,distance=f.bay?0:f.roadD;
   u.set(plane,124);u[127]=distance;
   for(const i of [0,4,8,12]){
    const d=2*(u[i]*plane[0]+u[i+1]*plane[1]+u[i+2]*plane[2]-(i?0:distance));
    for(let j=0;j<3;j++)u[i+j]-=d*plane[j];
   }
   q.writeBuffer(pond.camera,0,u);
   pass=e.beginRenderPass({colorAttachments:[clear(pond.a),clear(pond.b)],depthStencilAttachment:{view:pond.depth,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}});
   pass.setBindGroup(0,pond.bind);
   if(!studio){pass.setPipeline(pipes.sky);pass.draw(3);}
   pass.setBindGroup(1,materials);
   if(!studio){
    pass.setPipeline(pipes.world);f.draw(f.env.detail,false,true);f.draw(f.env.trees,false,true);
    if(f.recovery.n)f.draw(f.recovery);
    pass.setPipeline(pipes.foliage);batch(f.trees,true);
   }
   // In RT mode car contributions are evaluated by BLAS, not by this static scenery pass.
   if(!rt){
    pass.setPipeline(pipes.car);
    if(studio){if(f.studioCar)modelBatch(f.studioCar.mesh,false);}
    else for(const g of f.models)modelBatch(g.mesh,false);
   }
   pass.end();stats.reflected=true;
  }
  function render(f){
   if(disposed||!service.ready)return;
   const mirror=f.mirror>=0;
   const active=rt&&!mirror;
   if(active){prepareRT(f);updateRT(f);}
   if(!mirror)stats.frames13++;
   const o=targets(f,active),pair=o.pair[o.index];o.index=1-o.index;
   const mirrorSurface=!!(!mirror&&cfg.mirror&&(f.bay?s.bay?.finish!==1:!studio&&(s.wet>.045||f.localWater>.09)));
   workshop(f.bay);character(f);frameState(f,active,mirrorSurface);
   let dest=context;
   if(mirror){
    if(!mirrors[f.mirror]){
     const canvas=document.createElement('canvas');
     const m=canvas.getContext('webgpu');m.configure({device:d,format});mirrors[f.mirror]=m;
    }
    dest=mirrors[f.mirror];
    if(dest.canvas.width!==f.W||dest.canvas.height!==f.H){dest.canvas.width=f.W;dest.canvas.height=f.H;}
   }
   const e=d.createCommandEncoder({label:'Race frame'});
   if(!studio)compact(e,f.trees);
   if(!mirror&&dim>1&&(!f.phase||f.phase.index===0)){
    pass=e.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:depthShadow,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}});
    pass.setBindGroup(0,frame);objects(f,true);pass.end();
   }
   if(mirrorSurface)planarPass(f,e);
   pass=e.beginRenderPass({colorAttachments:[clear(o.hv),clear(o.nv)],depthStencilAttachment:{view:o.z,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}});
   pass.setBindGroup(0,frame);
   if(!studio){pass.setPipeline(pipes.sky);pass.draw(3);}
   pass.setBindGroup(1,mirrorSurface?pond.materials:materials);objects(f,false);pass.end();pass=null;
   let capture=false;
   if(active){
    const compute=e.beginComputePass({label:'Vehicle BVH'});
    compute.setPipeline(pipes.traceRays);compute.setBindGroup(0,frame);compute.setBindGroup(1,pair.rt);
    compute.dispatchWorkgroups(Math.ceil(o.rw/8),Math.ceil(o.rh/8));compute.end();
    if(globalThis.testTrace13&&!reading){
     readback??=d.createBuffer({size:20,usage:B.MAP_READ|B.COPY_DST});
     e.copyBufferToBuffer(resources[4],0,readback,0,20);capture=true;
    }
   }
   full(e,'compose',pair.dest,pair.compose);full(e,'present',dest.getCurrentTexture().createView(),pair.present);
   q.submit([e.finish()]);if(capture)metrics();
   if(mirror){
    const sink=s.mirrors9[f.mirror];
    if(sink.width!==f.W||sink.height!==f.H){sink.width=f.W;sink.height=f.H;}
    const p=sink.getContext('2d');p.setTransform(-1,0,0,1,f.W,0);p.drawImage(dest.canvas,0,0);
   }
   if(stats.frames13===1&&!mirror)stats.firstDrawMs=performance.now()-t0;
  }
  function destroy(){
   if(disposed)return;disposed=true;service.live--;
   if(job)job.stop();for(const r of hold.keys())drop(r);
   context.unconfigure();for(const mirror of mirrors)mirror?.unconfigure();
   readback?.destroy();stats.textureMiB=stats.bufferMiB=0;
  }
  return {upload,release,stream,dynamic,render,road,draw,destroy,syncInk14};
 }
 let job;
 Object.defineProperty(service,'loading',{get(){return job??=prepare();}});
 service.idle=()=>device?.queue.onSubmittedWorkDone();
 return service;
})();

