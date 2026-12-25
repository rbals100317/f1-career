// APEX SHIFT · WebGL 2 forward material, shadow, reflection and effects passes
"use strict";
globalThis.Lighting=(()=>{
 const header=`#version 300 es
precision highp float;
precision highp sampler2DArray;
precision highp sampler2DShadow;
`;
 const camera=`
uniform vec3 eye,right,up,forward,sunDir,shadowOrigin,lightX,lightY;
uniform vec2 lens;
uniform float radius,rain,night,dusk,time,studio,mirrorY,mirrored,camMode;
uniform float forest,desert,shadowStep,wetPlane;
uniform vec4 dash;
vec3 lightPos(vec3 p){
 vec3 d=p-shadowOrigin;
 return vec3(dot(d,lightX)/radius, dot(d,lightY)/radius,-dot(d,sunDir)/112.);
}
vec4 projectPoint(vec3 p){
 vec3 d=p-eye;float depth=dot(d,forward);
 return vec4(dot(d,right)*lens.x,dot(d,up)*lens.y,depth*1.000156-.124,depth);
}
`;
 const vert=header+camera+`
uniform highp sampler2D chassis;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 nor;
layout(location=2) in vec3 col;
layout(location=3) in vec3 tag;
layout(location=4) in vec4 X;
layout(location=5) in vec4 Y;
layout(location=6) in vec4 Z;
layout(location=7) in vec4 B;
layout(location=8) in vec4 paint;
layout(location=9) in vec4 stripe;
layout(location=10) in vec4 accent;
layout(location=11) in vec4 tire;
out vec3 world,N,color,local;
out vec2 uv;
flat out int mat;
out float lamp,wear,ghost,fade,visibleMesh;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
 vec3 p=pos,n=nor;int kind=int(tag.x+.5);
 visibleMesh=1.;uv=tag.yz;mat=kind;lamp=0.;wear=0.;ghost=0.;color=col;fade=1.;
 #ifdef CAR
  mat=kind%32;int part=kind/32;
  mat3 basis=mat3(X.xyz,Y.xyz,Z.xyz);
  if(col.r<0.)color=col.r< -3.5?tire.rgb:col.r< -2.5?accent.rgb:col.r< -1.5?stripe.rgb:paint.rgb;
  lamp=Y.w;wear=stripe.w;ghost=tire.w;
  int row=int(abs(accent.w)+.5);
  vec4 shape=texelFetch(chassis,ivec2(0,row),0);
  vec4 layout2=texelFetch(chassis,ivec2(1,row),0);
  vec4 integrity=texelFetch(chassis,ivec2(2,row),0);
  vec4 config=texelFetch(chassis,ivec2(3,row),0);
  vec4 dims=texelFetch(chassis,ivec2(12,row),0);
  vec4 mouth=texelFetch(chassis,ivec2(13,row),0);
  vec4 shell=texelFetch(chassis,ivec2(14,row),0);
  vec4 under=texelFetch(chassis,ivec2(15,row),0);
  vec4 trim=texelFetch(chassis,ivec2(16,row),0);
  vec4 scar=texelFetch(chassis,ivec2(17,row),0);
  vec4 spec=texelFetch(chassis,ivec2(18,row),0);
  int team=int(dims.w+.5);
  float wave=sin(scar.w*41.+p.x*4.);
  float ax=abs(pos.x);
  if(mat==4||mat==6)fade=dims.w;
  if(part==9&&mat==4&&col.r== -1.){
   if(team==6||team==9||team==7)color=vec3(.075,.093,.138);
   if(team==8&&pos.y<.5)color=vec3(1.,.52,.72);
   if(team==0&&pos.y<.483)color=vec3(.065,.08,.112);
  }
  if(part==20){color=team==3?stripe.rgb:team==6?vec3(.08,.08,.1):paint.rgb;}
  if(part==11&&team==2&&p.z>2.28&&mat==4)color=vec3(1.,.756,.038);
  if(part==11&&team==6&&p.z>1.8&&mat==4)color=vec3(.095,.1,.12);
  if(part==10&&team==2)color=mix(color,vec3(.91,.053,.111),.61);
  if(part==11&&team==1&&pos.z>1.88&&pos.y>.263&&pos.z<2.08)color=vec3(.994,.916,.14);
  if(part==9&&team==3&&mat==4&&col.r== -2.)color=vec3(.016,.735,.667);
  if(part==4||part==16){p.x*=.84+.18*spec.y;p.y=.657+(p.y-.657)*(.8+.25*spec.y);}
  if(part==21&&pos.z<.79-trim.y*.225)visibleMesh=0.;
  if(part==18||part==21){
   p.y+=spec.x*smoothstep(1.47,2.34,-pos.z);
  }
  if(part==19){if(trim.w<1.5)p.x*=.48;p.z+=mouth.w-2.68;}
  if(part==17)p.x*=min(shape.x,1.);

  if(part==1||part==2||part==6||part==8||part==12||part==15){
   bool front=pos.z>0.;
   int wi=(front?0:2)+(pos.x>0.?1:0);
   vec4 wheel=texelFetch(chassis,ivec2(4+wi,row),0);
   vec4 upright=texelFetch(chassis,ivec2(8+wi,row),0);
   float side=sign(pos.x);
   vec3 hub=vec3(side*(front?.8475:.7975),.36,front?1.74:-1.82);
   float link=(part==6||part==12)?smoothstep(.18,.77,abs(p.x)):1.;
   if(part==12&&((front?layout2.z:layout2.w)>.5)){p.y=.69-p.y;n.y=-n.y;}
   p-=hub;
   if(part==1||part==2||part==8){
    mat2 spin=rot(wheel.w);p.yz=spin*p.yz;n.yz=spin*n.yz;
    if(part==8)lamp=smoothstep(550.,1030.,upright.y);
   }
   if(part!=6&&part!=12){
    mat2 turn=rot((front?-B.w:0.)-upright.x);
    p.xz=turn*p.xz;n.xz=turn*n.xz;
    mat2 camb=rot(wheel.y*side);
    p.xy=camb*p.xy;n.xy=camb*n.xy;
   }
   if((part==1||part==2)&&mat==14&&abs(p.x)>.134){
    float r=length(p.yz);
    p.x+=side*.007*sin(r*61.+dims.w);
    if(abs(r-.18+mod(dims.w,3.)*.014)<.009)color=mix(color,accent.rgb,.66);
   }
   if(part==15&&mat==14)p.y*=.91+.036*mod(dims.w,5.);
   if(mat==5){
    wear=upright.z;
    float contact=1.-smoothstep(-.35,-.22,p.y);
    p.y+=wheel.z*contact;
    p.x+=sign(p.x)*wheel.z*.59*contact;
    if(X.w>2.5)mat=22;
   }
   p.y+=link*wheel.x;
   p.x+=link*side*upright.w;p+=hub;
   p.x+=link*side*((front?dims.y:dims.z)-(front?.8475:.7975));
   p.z+=link*(front?.5:-.5)*(dims.x-3.56);
   if((part==6||part==12)&&upright.w>.16&&link>.54)p.y-=.125*link;
   if((part==1||part==2)&&mat==5&&wheel.z>.035)p.x+=sin(pos.z*54.+wheel.w)*wheel.z*.33;
  }else if(part==9){
   float f=smoothstep(.20,.68,abs(p.x));
   float lip=smoothstep(.303,.44,p.z)*(1.-smoothstep(.59,.642,p.y));
   p.y=.496+(p.y-.496)*mix(1.,mouth.x/.152,lip);
   p.x=sign(p.x)*(.53+(abs(p.x)-.53)*mix(1.,mouth.y/.407,lip));
   p.y+=(mouth.z-.675)*smoothstep(.29,.635,p.y);
   float hp=pos.x<0.?shell.x:shell.y;
   float dent=(1.-hp)*exp(-3.8*pos.z*pos.z)*f;
   p.x-=sign(p.x)*dent*(.108+.027*sin(p.y*52.+p.z*22.));
   p.y-=dent*(.034+.019*wave);
   if(pos.y>.56&&pos.z<-.128-.052*trim.x&&ax>.545&&mat!=4&&pos.z>-.74)visibleMesh=0.;
   if(hp<.14&&pos.z>-.98&&pos.y<.649)visibleMesh=0.;
   float channel=sin(clamp((p.z+1.27)*1.98,0.,3.14159))*exp(-135.*(abs(p.x)-.515)*(abs(p.x)-.515));
   p.x=sign(p.x)*(.245+(abs(p.x)-.245)*shape.x-shape.y*f*(1.-smoothstep(.20,.472,p.y)));
   p.y-=channel*shape.z*smoothstep(.39,.60,p.y)*.67;
   n.x/=max(.52,shape.x);
  }else if(part==10){
   p.y+=clamp((-p.z-.51)*.54,0.,1.)*(layout2.x-1.)*.46;
  }else if(part==11||part==20){
   float scaleX=mix(1.,shape.w,smoothstep(.54,2.52,p.z));
   p.x*=scaleX;n.x/=scaleX;
   p.z+=(mouth.w-2.77)*smoothstep(1.77,2.77,p.z);
   p.z-=(1.-shell.z)*.397*smoothstep(1.55,2.66,p.z);
   p.x+=.028*(1.-shell.z)*sin(42.*pos.z)*smoothstep(1.9,2.57,pos.z);
  }else if(part==13){
   float hp=abs(p.x)<.15?shell.w:(p.x<0.?integrity.x:integrity.y);
   p.y+=(1.-hp)*(.028*wave-.08)*smoothstep(.18,.82,abs(p.x));
   p.z-=.112*(1.-hp)*smoothstep(.22,.98,abs(p.x));
   if(hp<.14)visibleMesh=0.;
   else p.y+=(config.x*.025-(1.-hp)*.069)*smoothstep(0.,.94,abs(p.x))*(2.86-p.z)*2.;
  }else if(part==14){
   p.y-=.052*Z.w*smoothstep(2.43,2.54,-p.z);
   p.z+=.035*Z.w*smoothstep(2.43,2.54,-p.z);
  }else if(part==3){
   vec2 pivot=vec2(.949,-2.539);mat2 roll=rot(-Z.w*.932);
   p.yz=roll*(p.yz-pivot)+pivot;n.yz=roll*n.yz;
  }else if(part==4||part==16){
   if(part==16&&sign(p.x)==sign(config.z))p.z-=.018*abs(config.z);
   vec2 hub=vec2(0,.657);mat2 R=rot(-B.w*4.67);
   fade=pos.x;
   p.xy=R*(p.xy-hub)+hub;n.xy=R*n.xy;
   mat2 tilt=rot(.369);vec2 pin=vec2(.657,.49);
   p.yz=tilt*(p.yz-pin)+pin;n.yz=tilt*n.yz;
  }
  if(pos.z< -2.008&&pos.y>.56&&part!=2){
   p.y+=(.19*pos.x+.035*wave)*(1.-integrity.z)+.14*config.y*(-pos.z-2.22);
   p.z+=trim.z*.058*(p.z+2.54);p.y+=trim.z*.038*(1.-smoothstep(.3,.54,abs(p.x)));
   p.z+=.13*(1.-spec.w);
   if(part==3&&under.w<.14)visibleMesh=0.;
   if(integrity.z<.14)visibleMesh=0.;
  }
  if(part==11&&p.z>1.54)p.z-=.13*(1.-integrity.w)*smoothstep(1.54,2.68,p.z);
  if(pos.y<.215&&pos.z<1.1&&(part==0||part==18||part==21)){
   float hf=pos.x<0.?under.x:under.y;
   if(pos.z< -1.83){p.y-=(1.-under.z)*.09;if(under.z<.14&&pos.y>.09)visibleMesh=0.;}
   else if(ax>.38){
    p.y+=(1.-hf)*(.041+.054*sin(pos.z*14.+wave));if(hf<.14&&ax>.66)visibleMesh=0.;
   }
  }
  if(mat==4&&scar.z>0.){
   float radius=length(pos.xz-scar.xy);
   if(radius<.66&&abs(sin(pos.y*125.+pos.z*21.+sin(pos.z*94.)*2.))<.32)color=vec3(.038,.041,.053);
   float mark=distance(pos.xz,scar.xy);
   if(mark<.72){color=mix(color,vec3(.094,.101,.113),smoothstep(.29,.91,sin(pos.z*74.+pos.y*120.))*clamp(scar.z*.052-mark,0.,1.));}
  }
  local=p;
  world=B.xyz+basis*p;N=basis*n;
  if((part==5||part==4||part==16)&&accent.w>.5&&camMode>1.5)world=eye-3.*forward;
 #elif defined(LEAVES)
  #ifdef SHADOW
  vec3 across=normalize(vec3(-sunDir.z,.001,sunDir.x));
 #else
  vec3 across=normalize(vec3(right.x,.001,right.z));
 #endif
  world=X.xyz+across*pos.x*X.w*Y.x+vec3(0.,pos.y*X.w,0.);
  float kindF=Y.y;
  uv=(vec2(mod(kindF,4.),floor(kindF*.25))+mix(vec2(.004),vec2(.996),uv))*vec2(.25,.5);
  color=vec3(Y.z)*(vec3(1.)+vec3(.14,-.04,-.18)*(Y.w-.5));N=vec3(0.,1.,0.);local=pos;
 #else
  if(mat==26)p.y+=.035*sin(time*2.72+pos.x*.34+pos.z*.21);
  local=p;world=p;N=n;
 #endif
 #ifdef SHADOW
  gl_Position=vec4(lightPos(world),1.);
 #else
  gl_Position=projectPoint(world);
 #endif
}`;
 const common=header+camera+`
out vec4 pixel;
uniform sampler2DArray albedoMap,normalMap;
uniform sampler2D liveries,sheet,foliage,crowd,reflectionMap,surfaceState;
uniform float courseLength;
uniform sampler2DShadow shadowMap;
#ifdef CAR
uniform samplerCube environmentMap;
uniform float useProbe;
#endif
uniform vec3 lights[8];
uniform vec2 resolution;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
}
vec3 fogLight(){
 vec3 sky=mix(mix(vec3(.592,.738,.926),vec3(1.384,.574,.218),dusk),vec3(.028,.043,.09),night);
 return mix(sky,mix(vec3(.49,.565,.64),vec3(.031,.045,.075),night),rain);
}
vec3 skyColor(vec3 d){
 float y=sat(d.y),cosSun=max(0.,dot(sunDir,d));
 vec3 zenith=mix(mix(vec3(.037,.162,.424),vec3(.038,.062,.184),dusk),vec3(.001,.002,.009),night);
 vec3 c=mix(fogLight(),mix(zenith,vec3(.145,.183,.229)*(1.-.91*night),rain),pow(y,.376));
 c+=vec3(1.,.64,.34)*(.18+dusk*.32)*pow(cosSun,8.)*(1.-night)*(1.-rain);return c;
}
vec3 grade(vec3 x){
 x=max(x,vec3(0.));
 // Filmic shoulder in linear light. Preserve saturation at mid-grey.
 vec3 y=x*(1.34*x+.17)/(x*(1.21*x+.647)+.163);
 return clamp(pow(y,vec3(.46)),0.,1.);
}
float shade(vec3 p,vec3 n,float NoL){
 #if QUALITY < 1
  return 1.;
 #else
  if(studio>.5||mirrored>.5||shadowStep<.00001)return 1.;
  float edge=radius*shadowStep;
  vec3 v=lightPos(p+n*edge*(1.65-1.26*NoL))*.5+.5;
  float limit=max(abs(v.x-.5),abs(v.y-.5));
  if(limit>.499||v.z>=1.||v.z<=.0)return 1.;
  v.z-=max(.000023,.0052*edge*(.45+1.8*(1.-NoL)));
  #if QUALITY==1
   float d=texture(shadowMap,v);
  #else
   vec2 o=vec2(.67,.32)*shadowStep;
   float d=.25*(texture(shadowMap,v+vec3(o,0.))+texture(shadowMap,v-vec3(o,0.))+
    texture(shadowMap,v+vec3(o.y,-o.x,0.))+texture(shadowMap,v-vec3(o.y,-o.x,0.)));
   #if QUALITY>=3
    vec2 h=o*2.35;
    d=d*.6+.1*(texture(shadowMap,v+vec3(h,0.))+texture(shadowMap,v-vec3(h,0.))+
     texture(shadowMap,v+vec3(h.y,-h.x,0.))+texture(shadowMap,v-vec3(h.y,-h.x,0.)));
   #endif
  #endif
  return mix(d,1.,smoothstep(.423,.499,limit));
 #endif
}
vec3 environment(vec3 r,float rough){
 float y=r.y;
 if(studio>.5){
  vec3 c=mix(vec3(.029,.038,.051),vec3(.225,.281,.347),smoothstep(-.18,.92,y));
  c+=vec3(.99,.98,.95)*smoothstep(.78-rough*.2,.82,abs(r.x*.6+r.z*.8))*(1.-smoothstep(.32,.53,y));
  float bar=1.-smoothstep(.019,.034+rough*.294,abs(y-.57+.213*r.x));
  c+=bar*vec3(2.4,2.46,2.57)*(1.-rough);
  c+=vec3(.96,1.13,1.35)*smoothstep(.946-rough*.35,.969,abs(dot(r,normalize(vec3(-.76,.86,-.35)))));
  c+=vec3(1.04,1.156,1.32)*(1.-smoothstep(.016,.02+rough*.162,abs(y+.123+.045*r.z)))*smoothstep(-.42,.8,r.x);
  c+=vec3(1.34,1.21,.98)*pow(max(0.,dot(r,normalize(vec3(.36,.58,.7)))),33.);
  return c;
 }
 float h=smoothstep(-.13-rough*.31,.073+rough*.28,y);
 vec3 sky=skyColor(r);
 vec3 c=mix(vec3(.092,.099,.111)*(1.-night*.55),sky,h);
 c*=1.-.56*(1.-rough)*(1.-smoothstep(.02,.17+rough*.23,abs(y-.052)));
 float strip=(1.-smoothstep(.016,.028+rough*.2,abs(y-.328-.08*r.z)))*(1.-rough);
 c+=vec3(.98,.98,1.)*strip*(night*1.04+dusk*.81+.37);
 return c;
}
`;
 const skyVS=header+`
layout(location=0) in vec2 pos;out vec2 v;
void main(){v=pos;gl_Position=vec4(pos,1.,1.);}`;
 const skyFS=common+`
in vec2 v;
void main(){
 vec3 d=normalize(forward+right*v.x/lens.x+up*v.y/lens.y);
 float y=sat(d.y);vec3 sky=skyColor(d);
 vec2 coord=d.xz/(y+.071)*1.44+time*.00128;
 float a=.53*noise(coord)+.272*noise(coord*2.15)+.129*noise(coord*5.1)+.069*noise(coord*10.7);
 float b=smoothstep(.457,.722,a+.035*noise(coord*19.))*smoothstep(.006,.19,y);
 vec3 cloud=mix(vec3(1.24,1.26,1.32),vec3(.794,.365,.208),dusk)*(1.-rain*.71)*(1.-night*.944);
 sky=mix(sky,cloud,b*.91);
 float s=max(0.,dot(sunDir,d));
 sky+=vec3(1.,.78,.5)*(1.-rain)*(1.-night)*(pow(s,47.)*.28+pow(s,420.)*.92+7.*smoothstep(.99988,.99996,s));
 // Terrain ridge silhouettes, kept fixed in the world as the view rotates.
 vec2 q=normalize(d.xz+vec2(.00001));
 for(int i=0;i<3;i++){
  float j=float(i);
  vec2 p=q*(5.2+j*2.3)+j*38.;
  float ridge=.47*noise(p)+.26*noise(p*2.6)+.133*noise(p*6.6)+.07*noise(p*19.)+.04*noise(p*37.);
  float h=(.061+forest*.163+desert*.048)*(1.-j*.21)*ridge-.018*j;
  h+=noise(q*329.)*.013*(1.-desert);
  vec3 land=mix(vec3(.057,.107,.082),vec3(.255,.163,.089),desert)*(1.-.84*night);
  sky=mix(sky,mix(land,fogLight(),.77-.161*j+rain*.17),1.-smoothstep(h-.002,h+.001,d.y));
 }
 pixel=vec4(grade(sky),1.);
}`;
 const shadowFS=header+`
in vec2 uv;flat in int mat;in float visibleMesh;
uniform sampler2D foliage;
void main(){
 if(visibleMesh<.52||mat==13||mat==12||mat==8)discard;
 #ifdef LEAVES
  if(textureLod(foliage,uv,1.6).a<.41)discard;
 #endif
}`;

 const frag=common+`
in vec3 world,N,color,local;
in vec2 uv;
flat in int mat;
in float lamp,wear,ghost,fade,visibleMesh;
float stroke(float x,float width,float aa){return 1.-smoothstep(width-aa,width+aa,abs(x));}
vec3 poster(int id,vec2 p){return texture(sheet,vec2(.004+p.x*.992,(float(id)+.014+.972*p.y)/16.)).rgb;}
void main(){
 if(visibleMesh<.52)discard;
 float depth=dot(world-eye,forward);
 if(mirrored>.5&&world.y<mirrorY+.025)discard;
 vec3 V=normalize(eye-world),n=normalize(N+vec3(.000001));
 if(dot(n,V)<0.)n=-n;
 float d=length(world-eye);
 if(mat==31){pixel=vec4(min(color*1.62+.05,1.),1.);return;}
 if(mat==8){
  vec2 p=(uv-.5)*vec2(2.26,2.1);
  float a=.906*(1.-smoothstep(.5,1.13,max(abs(p.x),abs(p.y))))*(1.-.258*dot(p,p));
  for(int j=0;j<2;j++){
   vec2 tirePos=(vec2(abs(p.x),p.y)-vec2(.66,j==0?-.633:.60))*vec2(3.96,4.78);
   a=max(a,.87*(1.-smoothstep(.06,1.27,dot(tirePos,tirePos))));
  }
  pixel=vec4(.007,.01,.016,a);return;
 }
 if(mat==12){
  float a=smoothstep(.03,.4,uv.x)*smoothstep(.03,.4,1.-uv.x);
  pixel=vec4(color,.31+.47*a);return;
 }
 float fog=sat(1.-exp(-max(depth-19.,0.)*(.00159+.0032*rain)));
 if(mat==23){
  vec4 leaf=texture(foliage,uv);
  if(leaf.a<.42)discard;
  vec3 c=leaf.rgb*leaf.rgb*color*(.84+.27*sunDir.y)*(1.-.38*rain);
  c*=.68+.43*local.y;pixel=vec4(grade(mix(c,fogLight(),fog)),1.);return;
 }
 // Tile selection and scale in metres. Textures have independent mip chains.
 vec3 C=color;
 vec3 glow=vec3(0.);
 vec2 st=world.xz*.91;float layer=1.,bump=.44,metal=0.,rough=.739,AO=1.,coat=0.,wet=0.;
 float edgeScale=1.,mask=1.,a=1.;
 if(mat==1){
  layer=0.;st=world.xz*1.12;bump=.315;
  float lane=abs(uv.x-.5);
  float racing=1.-smoothstep(.04,.34,lane);
  float rad=length(vec2(dFdx(uv.x),dFdy(uv.x)));
  float grit=texture(albedoMap,vec3(world.xz*vec2(.076,.132),0.)).g;
  float macro=texture(albedoMap,vec3(world.xz*.019,1.)).b;
  float groove=stroke(lane-.11,.035,.043+rad);
  vec2 smudge=vec2(uv.x*31.,uv.y*.0095);
  float drag=texture(albedoMap,vec3(smudge*.18,0.)).r;
  float seams=stroke(abs(fract(uv.x*3.)-.5)-.492,.005,.006+rad*3.);
  C*=1.002-.154*racing-.098*groove+.134*(grit-.61)+.294*(drag-.65)+.14*(macro-.74)-.079*seams;
  float oil=noise(vec2(uv.x*53.,uv.y*.072))*.5+noise(vec2(uv.x*27.,uv.y*.014))*.5;
  float wheelMark=stroke(abs(uv.x-.455-.032*sin(uv.y*.038))-.062,.018,.036+rad);
  C*=1.-.29*smoothstep(.43,.733,oil)*wheelMark;
  float trail=1.-smoothstep(.002,.01+rad,abs(lane-.236-.006*sin(uv.y*.13)));
  C*=1.-.125*trail*smoothstep(.47,.79,noise(vec2(uv.y*.11,4.)));
  float pool=smoothstep(.515,.81,.66*noise(world.xz*.328)+.34*noise(world.xz*.91));
  vec4 cell=texture(surfaceState,vec2((clamp(uv.x,0.,1.)*6.+.5)/7.,fract(uv.y/max(1.,courseLength))));
  wet=clamp(cell.g*1.89*(.612+.509*pool+.088*groove),0.,1.);
  float marbles=smoothstep(.81,.92,noise(world.xz*49.))*cell.b;
  C*=1.-.33*wet-.164*cell.r-.52*marbles;
  bump+=marbles*.39;
  bump*=1.-.64*wet;
  AO*=1.-.10*smoothstep(.415,.5,lane);
 }else if(mat==2){
  layer=4.;st=world.xz*.437;
  float grass=.81+.21*noise(world.xz*.159)+.155*noise(world.xz*.046);
  C*=grass;
 }else if(mat==3){
  glow=C*C*(.41+1.22*night+1.13*dusk);C*=.673;mask=0.;
 }else if(mat==4){
  layer=6.;bump=.27;coat=.94;st=(local.xz+local.y*vec2(.21,.78))*2.2;
  vec3 p=local;
  // Fine sweep and a small racing medallion, following the actual surface.
  if(p.z<.11&&p.z> -1.69&&abs(p.x)>.32&&p.y>.235&&p.y<.625){
   float arc=p.y-.238-(p.z+.8)*.124;
   C=mix(C,vec3(.93,.94,.95),stroke(arc+.049,.005,.005+fwidth(arc))*.68);
   if(abs(p.z+.34)<.423&&abs(p.y-.416)<.061&&abs(p.x)>.443){
    vec2 uv2=vec2(.5+sign(p.x)*(p.z+.34)*1.178,(floor(fade+.5)*2.+.5-(p.y-.416)*8.1)/20.);
    C=mix(C,vec3(.96),smoothstep(.21,.74,texture(liveries,uv2).r));
   }
  }
  if(p.z>1.12&&p.z<1.56&&abs(p.x)<.108&&p.y>.423){
   vec2 st2=vec2(.5+p.x*4.53,(1.56-p.z)/.44);
   C=mix(C,vec3(.99),smoothstep(.25,.81,poster(11,st2).r));
  }
 }else if(mat==5||mat==22){
  layer=3.;st=uv*vec2(1.85,8.);bump=.74;
  float crown=1.-smoothstep(.348,.523,abs(uv.x-.5));
  float tireLine=texture(albedoMap,vec3(uv*vec2(3.45,.075),3.)).b;
  C*=.854+.35*crown+(tireLine-.52)*.85+.065*(1.-wear);
  float wearLine=stroke(abs(uv.x-.5)-.346,.005,.004+fwidth(uv.x));
  C*=1.-.22*wearLine;
  if(mat==22){
   float g=abs(fract(uv.y*51.+abs(uv.x-.5)*2.1)-.5);
   float tread=stroke(g,.095,.04+fwidth(g)*.51)+stroke(abs(uv.x-.5)-.217,.011,.006+fwidth(uv.x));
   C*=1.-.44*sat(tread)*crown;
  }
  wet=rain*.54;
 }else if(mat==6){
  #ifdef CAR
   C=mix(vec3(.049,.055,.083),vec3(.98),texture(liveries,vec2(uv.x,(floor(fade+.5)*2.+1.+fract(uv.y*16.))/20.)).r);
   #else
   C=texture(sheet,uv).rgb;
   #endif
   mask=0.;rough=.46;glow=C*C*(night*.328+dusk*.154);
 }else if(mat==7){
  glow=vec3(5.56,.055,.01)*lamp;C*=.64;mask=0.;coat=.7;
 }else if(mat==9){
  vec2 p=vec2(uv.x,1.-uv.y);
  float group=hash(floor(p*vec2(21.,8.)));
  p.y+=smoothstep(.41,.97,group)*.0023*sin(time*(2.+group*3.)+group*653.);
  C=texture(crowd,p).rgb*(.7+.24*uv.y);
  mask=0.;AO=.85;
 }else if(mat==10){
  vec2 cell=floor(uv);vec2 p=fract(uv);
  float rand=hash(cell+vec2(.23,.29));
  float glass=smoothstep(.017,.044,p.x)*smoothstep(.027,.085,1.-p.x)*smoothstep(.09,.138,p.y)*smoothstep(.017,.024,1.-p.y);
  vec3 lampColor=mix(vec3(.56,.754,1.),vec3(1.,.72,.389),hash(cell+5.4));
  C=mix(C*(1.-night*.56),C*vec3(.27,.389,.532)*(1.-night*.56),glass);
  float blind=mix(1.,.12,step(.42,hash(cell+82.72))*step(.56,p.y));
  float frame=1.-.72*stroke(p.x-.5,.012,.011);
  glow=blind*frame*glass*lampColor*step(.64,rand)*(.079+night*.703+dusk*.231)*(.142+.798*hash(cell+84.11));
  C*=.71+.29*frame;
  rough=mix(.6,.18,glass);metal=.37*glass;coat=glass*.567;mask=0.;
 }else if(mat==11){
  C*=.13+.87*mod(floor(uv.x*32.)+floor(uv.y*2.),2.);
 }else if(mat==13){
  vec2 p=uv*vec2(21,18);vec2 diag=vec2(p.x+p.y,p.x-p.y);
  vec2 span=fwidth(diag);
  vec2 steel=1.-smoothstep(vec2(.007),vec2(.039)+min(span,vec2(.64))*.6,abs(fract(diag)-.5));
  if(mirrored>.5||depth>162.)discard;
  a=mix(.61*max(steel.x,steel.y),.117,smoothstep(.12,1.01,max(span.x,span.y)))*(1.-smoothstep(72.,162.,d));
  pixel=vec4(mix(C,grade(fogLight()),fog),a);return;
 }else if(mat==14||mat==15||mat==16){
  vec3 p=local;
  vec3 dir=abs(n);
  st=(dir.y>.6?p.xz:dir.x>.61?p.zy:p.xy)*(mat==14?3.51:1.91);
  layer=mat==14?2.:5.;bump=mat==14?.31:.344;
  if(mat==16){mask=0.;rough=.097;metal=.49;coat=1.;}
 }else if(mat==17){
  st=(abs(n.y)>.6?world.xz:vec2(world.x+world.z,world.y))*.65;
  wet=rain*.47;
 }else if(mat==18||mat==19){
  if(mat==19){float ink=poster(10,vec2(uv.x,uv.y)).r;if(ink<.349)discard;}
  mask=0.;rough=.61;
 }else if(mat==25){
  glow=vec3(3.79,.562,.042)*lamp;C*=.65;rough=.44;metal=.8;
 }else if(mat==24){
  layer=3.;st=local.xy*14.;bump=.63;C*=1.134;
 }else if(mat==20||mat==21){
  if(mat==20){
   vec2 coord=uv;
   vec2 digit=vec2((dash.x+clamp((coord.x-.5)*3.36+.5,.01,.99))/16.,.875+coord.y*.0624);
   C=texture(sheet,digit).rgb;
   if(abs(coord.x-.5)>.164){
    bool speed=coord.x<.5;
    float x=clamp((coord.x-(speed?.024:.687))*10.23,0.,2.99);
    float count=speed?dash.z:dash.w;
    float num=mod(floor(count/pow(10.,2.-floor(x))),10.);
    vec3 symbol=textureLod(sheet,vec2((num+.041+fract(x)*.918)/16.,.8125+clamp((coord.y-.295)*2.65,.017,.98)*.0624),.0).rgb;
    C=vec3(.043,.074,.087);
    if(coord.y>.295&&coord.y<.668)C+=symbol*(speed?vec3(.921,.972,1.):vec3(.4,1.,.838));
    if(coord.y>.757&&coord.y<.816&&x<(speed?count/115.:count*.03))C=speed?vec3(.985,.205,.217):vec3(.214,.964,.818);
    if(coord.y>.164&&coord.y<.25)C+=vec3(.065,.429,.466);
   }
   glow=C*C*.88;
  }else{
   float limit=step((fade+.081)*6.26,dash.y);C*=.192+.71*limit;glow=C*limit*.74;
  }
  mask=0.;
 }
 if(mask>.0){
  vec4 al=texture(albedoMap,vec3(st,layer)),mr=texture(normalMap,vec3(st,layer));
  C*=sqrt(max(al.rgb*1.448,vec3(.01)));
  AO*=al.a;metal=mr.a;rough=mr.b;
  vec3 tangent=normalize(cross(n,abs(n.z)<.956?vec3(0.,0.,1.):vec3(1.,0.,0.)));
  vec2 normal=(mr.xy*2.-1.)*bump;
  n=normalize(n+tangent*normal.x+cross(n,tangent)*normal.y);
 }
 #ifdef CAR
  AO*=.66+.34*smoothstep(.044,.59,local.y);
  AO*=1.-.22*(1.-smoothstep(.007,.22,abs(abs(local.z)-1.75)))*(1.-smoothstep(.12,.84,abs(local.x)));
 #endif
 rough=clamp(mix(rough,.103,wet),.09,1.);
 vec3 base=C*C,R=reflect(-V,n),H=normalize(V+sunDir);
 float NoV=max(.002,dot(n,V)),NoL=sat(dot(n,sunDir)),NoH=sat(dot(n,H)),LoH=sat(dot(sunDir,H));
 vec3 f0=mix(vec3(.038),base,metal);
 vec3 F=f0+(1.-f0)*pow(1.-LoH,5.);
 float r2=sq(sq(rough)),k=sq(rough+1.)*.125;
 float D=r2/(3.14159*sq(NoH*NoH*(r2-1.)+1.));
 float G=.25/((NoL*(1.-k)+k)*(NoV*(1.-k)+k));
 float visibility=shade(world,n,NoL);
 vec3 direct=mix(vec3(1.49,1.427,1.31),vec3(1.921,1.162,.666),dusk);
 direct=mix(direct,vec3(.595,.659,.79),night)*mix(1.,.24,rain*(1.-night));
 direct*=mix(.07,.37,night)+(1.-mix(.07,.37,night))*visibility;
 vec3 sky=mix(vec3(.349,.429,.59),vec3(.341,.334,.4),dusk)*(1.-night*.52);
 sky=mix(sky,vec3(.366,.433,.482)*(1.-night*.55),rain);
 vec3 hemi=mix(sky*.31,sky,.5+.5*n.y);
 if(studio>.5){hemi=vec3(.31,.346,.418)*(.87+.41*n.y);direct=vec3(1.32,1.315,1.33);}
 vec3 indirect=environment(R,rough);
 #ifdef CAR
  if(useProbe>.5){
   vec3 probe=textureLod(environmentMap,R,clamp(rough*5.4-.15,0.,5.8)).rgb;
   vec3 env=probe*probe*1.14;
   indirect=mix(indirect,env,.765-rough*.48);
   hemi=mix(hemi,vec3(.095)+textureLod(environmentMap,n,5.).rgb*.54,.258);
  }
 #endif
 if(mat==1&&wetPlane>.5&&mirrored<.5){
  vec2 p=gl_FragCoord.xy/resolution;
  float distort=texture(albedoMap,vec3(world.xz*.617,0.)).r-.61;
  vec2 q=clamp(p+vec2(distort*.011,distort*.049+(.53-wet)*.014),.002,.998);
  vec3 reflected=textureLod(reflectionMap,q,1.74-wet*1.15).rgb;
  indirect=mix(indirect,reflected*reflected*1.47,smoothstep(.05,.7,rain)*(1.-smoothstep(43.,180.,d))*.925);
 }
 vec3 Fr=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-NoV,5.);
 Fr+=coat*(.044+.13*pow(1.-NoV,4.))+wet*.077;
 vec3 spec=min(vec3(4.8),F*(D*G));
 vec3 lampLight=vec3(0.);
 #if QUALITY>0
 if(studio<.5&&night+dusk>.1&&d<126.){
  for(int i=0;i<8;i++){
   vec3 path=lights[i]-world;float L2=dot(path,path);
   vec3 L=path*inversesqrt(max(.01,L2));float nl=max(0.,dot(n,L));
   float fall=max(0.,1.-L2*.00101)*105./(L2+26.);
   float lobe=pow(max(0.,dot(R,L)),mix(150.,5.,rough));
   lampLight+=(night+dusk*.66)*fall*nl*(base*.66+lobe*(.12+wet*2.7+coat*.59+metal*.42))*vec3(.972,.981,1.);
  }
 }
 #endif
 vec3 light=base*(1.-.891*metal)*(hemi*AO+direct*NoL)+spec*direct*NoL+indirect*Fr*(1.-.63*rough)*AO+lampLight+glow;
 if(mat==1)light*=.831-.11*night;
 if(mat==5||mat==22)light*=.612;
 if(mat==24)light=base*(.58*hemi+.58*direct*NoL)+.024*indirect;
 if(mat==14)light*=.542;
 #ifdef CAR
 if(studio>.5&&eye.y<-.3){
  vec3 key=normalize(vec3(.52,-.65,.48));
  float k=max(.0,dot(n,key));
  light+=C*(.21+.66*k)+vec3(.012,.015,.021)*(.39+k);
 }
 #endif
 if(mat==10||mat==17)light*=1.-.21*night;
 vec3 result=grade(mix(light,fogLight(),fog*(1.-studio)));
 if(ghost>.5){result=mix(result,vec3(.11,.88,1.),.62);a=.38;}
 pixel=vec4(result,a);
}`;

 const fxVS=header+camera+`
 layout(location=0) in vec3 pos;
 layout(location=1) in vec4 info;
 layout(location=2) in vec4 rgba;
 out vec2 uv;out vec4 glow;out float mode;
 void main(){
  vec2 v=vec2((gl_VertexID==1||gl_VertexID==2)?1.:-1.,gl_VertexID>=2?1.:-1.);
  float sn=sin(info.z),cs=cos(info.z);
  vec2 b=mat2(cs,sn,-sn,cs)*(v*info.xy);
  gl_Position=projectPoint(pos+right*b.x+up*b.y);
  uv=v;glow=rgba;mode=info.w;
 }`;
 const fxFS=header+`
 in vec2 uv;in vec4 glow;in float mode;out vec4 pixel;
 void main(){
  float d=dot(uv,uv);
  if(d>1.)discard;
  float a=(1.-d)*(1.-d);
  if(mode<.5)a=a*(.62+.38*cos(uv.x*6.+sin(uv.y*11.))*cos(uv.y*7.));
  if(mode>1.5)a=pow(a,1.7)+exp(-abs(uv.y)*38.)*.32;
  if(mode>2.5)a=step(abs(uv.x)+.61*abs(uv.y),.88);
  pixel=vec4(glow.rgb,glow.a*a);
 }`;
 return {vert,frag,skyVS,skyFS,shadowFS,fxVS,fxFS};
})();


