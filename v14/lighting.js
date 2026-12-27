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
uniform vec2 lens,cameraOffset;
uniform float hdr11,probeHDR,scanReady,grain12;
uniform vec4 plane12;
uniform vec4 nearArea,flow11,hotel11;
uniform vec3 probeCenter;
uniform float radius,rain,night,dusk,time,studio,mirrorY,mirrored,camMode;
uniform float forest,desert,shadowStep,wetPlane;
uniform vec3 bayLight;
uniform float benchLight,noseShift;
uniform vec4 place;
uniform vec4 wallHit;
uniform vec4 dash;
vec3 lightPos(vec3 p){
 vec3 d=p-shadowOrigin;
 return vec3(dot(d,lightX)/radius, dot(d,lightY)/radius,-dot(d,sunDir)/112.);
}
vec4 projectPoint(vec3 p){
 vec3 d=p-eye;float depth=dot(d,forward);
 return vec4(dot(d,right)*lens.x+cameraOffset.x*depth,dot(d,up)*lens.y+cameraOffset.y*depth,depth*1.000156-.124,depth);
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
#ifdef CAR
${Model.cageShader}
layout(location=12) in vec4 editDelta;
layout(location=13) in vec3 editAxis14;
layout(location=14) in vec3 editPBR14;
out vec4 imported14;
vec3 rodrigues14(vec3 v,vec3 axis,float a){
 float c=cos(a);return v*c+cross(axis,v)*sin(a)+axis*dot(axis,v)*(1.-c);
}
out float contact14;
flat out int rigId;
flat out int finish14,team14;
flat out float package14;
flat out float carNumber,driverTag;
flat out vec4 treadState;
flat out vec3 teamStripe,teamFlash;
// Keep the hands and both sleeves on the same wheel transform, including tilt.
vec3 rimMotion(vec3 p,float lock,float cut){
 p.x*=.84+.18*cut;p.y=.657+(p.y-.657)*(.8+.25*cut);
 vec2 hub=vec2(0,.657),pin=vec2(.657,.49);
 p.xy=rot(-lock*4.67)*(p.xy-hub)+hub;
 p.yz=rot(.369)*(p.yz-pin)+pin;p.y-=.017;
 return p;
}
// Minimal rotation from a to b. The two arm axes never cross the antipodal case.
vec3 alignBone(vec3 p,vec3 a,vec3 b){
 vec3 v=cross(a,b);
 return p+cross(v,p)+cross(v,cross(v,p))/max(.001,1.+dot(a,b));
}
// Cubic Bezier interpolation of four transverse design stations.
float fairing(vec4 section,float t){
 float a=1.-t;
 return dot(section,vec4(a*a*a,3.*a*a*t,3.*a*t*t,t*t*t));
}
#endif
void main(){
 vec3 p=pos,n=nor;int kind=int(tag.x+.5);
 visibleMesh=1.;uv=tag.yz;mat=kind;lamp=0.;wear=0.;ghost=0.;color=col;fade=1.;
 #ifdef CAR
  contact14=fract(tag.x)*(160./63.);
  mat=kind%32;int part=(kind/32)%64;finish14=kind/2048;bool native14=finish14>0;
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
  vec4 profileA=texelFetch(chassis,ivec2(19,row),0);
  vec4 profileB=texelFetch(chassis,ivec2(20,row),0);
  vec4 panels=texelFetch(chassis,ivec2(23,row),0);
  vec4 service=texelFetch(chassis,ivec2(24,row),0);
  vec4 inputRig=texelFetch(chassis,ivec2(25,row),0);
  int team=clamp(int(dims.w+.5),0,9);
  vec4 wing=station0[team],duct=station1[team],spine=station2[team];
  rigId=part;team14=team;package14=texelFetch(chassis,ivec2(30,row),0).w;
  if(native14&&config.w>.5){if(finish14==28)visibleMesh=0.;finish14=0;mat=14;color=vec3(.66,.69,.72);}
  bool custom14=native14&&editDelta.w==14.;
  bool axis14=custom14&&dot(editAxis14,editAxis14)>.5;
  bool secondary14=part==16||part==36||part==37;
  imported14=vec4(editPBR14,custom14?1.:0.);
  if(custom14)p-=editDelta.xyz;
  if(part==9&&mat==4&&col.g< -24.&&uv.x<4.)uv.x=-2.;
  // AS11-only station marker. Keep AS10 GLB geometry on the original path.
  if(col.g< -24.&&col.r>=0.)color.g+=32.;
  if(col.g>8.){
   if(col.r>=0.)color.g-=16.;
   vec4 aero=station6[team];
   float x=abs(pos.x);
   if(part==13){
    float t=clamp((x-.5)/.455,0.,1.);
    float ease=t*t*(3.-2.*t);
    float slope=aero.x*(2.635-pos.z);
    float spanWave=sin(3.141593*t);
    p.y+=ease*slope-aero.y*spanWave*spanWave;
    n.x-=sign(pos.x)*n.y*(6.*t*(1.-t)*slope-3.141593*aero.y*sin(6.283185*t))/.455;
    n.z+=ease*aero.x*n.y;
   }else if(!native14&&part==26){
    float y=clamp((pos.y-.966)*9.,-1.,1.);
    float taper=1.-aero.z*y*(1.-smoothstep(1.057,1.095,pos.y));
    p.x*=taper;
    n.x/=taper;
    n.y+=pos.x*n.x*9.*aero.z*(1.-smoothstep(1.057,1.095,pos.y));
   }else if(part==1||part==2){
    vec2 d=pos.yz-vec2(.36,part==1?1.74:-1.82);
    float r=length(d),t=clamp((r-.076)/.114,0.,1.);
    float dep=aero.w*sin(3.141593*t);
    p.x-=sign(pos.x)*dep*dep/aero.w;
    n.yz+=sign(pos.x)*n.x*d/max(r,.001)*aero.w*27.55783*sin(6.283185*t);
   }
  }
  carNumber=texelFetch(chassis,ivec2(30,row),0).x;driverTag=texelFetch(chassis,ivec2(30,row),0).y;
  // Only suppress the rigid proxy when a weighted player mesh was submitted.
  if((part==24||part==25||part==35||part==38)&&texelFetch(chassis,ivec2(30,row),0).z>.5)visibleMesh=0.;
  treadState=vec4(0.);
  teamStripe=stripe.rgb;teamFlash=accent.rgb;
  if(part==9&&(mat==27||mat==28)){
   if(floor(tag.z)>=trim.x)visibleMesh=0.;
   mat=14;
  }
  float wave=sin(scar.w*41.+p.x*4.);
  float ax=abs(pos.x);
  if(mat==4||mat==6)fade=dims.w;
  if(!native14){
  if(part==9&&mat==4&&col.r== -1.){
   if(team==6||team==9||team==7)color=vec3(.075,.093,.138);
   if(team==8&&pos.y<.5)color=vec3(1.,.52,.72);
   if(team==0&&pos.y<.483)color=vec3(.065,.08,.112);
  }
  if((part==11||part==29)&&team==6&&p.z>1.8&&mat==4)color=vec3(.095,.1,.12);
  if(part==10&&team==2)color=mix(color,vec3(.91,.053,.111),.61);
  if((part==11||part==29)&&team==1&&pos.z>1.88&&pos.y>.263&&pos.z<2.08)color=vec3(.994,.916,.14);
  if(part==9&&team==3&&mat==4&&col.r== -2.)color=vec3(.016,.735,.667);
  if(part==21&&pos.z<.79-trim.y*.225)visibleMesh=0.;
  if(part==18||part==21){
   p.y+=spec.x*smoothstep(1.47,2.34,-pos.z);
   float edgeFall=station5[team].z*smoothstep(.43,.765,ax);
   p.y+=edgeFall*(smoothstep(.48,1.05,pos.z)-.36*smoothstep(.45,1.2,-pos.z));
   p.x-=sign(p.x)*edgeFall*smoothstep(.71,1.24,-pos.z);
  }
  if(part==19){if(trim.w<1.5)p.x*=.48;p.z+=mouth.w-2.68;}
  if(part==17)p.x=sign(p.x)*(.245+(ax-.245)*min(shape.x,1.));

  }
  if(part==1||part==2||part==6||part==8||part==12||part==15||part==40){
   bool front=pos.z>0.;
   int wi=(front?0:2)+(pos.x>0.?1:0);
   vec4 wheel=texelFetch(chassis,ivec2(4+wi,row),0);
   vec4 upright=texelFetch(chassis,ivec2(8+wi,row),0);
   float side=sign(pos.x);
   vec3 hub=vec3(side*(front?.8175:.770),.36,front?1.74:-1.82);
   float link=part==40?0.:(part==6||part==12)?clamp((abs(p.x)-.10)/(front?.508:.409),0.,1.):1.;
   if(native14&&(part==6||part==12))link=smoothstep(.175,front?.570:.470,abs(pos.x));
   if(!native14&&(part==12||part==40)&&((front?layout2.z:layout2.w)>.5)){p.y=.69-p.y;n.y=-n.y;}
   if(part==40){
    float pivot=(front?layout2.z:layout2.w)>.5?.274:.416;
    mat2 rock=rot(side*clamp(wheel.x*4.8,-.22,.22));
    vec2 origin=vec2(side*.067,pivot);
    p.xy=origin+rock*(p.xy-origin);n.xy=rock*n.xy;
   }
   if(!native14&&part==6&&front){
    // Anti-dive split at the inboard wishbone pivots and low Ferrari track rod.
    float high=smoothstep(.35,.39,pos.y),lead=smoothstep(1.89,2.07,pos.z);
    float dive=team==2?.094:team==3&&shape.x>.8?.076:team==5?.062:.034;
    p.y+=(1.-link)*high*dive*(lead-.46);
    if(team==1&&pos.z>1.53&&pos.z<1.67&&pos.y<.36)p.y-=.052*(1.-link);
   }
   p-=hub;
   // The high-resolution tread has samples at both shoulders of each groove.
   // Rotate consecutive bands into the water channels before spinning the wheel.
   if(mat==5&&X.w>2.5&&length(p.yz)>.351){
    float wetSpec=step(3.75,X.w),w=abs(uv.x-.5);
    float sweep=1.-smoothstep(.315,.4,w);
    float azimuth=-w*mix(.175,.303,wetSpec)*sweep;
    mat2 treadTurn=rot(azimuth);
    p.yz=treadTurn*p.yz;n.yz=treadTurn*n.yz;
    uv.y+=azimuth*.15915494;
    float ring=min(abs(w-.217),abs(w-.082)+(1.-wetSpec));
    float cut=1.-smoothstep(.005,.018,ring);
    float crossCut=1.-smoothstep(.052,.235,abs(fract(tag.z*32.)-.5));
    float relief=max(cut,crossCut*sweep)*mix(.0038,.0064,wetSpec);
    p.yz*=1.-relief/.362;
   }
   if(part==1||part==2||part==8){
    if(axis14){
     p=rodrigues14(p,editAxis14,wheel.w);n=rodrigues14(n,editAxis14,wheel.w);
    }else{mat2 spin=rot(wheel.w);p.yz=spin*p.yz;n.yz=spin*n.yz;}
    if(part==8)lamp=smoothstep(550.,1030.,upright.y);
   }
   {
    mat2 turn=rot(-upright.x*link);
    p.xz=turn*p.xz;n.xz=turn*n.xz;
    mat2 camb=rot(wheel.y*side*link);
    p.xy=camb*p.xy;n.xy=camb*n.xy;
   }
   if(!native14&&(part==1||part==2)&&mat==14&&abs(p.x)>.134){
    float r=length(p.yz);
    p.x+=side*.0016*sin(r*61.+dims.w);
    if(abs(r-.18+mod(dims.w,3.)*.014)<.009)color=mix(color,accent.rgb,.66);
   }
   if(mat==5||mat==18||mat==19){
    wear=upright.z;
    treadState=texelFetch(chassis,ivec2(26+wi,row),0);
    // A worn band stays in rubber coordinates as the wheel rotates.
    float patchAz=abs(fract(uv.y+.5)-.5);
    float abrasion=(mat==5?treadState.z:0.)*(1.-smoothstep(.013,.044,patchAz))*(1.-smoothstep(.34,.44,abs(uv.x-.5)));
    p.yz*=1.-abrasion*.017;

    float normalDeflect=max(wheel.z,.002);
    float shear=texelFetch(chassis,ivec2(21,row),0)[wi];
    float squirm=texelFetch(chassis,ivec2(22,row),0)[wi];
    float rubber=1.-smoothstep(-.29,-.188,p.y);
    p.x+=(sign(p.x)*normalDeflect*.45+shear*.0034)*rubber;
    p.z+=squirm*.0037*rubber;
    if(native14){
     float plane14=-.362+normalDeflect;
     float edge14=clamp(.0043+normalDeflect*.29,.004,.013);
     float touch14=clamp(.5+.5*(p.y-plane14)/edge14,0.,1.);
     p.y=mix(plane14,p.y,touch14)+edge14*touch14*(1.-touch14);
     if(mat==5&&n.y<-.58)n=normalize(mix(vec3(.0,-1.,.0),n,touch14));
    }else p.y=max(p.y,-.362+normalDeflect);
    if(mat==5&&X.w>2.5){mat=22;fade=X.w;}
   }
   p.y+=link*wheel.x;
   p.x+=link*side*upright.w;p+=hub;
   p.x+=link*side*((front?dims.y:dims.z)-(front?.8175:.770));
   p.z+=link*(front?.5:-.5)*(dims.x-3.56);
   if((part==6||part==12)&&upright.w>.16&&link>.54)p.y-=.125*link;
   if((part==1||part==2)&&mat==5&&wheel.z>.035)p.x+=sin(pos.z*54.+wheel.w)*wheel.z*.33;
  }else if(part==9&&(native14||col.g< -24.)){
   // New shells are formed in local space with their actual surface derivatives.
   // Only damage moves this geometry, the original AS10/11 cage remains below.
   float hp=pos.x<0.?shell.x:shell.y;
   if(hp<.14&&pos.z>-.98&&pos.y<.649)visibleMesh=0.;
   if(hp<.999){
    float dent=(1.-hp)*exp(-3.8*pos.z*pos.z)*smoothstep(.2,.68,ax);
    p.x-=sign(p.x)*dent*(.108+.027*sin(p.y*52.+p.z*22.));
    p.y-=dent*(.034+.019*wave);
   }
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
   if(hp<.14&&pos.z>-.98&&pos.y<.649)visibleMesh=0.;
   float nose=smoothstep(.16,.457,p.z);
    float waist=smoothstep(.21,1.44,-p.z);
    float mouthY=1.-smoothstep(.59,.645,p.y);
    float band=smoothstep(.29,.58,abs(p.x));
    float distanceX=abs(p.x)-profileA.z;
    float window=sin(clamp((p.z+1.37)*1.94,0.,3.14159));
    float trench=(team==5&&shape.y>.11)?161.:(team==1&&shape.z>.14)?55.:110.;
    float channel=window*exp(-trench*distanceX*distanceX);
    float top=smoothstep(.386,.585,p.y);
    float shoulder=band*window;
    float rearWash=smoothstep(.41,1.47,-pos.z);
    float corner=smoothstep(.086,.208,abs(ax-.534));
    float inFace=smoothstep(.22,.446,pos.z)*(1.-smoothstep(.574,.642,pos.y));
    float side=sign(p.x);
    p.y+=duct.x*(ax-.533)*lip+duct.w*top*window*smoothstep(.56,.796,ax);
    p.z-=duct.y*corner*inFace;
    p.y+=duct.z*(1.-top)*rearWash*band;
    if((team==1&&shape.z>.14)||(team==6&&shape.z>.11)){
     p.y+=.082*rearWash*band; p.x+=side*.052*rearWash*band;
    }
    if(team==3&&shape.x<.8){
     // Narrow and stand the first W14 aperture upright below the free upper bridge.
     p.x+=side*(.018+.22*(ax-.53))*inFace;
     p.y-=.049*inFace; p.z+=.042*inFace;
    }
    if(team==0&&mouth.x<.13)p.y+=.037*inFace;
    n.x-=side*duct.x*lip*n.y;
    p.z+=nose*profileA.w*(1.-smoothstep(.392,.563,p.y))*mouthY;
    p.y+=profileB.w*shoulder*top-profileA.y*waist*top;
    p.x-=sign(p.x)*profileA.x*waist*band;
    n.x-=sign(p.x)*2.*trench*distanceX*channel*shape.z*.73*top*n.y;
   p.x=sign(p.x)*(.245+(abs(p.x)-.245)*shape.x-shape.y*f*(1.-smoothstep(.20,.472,p.y)));
   p.y-=channel*shape.z*top*.73;
    if(team==3&&shape.x<.8){
     p.z-=.082*nose;p.x+=sign(p.x)*.058*(1.-top)*window;
    }
    if(team==1&&shape.z>.14)p.y+=.048*shoulder*top*smoothstep(.59,.87,ax);
    if(team==5)p.y+=.049*smoothstep(.67,.838,ax)*window*top;
    if(team==2)p.y-=.02*window*(1.-top);
    p.x+=sign(p.x)*profileB.w*window*top;
    vec4 beam=station3[team],deck=station4[team];
    if(team==3&&shape.x>.8){
     beam=vec4(.027,.024,-.021,-.01);
     deck=vec4(.002,.013,-.008,-.016);
    }
    if(team==0&&mouth.x<.13){
     beam=vec4(.019,.026,-.025,-.026);
     deck=vec4(.022,.018,-.019,-.023);
    }
    if((team==1||team==6)&&shape.z<.11){
     beam=vec4(.014,.006,-.011,-.022);
     deck=vec4(.003,.013,-.027,-.014);
    }
    float t=clamp((.44-pos.z)/2.12,0.,1.);
    p.x+=side*fairing(beam,t)*band;
    p.y+=fairing(deck,t)*band*top;
    p.x+=side*station5[team].x*smoothstep(.571,.651,pos.y)*smoothstep(.19,.34,pos.z);
    if(team==3&&shape.x<.8)p.x+=side*.104*smoothstep(.576,.65,pos.y)*smoothstep(.204,.34,pos.z);
   n.x/=max(.52,shape.x);
  }else if(!native14&&part==22){
   float s=smoothstep(.39,.8,-p.z)*(1.-smoothstep(1.51,2.09,-p.z));
   // Shape multiplier avoids opening a seam where both sides meet at the centreline.
   p.x+=sign(p.x)*smoothstep(.0,.114,ax)*(profileB.x+duct.z*smoothstep(.3,1.14,-p.z))*s;
   p.x*=mix(1.,spine.x,smoothstep(.71,1.057,p.y)*.67);
   p.y+=(layout2.x-1.)*.14*s+profileB.w*s;
   if(team==9)p.y-=.045*s;
   if(team==3)p.y+=.048*s;
  }else if(!native14&&part==23){
   if(trim.w<1.5)p.x*=.107;
  }else if(!native14&&part==10){
   p.y+=clamp((-p.z-.51)*.54,0.,1.)*(layout2.x-1.)*.46;
   p.y-=spine.w*smoothstep(.65,1.28,-p.z)*(1.-smoothstep(1.54,1.98,-p.z));
  }else if(!native14&&part==26){
   float breadth=spine.x*(1.-spine.y*(p.y-.966)*6.);
   p.x*=breadth;n.x/=breadth;
   if(team==9||team==7)p.y-=.023*smoothstep(.07,.13,ax);
  }else if(native14&&(part==11||part==29)){
   p.z-=(1.-shell.z)*.397*smoothstep(1.55,2.66,p.z);
  }else if(part==11||part==29){
   // Open the cockpit well and let the hand grips clear the monocoque on full lock.
   if(part==11&&p.z<.68&&p.z>-.4){
    float tub=smoothstep(-.4,-.17,p.z)*(1.-smoothstep(.45,.68,p.z))*(1.-smoothstep(.146,.268,ax));
    p.y-=.224*tub*smoothstep(.315,.558,p.y);
   }
   float scaleX=mix(1.,shape.w,smoothstep(.54,2.52,p.z));
   scaleX*=mix(1.,wing.w,smoothstep(1.89,2.64,p.z));
   p.x*=scaleX;n.x/=scaleX;
   if(team==2)p.x*=1.-.18*(1.-smoothstep(.2,.32,p.y))*smoothstep(.55,1.16,p.z)*(1.-smoothstep(1.7,2.31,p.z));
    p.y+=profileB.z*smoothstep(1.15,2.59,p.z);
    float flatNose=station5[team].y*smoothstep(1.92,2.57,pos.z);
    p.y-=(pos.y-.185)*flatNose*9.;
    n.y/=1.-flatNose*9.;
    p.x*=1.+profileB.y*3.*smoothstep(1.54,2.62,pos.z);
   p.z+=(mouth.w-2.77)*smoothstep(1.77,2.77,p.z);
   p.z-=(1.-shell.z)*.397*smoothstep(1.55,2.66,p.z);
   p.x+=.028*(1.-shell.z)*sin(42.*pos.z)*smoothstep(1.9,2.57,pos.z);
  }else if(part==13){
   float span=clamp(ax,0.,1.),ramp=smoothstep(.02,.34,span);
   if(!native14){
   float tip=smoothstep(.53,.984,span);
   float peak=exp(-30.*(span-wing.x)*(span-wing.x));
   float slope=wing.y*peak*(.36+.55*smoothstep(.087,.256,pos.y));
   p.y+=(slope-.027*tip)*ramp;
   p.z-=wing.z*ramp*tip;
   n.x+=sign(p.x)*60.*(span-wing.x)*slope*ramp*n.y;
   if(team==3)p.y+=.048*(1.-smoothstep(.024,.38,span));
   if(team==1)p.y+=.027*smoothstep(.246,.438,span)*(1.-tip);
   p.y+=profileB.y*sin(ax*3.14)*(.45+.55*smoothstep(.06,.24,pos.y));p.z+=profileA.x*.43*sin(ax*3.14);
   }
   float bend=-.006*clamp(inputRig.x*inputRig.x,0.,1.15);
   p.y+=bend*span*span*span;
   n.x-=3.*bend*sign(p.x)*span*span*n.y;
    float hp=abs(p.x)<.15?shell.w:(p.x<0.?integrity.x:integrity.y);
   p.y+=(1.-hp)*(.028*wave-.08)*smoothstep(.18,.82,abs(p.x));
   p.z-=.112*(1.-hp)*smoothstep(.22,.98,abs(p.x));
   if(hp<.14)visibleMesh=0.;
   else p.y+=(config.x*.025-(1.-hp)*.069)*smoothstep(0.,.94,abs(p.x))*(2.86-p.z)*2.;
  }else if(part==14){
   vec2 pivot=vec2(.949,-2.539);
   vec2 pin=vec2(.811,-2.443);
   vec2 travel=rot(-Z.w*(native14?.41:.49))*(pin-pivot)+pivot-pin;
   p.yz+=travel*smoothstep(2.353,2.428,-pos.z);
  }else if(part==3){
   vec2 pivot=vec2(.949,-2.539);mat2 roll=rot(-Z.w*(native14?.41:.49));
   if(axis14){
    vec3 pin=vec3(0.,pivot);p=rodrigues14(p-pin,editAxis14,-.41*Z.w)+pin;n=rodrigues14(n,editAxis14,-.41*Z.w);
   }else{p.yz=roll*(p.yz-pivot)+pivot;n.yz=roll*n.yz;}
  }else if(part==4||part==16||(part>=35&&part<=38)){
   if((part==16||part==38)&&sign(p.x)==sign(config.z)){
    // Hinge sits on the shift pin. Blend the fingertip into its proximal
    // joint so the knuckle still grips the rim when the lever comes back.
    float pull=clamp(abs(config.z),0.,1.);
    if(part==16){
     mat2 hinge=rot(-.156*sign(p.x)*pull);
     vec2 pin=vec2(sign(p.x)*.058,.504);
     if(axis14){
      vec3 c=vec3(pin.x,.657,pin.y);float a=.156*sign(p.x)*pull;
      p=rodrigues14(p-c,editAxis14,a)+c;n=rodrigues14(n,editAxis14,a);
     }else{p.xz=pin+hinge*(p.xz-pin);n.xz=hinge*n.xz;}
    }else{
     float flex=smoothstep(.418,.472,p.z);
     vec2 knuckle=vec2(sign(p.x)*.184,.445);
     mat2 curl=rot(.214*sign(p.x)*pull*flex);
     p.xz=knuckle+curl*(p.xz-knuckle);n.xz=curl*n.xz;
    }
   }
   if(part==36){
    float push=pos.x>0.?Z.w:inputRig.y;
    if(axis14)p+=editAxis14*.0032*push;else p.z+=.0032*push;
   }
   if(part==37){
    float idx=round(pos.x/.056),setting=idx<-.5?config.x:idx>.5?config.y:inputRig.y;
    vec2 c=vec2(idx*.056,.609);
    if(axis14){
     vec3 pin=vec3(c,.409);
     p=rodrigues14(p-pin,editAxis14,setting*1.0472)+pin;n=rodrigues14(n,editAxis14,setting*1.0472);
    }else{p.xy=c+rot(setting*1.0472)*(p.xy-c);n.xy=rot(setting*1.0472)*n.xy;}
   }
   if(mat==21)fade=pos.x;
   if(!native14)p.y+=station5[team].w*smoothstep(.082,.16,ax)*smoothstep(.657,.709,pos.y);
   if(custom14&&secondary14)p+=editDelta.xyz;
   if(axis14&&!secondary14){
    vec3 c=vec3(0.,.657,.49);
    p=c+rodrigues14(p-c,editAxis14,-B.w*4.67);n=rodrigues14(n,editAxis14,-B.w*4.67);
    p=rimMotion(p,0.,spec.y);
   }else{
    p=rimMotion(p,B.w,spec.y);n.xy=rot(-B.w*4.67)*n.xy;
   }
   n.yz=rot(.369)*n.yz;
  }else if(part==39){
   vec2 axis=vec2(.241,1.391);mat2 press=rot(.209*(pos.x<0.?inputRig.z:inputRig.w));
   p.yz=axis+press*(p.yz-axis);n.yz=press*n.yz;
  }else if(part==24||part==25){
   float side=sign(pos.x);
   vec3 A=vec3(.15*side,.584,-.065),E=vec3(.205*side,.389,.16),W=vec3(.149*side,.612,.383);
   vec3 grip=rimMotion(W,B.w,spec.y),delta=grip-A;
   float len=max(length(delta),.01);
   vec3 f=delta/len,pole=vec3(.23*side,-1.,.07);
   vec3 down=normalize(pole-f*dot(f,pole));
   float along=(.302*.302-.292*.292+len*len)/(2.*len);
   vec3 elbow=A+along*f+down*sqrt(max(.0001,.302*.302-along*along));
   vec3 a=part==24?A:E,b=part==24?E:W,c=part==24?A:elbow,e=part==24?elbow:grip;
   vec3 from=normalize(b-a),to=normalize(e-c);
   vec3 offset=p-mix(a,b,tag.y);
   p=mix(c,e,tag.y)+alignBone(offset,from,to);
   n=alignBone(n,from,to);
   // Two-bone skinning at the elbow. Project both sleeve rings onto the
   // same moving cross-section. The material seam follows the same weights.
   float flex=1.-smoothstep(0.,.21,part==24?1.-tag.y:tag.y);
   if(flex>0.){
    vec3 x0=normalize(cross(from,vec3(0,1,0))),y0=cross(from,x0);
    vec3 tangent=normalize(f+normalize(grip-elbow)+normalize(elbow-A));
    vec3 x1=normalize(cross(tangent,vec3(0,1,0))),y1=cross(tangent,x1);
    vec3 ring=x1*dot(offset,x0)+y1*dot(offset,y0);
    p=mix(p,mix(c,e,tag.y)+ring,flex);
    n=normalize(mix(n,normalize(ring),flex));
   }
  }else if(part==5){
   // Visor, shell and tear-offs turn as one about the base of the helmet.
   mat2 glance=rot(-clamp(B.w*.9,-.25,.25));
   p.xz=glance*p.xz;n.xz=glance*n.xz;
  }
  if(mat==20)fade=dims.w;
  if(part==30&&mat==21)fade=pos.x;
  if(!native14&&part==27&&pos.z< -2.05&&pos.y>.635&&pos.y<.81){
   float curve=1.-smoothstep(.05,.54,ax);
   p.y-=spine.z*curve*smoothstep(.635,.689,pos.y)*(1.-smoothstep(.767,.81,pos.y));
  }
  if(pos.z< -2.008&&pos.y>.56&&part!=2){
   p.y+=(.19*pos.x+.035*wave)*(1.-integrity.z)+.14*config.y*(-pos.z-2.22);
   if(!native14){p.z+=trim.z*.058*(p.z+2.54);p.y+=trim.z*.038*(1.-smoothstep(.3,.54,abs(p.x)));}
   p.z+=.13*(1.-spec.w);
   if(part==3&&under.w<.14)visibleMesh=0.;
   if(integrity.z<.14)visibleMesh=0.;
  }
  if((part==11||part==29)&&p.z>1.54)p.z-=.13*(1.-integrity.w)*smoothstep(1.54,2.68,p.z);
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
  if(config.w>.5&&(mat==4||mat==6||mat==18||mat==19||mat==24)){
   mat=14;color=vec3(.66,.69,.72);
  }
  // Unbound location 12 defaults to (0,0,0,1). Deform edits before service
  // animation. Baked replacements carry local positions and their own normals.
  if(custom14&&!secondary14)p+=editDelta.xyz;
  if(editDelta.w==1.)p+=editDelta.xyz;
  else if(editDelta.w==2.){p=editDelta.xyz;n=nor;}
  local=p;
  if(part==1||part==2){
   p.x+=sign(pos.x)*service.x;
   if(service.y>.5)visibleMesh=0.;
  }
  if(part==13||part==19)p.yz+=panels.x*vec2(-.04,.92);
  if(part==29)p.yz+=noseShift*vec2(.21,.44);
  if(part==22||part==26||part==10)p.yz+=panels.y*vec2(1.05,.24);
  if(part==9)p.x+=sign(pos.x)*panels.y*.65;
  if(part==27||part==3||part==14||part==23)p.yz+=panels.z*vec2(.46,-.82);
  if(part==18||part==21||part==34)p.y-=panels.w*.57;
  if(part==4||part==16||part==36||part==37)p.yz+=service.w*vec2(.56,.28);
  if(service.w>.1&&(part==35||part==38||part==24||part==25||part==5))visibleMesh=0.;
  p.y+=service.z;
  world=B.xyz+basis*p;N=basis*n;
  if(part==5&&accent.w>.5&&camMode>1.5)world=eye-3.*forward;

 #elif defined(LEAVES)
  // Clumps use one instance per soilPatch, slope components in Y.xz.
  float bladeRange11=float[6](0.,23.,34.,47.,58.,64.)[QUALITY];
  float crownRange11=float[6](0.,40.,64.,82.,109.,128.)[QUALITY];
  float range11=length(X.xyz-eye);
  float gust11=sin(X.x*.17+X.z*.14+Y.w*2.+time*(1.04+Y.w));
  mat2 spin11=rot(Y.w*6.2831853);
  if(kind>=42&&kind<=45){
   float atten=1.-smoothstep(bladeRange11*.61,bladeRange11+.01,range11);
   vec2 offset=spin11*pos.xz*X.w;
   float rise=pos.y*atten*X.w;
   if(kind==43&&Y.w>.026||kind==45&&Y.w<.928)visibleMesh=0.;
   if(kind==42||kind==43)offset+=(vec2(.12,.046)+clamp(flow11.xy,vec2(-8.),vec2(8.))*.018)*max(0.,rise)*gust11*(.64+rain);
   world=X.xyz+vec3(offset.x,dot(offset,Y.xz)+rise-.004*(1.-atten),offset.y);
   N=kind==44?normalize(vec3((spin11*nor.xz).x,nor.y,(spin11*nor.xz).y)):normalize(vec3(-Y.x,1.,-Y.z));
   color=col*(.9+.24*Y.w);
   if(kind==42)color=mix(color,color*vec3(1.39,.97,.74),Y.y);
   if(kind==44)color*=mix(vec3(1.),vec3(1.13,1.08,.9),Y.y);
   local=pos;
  }else{
   if(kind==23){
    #ifdef SHADOW
     vec3 across=normalize(vec3(-sunDir.z,.001,sunDir.x));
    #else
     vec3 across=normalize(vec3(right.x,.001,right.z));
    #endif
    float arch=(1.-min(1.,pos.x*pos.x*3.8))*sin(pos.y*3.14159)*.146;
    world=X.xyz+(across*pos.x+vec3(across.z,0.,-across.x)*arch)*X.w*Y.x+vec3(0.,pos.y*X.w,0.);
    N=normalize(vec3(across.x*pos.x+.14,.37+pos.y*.43,across.z*pos.x+.28));
    color=vec3(Y.z)*(vec3(1.)+vec3(.14,-.04,-.18)*(Y.w-.5));
   }else{
    float lod=1.-smoothstep(crownRange11*.68,crownRange11+.01,range11);
    vec2 off=spin11*pos.xz*X.w*Y.x*lod;
    world=X.xyz+vec3(off.x,X.w*pos.y,off.y);
    vec2 axis=spin11*nor.xz;
    N=vec3(axis.x,nor.y,axis.y);color=col*Y.z;
    if(kind==46)N=normalize(N+vec3(.0,.47,.0));
   }
   world.xz+=vec2(.009,.004)*X.w*pos.y*(.61+.94*rain)*gust11;
   uv=(vec2(mod(Y.y,4.),floor(Y.y*.25))+mix(vec2(.004),vec2(.996),uv))*vec2(.25,.5);
   local=pos;
  }
 #else
  if(kind>=300){
   mat=kind-300;
   if(wallHit.w>0.){
    float impact=wallHit.z*smoothstep(0.,3.,wallHit.w)*(1.-smoothstep(.1,4.6,distance(p.xz,wallHit.xy)));
    float yaw=(tag.x-float(kind))*7.;
    p.xz+=vec2(cos(yaw),sin(yaw))*impact*.34;
    p.y-=impact*.081;
    color*=1.-impact*.68;
   }
  }else if(kind>=200){
   mat=kind-200;
   // One phase per hull. The mooring lines pin to the static pontoon.
   p.y+=uv.y*(.057*sin(time*1.38+uv.x)+.024*sin(time*2.01+uv.x*.68));
  }else if(kind>=100){
   bool cabin=kind>=150;
   mat=kind-(cabin?150:100);
   float yaw=(tag.x-float(kind))*7.;
   vec2 rail=vec2(cos(yaw),sin(yaw));
   mat2 spin=rot(time*.015);
   vec2 delta=spin*uv-uv;
   p.xz+=rail*delta.x;p.y+=delta.y;
   if(!cabin){
    vec2 normal2=vec2(dot(n.xz,rail),n.y);
    vec2 turn=spin*normal2-normal2;
    n.xz+=rail*turn.x;n.y+=turn.y;
   }
  }else if(mat==32){
   float wave=uv.x*sin(time*4.1-uv.x*7.4+pos.x*.37+pos.z*.28+uv.y*.41);
   p.xz+=(vec2(.152,.144)+clamp(flow11.xy,vec2(-8.),vec2(8.))*.012)*wave;p.y+=.127*wave;
  }else if(mat==37){
   float breeze=sin(time*1.21+pos.x*.7+pos.z*.56)*uv.x*uv.x;
   p.y+=.084*breeze;p.x+=.097*breeze;
  }else if(mat==38){
   float seed12=fract(sin(floor(pos.x*1.43)+floor(pos.z*1.43)*13.91)*771.);
   float cheer=sin(pos.x*.51+pos.z*.44+seed12*6.28+time*(2.55+1.3*seed12));
   p.y+=smoothstep(.19,.93,cheer)*.14*fract(uv.y*16.);
  }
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
uniform sampler2D aggregate12,liveries,sheet,foliage,crowd,reflectionMap,surfaceState;
uniform float courseLength;
uniform sampler2DShadow shadowMap,nearMap;
uniform sampler2DArray samples11,bank13,detail13;
 uniform highp int bankMask13;
 uniform vec2 focus13;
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
// Project the same advected cloud field onto the distant canopy and the ground.
float clouds11(vec2 q){
 float a=.52*noise(q)+.26*noise(q*2.06+17.4)+.14*noise(q*4.92-3.6)+.08*noise(q*10.7);
 return smoothstep(.54-place.y*.22-rain*.14,.87-place.y*.23-rain*.07,a);
}
vec2 air11(vec3 pos,vec3 ray){
 return pos.xz*.0021+ray.xz/(max(0.,ray.y)+.067)*1.71+vec2(.0023,-.0011)*time;
}
vec3 fogLight(){
 vec3 sky=mix(mix(vec3(.592,.738,.926),vec3(1.13,.57,.34),dusk),vec3(.023,.036,.093),night);
 sky+=4.*night*dusk*vec3(.25,.052,.07);
 return mix(sky,mix(vec3(.49,.565,.64),vec3(.031,.045,.075),night),rain);
}
vec3 skyColor(vec3 d){
 float y=sat(d.y),cosSun=max(0.,dot(sunDir,d));
 vec3 zenith=mix(mix(vec3(.037,.162,.424),vec3(.052,.124,.28),dusk),vec3(.001,.002,.014),night);
 vec3 c=mix(fogLight(),mix(zenith,vec3(.145,.183,.229)*(1.-.91*night),rain),pow(y,.376));
 c+=vec3(1.,.64,.34)*(.18+dusk*.32)*pow(cosSun,8.)*(1.-night)*(1.-rain);return c;
}
vec3 grade(vec3 x){
 if(hdr11>.5)return clamp(x,0.,40.);
 x=max(x,vec3(0.));
 // Filmic shoulder in linear light. Preserve saturation at mid-grey.
 vec3 y=x*(1.34*x+.17)/(x*(1.21*x+.647)+.163);
 return clamp(pow(y,vec3(.46)),0.,1.);
}
float shade(vec3 p,vec3 n,float NoL){
 #if QUALITY < 1
  return 1.;
 #else
  if(mirrored>.5||shadowStep<.00001)return 1.;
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
  float outer=mix(d,1.,smoothstep(.423,.499,limit));
  #if QUALITY>=2
  if(nearArea.w>.1){
   float px=1./float(textureSize(nearMap,0).x);
   float span=px*nearArea.w;
   vec3 q=p-nearArea.xyz+n*span*(1.65-1.15*NoL);
   vec3 p1=.5+.5*vec3(dot(q,lightX)/nearArea.w,dot(q,lightY)/nearArea.w,-dot(q,sunDir)/112.);
   float e=max(abs(p1.x-.5),abs(p1.y-.5));
   if(e<.497&&p1.z>0.&&p1.z<1.){
    p1.z-=max(.000009,.005*span*(.39+1.8*(1.-NoL)));
    vec3 q1=vec3(.86,.34,0.)*px,q2=vec3(-.34,.86,0.)*px;
    float inner=.2*(texture(nearMap,p1)+texture(nearMap,p1+q1)+texture(nearMap,p1-q1)+texture(nearMap,p1+q2)+texture(nearMap,p1-q2));
    return mix(inner,outer,smoothstep(.38,.497,e));
   }
  }
  #endif
  return outer;
 #endif
}
vec3 environment(vec3 r,float rough){
 float y=r.y;
 if(studio>.5){
  vec3 c=mix(vec3(.029,.038,.051),vec3(.225,.281,.347),smoothstep(-.18,.92,y));
  c+=vec3(.99,.98,.95)*smoothstep(.78-rough*.2,.82,abs(r.x*.6+r.z*.8))*(1.-smoothstep(.32,.53,y));
  float bar=1.-smoothstep(.019,.034+rough*.294,abs(y-.57+.213*r.x));
  c+=bar*vec3(1.72,1.78,1.85)*(1.-rough);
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
float nebula12(vec3 p){
 float t=fract(p.z),iz=floor(p.z);
 return mix(noise(p.xy+iz*vec2(21.7,34.5)),noise(p.xy+(iz+1.)*vec2(21.7,34.5)),t*t*(3.-2.*t));
}
void main(){
 vec3 d=normalize(forward+right*(v.x-cameraOffset.x)/lens.x+up*(v.y-cameraOffset.y)/lens.y);
 float y=sat(d.y);vec3 sky=skyColor(d);
 vec2 coord=air11(eye,d);
 float a=.53*noise(coord)+.272*noise(coord*2.15)+.129*noise(coord*5.1)+.069*noise(coord*10.7);
 float b=clouds11(coord)*smoothstep(.003,.165,y);
 float edgeLight=0.;
 #if QUALITY>=2
  float aloft=clouds11(coord+.081*sunDir.xz);
  float fine=noise(coord*21.34+3.2)*.64+noise(coord*40.)*.36;
  b=clamp(b+(fine-.49)*b*(1.-b)*.82,0.,1.);
  edgeLight=clamp(2.*(b-aloft)+.38*(1.-aloft),0.,1.);
  vec2 high=coord*.651+vec2(-5.,time*.00051);
  float cirrus=noise(high*vec2(1.5,8.9))*.58+noise(high*2.8)*.42;
  sky+=vec3(.24,.25,.29)*smoothstep(.56,.887,cirrus)*(1.-night)*(1.-rain)*smoothstep(.01,.22,y);
 #endif
 vec3 cloud=mix(vec3(1.24,1.26,1.32),vec3(.794,.365,.208),dusk)*(1.-rain*.71)*(1.-night*.944);
 float grazing=pow(1.-y,4.)*(1.-rain);
 cloud*=.58+.33*a+.57*edgeLight;
 #if QUALITY>=3
 if(y>.006&&b>.004&&night<.96){
  const int layers=QUALITY>3?8:5;
  float trans=1.,scatter12=0.;
  for(int j=0;j<layers;j++){
   float altitude=(float(j)+.5)/float(layers);
   vec3 p=vec3(coord*3.6+d.xz*(altitude-.48)*1.13/(y+.24),altitude*2.31);
   float density=nebula12(p)*.69+nebula12(2.32*p)*.31;
   float thickness=max(0.,density+b*.49-.42-1.41*sq(altitude-.46));
   float shadow=nebula12(p+sunDir.xzy*.35);
   float opacity=1.-exp(-thickness*6.1/(float(layers)*(.57+y*.64)));
   scatter12+=trans*opacity*(.67+.57*altitude+.66*(density-shadow));
   trans*=1.-opacity;
  }
  cloud*=mix(1.,scatter12/max(.001,1.-trans),smoothstep(.014,.31,1.-trans));
  b=mix(b,1.-trans,.52*smoothstep(.012,.24,b));
 }
 #endif
 sky=mix(sky,cloud,b*.94);
 float mu=sat(dot(sunDir,d));
 vec3 scatter=mix(vec3(.96,.86,.67),vec3(1.,.39,.114),dusk);
 sky+=scatter*(.036/(.094+1.-mu)+.048*pow(mu,3.))*(1.-night)*(1.-.83*b)*(1.-rain);
 sky+=vec3(.078,.153,.322)*(1.+mu*mu)*y*(1.-night)*(1.-rain)*(1.-b);
 float streak=noise(vec2(coord.x*2.+time*.002,coord.y*9.5))*.7+noise(coord*4.1)*.3;
 sky+=smoothstep(.535,.851,streak)*grazing*vec3(.69,.236,.127)*dusk;
 sky+=vec3(.48,.149,.08)*grazing*dusk*(1.-rain)*pow(max(0.,dot(d,sunDir)),3.);
 float s=max(0.,dot(sunDir,d));
 sky+=vec3(1.,.78,.5)*(1.-rain)*(1.-night)*(1.-b*.97)*(pow(s,47.)*.28+pow(s,420.)*.92+13.*smoothstep(.99988,.99996,s));
 // Terrain ridge silhouettes, kept fixed in the world as the view rotates.
 vec2 q=normalize(d.xz+vec2(.00001));
 for(int i=0;i<3;i++){
  float j=float(i);
  vec2 p=q*(5.2+j*2.3)+j*38.;
  float ridge=.47*noise(p)+.26*noise(p*2.6)+.133*noise(p*6.6)+.07*noise(p*19.)+.04*noise(p*37.);
  float h=place.x*(1.-j*.21)*ridge-.009*j;
  h+=noise(q*329.)*.011*(1.-desert);
  vec3 land=mix(vec3(.057,.107,.082),vec3(.255,.163,.089),desert)*(1.-.84*night);
  sky=mix(sky,mix(land,fogLight(),.77-.161*j+rain*.17),1.-smoothstep(h-.002,h+.001,d.y));
 }
 if(d.y<-.009){
  vec2 ground=eye.xz+d.xz*max(9.,eye.y+5.)/(-d.y);
  vec3 sand=mix(vec3(.081,.131,.061),vec3(.37,.296,.20),max(desert,.86*dusk))*(1.-.83*night);
  float detail=.67*noise(ground*.012)+.33*noise(ground*.117);
  sky=mix(sky,mix(sand*(.69+detail*.58),fogLight(),.27),smoothstep(.009,.17,-d.y));
 }
 pixel=vec4(grade(sky),1.);
}`;
 const shadowFS=header+`
in vec2 uv;flat in int mat;in float visibleMesh;
uniform sampler2D foliage;
void main(){
 if(visibleMesh<.52||mat==13||mat==12||mat==8||mat==38)discard;
 #ifdef LEAVES
  if((mat==23||mat==46)&&textureLod(foliage,uv,1.6).a<.41)discard;
 #endif
}`;

 const frag=common+`
#ifdef CAR
in float contact14;
in vec4 imported14;
flat in int rigId;
flat in int finish14,team14;
flat in float package14;
uniform highp sampler2DArray ink14;
#define crowd sheet
flat in float carNumber,driverTag;
flat in vec4 treadState;
flat in vec3 teamStripe,teamFlash;
float raceNumber(vec2 q){
 float second=step(.5,q.x),doubleDigit=step(9.5,carNumber);
 float digit=mix(mod(carNumber,10.),floor(carNumber*.1),doubleDigit*(1.-second));
 float x=mix(q.x*2.-.5,q.x*2.-second,doubleDigit);
 vec2 addr=vec2(120.+238.*digit+(clamp(x,.006,.994)-.5)*209.,3683.+(clamp(q.y,0.,1.)-.5)*302.)/4096.;
 float alpha=textureGrad(liveries,addr,dFdx(q)*vec2(.102,.07373),dFdy(q)*vec2(.102,.07373)).r;
 return smoothstep(.19,.79,alpha)*step(0.,min(x,q.y))*step(max(x,q.y),1.);
}
#endif
in vec3 world,N,color,local;
in vec2 uv;
flat in int mat;
in float lamp,wear,ghost,fade,visibleMesh;
float stroke(float x,float width,float aa){return 1.-smoothstep(width-aa,width+aa,abs(x));}
vec3 poster(int id,vec2 p){return texture(sheet,vec2(.004+p.x*.992,(float(id)+.014+.972*p.y)/16.)).rgb;}
void main(){
 if(visibleMesh<.52)discard;
 float depth=dot(world-eye,forward);
 if(mirrored>.5&&dot(world,plane12.xyz)<plane12.w+.025)discard;
 vec3 V=normalize(eye-world),n=normalize(N+vec3(.000001));
 if(dot(n,V)<0.)n=-n;
 float d=length(world-eye);
 if(mat==31){pixel=vec4(min(color*1.62+.05,1.),1.);return;}
 if(mat==8){
  vec2 p=(uv-.5)*vec2(2.26,2.1);
  float floor11=length(vec2(p.x*1.73,(p.y+.13)*1.15));
  float a=.79*(1.-smoothstep(.42,1.25,floor11));
  vec2 wing=vec2(p.x*1.15,(p.y-.87)*8.4);
  a=max(a,.62*(1.-smoothstep(.38,1.34,max(abs(wing.x),abs(wing.y)))));
  a=max(a,.49*exp(-4.8*p.x*p.x-38.*sq(abs(p.y)-.62)));
  for(int j=0;j<2;j++){
   vec2 tirePos=(vec2(abs(p.x),p.y)-vec2(.66,j==0?-.633:.60))*vec2(3.96,4.78);
   a=max(a,.87*(1.-smoothstep(.06,1.27,dot(tirePos,tirePos))));
  }
  pixel=vec4(vec3(.003,.004,.007),a);return;
 }
 if(mat==12){
  float a=smoothstep(.03,.4,uv.x)*smoothstep(.03,.4,1.-uv.x);
  pixel=vec4(color,.31+.47*a);return;
 }
 float fog=sat(1.-exp(-max(depth-19.,0.)*(.00139*place.z+.0032*rain)));

 #ifdef LEAVES
 // Atlas mips contain transparent black. Correct the coverage loss along
 // backlit cutout edges, while retaining the fine branch silhouettes.
 if(mat==23||mat==46){
  vec4 leaf=texture(foliage,uv);
  if(leaf.a<.43-.10*smoothstep(50.,165.,d))discard;
  vec3 pigment=min(vec3(.79),leaf.rgb/max(.57,.62+.38*leaf.a));
  float key=max(.0,dot(n,sunDir)),lift=.33+.74*local.y;
  float occlusion=1.;
  #if QUALITY>=2
   if(d<radius*1.75)occlusion=shade(world,n,key);
  #endif
  float scatter=pow(max(.0,dot(-V,sunDir)),3.)*(1.-night)*(1.-rain);
  vec3 irradiance=mix(vec3(.49,.63,.77),vec3(.91,.86,.74),lift)*(.58+.22*lift);
  irradiance+=mix(vec3(.85,.82,.69),vec3(1.09,.58,.28),dusk)*occlusion*(.28+.64*key)*(.68+.32*sunDir.y);
  irradiance+=vec3(.77,1.03,.29)*scatter*(1.2-.62*leaf.a);
  vec3 c=pigment*pigment*color*irradiance*(.61+.49*lift)*(1.-.36*rain)*(1.-.76*night);
  pixel=vec4(grade(mix(c,fogLight(),fog)),1.);return;
 }
 if(mat>=42&&mat<=45){
  float key=abs(dot(n,sunDir));
  float occlusion=shade(world,n,key);
  vec3 irradiance=vec3(.32,.39,.48)+occlusion*mix(vec3(.93,.89,.73),vec3(1.09,.54,.21),dusk)*key;
  vec3 c=color*color*irradiance*(1.-.42*rain)*(1.-.73*night);
  #if QUALITY>=2
  if(mat==44&&(bankMask13&128)!=0&&d<44.){
   vec4 stone13=texture(bank13,vec3(world.xz*1.1,14.));
   c*=mix(vec3(1.),stone13.rgb*stone13.a*vec3(2.,2.03,2.18),.61);
  }
  #endif
  pixel=vec4(grade(mix(c,fogLight(),fog)),1.);return;
 }
 #endif
 // Tile selection and scale in metres. Textures have independent mip chains.
 vec3 C=color;
 vec3 glow=vec3(0.);
 vec2 st=world.xz*.91;float layer=1.,bump=.44,metal=0.,rough=.739,AO=1.,coat=0.,wet=0.;
 float edgeScale=1.,mask=1.,a=1.;
 if(mat==1){
  layer=0.;st=world.xz*1.12;bump=.298;
  float lane=abs(uv.x-.5);
  float racing=1.-smoothstep(.04,.34,lane);
  float rad=length(vec2(dFdx(uv.x),dFdy(uv.x)));
  float grit=texture(albedoMap,vec3(world.xz*vec2(.076,.132),0.)).g;
  float macro=texture(albedoMap,vec3(world.xz*.019,1.)).b;
  float groove=stroke(lane-.11,.035,.043+rad);
  vec2 smudge=vec2(uv.x*31.,uv.y*.0095);
  float drag=texture(albedoMap,vec3(smudge*.18,0.)).r;
  float seams=stroke(abs(fract(uv.x*3.)-.5)-.492,.005,.006+rad*3.);
  // Stagger the resurfacing of adjacent asphalt strips. The bead along a
  // construction joint fades with the footprint of a pixel on the asphalt.
  vec2 slab=vec2(uv.x*3.,uv.y/47.5);
  slab.y+=hash(vec2(floor(slab.x),5.));
  float resurface=hash(floor(slab));
  float seam=stroke(abs(fract(slab.y)-.5)-.5,.00065,.001+fwidth(slab.y));
  float join=1.-smoothstep(.08,.44,fwidth(slab.y));
  C*=1.+join*((resurface-.5)*.082-seam*.19);
  float thin=1.-smoothstep(5.,40.,depth);
  float crack=stroke(uv.x*3.-1.-.005*noise(world.xz*1.47),.0017,.001+rad*3.);
  C*=1.-thin*crack*.37;
  C*=1.002-.154*racing-.098*groove+.134*(grit-.61)+.294*(drag-.65)+.14*(macro-.74)-.079*seams;
  float oil=noise(vec2(uv.x*53.,uv.y*.072))*.5+noise(vec2(uv.x*27.,uv.y*.014))*.5;
  float wheelMark=stroke(abs(uv.x-.455-.032*sin(uv.y*.038))-.062,.018,.036+rad);
  C*=1.-.29*smoothstep(.43,.733,oil)*wheelMark;
  float trail=1.-smoothstep(.002,.01+rad,abs(lane-.236-.006*sin(uv.y*.13)));
  C*=1.-.125*trail*smoothstep(.47,.79,noise(vec2(uv.y*.11,4.)));
  float relief=.49*noise(world.xz*.311)+.31*noise(world.xz*.91)+.20*noise(vec2(uv.x*28.,uv.y*.087));
  float pool=smoothstep(.439,.726,relief+.098*lane);
  vec4 cell=texture(surfaceState,vec2((clamp(uv.x,0.,1.)*6.+.5)/7.,fract(uv.y/max(1.,courseLength))));
  float water=cell.g*1.89;
  wet=sat(water*(.34+.73*pool+.08*groove)+.17*smoothstep(.81,1.87,water));
  #if QUALITY>=2
   if(wet>.12&&depth<42.){
    vec2 u=world.xz*1.88,cellId=floor(u);
    float age=fract(time*1.66+hash(cellId));
    vec2 radial=fract(u)-.27-.46*vec2(hash(cellId+1.73),hash(cellId+5.47));
    float ring=length(radial)-age*.255;
    float drop=sin(110.*ring)*exp(-1071.*ring*ring)*(1.-age)*rain*wet;
    n=normalize(n+vec3(radial.x,0.,radial.y)*drop*.49);
   }
  #endif
  float marbles=smoothstep(.81,.92,noise(world.xz*49.))*cell.b*(1.-smoothstep(6.,25.,depth));
  C*=1.-.33*wet-.164*cell.r-.52*marbles;
  float nearGrain=(1.-smoothstep(6.,33.,depth))*(1.-rain*.45);
  C*=1.+nearGrain*.147*(texture(albedoMap,vec3(world.xz*3.737,0.)).r-.55);
  bump+=marbles*.29;
  bump*=1.-.64*wet;
  AO*=1.-.10*smoothstep(.415,.5,lane);
 }else if(mat==2){
  layer=4.;st=world.xz*.437;
  float grass=.81+.21*noise(world.xz*.159)+.155*noise(world.xz*.046);
  C*=grass;
 }else if(mat==3){
  glow=C*C*(.41+1.22*night+1.13*dusk);C*=.673;mask=0.;
 }else if(mat==4){
  layer=6.;bump=.184;coat=.79;st=(local.xz+local.y*vec2(.21,.78))*2.2;
  vec3 p=local;
  #ifdef CAR
  if(finish14==0){
  // Paint is evaluated on the displaced skin, never on floating decal quads.
  int team=int(fade+.5);
  float ax=abs(p.x),az=-p.z,aa=clamp(fwidth(p.y)*.65+fwidth(p.z)*.16,.0005,.017);
  vec3 weave=vec3(.061,.067,.097);
  if(rigId==9&&ax>.296&&p.z<.456&&p.y<.614){
   float height=p.y-(.539+.094*p.z-.079*p.z*p.z);
   float aft=smoothstep(.02,.73,az);
   float upper=smoothstep(.54,.684,ax)*(1.-smoothstep(.36,.446,p.z));
   float band=height-.04+.035*sin(p.z*5.2+float(team)*.55);
   float wide=team==0?.076:team==2?.034:team==4?.062:team==5?.008:team==6?.056:team==7?.089:team==8?.075:team==9?.071:.014;
   float ink=stroke(band,wide,aa)*upper;
   float trimLine=stroke(band-wide-.009,.0048,aa)*upper;
   vec3 pigment=team==6?vec3(.92,.93,.94):teamStripe;
   if(team==8||team==9)ink*=1.-aft*.72;
   if(team==7)ink*=1.-smoothstep(-.23,.09,p.z);
   if(team==2)ink*=smoothstep(.19,.74,az);
   C=mix(C,pigment,ink);
   C=mix(C,team==2?teamStripe:teamFlash,trimLine);
   float cut=.269+.061*p.z-.057*p.z*p.z;
   C=mix(C,weave,1.-smoothstep(cut-aa,cut+aa,p.y));
   float seam=p.z+.277-(p.y-.38)*.24;
   C*=1.-.38*stroke(seam,.0011,aa)*(1.-smoothstep(.002,.009,aa));
  }
  if(rigId==22||rigId==10){
   float back=az-.75;
   float stripeH=p.y-.728+.29*back;
   if(team==2){
    float flash=stroke(stripeH,.083+.038*sat(1.-back),aa)*smoothstep(.44,.66,az);
    C=mix(C,teamStripe,flash);
    C=mix(C,teamFlash,stroke(stripeH-.126,.009,aa)*smoothstep(.48,.76,az));
   }else if(team==0||team==4||team==6||team==7||team==8||team==9){
    float shape=stripeH+.124*sin(back*2.95+float(team));
    C=mix(C,teamStripe,smoothstep(.013,.013+aa,shape));
    C=mix(C,teamFlash,stroke(shape,.007,aa));
   }else{
    C=mix(C,teamStripe,stroke(stripeH+.076,.01,aa));
   }
   if(az>.46&&az<1.1&&p.y>.53&&p.y<.98){
    vec2 number=vec2(.5+sign(p.x)*(p.z+.724)*3.61,(.819-p.y-.178*(az-.724))*5.46);
    float ink=raceNumber(number);
    vec3 numberInk=team==6?vec3(.095,.098,.135):team==8?vec3(.039,.095,.233):vec3(.987);
    C=mix(C,numberInk,ink);coat+=.10*ink;
   }
  }
  if((rigId==10||rigId==22)&&az>1.07&&az<1.59&&p.y>.42){
   vec2 badge=vec2(.5+sign(p.x)*(p.z+1.338)*2.25,.5-(p.y-.562-.21*(p.z+1.338))*10.4);
   if(min(badge.x,badge.y)>.0&&max(badge.x,badge.y)<1.){
    vec2 addr=(vec2(2212.,352.*float(team)+6.)+vec2(1840.,235.)*badge)/4096.;
    C=mix(C,vec3(.956),texture(liveries,addr).r);
   }
  }
  if((rigId==11||rigId==29)&&p.z>.84&&p.z<.977&&ax<.047&&p.y>.43){
   vec2 hazard=vec2(2528.-p.x*2550.,3655.+(p.z-.905)*1680.)/4096.;
   C=mix(C,vec3(1.,.79,.03),texture(liveries,hazard).r);
  }
  if((rigId==11||rigId==29||rigId==10)&&p.z>-.442&&p.z<.22&&ax>.192){
   vec2 label12=vec2(sign(p.x)*(p.z+.176)/.186,(.595-p.y)/.059);
   if(abs(label12.x)<.5&&abs(label12.y)<.5){
    vec2 center=vec2(162.+408.*float(team),3918.+110.*driverTag);
    if(driverTag==2.)center=vec2(3626.,3673.);
    if(driverTag>=3.)center=vec2(3853.,3570.+204.*(driverTag-3.));
    vec2 nameUV=(center+label12*vec2(282.,104.))/4096.;
    C=mix(C,vec3(.977),texture(liveries,nameUV).r);
   }
  }
  if(rigId==13){
   float tip=smoothstep(.87,.96,ax);
   float accentBand=stroke(p.y-.161-.091*(p.z-2.24),.011,aa)*tip;
   C=mix(C,teamFlash,accentBand);
  }
  if((rigId==11||rigId==29)&&p.z>.69){
   float seam=ax-.076+.027*smoothstep(.78,2.56,p.z);
   float band=max(.0,1.-smoothstep(.16,.252,ax));
   if(team==2)C=mix(C,teamFlash,smoothstep(2.22-aa,2.22+aa,p.z));
   if(team==3)C=mix(C,teamStripe,1.-smoothstep(-.007-aa,-.007+aa,seam));
   C=mix(C,team==2?teamStripe:teamFlash,stroke(seam,.004,aa)*band*(1.-smoothstep(2.08,2.22,p.z)));
  }
  if(team==2||team==4){bump=.082;coat=.34;}
  if(team==3||team==5){bump=.12;coat=.89;}
  #endif
  // Fine sweep and a small racing medallion, following the actual surface.
  #ifdef CAR
  if(rigId==9&&uv.x>=4.){
   float delta=team==3?.074:0.;
   vec2 glyph=vec2(.5+sign(p.x)*(.915-2.5*(uv.x-4.)+delta)/.938,(.591-uv.y)/.17);
   vec2 coord=(vec2(36.,float(team)*352.+9.)+glyph*vec2(2088.,328.))/4096.;
   float k=smoothstep(.23,.71,texture(liveries,coord).r);
   if(min(glyph.x,glyph.y)>=0.&&max(glyph.x,glyph.y)<=1.){
    C=mix(C,team==8?vec3(.063,.106,.26):vec3(.985),k);coat+=.08*k;
   }
  }else if(rigId==9&&uv.x>=0.&&uv.x<=1.)
  #endif
  if(p.z<.29&&p.z> -1.69&&abs(p.x)>.32&&p.y>.235&&p.y<.625){
   float arc=p.y-.238-(p.z+.8)*.124;
   C=mix(C,vec3(.93,.94,.95),stroke(arc+.049,.005,.005+fwidth(arc))*.68);
   // Follow the sidepod falloff. Preserve the wordmark's aspect along the tapered edge.
   float cy=p.y-.420-.055*(p.z+.34);
   if(abs(p.z+.34)<.544&&abs(cy)<.092&&abs(p.x)>.389){
    vec2 uv2=vec2(1080.+sign(p.x)*(p.z+.34)*1920.,floor(fade+.5)*352.+173.-cy*1770.)/4096.;
    vec3 letters=abs(fade-8.)<.1?vec3(.087,.112,.277):vec3(.97);
    float printMask=smoothstep(.21,.74,texture(liveries,uv2).r);
    C=mix(C,letters,printMask);coat+=.12*printMask;
   }
  }
  if(p.z>1.12&&p.z<1.56&&abs(p.x)<.108&&p.y>.423){
   vec2 st2=vec2(.5-p.x*4.53,(p.z-1.12)/.44);
   #ifdef CAR
   C=mix(C,vec3(.99),raceNumber(st2));
   #endif
  }
  #ifdef CAR
  }
  #endif
 }else if(mat==5||mat==22){
  layer=3.;st=uv*vec2(1.85,8.);bump=.74;
  float crown=1.-smoothstep(.348,.523,abs(uv.x-.5));
  float tireLine=texture(albedoMap,vec3(uv*vec2(3.45,.075),3.)).b;
  C*=.83+.24*crown+(tireLine-.52)*.85+.065*(1.-wear);
  float wearLine=stroke(abs(uv.x-.5)-.346,.005,.004+fwidth(uv.x));
  C*=1.-.22*wearLine;
  #if defined(CAR) && QUALITY>=1
   vec2 belt=uv*vec2(39.,232.);
   float resolve=1.-smoothstep(.34,1.82,length(fwidth(belt)));
   float edge=abs(uv.x-.5);
   float flatZone=1.-smoothstep(.016,.044,abs(fract(uv.y+.5)-.5));
   float grain=noise(belt*vec2(2.62,.38));
   vec2 dotUV=fract(belt)-.5;
   float pit=(1.-smoothstep(.1,.39,length(dotUV)))*step(.56,hash(floor(belt)));
   float debris=smoothstep(.57,.82,noise(belt*vec2(.51,.84)));
   float depth=crown*resolve;
   C*=1.+depth*(treadState.x*(grain-.44)*1.44-treadState.y*pit*.81+treadState.z*flatZone*.68);
   C=mix(C,vec3(.267,.241,.211),depth*debris*treadState.w*(.37+smoothstep(.23,.39,edge)*.63));
   n=normalize(n+depth*vec3(.204*(grain-.5)*treadState.x,.23*dotUV*pit*treadState.y));
  #endif
  if(mat==22){
   float wetSpec=step(3.75,fade);
   float g=abs(fract(uv.y*32.+abs(uv.x-.5)*mix(.89127,1.54319,wetSpec))-.5);
   float tread=stroke(g,.095,.04+fwidth(g)*.51)+stroke(abs(uv.x-.5)-.217,.011,.006+fwidth(uv.x));
   tread+=wetSpec*stroke(abs(uv.x-.5)-.082,.017,.009+fwidth(uv.x));
   C*=1.-.65*sat(tread)*crown;
   n=normalize(n+vec3(.112,0.,-.074)*crown*(tread-.15));
  }
  wet=rain*.54;
 }else if(mat==6){
  #ifdef CAR
   C=mix(vec3(.049,.055,.083),vec3(.98),texture(liveries,vec2(3136.+(uv.x-.5)*1900.,floor(fade+.5)*352.+fract(uv.y*16.)*332.)/4096.).r);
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
  vec4 viewer=texture(crowd,p);
  C=mix(vec3(.21,.25,.27),viewer.rgb,viewer.a)*(.7+.24*uv.y);
  mask=0.;AO=.85;
 }else if(mat==32){
  mask=0.;rough=.83;C*=.81+.18*abs(n.y);
 }else if(mat==33){
  float slats=1.-smoothstep(.13,.25+min(.4,fwidth(uv.y)*21.),abs(fract(uv.y*27.)-.5));
  float drain=step(.1,uv.x)*step(uv.x,.9)*slats;
  C*=1.-.83*drain;AO*=1.-.58*drain;
  mask=0.;metal=.71;rough=.34;
 }else if(mat==34){
  // Pit concrete. Separate the slab joints from the darker fast-lane rubber.
  float gap=stroke(abs(fract(uv.y/4.5)-.5)-.5,.004,.004+fwidth(uv.y)*.23);
  float lines=abs(uv.x-.104);
  float tracks=stroke(lines-.088,.016,.02+fwidth(uv.x));
  C*=1.-.32*gap-.17*tracks-.13*noise(world.xz*1.2);
  wet=rain*.41;st=world.xz*.34;rough=.63;
 }else if(mat==35){
  // Tunnel wall. Tie break lines, seepage, tyre rub and shallow anchor holes
  // to metres along the passage, keeping the pattern continuous across bends.
  vec2 m=uv/vec2(2.8,1.93),joint=abs(fract(m)-.5);
  float edge=max(stroke(joint.x-.5,.005,.004+fwidth(m.x)),stroke(joint.y-.5,.005,.004+fwidth(m.y)));
  float bolt=length(abs(fract(m*vec2(2.,1.))-.5)-vec2(.28,.36));
  float damp=noise(uv*vec2(4.1,.39))*(1.-smoothstep(.12,1.4,uv.y));
  float rub=stroke(uv.y-.61-.12*sin(.77*uv.x),.05,.12)*smoothstep(.44,.75,noise(uv*vec2(.31,7.7)));
  C*=1.01-.41*edge-.51*damp-.59*rub-.49*(1.-smoothstep(.011,.021,bolt));
  st=uv*.48;wet=.17;rough=.54;
  glow=vec3(.037,.073,.086)*exp(-2.*abs(uv.y-1.09))+vec3(.077,.071,.061)*smoothstep(2.4,3.85,uv.y);
 }else if(mat==36){
  float chips=noise(world.xz*47.)*.49+noise(world.xz*7.4)*.51;
  float edge=abs(uv.y-.5);
  float joint=stroke(edge-.5,.007,.007+fwidth(uv.y));
  C=mix(C,vec3(.54,.52,.47),smoothstep(.71,.895,chips));
  C*=1.-.33*joint-.19*noise(world.xz*vec2(.89,.75));
  st=world.xz*.69;rough=.44;wet=.57*rain;
 }else if(mat==37){
  float side=abs(uv.y*2.-1.);
  float leaf=(uv.x-.069*side)*26.;
  float detail=1.-smoothstep(.18,.66,fwidth(leaf));
  float groove=abs(fract(leaf)-.5);
  if(side>.12&&groove<(.033+.145*side)*detail)discard;
  C*=.84+.25*(1.-side)+.14*detail*sin(6.283*leaf);
  C*=.81+.23*abs(dot(n,sunDir));
  glow=.06*C*(1.-night);
  mask=0.;rough=.79;
 }else if(mat==38){
  vec2 p=vec2(uv.x,1.-uv.y);
  vec4 viewer=texture(crowd,p);
  if(viewer.a<.33)discard;
  C=viewer.rgb*(.77+.18*fract(uv.y*16.));mask=0.;AO=.85;
 }else if(mat==41){
  float gap=smoothstep(.39,.49,abs(fract(uv.x)-.5));
  C*=1.-.63*gap;mask=0.;rough=.64;
 }else if(mat==39){
  float groove=stroke(abs(fract(uv.x*2.)-.5)-.5,.009,.011+fwidth(uv.x));
  float strap=stroke(abs(fract(uv.x*2.)-.5)-.30,.016,.01+fwidth(uv.x));
  C*=1.-.58*groove-.21*strap-.22*noise(uv*vec2(3.,42.));
  mask=0.;rough=.57;
 }else if(mat==40){
  st=vec2(world.x+world.z,world.y)*vec2(2.1,.46);
  C*=.72+.53*noise(st*7.4);rough=.91;
 }else if(mat==10){
  vec2 cell=floor(uv);vec2 p=fract(uv);
  cell+=floor(world.xz*.016)*17.;
  float rand=hash(cell+vec2(.23,.29));
  float glass=smoothstep(.017,.044,p.x)*smoothstep(.027,.085,1.-p.x)*smoothstep(.09,.138,p.y)*smoothstep(.017,.024,1.-p.y);
  vec3 lampColor=mix(vec3(.56,.754,1.),vec3(1.,.72,.389),hash(cell+5.4));
  C=mix(C*(1.-night*.56),C*vec3(.27,.389,.532)*(1.-night*.56),glass);
  float blind=mix(1.,.12,step(.42,hash(cell+82.72))*step(.33+.48*rand,p.y));
  // Recess a back wall by parallax in the facade tangent frame.
  vec3 along=normalize(vec3(n.z+.0001,0.,-n.x));
  vec2 inner=p-vec2(dot(along,V),V.y)*.26/max(.24,abs(dot(n,V)));
  float back=step(.02,inner.x)*step(inner.x,.98)*step(.04,inner.y)*step(inner.y,.99);
  float furniture=step(inner.y,.19+.18*step(.36,rand))*step(.21,inner.x)*step(inner.x,.73);
  float curtain=1.-smoothstep(.012,.14+.11*rand,min(p.x,1.-p.x));
  float desk=stroke(inner.x-.76,.021,.017)*step(inner.y,.52);
  blind*=1.-.58*curtain-.32*desk;
  blind*=(.54+.46*back)*(1.-.67*furniture);
  float frame=1.-.72*stroke(p.x-.5,.012,.011);
  glow=blind*frame*glass*lampColor*step(.64,rand)*(.079+night*.703+dusk*.231)*(.142+.798*hash(cell+84.11));
  C*=.71+.29*frame;
  rough=mix(.6,.18,glass);metal=.37*glass;coat=glass*.567;mask=0.;
 }else if(mat==27){
  // Glass kite panels on the two hotel wings and their connecting canopy.
  vec2 xy=vec2(uv.x+uv.y,uv.x-uv.y);
  float joint=min(abs(fract(xy.x+.5)-.5),abs(fract(xy.y+.5)-.5));
  float aa=clamp(.55*length(fwidth(xy)),.003,.23);
  float frame=1.-smoothstep(.037-aa,.037+aa,joint);
  if(joint>.053&&joint<.115&&aa<.042)discard;
  // Alternate open kites so the recessed guest floors stay visible.
  if(joint>.116&&aa<.06&&hash(floor(xy))>.49)discard;
  float phase=.5+.5*sin(.059*world.x-.082*world.z+.07*world.y+time*.33);
  vec3 displayCol=mix(vec3(.072,.229,.66),vec3(.39,.109,.58),phase);
  float led=.5+.44*hash(floor(xy));
  C=mix(color*vec3(.59,.72,.81),vec3(.92,.94,.96),frame);
  glow=(displayCol*led+vec3(.41,.47,.57)*frame)*(.24+night*1.34);
  mask=0.;rough=.24;metal=.32;coat=.47;
 }else if(mat==28){
  vec2 w=world.xz;
  vec2 ripple=vec2(noise(w*vec2(.64,1.82)+vec2(time*.4,0.)),noise(w*vec2(1.23,4.8)-vec2(.19,.44)*time))-.5;
  vec3 normal=normalize(vec3(ripple.x*.142,1.,ripple.y*.23));
  vec3 direction=reflect(-V,normal);
  vec3 farColor=skyColor(direction);
  float fresnel=.04+.9*pow(1.-sat(dot(normal,V)),4.);
  if(wetPlane>1.5){
   vec2 coord=clamp(gl_FragCoord.xy/resolution+ripple*vec2(.021,.055),.001,.999);
   vec3 reflection=textureLod(reflectionMap,coord,1.15).rgb;
   farColor=mix(farColor,reflection*reflection*1.32,.94);
  }
  vec3 sea=mix(color*color*(.71-.48*night),farColor,.28+.67*fresnel);
  sea+=vec3(1.,.65,.25)*pow(sat(dot(direction,sunDir)),175.)*dusk;
  pixel=vec4(grade(mix(sea,fogLight(),fog)),1.);return;
 }else if(mat==29){
  float band=sin(world.y*.137-time*.6+sin(world.x*.039+.2*time)*2.3);
  glow=mix(vec3(.07,.074,.68),vec3(.98,.248,.075),smoothstep(-.86,.77,band));
  glow*=.89+.09*cos(world.y*4.);mask=0.;C*=.25;
 }else if(mat==30){
  layer=0.;st=world.xz*.31;
  float stone=noise(world.xz*23.)-.45;
  C*=1.+stone*.59*(1.-smoothstep(6.,41.,depth));bump=.81;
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
  st=mat==14?vec2(p.z+.59*p.x,p.y-.79*p.x+.15*p.z)*2.92:(dir.y>.6?p.xz:dir.x>.61?p.zy:p.xy)*1.91;
  if(mat==14){mask=0.;rough=.402;metal=.16;}
  layer=mat==14?2.:5.;bump=mat==14?.31:.344;
  if(mat==16){mask=0.;rough=.097;metal=.49;coat=1.;}
 }else if(mat==17||mat==47||mat==48||mat==49){
  st=(abs(n.y)>.6?world.xz:vec2(world.x+world.z,world.y))*.65;
  wet=rain*.47;
 }else if(mat==18||mat==19){
  if(mat==19){float ink=poster(10,vec2(uv.x,uv.y)).r;if(ink<.349)discard;}
  mask=0.;rough=.61;
 }else if(mat==25){
  glow=vec3(3.79,.562,.042)*lamp;C*=.65;rough=.44;metal=.8;
 }else if(mat==24){
  layer=3.;st=local.xy*14.;bump=.63;C*=1.134;
  #ifdef CAR
   if(rigId==63){
    float v=fract(uv.y),u=uv.x,aa=min(.03,max(.001,fwidth(v)));
    float tape=stroke(abs(fract(2.*u+.5)-.5),.011,.003+aa);
    float stitch=step(.48,fract(68.*v));
    C*=1.-.32*tape;C+=vec3(.14)*tape*stitch;
    if(uv.y<2.){
     float edge13=stroke(v-.816,.007,aa)+stroke(v-.877,.008,aa);
     C=mix(C,teamFlash,.72*edge13);
     C*=1.+.11*cos(v*119.+cos(u*6.283)*3.)*smoothstep(.52,.78,v);
    }else if(uv.y>=4.&&uv.y<5.){
     float stripe13=stroke(v-.298-.061*sin(6.28*u),.022,aa);
     stripe13+=stroke(v-.366-.061*sin(6.28*u),.011,aa);
     C=mix(C,vec3(.86,.9,.94),.92*stripe13);
     C*=.94+.06*cos(125.*u)*cos(100.*v);
    }
   }
  #endif
 }else if(mat==20||mat==21){
  if(mat==20){
   int wheelId=clamp(int(fade+.5),0,9);
   bool flip=wheelId==3||wheelId==5||wheelId==8;
   bool tall=wheelId==2||wheelId==7||wheelId==4;
   vec3 tint=vec3[10](vec3(.95,.5,.07),vec3(1.,.8,.09),vec3(.14,.64,.98),
     vec3(.09,.94,.85),vec3(.1,.68,1.),vec3(.6,.96,.33),vec3(.99,.41,.32),
     vec3(.7,.87,1.),vec3(.97,.44,.76),vec3(.12,.64,.98))[wheelId];
   vec2 coord=uv;
   vec2 digit=vec2((dash.x+clamp((coord.x-.5)*3.36+.5,.01,.99))/16.,.875+coord.y*.0624);
   C=texture(sheet,digit).rgb;
   if(abs(coord.x-.5)>.164){
    bool leftSide=coord.x<.5,speed=leftSide!=flip;
    float x=clamp((coord.x-(leftSide?.024:.687))*10.23,0.,2.99);
    float count=speed?dash.z:dash.w;
    float num=mod(floor(count/pow(10.,2.-floor(x))),10.);
    vec3 symbol=textureLod(sheet,vec2((num+.041+fract(x)*.918)/16.,.8125+clamp((coord.y-.295)*2.65,.017,.98)*.0624),.0).rgb;
    C=vec3(.043,.074,.087);
    if(coord.y>.295&&coord.y<.668)C+=symbol*(speed?vec3(.921,.972,1.):vec3(.4,1.,.838));
    if(coord.y>.757&&coord.y<.816&&x<(speed?count/115.:count*.03))C=speed?vec3(.985,.205,.217):vec3(.214,.964,.818);
    float t=fract(x*4.);
    float bar=tall?.155:.19;
    if(coord.y>bar&&coord.y<bar+.052&&t>.09&&t<.91){
     float fill=speed?dash.y:dash.w*.01;
     C+=tint*(.17+.8*step(x,fill*3.));
    }
    if(!tall&&abs(abs(coord.x-.5)-.18)<.005)C=tint*.71;
    if(tall&&coord.y>.92&&coord.x>.018&&coord.x<.982)C=tint*.77;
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
  #ifdef CAR
   vec2 tx=dFdx(st),ty=dFdy(st);float area=tx.x*ty.y-tx.y*ty.x;
   vec3 T=(dFdx(world)*ty.y-dFdy(world)*tx.y)*sign(area);
   T-=dot(n,T)*n;
   if(dot(T,T)>1e-17)tangent=normalize(T);
  #endif
  vec2 normal=(mr.xy*2.-1.)*bump;
  n=normalize(n+tangent*normal.x+cross(n,tangent)*normal.y);
 }
 #if QUALITY>0
 #ifndef CAR
 if(mat==1&&grain12>0.&&d<32.){
  vec2 tile=world.xz*.28;
  float h=texture(aggregate12,tile).r,f=grain12*(1.-smoothstep(5.,32.,d));
  vec2 grad=h-vec2(textureOffset(aggregate12,tile,ivec2(1,0)).r,textureOffset(aggregate12,tile,ivec2(0,1)).r);
  C*=1.+.39*(h-.402)*f;rough=clamp(rough+.23*(h-.402)*f,.12,1.);
  n=normalize(n+vec3(grad.x,0.,grad.y)*f*.23);
 }
 #endif
 
 #if QUALITY>=2
 // 13.0: height-derived tangent normals, AO, roughness and metal. Vertex
 // colours still carry the circuit's paint scheme and per-team pigment.
 if(bankMask13!=0&&depth<82.){
  highp int src=-1;
  vec2 tile=st;
  vec3 mean13=vec3(165.,162.,155.);
  float amt=.46;
  #ifdef CAR
   if(mat==4){src=11;mean13=vec3(186.,191.,197.);amt=.29;}
   if(mat==5||mat==22){src=14;mean13=vec3(49.,48.,48.);amt=.53;}
   if(mat==24){src=16;mean13=vec3(158.,161.,170.);tile=local.xy*6.5;amt=.64;}
   if(mat==16){src=13;mean13=vec3(172.,199.,207.);amt=.28;}
  #else
   if(mat==1){src=0;mean13=vec3(79.,80.,83.);tile=world.xz*.269;amt=.58;}
   if(mat==2){
    src=4;mean13=vec3(84.,103.,49.);tile=world.xz*.52;amt=.56;
    if(noise(world.xz*.34)>.774){src=3;mean13=vec3(138.,107.,78.);}
   }
   if(mat==30){
    tile=world.xz*.455;amt=.65;
    if(color.r>.724){src=6;mean13=vec3(201.,174.,133.);}
    else {src=5;mean13=vec3(149.,141.,125.);}
   }
   if(mat==17||mat==35)src=1;
   if(mat==36){src=2;mean13=vec3(205.,201.,192.);amt=.72;}
   if(mat==47||mat==11){src=19;mean13=vec3(222.,220.,202.);tile=world.xz*.97;}
   if(mat==39){src=20;mean13=vec3(190.,187.,179.);tile=uv*vec2(.5,1.);}
   if(mat==40){src=8;mean13=vec3(85.,63.,45.);tile=st*.44;}
   if(mat==37){src=9;mean13=vec3(63.,101.,44.);tile=uv;}
   if(mat==34){src=18;mean13=vec3(143.,143.,141.);tile=world.xz*.4;amt=.73;}
   if(mat==10||mat==27){src=13;mean13=vec3(172.,199.,207.);tile=uv;amt=.25;}
   if(mat==41){src=15;mean13=vec3(77.,82.,88.);tile=uv;}
   if(mat==26||mat==24){src=16;mean13=vec3(158.,161.,170.);tile=uv;amt=.43;}
   if(mat==48){src=17;mean13=vec3(178.,182.,179.);tile*=.44;}
   if(mat==49){src=12;mean13=vec3(154.,90.,69.);tile*=.75;amt=.68;}
  #endif
  if(mat==15||mat==33){src=10;mean13=vec3(169.,172.,174.);amt=.35;}
  if(src>=0&&(bankMask13&(1<<src))!=0){
   float channel=float(src)*2.;
   vec2 du=dFdx(tile),dv=dFdy(tile);
   vec4 color13=textureGrad(bank13,vec3(tile,channel),du,dv);
   vec4 packed13=textureGrad(bank13,vec3(tile,channel+1.),du,dv);
   if(focus13.x==float(src)){
    float footprint=max(length(du),length(dv));
    float weight=focus13.y*(1.-smoothstep(.0024,.015,footprint));
    if(weight>.001){
     color13=mix(color13,textureGrad(detail13,vec3(tile,0.),du,dv),weight);
     packed13=mix(packed13,textureGrad(detail13,vec3(tile,1.),du,dv),weight);
    }
   }
   amt*=1.-smoothstep(29.,80.,depth);
   C*=mix(vec3(1.),clamp(color13.rgb*255./mean13,.48,1.83),amt);
   AO*=mix(1.,color13.a,amt*.87);
   rough=mix(rough,packed13.b,amt*.49);
   metal=mix(metal,packed13.a,amt*.31);
   vec3 tangentX=dFdx(world)*dv.y-dFdy(world)*du.y;
   vec3 tangentY=dFdy(world)*du.x-dFdx(world)*dv.x;
   float handed=sign(du.x*dv.y-dv.x*du.y);
   float inv=inversesqrt(max(1.e-24,max(dot(tangentX,tangentX),dot(tangentY,tangentY))));
   vec2 bend=(packed13.rg*2.-1.)*handed*amt*(1.-.84*wet);
   n=normalize(n+(tangentX*bend.x-tangentY*bend.y)*inv);
  }
 }
 #endif
 if(scanReady>.5&&depth<135.){
  // Each pair is a diffuse map followed by a packed normal XY and roughness.
  float bank=-1.,amount=.64;vec3 average=vec3(1.);vec2 m=st;
  #ifndef CAR
  if(mat==1){bank=0.;m=world.xz*.335;average=vec3(65.,66.,71.);amount=.86;}
  if(mat==2){bank=2.;m=world.xz*.43;average=vec3(96.,109.,48.);amount=.9;}
  if(mat==30){bank=4.;m=world.xz*.38;average=vec3(130.,128.,122.);amount=.9;}
  if(mat==17||mat==34||mat==35||mat==36){
   bank=6.;m=abs(n.y)>.58?world.xz*.169:vec2(world.x+world.z,world.y)*.169;
   average=vec3(161.);amount=mat==36?.5:.78;
  }
  if(mat==40){bank=12.;m=st*.37;average=vec3(116.,116.,108.);amount=.61;}
  #endif
  if(mat==15){bank=10.;m=st*.71;average=vec3(150.,153.,157.);amount=.23;}
  if(bank>=0.){
   amount*=1.-smoothstep(58.,132.,depth);
   vec3 tint=texture(samples11,vec3(m,bank)).rgb;
   vec3 nr=texture(samples11,vec3(m,bank+1.)).rgb;
   #if QUALITY>=2
    if(bank<6.){
     float blend=.68*smoothstep(.25,.77,noise(world.xz*.21));
     vec2 m2=vec2(-m.y,m.x)*.667+.173;
     vec3 altN=texture(samples11,vec3(m2,bank+1.)).rgb;
     nr=mix(nr,vec3(altN.y,1.-altN.x,altN.z),blend);
     tint=mix(tint,texture(samples11,vec3(m2,bank)).rgb,blend);
    }
   #endif
   vec3 mult=clamp(tint*255./average,.27,1.79);
   if(mat==2){
    float soilPatch=smoothstep(.51,.78,.65*noise(world.xz*.32)+.35*noise(world.xz*1.62));
    vec3 soil=texture(samples11,vec3(m*.57,8.)).rgb*255./vec3(131.,125.,75.);
    mult=mix(mult,soil*vec3(1.19,.91,.83),soilPatch*.84);
    nr=mix(nr,texture(samples11,vec3(m*.57,9.)).rgb,soilPatch);
   }
   C*=mix(vec3(1.),mult,amount);
   rough=clamp(rough+amount*(nr.z-(mat==2?.26:mat==1?.81:mat==15?.19:.52))*.66,.12,.98);
   vec3 xt=normalize(cross(n,abs(n.z)<.92?vec3(0.,0.,1.):vec3(1.,0.,0.)));
   n=normalize(n+(xt*(nr.x-.5)+cross(n,xt)*(nr.y-.5))*amount*(1.-.78*wet)*1.14);
  }
 }
 #endif
 #ifdef CAR
  AO*=.59+.41*smoothstep(.044,.59,local.y);
  AO*=1.-.45*exp(-18.*sq(local.y-.15)-2.64*sq(local.z+.27))*smoothstep(.16,.53,abs(local.x));
  if(mat==4){
   int team=int(fade+.5);
   rough=max(.224,rough*.94+.014);
   if(team==2||team==4)rough=clamp(rough+.134,.345,.54);
   if(team==3||team==5)metal=min(.51,metal+.178);
   float soil=(1.-wear)*(1.-smoothstep(.12,.59,local.y));
   float speck=noise(local.xz*139.+local.y*81.);
   C=mix(C,vec3(.098,.095,.106),soil*.34*smoothstep(.44,.86,speck));
   rough+=.13*soil;
   // Separate pigment, metallic flake and clear coat. Suppress undersampled grains.
   vec2 flake=vec2(local.z+local.y*.58,local.x+local.y*.731)*665.;
   float fp=max(fwidth(flake.x),fwidth(flake.y));
   float metalChip=smoothstep(.79,.986,hash(floor(flake)))*(1.-smoothstep(.33,1.33,fp));
   float satin=team==2||team==4?1.:0.;
   coat=mix(.81,.35,satin);if(team==3||team==5)coat=.94;
   metal=min(.65,metal+.12*metalChip);
   rough=clamp(rough-.073*metalChip,.165,.82);
   C*=1.+.112*metalChip;
   AO*=1.-.21*exp(-sq((abs(local.x)-.343)*9.)-sq((local.y-.43)*9.)-sq((local.z-.35)*6.));
   wet=rain*(.29+.32*smoothstep(.61,.806,speck));
  }
  if(mat==14){
   rough=max(.301,rough);metal*=.79;
   #if QUALITY>=2
    // Twill fades before its period falls below the pixel footprint.
    vec2 grain=vec2(st.x+st.y,st.y-st.x)*65.;
    vec2 fp=fwidth(grain);
    float activeWeave=1.-smoothstep(.18,.59,max(fp.x,fp.y));
    vec2 line=cos(grain*6.2831853);
    float twill=mix(line.x,line.y,smoothstep(-.34,.34,sin(1.5707963*(floor(grain.x)+floor(grain.y))+.7)));
    C*=1.+.21*activeWeave*twill;
    rough+=activeWeave*twill*.066;
   #endif
  }
  if(mat==15){
   float brush=local.y*570.+local.z*77.;
   float polish=sin(brush*6.2831853)*(1.-smoothstep(.14,.48,fwidth(brush)));
   rough=clamp(rough+.054*polish,.158,.68);metal=max(.76,metal);
   if(rigId==32)C*=vec3(1.,.942,.89);
  }
  #if QUALITY>=2
  if((mat==14||mat==4||mat==16)&&rain>.018){
   vec2 bc=vec2(local.z,local.x+local.y*.756)*142.;
   bc.x+=time*min(flow11.z,93.)*.037;bc.y+=time*.31;
   float area=1.-smoothstep(.24,.88,length(fwidth(bc)));
   vec2 cell=floor(bc),offset=fract(bc)-.19-.62*vec2(hash(cell),hash(cell+3.1));
   float bead=area*rain*(1.-smoothstep(.062,.167,length(offset)))*step(.48,hash(cell+7.53));
   n=normalize(n+bead*vec3(offset.y,offset.x,-offset.y)*2.54);wet+=bead*.53;
  }
  #endif
  // AS14: apply the actual print chart after micro-normal sampling.
  if(finish14>0){
   AO*=1.-.55*clamp(contact14,0.,1.);
   int z14=finish14;
   vec3 pigment14=color;
   vec2 grainUV=vec2(local.z+local.x*.73,local.y-local.x*.57+local.z*.17);
   float ground14=1.-smoothstep(.08,.50,local.y);
   float cycles14=clamp((1.-wear)*1.29,0.,1.);
   float age14=fract(package14)*4.,style14=mod(floor(package14),4.);
   float soil14=age14*(.082+.918*ground14);
   if(z14==1||z14>=28){
    bool printed14=z14==31||z14==32||z14==28;
    float ra14=float[10](.31,.35,.44,.29,.33,.205,.31,.35,.238,.263)[team14];
    float me14=float[10](.19,.08,.08,.37,.26,.61,.15,.12,.54,.49)[team14];
    float co14=float[10](.27,.19,.09,.47,.29,.89,.34,.22,.79,.72)[team14];
    vec3 substrate=pigment14;
    if(style14>.5&&(z14==31||z14==1)){
     float sweep14=smoothstep(.11,.132,abs(local.x)-.09*sin(2.3*local.z+float(team14)));
     substrate=mix(pigment14,style14<1.5?teamStripe:teamFlash,sweep14*(.27+.44*step(1.5,style14)));
    }
    if(printed14){
     vec4 print14=texture(ink14,vec3(uv,float(team14)));
     if(z14==28&&print14.a<.41)discard;
     // Driver numbers printed into the nose and engine cover follow the current entry.
     vec2 xy=uv*vec2(2048.,1024.);
     vec2 q14=(xy-vec2(1172.,94.))/vec2(102.,163.);
     vec2 aft14=(xy-vec2(733.,371.))/vec2(283.,157.);
     if((rigId==10||rigId==22)&&z14>=31)q14=aft14;
     if((rigId==10||rigId==22||rigId==11||rigId==29)&&min(q14.x,q14.y)>=0.&&max(q14.x,q14.y)<=1.){
      print14=vec4(team14==3?teamStripe:vec3(.981),raceNumber(q14));
     }
     C=mix(substrate,print14.rgb,print14.a);
     ra14=mix(ra14,.278,print14.a*.41);
    }else C=substrate;
    float flakes14=noise(grainUV*527.);
    C*=1.+(flakes14-.5)*.041*me14;
    rough=ra14+.056*(flakes14-.5);metal=me14;coat=co14;
    float salt14=smoothstep(.61,.81,noise(vec2(local.z*144.,local.y*132.+local.x*117.)));
    C=mix(C,vec3(.21,.198,.188),salt14*soil14*.62);rough+=.135*salt14*soil14;
    // Keep the scratch layer drawn by the damage pass.
    if(age14>.001&&d<27.){
     // Lacquer pits on front-facing panels. Surface coordinates stay put as the car moves.
     vec2 stone14=vec2(local.z*421.+local.x*45.,local.y*692.-local.x*270.);
     float af14=1.-smoothstep(.8,3.,length(fwidth(stone14)));
     float hits14=af14*smoothstep(.818,.923,noise(stone14))*smoothstep(.17,2.29,local.z)*age14;
     C=mix(C,vec3(.13,.128,.139),.76*hits14);rough+=.18*hits14;
    }
    if(pigment14.r<.056&&pigment14.g<.06&&pigment14.b<.066&&z14==31)C*=.46;
   }else if(z14>=2&&z14<=4){
    vec2 axis14=z14==4?local.xz:grainUV;
    vec2 bias14=vec2(axis14.x-axis14.y,axis14.x+axis14.y)*192.;
    vec2 phase14=cos(6.2831853*bias14);
    float texel14=1.-smoothstep(.26,1.42,length(fwidth(bias14)));
    float tw14=mix(phase14.x,phase14.y,step(0.,sin(1.5707963*(floor(bias14.x)+floor(bias14.y))+.6)));
    C=pigment14*(1.+.25*tw14*texel14);
    rough=(z14==3?.213:z14==4?.49:.388)+.043*texel14*tw14;metal=.185;coat=z14==3?.83:.148;
    float contact14=smoothstep(.703,.96,abs(local.x))*smoothstep(.46,.91,noise(axis14*vec2(78.,349.)));
    float edge14=smoothstep(.731,.957,abs(local.x))*(1.-smoothstep(.035,.149,local.y));
    float scuff14=noise(vec2(local.z*39.,local.x*908.+local.y*673.));
    C+=soil14*(.14*contact14+.206*edge14*smoothstep(.47,.849,scuff14));
    rough+=.122*edge14*age14;
   }else if(z14>=5&&z14<=10){
    float band14=sin(local.z*2308.+185.*local.y);
    float brush14=(1.-smoothstep(.1,.59,fwidth(local.z*370.)))*band14;
    C=pigment14*(1.+.086*brush14);
    rough=z14==7?.129:z14==8?.28:z14==9?.36:.261;metal=.912;
    rough+=brush14*.034;
    if(z14==8||z14==9){
     float heat14=.56+.29*sin(local.z*26.+noise(grainUV*43.)*3.14);
     C*=mix(vec3(.56,.69,1.18),vec3(1.108,.858,.67),heat14);
    }
   }else if(z14==11||z14==22||z14==23||z14==25||z14==27){
    C=pigment14*(.89+.22*noise(uv*521.));rough=z14==11?.67:.82;metal=.012;coat=.02;
   }else if(z14==12||z14==13){
    vec2 pebble14=uv*vec2(171.,823.);
    float level14=1.-smoothstep(.13,2.64,length(fwidth(pebble14)));
    float chip14=noise(pebble14);
    C*=.927+level14*.48*(chip14-.41);
    C+=smoothstep(.73,.86,chip14)*level14*cycles14*.083;
   }else if(z14==15){
    float dust14=age14*(.38+.61*noise(uv*132.));
    rough=.226+dust14*.185;metal=.71;coat=.46;C=mix(pigment14,vec3(.145,.128,.11),dust14*.46);
   }
   else if(z14==16||z14==17){rough=.58;metal=.31;}
   else if(z14==18||z14==19){rough=.071;metal=z14==19?.76:.32;coat=.962;}
  }

  if(imported14.w>.5&&finish14>0){
   rough=clamp(imported14.x,.055,1.);metal=clamp(imported14.y,0.,1.);coat=clamp(imported14.z,0.,1.);
  }
  if(mat==5||mat==22){rough=max(.493,rough);AO*=.91+.09*smoothstep(.05,.19,local.y);}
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
 if(studio>.5){
   hemi=vec3(.34,.36,.405)*(.89+.39*n.y);direct=vec3(1.48,1.47,1.452)*(.39+.61*visibility);
  }else{
   #if QUALITY>0
    float cloud=clouds11(air11(world,sunDir));
    direct*=1.-cloud*.57*(1.-night);
    hemi*=1.-cloud*.131*(1.-night);
   #endif
   vec3 earth=mix(vec3(.157,.202,.095),vec3(.242,.164,.113),desert);
   hemi+=earth*(.115+.293*max(0.,-n.y))*(1.-night*.74);
   if(hotel11.w>.012){
    vec3 toCanopy=hotel11.xyz-world;
    float spill=hotel11.w*sat(1.-dot(toCanopy,toCanopy)/23040.);
    vec3 led=mix(vec3(.037,.124,.48),vec3(.39,.071,.44),.5+.5*sin(dot(world.xz,vec2(.059,-.082))+time*.33));
    hemi+=led*(.26+.45*max(0.,n.y))*spill;
    if(mat==1||mat==36)hemi+=led*.22*spill;
   }
  }
 vec3 indirect=environment(R,rough);
 #ifdef CAR
  if(studio>.5&&studio<1.5){
   vec3 shape=normalize(R+.041*local);
   float strip=1.-smoothstep(.04,.082+rough*.35,abs(abs(shape.x)-.53));
   indirect+=strip*smoothstep(.02,.68,shape.y)*vec3(1.8,1.89,1.99);
   if(benchLight==1.){direct*=vec3(1.37,1.19,.928);indirect*=vec3(1.44,1.016,.806);}
   if(benchLight==2.){direct*=.19;indirect+=vec3(.95,1.16,1.49)*smoothstep(.65,.93,-shape.z);hemi*=.67;}
  }
  if(studio>1.5){
   vec2 lamp=local.xz+R.xz*(3.52-local.y)/max(.05,R.y);
   float feather=.06+rough*.85;
   float strip=(1.-smoothstep(.086,.12+feather,abs(abs(lamp.x)-2.15)))*(1.-smoothstep(3.92,4.89,abs(lamp.y)))*smoothstep(.015,.11,R.y);
   indirect=mix(indirect,vec3(.13,.15,.18),.21)+strip*vec3(1.76,1.79,1.85);
   indirect*=bayLight;direct*=bayLight;hemi*=bayLight;
  }
  if(useProbe>.5){
   vec3 dir=R;
   if(studio>1.5){
    vec3 b=mix(vec3(-5.,0.,-4.6),vec3(5.,3.61,6.6),step(vec3(0.),R));
    vec3 hit=(b-world)/(R+vec3(.000002));
    dir=world-probeCenter+R*min(hit.x,min(hit.y,hit.z));
   }
   float mips=log2(float(textureSize(environmentMap,0).x));
   float lod=clamp(rough*rough*mips+rough*.82,0.,mips);
   vec3 pColor=textureLod(environmentMap,dir,lod).rgb;
   vec3 env=probeHDR>.5?pColor:pColor*pColor*1.18;
   indirect=mix(indirect,env,studio>.5?.59:.93-rough*.32);
   vec3 irradiance=textureLod(environmentMap,n,mips-1.).rgb;
   if(probeHDR<.5)irradiance*=irradiance;
   hemi=mix(hemi,vec3(.086)+irradiance*.85,studio>.5?.22:.36);
   if(coat>.01){
    vec3 top=textureLod(environmentMap,dir,max(.0,lod*.36)).rgb;
    if(probeHDR<.5)top*=top;
    indirect+=top*coat*.39;
   }
  }
 #endif
 if(mat==1&&wetPlane>.5&&wetPlane<1.5&&mirrored<.5){
  vec2 p=gl_FragCoord.xy/resolution;
  float distort=texture(albedoMap,vec3(world.xz*.617,0.)).r-.61;
  vec2 q=clamp(p+vec2(distort*.014+n.x*.018,distort*(.013+.055*(1.-wet))+n.z*.046+(.53-wet)*.009),.002,.998);
  vec3 reflected=textureLod(reflectionMap,q,clamp(rough*4.+(1.-wet)*1.8,.26,4.)).rgb;
  indirect=mix(indirect,reflected*reflected*1.47,smoothstep(.045,.69,wet)*(1.-smoothstep(52.,190.,d))*.985);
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
 if(hotel11.w>.012&&mat!=27){
    vec3 L=hotel11.xyz-world;
    float len=max(1.,length(L));
    vec3 pulse=mix(vec3(.071,.215,.81),vec3(.57,.089,.79),.5+.49*sin(time*.33+world.x*.035));
    light+=pulse*hotel11.w*(1.-smoothstep(58.,154.,len))*(.009+.145*coat+.139*metal+.118*wet)*(.14+pow(sat(dot(L/len,R)),4.));
   }
   if(mat==1){
    light*=.837-.092*night;
    if(wet>.06)light+=indirect*smoothstep(.06,.9,wet)*(.029+.15*pow(1.-NoV,3.));
   }
   #ifdef CAR
    if(coat>0.){
     float clearR=mix(.29,.099,coat),alpha2=sq(sq(clearR));
     float clearD=alpha2/(3.14159*sq(1.+NoH*NoH*(alpha2-1.)));
     float fres=.04+.96*pow(1.-LoH,5.);
     light=light*(1.-.08*coat)+direct*min(2.8,clearD*fres*G)*coat*NoL;
    }
   #endif
 if(studio<.5)light*=1.-place.w*(1.-smoothstep(9.,36.,d))*.36;
 if(mat==5||mat==22)light*=.612;
 if(mat==24)light=base*(.58*hemi+.58*direct*NoL)+.024*indirect;
 if(mat==14)light*=.542;
 #ifdef CAR
 if((finish14==18||finish14==19)&&d<30.){
  // Coated transparent visor/lens response above and below the horizon.
  float lip14=1.-smoothstep(.014,.112,abs(R.y-.082));
  vec3 tint14=mix(vec3(.76,.943,1.17),vec3(1.153,.957,.714),pow(1.-NoV,2.));
  light=light*tint14+lip14*AO*(.039+.088*(1.-NoV))*vec3(1.,1.071,1.104);
 }
 if(benchLight==3.){
  float stripe=sin(39.*R.x+R.y*6.);
  float aa=min(1.,fwidth(stripe));
  light=mix(vec3(.032),vec3(1.025),smoothstep(-.06-aa,.06+aa,stripe));
 }
 if(studio>.5&&eye.y<-.3){
  vec3 key=normalize(vec3(.52,-.65,.48));
  float k=max(.0,dot(n,key));
  light+=C*(.063+.29*k)+vec3(.012,.015,.021)*(.39+k);
 }
 #endif
 if(mat==10||mat==17)light*=1.-.21*night;
 vec3 result=grade(mix(light,fogLight(),fog*(1.-min(1.,studio))));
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
 uniform float hdr11;
 in vec2 uv;in vec4 glow;in float mode;out vec4 pixel;
 void main(){
  float d=dot(uv,uv);
  if(d>1.)discard;
  float a=(1.-d)*(1.-d);
  if(mode<.5)a=a*(.62+.38*cos(uv.x*6.+sin(uv.y*11.))*cos(uv.y*7.));
  if(mode>1.5)a=pow(a,1.7)+exp(-abs(uv.y)*38.)*.32;
  if(mode>2.5)a=step(abs(uv.x)+.61*abs(uv.y),.88);
  pixel=vec4(hdr11>.5?glow.rgb*glow.rgb*(mode>1.5&&mode<2.5?3.2:1.):glow.rgb,glow.a*a);
 }`;
 return {vert,frag,skyVS,skyFS,shadowFS,fxVS,fxFS};
})();


