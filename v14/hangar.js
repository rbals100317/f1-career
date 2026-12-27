"use strict";
// Pit bay for the WebGL 2 showroom. Static equipment is batched into one immutable interleaved mesh.
globalThis.PitBay=(()=>{
 const vs=`#version 300 es
 precision highp float;
 layout(location=0) in vec3 pos;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec3 albedo;
 layout(location=3) in vec3 mark;
 uniform vec3 eye,F,R,U;
 uniform vec2 lens;
 uniform float clock;
 uniform vec3 neck12[4],root12[8],joint12[8],hand12[8];
 out vec3 n,w,col,uv;
 mat2 swivel12(float t){float s=sin(t),c=cos(t);return mat2(c,s,-s,c);}
 vec3 spine12(float i,float h){
  float q=clock*(.79+.12*i)+i*3.27;
  float lower=i<2.?.84:.39;
  float t=smoothstep(lower,lower+.595,h);
  return t*vec3((i>1.?.031:.012)*sin(q)+.007*sin(q*.43),
   .006*sin(q*1.57)+(i>1.?.015*sin(q*.807):0.),.016*cos(q*.84));
 }
 // Two links, solved in bay space against the tool or keyboard every frame.
 // Virtual elbow pole and segment lengths come from the posed source mesh.
 vec3 rotate12(vec3 a,vec3 b,vec3 x){
  vec3 v=cross(a,b);
  return x+cross(v,x)+cross(v,cross(v,x))/max(.001,1.+dot(a,b));
 }
 void main(){
  w=pos;n=normal;col=albedo;uv=mark;
  int k=int(mark.z+.5);
  if(k>=5&&k<=8||k==14){
   float i=k==14?(pos.x>0.?3.:2.):float(k-5);
   w+=spine12(i,pos.y);
  }else if(k>=20&&k<=23||k>=56&&k<=59){
   int i=k%4;
   vec3 pivot=neck12[i];float q=clock*(.89+.082*float(i))+float(i)*3.14;
   float reading=smoothstep(.29,.82,sin(.61*q));
   mat2 glance=swivel12(.056*sin(q)+(.17-.028*float(i))*reading);
   mat2 nod=swivel12(.032*cos(q*1.63)+.018*sin(q*2.97));
   if(k>=56){
    float blink=1.-smoothstep(.0,.121,abs(mod(q+.38*sin(q*.41),3.3)-1.65));
    w.y=mix(w.y,mark.x,.974*blink);
   }else{
    float jaw=.0006+.0012*reading*(1.+sin(8.41*q));
    float brow=.0018*reading+.0006*sin(2.87*q);
    w.y-=mark.y*(mark.y>0.?jaw:brow);
   }
   w-=pivot;w.xy=nod*w.xy;w.xz=glance*w.xz;
   n.xy=nod*n.xy;n.xz=glance*n.xz;
   w+=pivot+spine12(float(i),pivot.y+.122);
  }else if(k>=24&&k<48||k==12||k==13){
   int j=k<24?13-k:k%8;
   vec3 shoulder=root12[j],elbow=joint12[j],target=hand12[j];
   vec3 root=shoulder+spine12(float(j/2),shoulder.y);
   vec3 tap=vec3(0.);
   if(j<2){
    float q=clock*1.31+float(13-j)*2.9;
    tap=vec3(.039*sin(q),.009*(.5+.5*sin(q*7.3))*smoothstep(-.7,.2,sin(q*.59)),.009*cos(q*.8));
   }
   if(k>=40){
    w+=tap;
   }else{
    vec3 grip=target+tap,D=grip-root;
    float d=max(.001,length(D)),a=length(elbow-shoulder),b=length(target-elbow);
    vec3 axis=D/d,pole=elbow-shoulder;
    float center=clamp((a*a-b*b+d*d)/(2.*d),.01,d-.01);
    float reach=sqrt(max(.00009,a*a-center*center));
    vec3 lateral=pole-axis*dot(axis,pole);
    vec3 mid=root+axis*center+lateral*(reach/max(.0001,length(lateral)));
    bool upper=k>=24&&k<32;
    vec3 p=upper?shoulder:elbow,r=upper?elbow:target;
    vec3 u=upper?root:mid,v=upper?mid:grip;
    vec3 from=normalize(r-p),to=normalize(v-u);
    float t=clamp(dot(pos-p,from)/length(r-p),0.,1.);
    vec3 radial=rotate12(from,to,pos-mix(p,r,t));
    float flex=sin(3.14159265*t);
    // Low amplitude cloth folds compress at the elbow, not on the hard tools.
    float fabric=dot(axis,pole)/a;
    w=mix(u,v,t)+radial*(1.+.044*flex*sin(t*31.+fabric*5.));
    n=rotate12(from,to,normal);
   }
  }else if(k==11){
   float p=clock*6.7;
   mat2 r=swivel12(p);
   w.xy=r*(pos.xy-vec2(2.89,.61))+vec2(2.89,.61);n.xy=r*n.xy;
  }
  vec3 q=w-eye;float z=dot(q,F);
  gl_Position=vec4(dot(q,R)*lens.x,dot(q,U)*lens.y,z*1.000156-.124,z);
 }`;
 const fs=`#version 300 es
 precision highp float;
 in vec3 n,w,col,uv;out vec4 outColor;
 uniform sampler2D board,polish,contacts;
 uniform vec2 glassSize;
 uniform float capture,linear11;
 uniform vec3 light,eye;uniform float gloss,hasCar;
 void main(){
  vec3 c=col,view=normalize(eye-w);float kind=round(uv.z);
  vec3 N=normalize(n);N=faceforward(N,-view,N);
  float edge=1.-abs(dot(N,view));float ao=mix(.63,1.,smoothstep(0.,.85,w.y));
  float bounce=.50+.27*max(0.,N.y)+.20*max(0.,dot(N,normalize(vec3(-.5,.45,.76))))+.105*edge;
  float lights=.11*max(0.,1.-length(w.xz)*.13)+.08*cos(w.z*1.52);
  c*=light*(bounce+lights)*ao;
  if(kind==1.){
    vec2 tile=abs(fract(w.xz*.75)-.5);float seam=1.-smoothstep(.002,.002+max(.0002,fwidth(max(tile.x,tile.y))),.5-max(tile.x,tile.y));
    c*=1.-.28*seam;float fade=exp(-dot(w.xz*vec2(.32,.2),w.xz*vec2(.32,.2)));
    vec3 r=reflect(-view,vec3(0,1,0));vec2 hit=w.xz+r.xz*3.65/max(.12,r.y);
    vec2 d=vec2(abs(abs(hit.x)-2.15),max(0.,abs(hit.y)-4.));
    float spec=exp(-dot(d,d)*1.6)*.21;
    c+=light*(.085+.055*cos(w.x*1.73)+gloss*spec)*(.56+.44*edge);
    c*=.42+fade*.82;
    float strip=exp(-dot(d*vec2(6.,2.),d*vec2(6.,2.)));
    float grazing=.25+.75*pow(max(0.,edge),2.);
    c+=light*gloss*(strip*.39+spec*.33)*grazing;
    if(capture>.5){
      vec2 st=gl_FragCoord.xy/glassSize;
      vec4 im=textureLod(polish,st,1.6+(1.-gloss)*1.7);
      c=mix(c,im.rgb/max(.04,im.a),im.a*gloss*(.17+.38*grazing)*(1.-seam*.57));
    }
    // Base occlusion around wall panels, tyre racks, cabinets and work lights.
    c*=.67+.33*smoothstep(0.,1.3,min(4.95-abs(w.x),4.5+w.z));
    c*=1.-.69*hasCar*exp(-pow(abs(w.x)/1.05,3.)-pow(abs(w.z)/2.55,5.));
    vec2 wheel=(abs(w.xz)-vec2(.79,1.782))*vec2(4.,2.9);
    c*=1.-.7*hasCar*exp(-dot(wheel,wheel));
    c*=texture(contacts,w.xz/12.+.5).r;
    c+=vec3(.011*(fract(sin(dot(floor(w.xz*540.),vec2(17.6,73.2)))*8733.)-.5));
  }else if(kind==2.)c=light*col;
  else if(kind==3.)c=texture(board,vec2(1.-uv.x,uv.y)).rgb;
  else if(kind==4.){
    vec2 twill=vec2(w.x+w.y+w.z,w.x-w.y-w.z)*710.;
    c*=.94+.09*cos(twill.x)*cos(twill.y)*(1.-smoothstep(.25,2.,fwidth(twill.x)));
  }
  if(kind==0.||kind>4.){
    float s=pow(max(0.,dot(reflect(-view,N),normalize(vec3(-.42,.82,.62)))),22.);
    float gloss13=kind==60.?.24:kind>=20.&&kind<24.?.45:1.;
    c+=vec3(.15,.17,.19)*s*ao*gloss13;
    if(kind>=5.&&kind<=8.||kind>=12.){
      float u=(w.x+w.z*.667+w.y*.37)*1428.;
      float sampleSpan=fwidth(u);
      if(kind>=20.&&kind<24.){
       float scatter=max(0.,N.y+.22)*smoothstep(.025,.17,col.r-col.b);
       c+=light*vec3(.056,.022,.018)*scatter*ao;
       c+=.034*light*pow(max(0.,dot(reflect(-view,N),normalize(vec3(.18,.8,-.5)))),16.);
      }else if(kind<56.||kind==60.){
       c*=1.+.047*cos(u)*cos((w.y-w.x*.54)*1224.)*(1.-smoothstep(.43,2.88,sampleSpan));
       c+=light*vec3(.075,.083,.097)*edge*edge*ao;
       if(kind==60.){
        float lengthwise=fract(uv.y),u0=uv.x;
        float seam=abs(fract(u0*2.+.51)-.5);
        float aa=min(.1,fwidth(seam));
        float thread=1.-smoothstep(.004,.012+aa,seam);
        float stitch=step(.48,fract(lengthwise*69.));
        c*=1.-.29*thread;c+=vec3(.13)*thread*stitch;
        float elbow=exp(-pow(abs(lengthwise-.498)*8.,2.));
        float gather=sin(lengthwise*144.+4.*cos(6.283*u0));
        if(uv.y<3.)c*=1.+.084*elbow*gather;
        if(uv.y>=3.&&uv.y<4.)c*=1.-.14*exp(-pow(abs(lengthwise-.37)*12.,2.));
       }
      }
    }
    c*=.83+.17*smoothstep(0.,.3,abs(w.y-2.17));
   }
   if(kind==9.)c+=vec3(.46,.42,.27)*(.14+.64*pow(abs(sin(w.x*19.+w.z*8.+view.x*3.)),6.));
   if(kind==10.){
    vec3 R=reflect(-view,N);
    float stripe=pow(max(0.,1.-abs(abs(R.x)-.5)),18.);
    float overhead=smoothstep(.0,.85,R.y);
    c+=light*vec3(.86,.93,1.)*(.27*stripe+.12*edge+.1*overhead);
   }
   // A brushed work surface catches the two fluorescent runs and the light boxes.
   if(kind==0.||kind==4.){
    vec3 ray=reflect(-view,N);
    vec2 ceiling=w.xz+ray.xz*(3.55-w.y)/max(.12,ray.y);
    float b=exp(-pow(abs(abs(ceiling.x)-2.15)*2.83,2.))*smoothstep(.11,.45,ray.y)*(1.-smoothstep(3.77,5.,abs(ceiling.y)));
    float edgeRim=pow(max(0.,edge),3.4);
    float brush=sin((w.y+w.x*.011)*2506.)*(1.-smoothstep(.23,2.,fwidth(w.y)*2506.));
    c+=light*(.25*b+.021*edgeRim+.008*brush)*ao;
   }
   float distanceToStrip=abs(abs(w.x)-2.15);
   c*=.96+.11*exp(-distanceToStrip*distanceToStrip);
   vec3 radiance=max(c,vec3(.0001));
   radiance=radiance*radiance*(kind==2.?3.24:kind==3.?1.22:1.04);
   outColor=vec4(linear11>.5?radiance:c,1.);
 }`;
 function create(gl,allocate=()=>null){
  let static13,board13,contact13,people13,clock13;
  const actors13=[],rigged13=!!globalThis.People13;
  const p=gl&&allocate('Program'),m=gl&&allocate('VertexArray'),vb=gl&&allocate('Buffer'),map=gl&&allocate('Texture'),contacts=gl&&allocate('Texture');
  const loc={};
  if(gl){
  for(let [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const x=gl.createShader(type);gl.shaderSource(x,src);gl.compileShader(x);
   if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));
   gl.attachShader(p,x);gl.deleteShader(x)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  for(let k of 'eye F R U lens clock light gloss board hasCar polish glassSize capture contacts linear11'.split(' '))loc[k]=gl.getUniformLocation(p,k);
  }
  const poses12={};
  for(const name of ['neck12','root12','joint12','hand12']){
   poses12[name]=new Float32Array(name==='neck12'?12:24);
   if(gl)loc[name]=gl.getUniformLocation(p,name+'[0]');
  }
  let count=0,last='',traceId=null,traceKey=0;
  if(gl){gl.bindVertexArray(m);gl.bindBuffer(gl.ARRAY_BUFFER,vb);
  for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,12*i)}
  gl.bindVertexArray(null)}
  const palette=new Map();
  const rgb=hex=>{if(!palette.has(hex))palette.set(hex,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));return palette.get(hex)};
  function build(d){
   palette.clear();actors13.length=0;clock13=NaN;
   const a=[],l=d.pit,t=Grid.teams[d.team],metal='#929baa',black='#0e1116',rubber='#1e2126',trim=d.trim,accent=d.paint,panel=d.wall===0?'#383d46':d.wall===1?'#9ba1a8':'#20232a',chalk='#d1d7df',lit='#fffdf9';
   const v=(q,n,c,b,u,z)=>a.push(...q,...n,...rgb(c),u,z,b);
   // One channel in bay metres. Equipment can move between layouts, so
   // stamp the footprints when the geometry changes, never per frame.
   const dim=512,contact=new Uint8Array(dim*dim).fill(255);
   function shade(x,z,rx,rz,strength=.52,falloff=.17){
    const u=dim/12,lim=falloff*2.3;
    const x0=Math.max(0,Math.floor((x-rx-lim+6)*u)),x1=Math.min(dim,Math.ceil((x+rx+lim+6)*u));
    const z0=Math.max(0,Math.floor((z-rz-lim+6)*u)),z1=Math.min(dim,Math.ceil((z+rz+lim+6)*u));
    for(let j=z0;j<z1;j++){
     const dz=Math.max(0,Math.abs((j+.5)/u-6-z)-rz)/falloff;
     for(let i=x0;i<x1;i++){
      const dx=Math.max(0,Math.abs((i+.5)/u-6-x)-rx)/falloff;
      const index=dim*j+i;
      contact[index]=Math.round(contact[index]*(1-strength*Math.exp(-dx*dx-dz*dz)));
     }
    }
   }
   // Smooth tapered sections, joint covers and routed cables, in bay metres.
   function tube(A,B,r,c,b=0,R=r,n=8){
    const {unit,cross,sub}=Model,axis=unit(sub(B,A));
    const u=unit(cross(axis,Math.abs(axis[1])>.94?[0,0,1]:[0,1,0])),w=cross(axis,u);
    const length=Math.hypot(...sub(B,A));if(length<1e-6)return;
    const pt=(j)=>{
     const p=j*2*Math.PI/n;
     const dir=u.map((d,i)=>d*Math.cos(p)+w[i]*Math.sin(p));
     const norm=unit(dir.map((d,i)=>d+axis[i]*(r-R)/length));
     return {lo:A.map((d,i)=>d+dir[i]*r),hi:B.map((d,i)=>d+dir[i]*R),norm};
    };
    let q=pt(0);
    for(let i=1;i<=n;i++){
     const p=pt(i);
     for(const [k,o] of [[q,'lo'],[p,'lo'],[p,'hi'],[p,'hi'],[q,'hi'],[q,'lo']])v(k[o],k.norm,c,b,0,0);
     q=p;
    }
   }
   function oval(x,y,z,X,Y,Z,c,b=0,n=10){
    const pt=(j,k)=>{
     const p=j*Math.PI*2/n,q=k*Math.PI/6,dx=Math.cos(p)*Math.sin(q),dy=Math.cos(q),dz=Math.sin(p)*Math.sin(q);
     return [[x+X*dx,y+Y*dy,z+Z*dz],Model.unit([dx/X,dy/Y,dz/Z])];
    };
    for(let j=0;j<n;j++)for(let k=0;k<6;k++){
     const A=pt(j,k),B=pt(j+1,k),C=pt(j+1,k+1),D=pt(j,k+1);
     if(k>0)for(const u of [A,B,C])v(...u,c,b,0,0);
     if(k<5)for(const u of [C,D,A])v(...u,c,b,0,0);
    }
   }
   function hose(path,r=.013,c=black,b=0){for(let i=1;i<path.length;i++)tube(path[i-1],path[i],r,c,b,r,6)}
   function quad(A,B,C,D,n,c,b=0,r=0){
    let y=.0005+r/8,h=(r+1)/8-.0005;
    v(A,n,c,b,0,h);v(B,n,c,b,1,h);v(C,n,c,b,1,y);
    v(C,n,c,b,1,y);v(D,n,c,b,0,y);v(A,n,c,b,0,h)
   }
   function box(x,y,z,X,Y,Z,c,b=0){
    const i=x-X/2,j=x+X/2,k=y-Y/2,o=y+Y/2,r=z-Z/2,s=z+Z/2;
    quad([i,k,s],[j,k,s],[j,o,s],[i,o,s],[0,0,1],c,b);quad([j,k,r],[i,k,r],[i,o,r],[j,o,r],[0,0,-1],c,b);
    quad([j,k,s],[j,k,r],[j,o,r],[j,o,s],[1,0,0],c,b);quad([i,k,r],[i,k,s],[i,o,s],[i,o,r],[-1,0,0],c,b);
    quad([i,o,s],[j,o,s],[j,o,r],[i,o,r],[0,1,0],c,b);quad([i,k,r],[j,k,r],[j,k,s],[i,k,s],[0,-1,0],c,b)
   }
   function ring(x,y,z,A,B,H,c,axis=0,b=0,n=20){
    const q=(j,r,u)=>{let X=r*Math.cos(j*Math.PI*2/n),Y=r*Math.sin(j*Math.PI*2/n);
     return axis===0?[x+u,y+X,z+Y]:axis===1?[x+X,y+u,z+Y]:[x+X,y+Y,z+u]};
    for(let j=0;j<n;j++){
     for(const r of (B>0?[A,B]:[A])){
      const norm=i=>{
       const k=r===A?1:-1,X=k*Math.cos(i*Math.PI*2/n),Y=k*Math.sin(i*Math.PI*2/n);
       return axis===0?[0,X,Y]:axis===1?[X,0,Y]:[X,Y,0];
      };
      const left=norm(j),right=norm(j+1);
      const P=q(j,r,-H/2),Q=q(j+1,r,-H/2),S=q(j+1,r,H/2),T=q(j,r,H/2);
      v(P,left,c,b,0,0);v(Q,right,c,b,0,0);v(S,right,c,b,0,0);
      v(S,right,c,b,0,0);v(T,left,c,b,0,0);v(P,left,c,b,0,0);
     }
     for(const h of [-1,1]){
      const o=h*H/2,norm=axis===0?[h,0,0]:axis===1?[0,h,0]:[0,0,h];
      if(B===0)for(const P of [q(j,A,o),q(j+1,A,o),q(j,0,o)])v(P,norm,c,b,0,0);
      else quad(q(j,A,o),q(j+1,A,o),q(j+1,B,o),q(j,B,o),norm,c,b);
     }
    }
   }
   const sign=(x,y,z,width,height,row=0)=>quad([x+width/2,y-height/2,z],[x-width/2,y-height/2,z],[x-width/2,y+height/2,z],[x+width/2,y+height/2,z],[0,0,1],lit,3,row);
   // Back wall and right return use the sign atlas, in local bay space.
   const wallSign=(y,z,W,H,row)=>quad([4.891,y-H/2,z+W/2],[4.891,y-H/2,z-W/2],[4.891,y+H/2,z-W/2],[4.891,y+H/2,z+W/2],[-1,0,0],lit,3,row);
   const cv=document.createElement('canvas');cv.width=1024;cv.height=2048;const ctx=cv.getContext('2d');
   ctx.fillStyle='#14171c';ctx.fillRect(0,0,1024,2048);
   ctx.fillStyle=accent;ctx.fillRect(20,29,18,192);ctx.fillStyle='#f7f9fb';ctx.font='italic 900 121px Arial';
   ctx.fillText(t.en.toUpperCase(),65,146,933);ctx.fillStyle=trim;ctx.font='600 39px Arial';ctx.fillText(Engineering.teams[d.team][0]+'     /     MOTORSPORT     •     2023',74,211);
   ctx.fillStyle='#f4f6f9';ctx.font='900 141px Arial';ctx.fillText(d.number?String(d.no):'GP',36,436,195);ctx.font='700 98px Arial';
   ctx.fillText(d.name?d.driver:t.en,252,402,725);ctx.fillStyle=accent;ctx.font='bold 36px Arial';ctx.fillText((Works.flags[d.flag]!=='없음'?Works.flags[d.flag]+'     /     ':'')+'GARAGE   '+String(d.team+1).padStart(2,'0'),260,469);
   // National identification strip. Common flag designs are drawn into the shared nameboard.
   const code=Works.flags[d.flag];
   const flags={IT:['#138558','#fff','#df2539'],FR:['#153f83','#fff','#e64049'],DE:['#181818','#ee302b','#ffcc02'],NL:['#bf263d','#fff','#164783'],AT:['#e9303d','#fff','#e9303d'],BE:['#171717','#ffdb25','#e53336'],HU:['#cb2438','#fff','#207a55'],ES:['#ca1630','#ffd335','#ca1630'],PL:['#fff','#ed1648'],MC:['#dc223f','#fff']};
   ctx.save();ctx.translate(817,438);ctx.scale(1.24,1.24);
   const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
   const disc=(x,y,r,c,a=0,b=Math.PI*2)=>{ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.fillStyle=c;ctx.fill()};
   if(flags[code]){
    const palette=flags[code],vertical=['IT','BE','FR'].includes(code);
    palette.forEach((f,i)=>vertical?rect(i*96/palette.length,0,96/palette.length,54,f):rect(0,54*i/palette.length,96,54/palette.length,f))
   }else if(code==='KR'||code==='JP'){
    rect(0,0,96,54,'#fafafa');
    if(code==='JP')disc(48,27,16,'#cc153a');
    else{
     ctx.translate(48,27);ctx.rotate(.49);disc(0,0,14,'#064584');disc(0,0,14,'#cb1c3b',Math.PI,2*Math.PI);disc(-7,0,7,'#cb1c3b');disc(7,0,7,'#064584');
     for(let j=0;j<4;j++){
      ctx.save();ctx.rotate([0,-1.04,Math.PI,Math.PI-1.04][j]);for(let i=0;i<3;i++){
       rect(-34+i*3.4,-7,2.2,14,'#111');if([[false,false,false],[true,false,true],[true,true,true],[false,true,false]][j][i])rect(-34+i*3.4,-1,2.2,2,'#fff')
      }ctx.restore()
     }
    }
   }else if(code==='GB'){
    rect(0,0,96,54,'#153777');
    for(let c of ['#fff','#da273b']){ctx.strokeStyle=c;ctx.lineWidth=c==='#fff'?10:4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(96,54);ctx.moveTo(96,0);ctx.lineTo(0,54);ctx.stroke()}
    rect(39,0,18,54,'#fff');rect(0,18,96,18,'#fff');rect(43,0,10,54,'#d7273b');rect(0,22,96,10,'#d7273b')
   }else if(code==='US'){
    for(let i=0;i<13;i++)rect(0,i*54/13,96,4.2,i%2?'#fff':'#bd2743');
    rect(0,0,41,29,'#243665');for(let y=0;y<9;y++)for(let x=0;x<6-y%2;x++)disc(3+6.8*x+y%2*3.4,2+3.1*y,.88,'#fff')
   }
   ctx.restore();
   const setup=Engineering.setup(d.cfg),tire=Grid.tires[d.tire??1];
   for(let r=2;r<8;r++){
    let y=256*r;
    rect(0,y,1024,256,'#111822');rect(0,y,12,256,accent);
    if(r===4){
     rect(14,y,1010,256,'#efefef');
     for(let i=0;i<42;i++)rect(42+8*i,y+26,2+(17*i%6),204,black);
     ctx.fillStyle=black;ctx.font='bold 84px Arial';ctx.fillText(Engineering.teams[d.team][0]+'  /  '+d.no,405,y+156,570);continue
    }
    if(r!==2||!d.trace){
     const [title,rows]=({
      2:['TYRES   /   '+tire[0],[['FRONT',setup.psiF.toFixed(1)+' psi'],['REAR',setup.psiR.toFixed(1)+' psi']]],
      3:['AERO',[['FRONT WING',setup.fw+'°'],['REAR WING',setup.rw+'°']]],
      5:['CHASSIS',[['RIDE HEIGHT',setup.front+' / '+setup.rear+' mm'],['CAMBER',setup.camber.toFixed(1)+'°']]],
      6:['BRAKES',[['BIAS',setup.bias+' %'],['PRESSURE',setup.brake+' %']]],
      7:['TRANSMISSION',[['ON THROTTLE',setup.diff+' %'],['OFF THROTTLE',setup.coast+' %']]]
     })[r];
     rect(14,y,1010,62,'#273544');ctx.fillStyle='#e7eef9';ctx.font='bold 44px Arial';
     ctx.fillText(title,40,y+48);ctx.fillStyle=accent;ctx.fillText('#'+d.no,893,y+48);
     for(let i=0;i<2;i++){
      rect(42,y+154+i*81,929,2,'#364651');ctx.font='bold 45px Arial';ctx.fillStyle='#b0becc';
      ctx.fillText(rows[i][0],43,y+129+81*i,413);ctx.font='bold 62px monospace';ctx.fillStyle='#fafbfd';
      ctx.fillText(rows[i][1],554,y+132+81*i,409);
     }
     continue;
    }
    ctx.fillStyle=trim;ctx.font='bold 39px Arial';ctx.fillText('BEST LAP    /    '+d.no,24,y+49);
    for(let k=0;k<5;k++){ctx.fillStyle='#2a3541';ctx.fillRect(25,y+67+37*k,968,2)}
    for(let j=0;j<3;j++){
     ctx.fillStyle=ctx.strokeStyle=[accent,'#6beece','#e3bd6f'][j];ctx.font='bold 32px Arial';ctx.fillText(['SPEED','THROTTLE','BRAKE'][j],441+193*j,y+49);ctx.lineWidth=4;ctx.beginPath();
     for(let i=0;i<=180;i++){
      let value=d.trace[i]?.[j];if(!Number.isFinite(value))continue;
      ctx.lineTo(30+i*5.36,y+219-128*value)
     }ctx.stroke()
    }
   }
       board13=cv;
    if(gl){gl.activeTexture(gl.TEXTURE0+12);gl.bindTexture(gl.TEXTURE_2D,map);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D)}
   box(0,-.055,0,23,.106,22,d.floor,1);box(0,3.86,0,11,.26,12,black);
   for(let i=-4;i<=4;i++){
    box(i*1.16,1.82,-5.38,1.15,3.68,.165,panel,d.wall===2?4:0);
    if(l[8]>=2)box(i*1.16,1.14,-5.26,1.14,2.19,.052,black);
    if(l[8]>=3)box(i*1.16,.15,-5.20,1.137,.024,.035,trim,2)
   }
   for(let f of [-1,1]){
    box(f*5.13,1.82,0,.25,3.73,10.7,panel,d.wall===2?4:0);
    box(f*5,2.66,0,.08,.76,10.86,black);box(f*4.942,2.22,0,.07,.074,10.89,accent,2);
    box(f*4.97,.13,0,.14,.22,10.68,black);
    for(let j=-4;j<5;j++){
     box(f*4.96,1.1,j*1.18,.095,2.08,.022,metal);
     if(l[8]>3)box(f*4.943,1.1,j*1.18-.02,.115,2.08,.052,black)
    }
    box(f*1.63,.002,0,.022,.004,6.66,trim);
    box(f*1.696,.002,0,.05,.004,6.66,accent);
    for(let j of [-1,1])box(f*1.324,.003,j*3.31,.63,.004,.031,trim);
    box(f*2.15,3.56,-.25,.45,.126,10.3,metal);
    for(let j=0;j<3+l[7];j++)box(f*2.15,3.487,-4.5+9*j/(2+l[7]),d.lights===1?.44:.235,.018,8.7/(2+l[7]),lit,2)
   }
   box(0,2.7,-5.24,10.3,.93,.12,black);box(0,2.185,-5.15,10.29,.092,.05,accent,2);
   if(d.logo!==2){sign(d.logo===1?2.77:0,2.7,-5.155,3.35,.78,0);wallSign(2.67,-1.84,3.47,.753,0)}
   if(d.number||d.name){sign(d.logo===1?-1.61:-3.34,2.704,-5.151,2.88,.7,1);wallSign(2.67,1.78,3.16,.758,1)}
   for(let i=-2;i<=2;i++){
    box(0,3.65,i*2,10.14,.14,.16,rubber);
    if(d.lights===2||l[7]>=4)box(0,3.532,i*2,3.72,.025,.066,lit,2)
   }
   // Tool chests, bearings, handles, work surfaces, routed power leads and monitor brackets.
   shade(0,-4.82,(3+l[5])*.57,.317,.55,.22);
   for(let i=0;i<3+Math.min(5,l[5]);i++){
    const x=(i-(2+l[5])*.5)*1.156;
    box(x,.508,-4.816,1.125,.924,.684,d.cab===1?black:d.cab===2?d.second:'#29313a');
    box(x,.045,-4.83,1.088,.09,.6,black);
    for(let j=0;j<3+l[0];j++){
     const y=.175+.73*j/(2+l[0]);
     box(x,y,-4.469,1.072,.537/(2+l[0]),.034,j===2?accent:rubber);
     box(x,y+.024,-4.427,.621,.017,.022,metal,10);
     for(const f of [-1,1])box(x+f*.291,y+.024,-4.446,.03,.016,.022,metal,10);
     if(j===2||j===0)sign(x-.429,y,-4.449,.143,.035,4);
    }
    box(x,1.,-4.782,1.162,.073,.806,d.table===1?d.second:d.table===2?black:metal);
   }
   for(let i=0;i<l[9]+1;i++){
    const x=(i-l[9]*.5)*(d.display===2?1.21:1.12),y=d.display===1?1.36+(i%2)*.47:1.634;
    box(x,y,-4.961,1.087,.593,.12,black);sign(x,y,-4.893,.99,.536,[3,2,5,6,7,2][i]);
    hose([[x+.15,y-.247,-4.972],[x+.183,y-.345,-4.953],[x+.37,1.13,-5.061],[x+.36,1.01,-5.011]],.012,rubber);
    box(x,1.3,-5.038,.055,.62,.035,metal);
   }
   for(let i=0;i<l[3];i++){
    box(4.36,1.42,-2.5+1.04*i,.15,.556,.947,black);
    const z=-2.5+1.04*i;
    shade(4.5,z,.329,.427,.48,.17);
    quad([4.271,1.17,z+.44],[4.271,1.17,z-.44],[4.271,1.67,z-.44],[4.271,1.67,z+.44],[-1,0,0],chalk,3,[5,2,7,6,3][i]);
    box(4.55,1.229,z,.05,.48,.055,metal,10);box(4.476,1.42,z,.139,.056,.057,metal,10);
    box(4.511,.492,z,.68,.951,.983,rubber);
    box(4.119,.964,z,.51,.056,.977,metal);
    box(4.09,1.005,z,.21,.036,.45,black);
    // Swappable rack units with recessed cooling fins and channel LEDs.
    if(l[3]>=2)for(let k=0;k<3;k++){
     const y=.234+k*.234;
     box(4.153,y,z,.048,.213,.885,'#252b35');
     for(let j=0;j<4;j++)box(4.123,y-.058+.036*j,z-.099,.015,.019,.509,black);
     box(4.119,y+.021,z+.289,.024,.028,.101,k===2?accent:'#6de3c2',2);
     for(const f of [-1,1])tube([4.094,y-.061,z+f*.401],[4.094,y+.061,z+f*.401],.012,metal,10,.012,5);
    }
    for(let j=0;j<4;j++)box(4.024+j*.042,1.026,z,.032,.009,.389,'#46515b');
    oval(4.082,1.009,z+.279,.052,.025,.037,'#343a45',0,7);
   }
   for(let i=0;i<l[2];i++){box(3.986,1.127,-2.647+i*.22,.19,.235,.155,black);box(3.885,1.13,-2.647+i*.22,.012,.19,.134,i%2?accent:chalk)}
   for(let i=0;i<l[4];i++){box(2.53+i*.14,1.18,-4.716,.102,.276,.235,metal);box(2.53+i*.14,1.25,-4.594,.068,.044,.009,accent,2)}
   // Compound rack and wheeled service carts.
   const rowZ=d.rack===1?1.03:-1.14;
   shade(-4.23,rowZ,.36,1.53,.65,.249);
   for(let side of [-1,1]){
    box(-4.231,1.043,rowZ+side*1.61,.066,1.968,.072,metal);
    box(-4.231,.151,rowZ+side*1.58,.932,.088,.064,black);
    for(let f of [-1,1])ring(-4.23+f*.401,.071,rowZ+side*1.58,.069,0,.065,rubber,2)
   }
   for(let i=0;i<2;i++){
    const y=.58+i*.863;box(-4.232,y-.389,rowZ,.827,.08,3.26,d.rack===2?accent:metal);
    for(let j=0;j<Math.min(7,l[6]+2);j++){
     const z=rowZ-1.251+.415*j;
     ring(-4.23,y,z,.361,.219,.384,rubber,2);
     ring(-4.23,y,z+.194,.308,.3,.004,i?'#f9f9ed':'#ddc550',2);
     if(j<l[6]&&l[6]>=2){
      ring(-4.23,y,z,.373,.327,.393,'#252b35',2,4,16);
      for(const k of [-1,1])ring(-4.23,y,z+k*.135,.379,.366,.03,black,2,0,16);
      box(-3.851,y,z,.042,.192,.218,black);box(-3.82,y,z,.019,.08,.191,i?trim:accent);
      hose([[-3.84,y-.062,z],[-3.773,y-.15,z],[-3.801,y-.298,z-.022],[-3.86,y-.369,z-.085]],.01,rubber);
     }
    }
   }
   for(let j=0;j<l[1];j++){
    const x=2.694+j*.292;
    shade(x,-3.645,.056,.056,.6,.15);
    ring(x,.521,-3.645,.121,0,1.039,metal,1);ring(x,.991,-3.645,.124,.105,.092,j%2?accent:trim,1);
    ring(x,1.101,-3.645,.051,0,.132,black,1)
   }
   for(let j=0;j<l[10];j++){const x=3.768-j*.274;
    box(x,1.314,-4.658,.223,.13,.238,accent);box(x,1.211,-4.659,.221,.091,.236,black)}
   for(let j=0;j<l[11];j++){let z=d.rack===1?-3.78+j*.618:4.39-j*.618;
    shade(-4.584,z,.319,.286);
    box(-4.584,.29,z,.696,.46,.588,rubber);box(-4.893,.663,z,.155,.574,.592,black);box(-4.52,.523,z,.625,.077,.586,accent)}
   // Overhead air lines, connectors and inspection lights for the larger service bays.
   if(l[1]>=3)for(let f of [-1,1]){
    const x=f*1.247;
    box(x,3.22,.017,.077,.089,6.62,metal);box(x,3.31,-2.85,.091,.646,.085,black);
    box(x,3.31,2.85,.091,.646,.085,black);
    for(let z of [-2.08,2.05]){
     box(x,3.162,z,.132,.146,.328,accent);box(x,3.045,z,.054,.165,.06,rubber);
     if(l[1]>=4){
      // One continuous air hose instead of disconnected rings.
      const coil=Array.from({length:109},(_,i)=>{
       const r=.05*Math.min(1,i/5,(108-i)/5);
       return [x+r*Math.cos(i*Math.PI/4),2.986-i*.0054,z+r*Math.sin(i*Math.PI/4)];
      });
      hose(coil,.012,metal);
     }else tube([x,3.01,z],[x,2.397,z],.014,rubber);
     ring(x,2.31,z,.022,.009,.256,black,1);
     ring(x,2.129,z,.041,0,.118,accent,1);
    }
   }
   if(l[8]>=4)for(let f of [-1,1])for(let j=-4;j<=4;j++){
    box(4.87*f,1.092,j*1.177,.019,1.876,.012,d.trim,2);
    if(l[8]>=5)box(4.87*f,3.15,j*1.177,.09,.08,1.161,trim,2)
   }
   if(l[4]>=4){
    shade(2.24,-3.21,.19,.21,.68,.16);
    const x=2.24,z=-3.21;box(x,.52,z,.388,.894,.49,black);box(x,.962,z,.474,.046,.518,metal);
    for(let i=0;i<4;i++)box(x,.175+i*.18,z+.253,.34,.128,.026,i===3?accent:rubber);
    box(x,1.14,z,.07,.39,.046,metal);box(x,1.4,z,.678,.396,.065,black);sign(x,1.4,z+.036,.64,.35,2);
    for(let f of [-1,1])ring(x+f*.15,.055,z,.05,0,.067,black,0)
   }
   // Driver locker, equipment cabinet and trophy shelf on the free wall of the bay.
   const metalGold='#e8be61', silver='#c5cad8',bronze='#b78765';
   shade(4.51,3.81,.347,1.22);
   box(4.77,1.062,3.816,.35,2.12,2.52,black);
   for(let index=0;index<3;index++){
    const z=3.02+.79*index;
    box(4.568,1.049,z,.105,2.062,.77,d.second);
    box(4.493,1.08,z,.056,2.013,.739,'#1c222b');
    box(4.411,1.969,z,.065,.035,.692,trim,2);
    for(const sign of [-1,1])box(4.328,1.065,z+sign*.35,.312,1.83,.027,metal);
    box(4.35,.884,z,.383,.037,.704,rubber);
    box(4.318,.441,z,.345,.841,.68,'#3c454f');
    for(let j=0;j<4;j++)box(4.136,.55+j*.052,z,.027,.018,.31,black);
   }
   const awards=d.palmares||[0,0,0,0];
   for(let row=0;row<2;row++)for(let j=0;j<3;j++){
    const z=3.02+.79*j,y=.922+row*.493,award=j===0?0:j===1?1:row===0?2:3;
    if(row)box(4.315,y-.058,z,.371,.031,.69,black);
    for(let k=0;k<Math.min(2,awards[award]-((j===2?0:row)*2));k++){
     const m=[metalGold,metalGold,silver,bronze][award],a=z-.149+k*.301,x=4.318;
     ring(x,y,a,.098,0,.048,black,1);ring(x,y+.041,a,.076,0,.034,m,1,9);
     ring(x,y+.105,a,.035,0,.12,m,1,9);
     for(let i=0;i<15;i++){
      const rr=.036+.059*Math.sin(i/15*1.51);
      ring(x,y+.163+i*.0098,a,rr,rr-.011,.01,m,1,9);
     }
     ring(x,y+.312,a,.104,.075,.022,m,1,9);
     for(const side of [-1,1])ring(x,y+.25,a+side*.08,.059,.046,.017,m,0,9);
    }
   }
   // Air hoses, couplers and pit guns suspended off the centreline.
   if(l[1]>=3)for(const side of [-1,1])for(const z of [-2.08,2.05]){
    const x=side*1.247;
    ring(x,2.085,z,.046,0,.235,rubber,1);ring(x,1.985,z,.077,0,.251,metal,0);
    ring(x-side*.154,1.985,z,.058,0,.092,black,0);ring(x-side*.213,1.985,z,.051,.031,.053,trim,0);
    ring(x+side*.087,1.985,z,.082,.075,.036,accent,0);
   }
   // A folding workstation with a keyboard, individual keys and power lead.
   const desk=-.842;
   box(desk,1.053,-4.547,.455,.024,.289,'#1e242c');
   box(desk,1.187,-4.682,.453,.274,.019,black);
   sign(desk,1.188,-4.671,.427,.241,2);
   for(let row=0;row<4;row++)for(let k=0;k<13;k++)box(desk-.182+.03*k,1.068,-4.614+row*.032,.024,.006,.025,'#46515b');
   box(desk,1.069,-4.469,.117,.007,.06,rubber);
   hose([[desk+.223,1.057,-4.581],[desk+.312,1.052,-4.54],[desk+.39,1.048,-4.63],[desk+.372,1.047,-4.986]],.007);
   // Extinguisher, safety collar and nozzle at the open end of the bay.
   for(const x of [-4.71,4.71]){
    const z=5.069;
    shade(x,z,.073,.073);
    ring(x,.325,z,.108,0,.57,'#ba2529',1,0,14);oval(x,.604,z,.108,.082,.108,'#bd2e2c');
    ring(x,.279,z,.111,.105,.147,chalk,1,0,14);ring(x,.682,z,.036,0,.074,metal,1,10,10);
    box(x,.729,z,.209,.024,.028,black);hose([[x-.04,.712,z],[x-.143,.669,z],[x-.15,.481,z]],.014);
    tube([x-.15,.482,z],[x-.15,.35,z],.017,black,0,.032);
    ring(x,.048,z,.125,.092,.087,rubber,1,0,12);
   }
   if(l[0]>=2){
    // Ratchets, sockets, screwdriver tray and rack-mounted power supply.
    box(.376,1.054,-4.614,.969,.035,.337,black);
    for(let j=0;j<8;j++){
     const x=.064+.061*j;
     ring(x,1.106,-4.667,.018+.0018*j,.008+.0015*j,.072,metal,1,10,8);
    }
    for(let k=0;k<3;k++){
     let z=-4.605+.049*k;
     tube([.027,1.095,z],[.298,1.095,z],.011,metal,10,.012);
     ring(.027,1.095,z,.026,.017,.022,metal,1,10,10);
     tube([.298,1.095,z],[.431,1.095,z],.019,k===1?accent:rubber);
    }
    box(1.258,1.16,-4.629,.542,.24,.352,black);
    for(const x of [1.133,1.31,1.402])ring(x,1.157,-4.446,.04,0,.043,metal,2,10,10);
    box(1.217,1.156,-4.447,.084,.075,.016,'#6bf5bc',2);
    for(let k=0;k<7;k++)box(1.258,1.269,-4.498-.04*k,.391,.028,.014,'#42484e');
    // Raised rubber cable bridge follows the wall. The clear centre is the exit lane.
    box(3.917,.024,-.473,.284,.044,5.786,rubber);
    box(3.917,.051,-.473,.143,.012,5.786,'#b5a044');
    for(const k of [-1,1])hose([[3.917+k*.04,.03,-3.36],[3.917+k*.04,.041,-3.98],[3.787+k*.081,.027,-4.265],[3.644+k*.091,.05,-4.548]],.018);
   }
   // Spare aero assemblies are kept on a braked trolley, clear of the tyre rack.
   if(l[5]>=2){
    const x=-2.561,z=-3.606;
    shade(x,z,.928,.349,.67,.268);
    for(const f of [-1,1]){
     for(const j of [-1,1]){
      const p=x+f*.875,h=z+j*.3;
      shade(p,h,.025,.063,.59,.061);
      ring(p,.079,h,.076,.023,.068,rubber,0,0,10);
      ring(p,.079,h,.031,0,.079,metal,0,10,10);box(p,.15,h,.046,.116,.048,metal,10);
     }
     tube([x+f*.758,.179,z-.234],[x+f*.758,1.807,z-.234],.026,metal,10);
     tube([x+f*.758,.19,z+.305],[x+f*.758,.673,z-.234],.02,metal,10);
    }
    box(x,.189,z,1.958,.081,.744,rubber);
    tube([x-.758,1.807,z-.234],[x+.758,1.807,z-.234],.026,metal,10);
    const wing=(y,w,rear)=>{
     for(let j=0;j<(rear?2:4);j++){
      const k=j*.09;
      for(let i=-10;i<10;i++){
       const point=(n,h)=>{
        const q=n*.1,u=Math.abs(q);
        return [x+w*q,y+k*.64+(rear?.109:.064)*u*u+h*(.066+.01*j),
          z+.219-.12*u-k-h*.128];
       };
       const A=point(i,0),B=point(i+1,0),C=point(i+1,1),D=point(i,1);
       quad(A,B,C,D,[0,.81,.586],j===1?accent:'#212933',4);
       tube(A,B,.009,j===0?trim:rubber,0,.009,4);
      }
     }
     for(const f of [-1,1]){
      const X=x+w*f;
      quad([X,y+.057,z+.141],[X,y+.079,z-.371],[X,y+.338,z-.267],[X,y+.277,z+.06],[f,0,0],accent,4);
      tube([x+f*.757,y-.024,z-.234],[x+f*.092,y-.023,z-.234],.024,metal,10);
      tube([x+f*.25,y-.023,z-.234],[x+f*.25,y-.006,z+.041],.021,rubber);
     }
    };
    wing(.376,.946,false);
    // Stored nose and its curved impact shell.
    tube([x,.648,z-.354],[x,.478,z+.185],.132,accent,0,.071,14);
    oval(x,.48,z+.189,.071,.064,.059,accent);
    if(l[5]>=3)wing(1.015,.606,true);
    if(l[5]>=4){
     // The engine cover lies on a padded cradle on the upper shelf.
     box(x,1.477,z-.097,1.552,.046,.416,rubber);
     tube([x-.641,1.61,z-.092],[x+.243,1.676,z-.092],.087,accent,0,.17,16);
     tube([x+.243,1.676,z-.092],[x+.56,1.651,z-.092],.17,accent,0,.13,16);
     quad([x-.618,1.663,z-.096],[x+.383,1.703,z-.096],[x+.335,1.942,z-.096],[x-.257,1.86,z-.096],[0,0,1],d.second,4);
     for(let i=0;i<7;i++)tube([x+i*.05,1.66,z+.078],[x-.034+i*.05,1.77,z+.028],.013,black);
    }
    for(let y of [.285,.917,1.421]){
     if(y>.4&&l[5]<3||y>1.2&&l[5]<4)continue;
     box(x-.597,y,z+.256,.38,.11,.04,black);sign(x-.597,y,z+.279,.353,.085,4);
    }
   }
   if(l[0]>=3){
    // Welded fan cage with a rigid rotor, coarse guard and wheeled stand.
    const x=2.89,y=.61,z=2.26;
    shade(x,z,.418,.159,.56,.257);
    for(const f of [-1,1]){
     shade(x+f*.456,z,.012,.23,.66,.073);
     tube([x+f*.456,.087,z],[x+f*.456,.657,z],.029,metal,10);
     tube([x+f*.456,.08,z-.25],[x+f*.456,.08,z+.25],.026,metal,10);
     for(const j of [-1,1])ring(x+f*.456,.059,z+j*.21,.058,0,.041,black,0,0,10);
     ring(x,y,z+f*.146,.437,.398,.038,metal,2,10,32);
     for(let i=0;i<10;i++){
      const a=i*Math.PI/10,dx=.405*Math.cos(a),dy=.405*Math.sin(a);
      tube([x-dx,y-dy,z+f*.162],[x+dx,y+dy,z+f*.162],.006,rubber,0,.006,5);
     }
     for(let k=1;k<=3;k++)ring(x,y,z+f*.163,.104*k+.019,.104*k+.013,.009,rubber,2,0,32);
     ring(x,y,z+f*.168,.071,0,.017,black,2,0,13);
    }
    ring(x,y,z,.43,.405,.283,accent,2,4,28);
    for(let j=0;j<6;j++){
     const blade=(i,r,h)=>[x+r*Math.cos(j*Math.PI/3+i),y+r*Math.sin(j*Math.PI/3+i),z+h];
     quad(blade(0,.057,-.045),blade(.179,.378,-.045),blade(.64,.386,.034),blade(.81,.065,.043),[0,.22,1],metal,11);
    }
    ring(x,y,z,.096,0,.196,black,2,0,16);
    hose([[x+.45,.2,z],[x+.62,.032,z-.034],[x+.77,.027,z-.21],[3.98,.026,2.01]],.014);
   }
   if(l[1]>=3){
    // Folded low jack, hydraulic pistons and caster wheels.
    const x=2.56,z=-1.101;
    shade(x,z+.22,.131,.242,.59,.13);
    for(const f of [-1,1]){
     ring(x+f*.16,.073,z,.07,0,.052,black,0,0,12);
     tube([x+f*.115,.08,z],[x+f*.115,.135,z+.53],.031,metal,10);
     tube([x+f*.081,.116,z+.119],[x+f*.081,.216,z+.483],.035,accent);
    }
    tube([x,.104,z],[x,1.045,z-.616],.029,metal,10);
    tube([x-.24,1.045,z-.616],[x+.24,1.045,z-.616],.033,rubber);
    box(x,.213,z+.51,.424,.046,.093,black);
    box(x,.125,z,.3,.078,.118,accent);
   }
   if(l[7]>=4)for(const f of [-1,1]){
    for(const z of [-3.47,3.34]){
     const x=f*2.89;
     tube([x,3.667,z],[x,3.21,z],.016,metal,10);
     tube([x,3.211,z],[x-.226*f,3.072,z],.049,black,0,.113,10);
     tube([x-.225*f,3.072,z],[x-.233*f,3.064,z],.111,lit,2,.001,10);
    }
   }
   if(l[2]>=5){
    box(0,3.364,-4.651,3.18,.564,.141,black);
    sign(0,3.371,-4.574,3.083,.485,2);
    for(const f of [-1,1])tube([f*1.219,3.636,-4.651],[f*1.219,3.725,-4.651],.032,metal,10);
    box(0,3.107,-4.569,3.126,.019,.014,accent,2);
   }
   // Each figure has its own shoulder span and height. Wrist targets are
   // authored in bay coordinates so instruments and tools meet the gloves.
   function staff(x,z,angle,index,hands,kneel=false){
    shade(x,z,.13,.119,kneel?.49:.33,kneel?.387:.321);
    const size=[1.019,.959,.988,1.044][index],width=[.96,1.058,1.02,.922][index];
    const fx=Math.sin(angle),fz=-Math.cos(angle),b=kneel?14:5+index;
    const suit=crewColours[d.team],stripe=lining[d.team],jet='#191d27',sole='#353c46';
    const face=['#d49972','#815136','#bd8264','#d2a181'][index],hair=['#3e2b25','#16151a','#3c3130','#51392b'][index];
    const p=(u,y,v)=>[x-fz*u*width+fx*v,y*size,z+fx*u*width+fz*v];
    const hip=kneel?.401:.851,sh=hip+.522,tilt=kneel?.165:.044;
    const look=[.32,.082,.42,.696][index],co=Math.cos(look),si=Math.sin(look);
    const head=(u,y,v)=>p(u,sh+.221+co*y-si*v,tilt+.052+co*v+si*y);
    if(rigged13)actors13.push({x,z,rig:People13.bay({p,fx,fz,hip,sh,tilt,kneel,index,hands,size,team:d.team},suit,stripe,face)});
    const shell=(rows,col)=>{
     const num=32;
     const vertex=(j,i)=>{
      const r=rows[j],t=i*Math.PI*2/num,c=Math.cos(t),s=Math.sin(t);
      const l=rows[Math.max(0,j-1)],u=rows[Math.min(j+1,rows.length-1)];
      const dy=((l[1]-u[1])*c*c+(l[2]-u[2])*s*s+(l[3]-u[3])*s)/Math.max(.003,u[0]-l[0]);
      return [p(c*r[1],hip+r[0],r[3]+s*r[2]),Model.unit([-fz*c+fx*s,dy,fx*c+fz*s])];
     };
     for(let k=1;k<rows.length;k++)for(let i=0;i<num;i++){
      const A=vertex(k-1,i),B=vertex(k-1,i+1),C=vertex(k,i+1),D=vertex(k,i);
      for(const q of rows[k][1]?[A,B,C,C,D,A]:[A,B,D])v(...q,col,b,0,0);
     }
    };
    for(const f of [-1,1]){
     const knee=kneel?(f>0?p(f*.16,.33,.284):p(f*.166,.101,.161)):p(f*.117,.491,.058+f*.031);
     const ankle=kneel?(f>0?p(f*.16,.104,.167):p(f*.166,.09,-.26)):p(f*.151,.116,f*.075);
     if(!rigged13){tube(p(f*.089,hip,-.012),knee,.106,jet,b,.086,10);
     oval(...knee,.087,.093,.086,jet,b,8);tube(knee,ankle,.086,jet,b,.064,10);
     tube(ankle,[ankle[0],ankle[1]+.07,ankle[2]],.078,black,b,.076)}
     const foot=[ankle[0]+fx*.142,.053,ankle[2]+fz*.142];
     shade(ankle[0]+fx*.079,ankle[2]+fz*.079,.046+.054*Math.abs(fx),.046+.054*Math.abs(fz),.81,.073);
     if(kneel&&f<0)shade(knee[0],knee[2],.04,.04,.67,.123);
     if(!rigged13)tube([ankle[0],.066,ankle[2]],foot,.073,sole,0,.062);
     oval(...foot,.069,.049,.071,sole,0,8);
     if(!rigged13)tube([ankle[0],.082,ankle[2]],foot,.067,black,0,.058);
     tube([ankle[0],.099,ankle[2]],[ankle[0],.114,ankle[2]],.076,stripe);
    }
    if(!rigged13){shell([[-.057,.159,.118,0],[.061,.194,.143,.015],[.19,.169,.126,tilt*.35],[.397,.213,.14,tilt*.84],[.513,.216,.116,tilt],[.571,.121,.094,tilt],[.577,0,0,tilt]],suit);
    shell([[.378,.214,.145,tilt*.81],[.421,.221,.143,tilt*.875]],stripe);
    shell([[.092,.198,.152,.013],[.134,.19,.144,tilt*.18]],jet)}
    tube(p(0,sh-.024,tilt),p(0,sh+.156,tilt+.034),.076,face,b,.057,16);
    tube(p(0,sh+.04,tilt),p(0,sh+.093,tilt+.017),.099,jet,b,.086,22);
    // Seams, zipper and staggered fabric gathers at the waist.
    for(const f of [-1,1]){
     hose([p(f*.176,hip+.136,.047),p(f*.172,hip+.214,tilt*.4+.037),p(f*.211,hip+.39,tilt*.85+.045),p(f*.211,hip+.49,tilt+.048)],.0033,stripe,b);
     for(let j=0;j<3;j++){
      const y=hip+.151+j*.032;
      hose([p(f*.161,y,tilt*.31+.049),p(f*.123,y+.017,tilt*.32+.099),p(f*.064,y+.021,tilt*.3+.121)],.0043,suit,b);
     }
    }
    hose([p(0,hip+.143,tilt*.24+.141),p(0,hip+.237,tilt*.49+.131),p(0,hip+.382,tilt*.812+.151),p(0,sh,tilt+.117)],.0032,jet,b);
    tube(p(0,sh,tilt+.117),p(.007,sh-.038,tilt+.129),.005,metal,b,.004);
    // Radio pack, antenna, wired earpiece and credentials on a lanyard.
    box(...p(-.111,hip+.128,-.122),.102,.146,.068,jet,b);
    tube(p(-.111,hip+.181,-.122),p(-.124,hip+.324,-.082),.008,black,b);
    hose([p(-.117,hip+.218,-.121),p(-.157,sh-.056,-.059),head(-.111,-.043,-.017)],.006,jet,b);
    for(const f of [-1,1])tube(p(f*.093,sh+.042,tilt+.074),p(f*.052,sh-.094,tilt*.87+.153),.006,jet,b);
    for(const f of [-1,1])tube(p(f*.052,sh-.094,tilt*.87+.153),p(0,hip+.281,tilt*.53+.151),.006,jet,b);
    const badge=(u,v)=>p(u,hip+.223+v,tilt*.53+.149);
    quad(badge(-.046,-.056),badge(.046,-.056),badge(.046,.056),badge(-.046,.056),[fx,0,fz],chalk,b);
    tube(badge(-.041,.029),badge(.041,.029),.009,stripe,b);
    for(let j=0;j<3;j++)tube(badge(-.028,.011-.014*j),badge(.024-.009*j,.011-.014*j),.003,jet,b);
    poses12.neck12.set(head(0,-.093,0),index*3);
    {
    const b=20+index;
    // A continuous facial surface. The camera can approach within 30 cm in
    // walk mode, so the bridge and nostrils are part of the cheek surface.
    const profile=[[-.127,.027,.027,.052],[-.116,.047,.054,.038],[-.095,.066,.078,.021],[-.068,.08,.091,.016],[-.052,.087,.098,.009],
     [-.032,.092,.106,.004],[-.015,.095,.107,.003],[.003,.096,.102,.001],[.017,.096,.104,0],[.033,.097,.109,0],
     [.051,.098,.106,-.001],[.074,.094,.098,-.002],[.102,.084,.085,-.008],[.126,.059,.06,-.01],[.139,.031,.029,-.012]];
    const jaw=[1.02,.93,1.039,.946][index],eyeX=[.034,.036,.032,.035][index];
    const radial=y=>{
     let j=0;while(j<profile.length-2&&profile[j+1][0]<y)j++;
     const a=profile[j],r=profile[j+1],s=profile[Math.max(0,j-1)],t=profile[Math.min(profile.length-1,j+2)];
     const h=r[0]-a[0],u=(y-a[0])/h,v=1-u;
     const curve=i=>a[i]*v*v*(1+2*u)+r[i]*u*u*(1+2*v)+u*v*h*(v*(r[i]-s[i])/(r[0]-s[0])-u*(t[i]-a[i])/(t[0]-a[0]));
     return [curve(1)*(1+(jaw-1)*Math.min(1,Math.max(0,-y*12))),curve(2),curve(3)];
    };
    const bell=u=>Math.exp(-u*u);
    const sculpt=(x,y)=>{
     const s=Math.abs(x),eye=bell((s-eyeX)/.023),zy=y+.031;
     const brow=.0045*bell((y-.031)/.012)*eye;
     const bridge=.013*bell((y+.011)/.037)*bell(x/.0105);
     const nose=(.011+.001*(index%2))*bell(zy/.011)*bell(x/.011);
     const ala=.009*bell((s-.012)/.005)*bell((y+.033)/.008);
     const cheek=.005*bell((s-.044)/.022)*bell((y+.017)/.019);
     const eyes=-.007*eye*bell((y-.009)/.014);
     const lips=.0029*bell(s/.026)*(bell((y+.056)/.004)+bell((y+.067)/.005));
     const chin=.004*bell(x/.023)*bell((y+.101)/.015);
     return brow+bridge+nose+ala+cheek+eyes+lips+chin;
    };
    const front=(x,y,depth=0)=>{
     const [rx,rz,cz]=radial(y);
     return head(x,y,cz+rz*Math.sqrt(Math.max(0,1-(x/rx)**2))+sculpt(x,y)+depth);
    };
    const ys=[-.127,-.122,-.115,-.105,-.097,-.087,-.08,-.075,-.07,-.066,-.062,-.059,-.055,-.05,-.045,-.041,-.038,-.035,-.032,-.029,-.026,-.022,-.017,-.012,-.008,-.004,.001,.005,.009,.013,.017,.022,.03,.037,.045,.054,.066,.075,.084,.093,.102,.11,.119,.126,.133,.139];
    const n=84,tone=rgb(face),hairBase=rgb(hair);
    const rings=ys.map(y=>{
     const [rx,rz,cz]=radial(y);
     return Array.from({length:n},(_,j)=>{
      const frac=(j-n/2)/(n/2),a=Math.PI*(.42*frac+.58*frac**3);
      const x=rx*Math.sin(a),f=Math.cos(a),s=Math.abs(x);
      const point=head(x,y,cz+rz*f+(f>0?sculpt(x,y):0));
      const cheek=bell((s-.041)/.022)*bell((y+.027)/.024);
      const occlusion=f<0?0:.23*bell((s-eyeX)/.021)*bell((y-.012)/.016)+.52*bell((s-.009)/.006)*bell((y+.038)/.0038)+.16*bell(s/.02)*bell((y+.046)/.004);
      const stubble=index===0||index===2?.23*bell((y+.092)/.043):.04;
      const blush=cheek*.084;
      const hairline=[.072,.09,.065,.077][index]+.004*Math.cos(x*115)-.084*(1-f)**2;
      const blend=Math.max(0,Math.min(1,(y-hairline+.011)/.02+(f<-.33&&y>-.064?1:0)));
      const shade=tone.map((q,i)=>q*(1-occlusion-stubble+(i===0?blush:-blush*.25))*(1-blend)+blend*hairBase[i]*(.91+.13*Math.sin(19*j+y*54)));
      // Signed facial blend weight: lower lip/chin (+), brow (-).
      const face13=f>0?bell((y+.089)/.033)*bell(s/.058)-bell((s-eyeX)/.023)*bell((y-.029)/.01):0;
      return {point,shade,face13};
     });
    });
    for(let i=0;i<rings.length;i++)for(let j=0;j<n;j++){
     const row=rings[i],a=Model.sub(row[(j+1)%n].point,row[(j+n-1)%n].point);
     const h=Model.sub(rings[Math.min(rings.length-1,i+1)][j].point,rings[Math.max(0,i-1)][j].point);
     row[j].normal=Model.unit(Model.cross(a,h));
    }
    for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
     const k=(j+1)%n,A=rings[i-1][j],B=rings[i-1][k],C=rings[i][k],D=rings[i][j];
     for(const q of [A,B,C,C,D,A])a.push(...q.point,...q.normal,...q.shade,0,q.face13,b);
    }
    tube(head(0,-.127,.052),head(0,-.129,.052),.028,face,b,.001,12);
    tube(head(0,.137,-.011),head(0,.144,-.011),.037,hair,b,.001,12);
    if(index!==1)for(let j=-6;j<=6;j++){
     const x=.0096*j,fall=x*x*5,part=index===3?-.021:.013;
     const q=head(x,.083-fall,.075-fall*1.14),r=head(x+part,.115-fall,.066-fall);
     tube(q,r,.012,hair,b,.011,7);
     tube(r,head(x+part*.35,.14-fall,.011),.011,hair,b,.01,7);
     oval(...r,.011,.012,.012,hair,b,6);
    }
    const lip=['#994d40','#613627','#8a4e42','#a65948'][index];
    // Taper each feature into the skin using the same head-space surface.
    function stroke12(path,material){
     for(let i=1;i<path.length;i++){
      const [x,y,r,d]=path[i-1],[X,Y,R,D]=path[i];
      const ix=a.length;
      tube(front(x,y,d),front(X,Y,D),r,material,b,R,7);
      for(let j=ix+10;j<a.length;j+=12)a[j]=y>.02?-1:y<-.053?bell((y+.089)/.033):0;
     }
    }
    for(const f of [-1,1]){
     stroke12([[0,-.059,.0021,.0008],[f*.009,-.058,.0026,.0006],[f*.017,-.059,.002,.001],[f*.026,-.059,.0003,.0002]],lip);
     stroke12([[0,-.064,.0025,.001],[f*.012,-.063,.0024,.001],[f*.026,-.059,.0003,.0003]],lip);
     stroke12([[0,-.061,.001,.0024],[f*.012,-.061,.0009,.0028],[f*.026,-.059,.0002,.0008]],'#502c25');
     stroke12([[f*.007,-.038,.0012,.0015],[f*.011,-.037,.0017,.002],[f*.014,-.036,.0003,.001]],'#4e2c26');
     stroke12([[f*.013,.027,.0004,0],[f*.019,.028,.003,.0012],[f*.031,.03,.0036,.0012],[f*.043,.032,.0028,.0012],[f*.053,.031,.002,.0009],[f*.064,.026,.0003,0]],hair);
     // Curved, almond-shaped opening. Vertices carry a blink target on the
     // local eyelid centreline. The iris shares the surface with the sclera.
     const eyeMark=56+index,iris=rgb(['#514234','#493024','#354942','#505a62'][index]);
     const eye=(u,w)=>{
      const x=f*(eyeX+.015*u),center=.009+.001*u;
      const h=.0052*Math.sqrt(Math.max(.002,1-u*u));
      const y=center+h*w,offset=.0022+.0025*(1-u*u)*(1-w*w);
      const q=front(x,y,offset),r2=(3*u)**2+w*w;
      const N=Model.unit([-fz*f*(.35+u*.45)+fx,(w*.47-.1)*co-si,fx*f*(.35+u*.45)+fz]);
      let c=r2<.38?[.042,.041,.049]:r2<=1.56?iris:[.71,.675,.639];
      if(w>.2&&w<.52&&u>=0&&u<.15)c=[.99,.98,.94];
      if(w>.83)c=rgb(hair);
      return [...q,...N,...c,front(x,center,offset)[1],0,eyeMark];
     };
     const rows=Array.from({length:23},(_,i)=>Array.from({length:11},(_,k)=>eye(i/11-1,k/5-1)));
     for(let i=0;i<22;i++)for(let k=0;k<10;k++){
      const A=rows[i][k],B=rows[i+1][k],C=rows[i+1][k+1],D=rows[i][k+1];
      a.push(...A,...B,...C,...C,...D,...A);
     }
     oval(...head(f*.094,-.013,-.005),.014,.037,.024,face,b,8);
     tube(head(f*.092,-.007,-.005),head(f*.115,-.007,-.005),.06,black,b,.057,16);
     tube(head(f*.115,-.007,-.005),head(f*.135,-.007,-.005),.057,jet,b,.047,16);
     tube(head(f*.135,-.007,-.005),head(f*.14,-.007,-.005),.047,stripe,b,.04,16);
     tube(head(f*.14,-.007,-.005),head(f*.144,-.007,-.005),.04,jet,b,.001,16);
     const rim=Array.from({length:11},(_,i)=>head(f*.125*Math.cos(i*.15708),.032+.125*Math.sin(i*.15708),-.008));
     hose(rim,.012,black,b);
     for(let j=1;j<10;j++)oval(...rim[j],.012,.012,.012,black,b,6);
    }
    hose([head(.119,.007,.012),head(.112,-.052,.081),head(.038,-.065,.155)],.006,jet,b);
    oval(...head(.036,-.067,.155),.022,.012,.014,jet,b,6);
    }
    for(const f of [-1,1]){
     const hand=hands[+(f>0)],j12=2*index+Number(f>0);
     const arm=index===0?(f>0?12:13):32+j12,upper=24+j12,finger=40+j12;
     const shoulder=p(f*.204,sh-.035,tilt);
     let elbow=p(f*.268,sh-(index===1&&f>0?.147:.277),tilt+.092);
     if(kneel){
      // Bend the elbow around a pole outside the torso, with a fixed wrist target.
      const delta=Model.sub(hand,shoulder),len=Math.max(.001,Math.hypot(...delta));
      const axis=delta.map(n=>n/len),pole=Model.sub(elbow,shoulder);
      const along=axis.reduce((a,x,i)=>a+x*pole[i],0);
      const radial=Model.unit(pole.map((x,i)=>x-along*axis[i]));
      const bend=Math.sqrt(Math.max(.0018,.325*.325-len*len*.25));
      elbow=shoulder.map((x,i)=>x+.49*delta[i]+radial[i]*bend);
     }
     poses12.root12.set(shoulder,3*j12);
     poses12.joint12.set(elbow,3*j12);
     poses12.hand12.set(hand,3*j12);
     if(rigged13)continue;
     oval(...shoulder,.087,.083,.088,suit,upper,8);
     const seam=shoulder.map((v,i)=>v*.51+elbow[i]*.49);
     tube(shoulder,seam,.088,stripe,upper,.079,10);
     tube(seam,elbow,.079,suit,upper,.068,10);
     oval(...elbow,.076,.078,.076,index?jet:suit,upper,12);
     const wrist=hand.map((v,i)=>v*.846+elbow[i]*.154);
     tube(elbow,wrist,.064,index?jet:suit,arm,.045,14);
     tube(wrist,hand,.047,index?black:face,arm,.041);
     oval(...hand,.046,.036,.044,index?jet:face,finger,8);
     const thumb=(x,y,z)=>[hand[0]+fx*z-fz*f*x,hand[1]+y,hand[2]+fz*z+fx*f*x];
     tube(thumb(-.027,0,0),thumb(-.047,-.007,.024),.014,index?black:face,finger,.012,6);
     tube(thumb(-.047,-.007,.024),thumb(-.035,-.024,.035),.012,index?black:face,finger,.009,6);
     for(let j=0;j<4;j++){
      const a=(j-1.5)*.016;
      const tip=(v,dy)=>[hand[0]-fz*a+fx*v,hand[1]+dy,hand[2]+fx*a+fz*v];
      const kn=tip(.035,.006),joint=tip(index?.043:.055,.001),dist=tip(index?.039:.068,index?-.019:-.009);
      const last=tip(index?.022:.072-j*.002,index?-.031:-.024),skin=index?black:face;
      tube(kn,joint,.0095,skin,finger,.009,6);
      tube(joint,dist,.009,skin,finger,.008,6);
      tube(dist,last,.008,skin,finger,.006,6);
      tube(last,tip(index?.018:.074-j*.002,index?-.032:-.027),.006,skin,finger,.0004,6);
     }
    }

   }
   if(d.crew){
    staff(desk,-4.018,0,0,[[desk-.119,1.094,-4.552],[desk+.113,1.094,-4.552]]);
    if(l[10]>=2){
     const z=rowZ-.836;
     // Pressure gauge with valve line, dial and pointer.
     const h=[-3.823,.675,z];
     staff(-3.316,z,-Math.PI/2,2,[h,[-3.787,.804,z-.166]],true);
     ring(-3.751,.84,z-.166,.065,0,.044,black,0,0,14);
     ring(-3.728,.84,z-.166,.053,0,.005,chalk,0,0,14);
     tube([-3.724,.84,z-.166],[-3.724,.869,z-.147],.004,black);
     hose([[-3.797,.858,z-.164],[-3.844,.841,z-.084],h,[-3.874,.668,z]],.009,black);
    }
    if(l[10]>=3){
     staff(3.382,-1.211,-1.725,1,[[3.047,.995,-1.068],[3.316,1.551,-1.344]]);
    }
    if(l[10]>=4&&d.car){
     const f=d.facing===1?-1:1,A=[.964,.309,2.462*f],B=[1.136,.553,2.654*f];
     staff(1.397,2.619*f,-Math.PI/2,3,f>0?[B,A]:[A,B],true);
     tube(A,B,.016,metal,10);
     tube(B,[1.199,.619,2.645*f],.024,black);
     tube(A,[.856,.188,2.464*f],.021,black);
    }
   }
   // The opening faces a pit apron and grandstand.
   box(0,1.416,10.1,24,3.8,.16,'#728599',2);box(0,1.56,8.66,22,2.38,.95,'#505966');
   box(0,2.881,8.66,22,.086,2.44,metal);
   for(let i=-9;i<=9;i++){box(i,1.57,8.118,.973,1.95,.11,'#8899a3');box(i,1.62,8,.046,2.089,.081,black)}
   box(0,.344,7.65,23,.69,.094,metal);box(0,.037,6.44,21,.01,.096,lit);
   contact13=contact;static13=new Float32Array(a);
   people13=new Float32Array(actors13.reduce((sum,x)=>sum+x.rig.mesh.indices.length*12,0));
   if(!gl)return;
   gl.activeTexture(gl.TEXTURE0+13);gl.bindTexture(gl.TEXTURE_2D,contacts);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,dim,dim,0,gl.RED,gl.UNSIGNED_BYTE,contact);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.bindBuffer(gl.ARRAY_BUFFER,vb);
   if(people13.length){
    gl.bufferData(gl.ARRAY_BUFFER,static13.byteLength+people13.byteLength,gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,static13);
   }else gl.bufferData(gl.ARRAY_BUFFER,static13,gl.STATIC_DRAW);
   count=(static13.length+people13.length)/12
  }
  return (d,eye,F,R,U,lx,ly,clock,w,h,capture,linear=false)=>{
   if(traceId!==d.trace){traceId=d.trace;traceKey++}
   const key=JSON.stringify([d.team,d.driver,d.no,d.pit,d.paint,d.second,d.trim,d.wall,d.finish,d.floor,d.lights,d.display,d.cab,d.table,d.rack,d.logo,d.flag,d.crew,d.number,d.name,d.palmares,d.cfg,d.car,d.facing,d.tire,traceKey]);
   if(key!==last){build(d);last=key}
   if(!gl)clock=eye;
   if(actors13.length&&clock!==clock13){
    clock13=clock;let offset=0;
    for(const a of actors13){
     const near=!gl||(a.x-eye[0])**2+(a.z-eye[2])**2<4.8**2;
     const {data,indices}=a.rig.sample(clock,near);
     for(let i=0;i<indices.length;i++){
      const u=indices[i]*12;
      for(let j=0;j<9;j++)people13[offset++]=data[u+j];
      people13[offset++]=data[u+10];people13[offset++]=data[u+11];people13[offset++]=60;
     }
    }
    if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferSubData(gl.ARRAY_BUFFER,static13.byteLength,people13)}
   }
   if(!gl)return {mesh:static13,texture:board13,contacts:contact13,personMesh:people13,poses12};
   gl.useProgram(p);gl.bindVertexArray(m);gl.activeTexture(gl.TEXTURE0+12);gl.bindTexture(gl.TEXTURE_2D,map);gl.uniform1i(loc.board,12);gl.uniform1i(loc.polish,6);gl.uniform2f(loc.glassSize,w,h);gl.uniform1f(loc.capture,+!!capture);gl.uniform1f(loc.linear11,+linear);
   gl.activeTexture(gl.TEXTURE0+13);gl.bindTexture(gl.TEXTURE_2D,contacts);gl.uniform1i(loc.contacts,13);
   for(const [k,value]of Object.entries({eye,F,R,U}))gl.uniform3fv(loc[k],value);
   const s=(.75+.25*d.light/100)*(.89+d.pit[7]*.033),b=(d.temp-5300)/5000;
   for(const k in poses12)gl.uniform3fv(loc[k],poses12[k]);
   gl.uniform3f(loc.light,s*(1-b*.19),s,s*(1+b*.42));gl.uniform1f(loc.hasCar,+d.car);
   gl.uniform1f(loc.gloss,[.85,.11,.45][d.finish]);gl.uniform1f(loc.clock,clock);gl.uniform2f(loc.lens,lx,ly);
   gl.drawArrays(gl.TRIANGLES,0,count);gl.bindVertexArray(null);return count/3
  }
 }
 // A team deploys one crew for both drivers. The distance filter also applies
 // when the player passes a rival's pit box without ordering a stop.
 function servicing(s,c){
  if(!c.pit||c.out||c.boxQueue||c.boxPass||!Number.isFinite(c.boxD)||
     c.job?.sg&&c.pit!==1||c.service?.[0]?.kind==='SG'||c.pit===1&&s.control.boxes[c.team])return false;
  const d=c.d-c.boxD;
  return d>=-18&&d<6.5&&Math.abs(Racing.delta(c.boxD,s.me.d,s.t.length))<85;
 }
 const crewColours=['#fe870e','#d22631','#19253d','#172529','#103591','#075548','#d6d8db','#26364f','#1553a8','#9f1a32'];
 const lining=['#213341','#291923','#ec3646','#14dbb7','#3a99d4','#bbdf1a','#d63139','#f4f5f7','#ed95c8','#232735'];
 // Stream articulated cylinders directly into a growable typed array. A
 // service needs thousands of triangles but no extra WebGL draw calls.
 function batch(){
  let data=new Float32Array(0),used=0;
  const arcs=[];
  function reserve(n){
   if(used+n<=data.length)return;
   const a=new Float32Array(Math.max(used+n,2*data.length,262144));
   a.set(data);data=a;
  }
  function rod(a,b,r,col,mat,n,end){
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],len=Math.hypot(x,y,z);
   if(len<1e-6)return;
   reserve(n*72);
   const dx=x/len,dy=y/len,dz=z/len;
   const ax=Math.abs(dy)>.91?dy:-dz,ay=Math.abs(dy)>.91?-dx:0,az=Math.abs(dy)>.91?0:dx;
   const normal=1/Math.hypot(ax,ay,az),ux=ax*normal,uy=ay*normal,uz=az*normal;
   const vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux;
   const rgb=Model.rgb(col),ratio=(r-end)/len,inv=1/Math.hypot(1,ratio);
   const arc=arcs[n]??=Array.from({length:n+1},(_,i)=>[Math.cos(2*i*Math.PI/n),Math.sin(2*i*Math.PI/n)]);
   let px=ux,py=uy,pz=uz;
   for(let j=1;j<=n;j++){
    const C=arc[j][0],S=arc[j][1],qx=ux*C+vx*S,qy=uy*C+vy*S,qz=uz*C+vz*S;
    for(let k=0;k<6;k++){
     const close=k===0||k===4||k===5,last=k>=2&&k<5;
     const u=close?px:qx,v=close?py:qy,w=close?pz:qz,o=last?b:a,R=last?end:r;
     data[used++]=o[0]+u*R;data[used++]=o[1]+v*R;data[used++]=o[2]+w*R;
     data[used++]=(u+dx*ratio)*inv;data[used++]=(v+dy*ratio)*inv;data[used++]=(w+dz*ratio)*inv;
     data[used++]=rgb[0];data[used++]=rgb[1];data[used++]=rgb[2];
     data[used++]=mat;data[used++]=close?0:1;data[used++]=last?1:0;
    }
    px=qx;py=qy;pz=qz;
   }
  }
  // The pit box has one reusable skeleton for each member of the player crew.
  // Only resubmit the packed triangle stream during service.
  const crew13=new Map();
  function cloth13(key,pose,suit,trim,t,axes,near){
   let rig=crew13.get(key);
   if(!rig){rig=People13.pit(pose,suit,trim);crew13.set(key,rig)}
   // Reuse the most recent world-space mesh if all anchors stayed put.
   // Never defer a moving hand, a rewind or a change of station.
   const old=rig.pose13,dt=t-rig.time13;
   if(old&&dt>=0&&dt<(near?.029:.046)&&rig.near13===near){
    const moved=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2])>.002;
    if(!moved(old.root,pose.root)&&!moved(old.arms[0].wrist,pose.arms[0].wrist)&&
       !moved(old.arms[1].wrist,pose.arms[1].wrist)&&!moved(old.legs[0].ankle,pose.legs[0].ankle)&&
       !moved(old.legs[1].ankle,pose.legs[1].ankle)&&!moved(axes[3],rig.origin13)){
     reserve(rig.world13.length);data.set(rig.world13,used);used+=rig.world13.length;return;
    }
   }
   rig.pose13=pose;rig.near13=near;rig.time13=t;rig.origin13=axes[3];
   const {indices,data:mesh}=rig.update(pose,t,near);
   const start=used;
   const [A,B,C,P]=axes;
   reserve(indices.length*12);
   for(let i=0;i<indices.length;i++){
    const u=indices[i]*12;
    for(let j=0;j<3;j++)data[used++]=P[j]+A[j]*mesh[u]+B[j]*mesh[u+1]+C[j]*mesh[u+2];
    for(let j=0;j<3;j++)data[used++]=A[j]*mesh[u+3]+B[j]*mesh[u+4]+C[j]*mesh[u+5];
    data[used++]=mesh[u+6];data[used++]=mesh[u+7];data[used++]=mesh[u+8];
    data[used++]=24;data[used++]=mesh[u+10];data[used++]=mesh[u+11];
   }
   rig.world13??=new Float32Array(indices.length*12);
   rig.world13.set(data.subarray(start,used));
  }
  const stream={rod,cloth13};
  return (base,s,cars)=>{
   used=0;reserve(base.length);data.set(base);used=base.length;
   for(const c of cars)service(stream,s,c);
   return data.subarray(0,used);
  };
 }
 function service(m,s,c){
  const t=s.t,stopped=c.pit===2,depart=c.pit===3;
  const d=stopped?c.d:c.boxD,x=stopped?c.x:t.at(d).half+6.65;
  const a=t.sample(d,x),{unit,cross}=Model;
  const Z=unit([a.dx,a.slope||0,a.dz]),X=unit(cross(Z,[0,1,0])),Y=cross(X,Z);
  const xx=X.map((v,i)=>v*Math.cos(a.bank)+Y[i]*Math.sin(a.bank)),yy=cross(xx,Z);
  const at=([u,v,w])=>[a.x+u*xx[0]+v*yy[0]+w*Z[0],a.y+u*xx[1]+v*yy[1]+w*Z[1]+.009,a.z+u*xx[2]+v*yy[2]+w*Z[2]];
  const suit=crewColours[c.team],trim=lining[c.team],rubber='#13181e',carbon='#24282e',chrome='#b4bcc8',helmet='#363c4d';
  const phase=PitLane.animation(c),D=c.design;
  const sat=n=>Math.max(0,Math.min(1,n));
  const q=depart?1:phase.progress;
  const far=!c.player&&Math.abs(Racing.delta(c.boxD,s.me.d,t.length))>28;
  const rod=(A,B,r,col,r2=r,n=5,mat=4)=>m.rod(at(A),at(B),r,col,mat,far?4:n,r2);
  const bulb=(x,y,z,w,h,col,n=6)=>{
   rod([x,y-h,z],[x,y+.27*h,z],w*.43,col,w,n);
   rod([x,y+.27*h,z],[x,y+h,z],w,col,.006,n);
  };
  const exit=depart?sat((c.d-d)/5):0;
  const ease=v=>{const u=sat(v);return u*u*(3-2*u)};
  const step=depart?.26+.48*ease(exit):stopped?.26*ease((q-.84)/.16)+.13*(1-ease(q/.11)):.13+.25*ease((d-c.d)/5);
  const height=(x,z)=>phase.lift-(c.body.h||0)-z*(c.body.pitch||0)-x*(c.body.roll||0);
  const green=depart?'#43fd8d':'#ff3523';
  // The lights cannot turn green while waiting for a safe gap.
  rod([2.71,0,3.55],[2.71,2.19,3.55],.055,carbon);
  rod([2.71,2.18,3.55],[.08,2.18,3.55],.051,chrome);
  rod([.08,2.18,3.55],[.08,1.63,3.55],.047,carbon);
  rod([.08,1.61,3.53],[.08,1.61,3.36],.175,carbon,.175,10);
  rod([.08,1.61,3.36],[.08,1.61,3.34],.127,green,.001,10,31);
  // Local facing vector, bent knee and reach to the grip. The hands use the
  // same points as the gun handles, jack bars and sidewalls rather than a loop.
  let member=0;
  function person(x,z,fx,fz,hands,stand=false,operator=false){
   // Use fixed body dimensions per crew member, independent of the tool path.
   const id=++member+c.team*19,wide=1+.052*Math.sin(2.39*id);
   const reachX=.5*(hands[0][0]+hands[1][0])-x,reachZ=.5*(hands[0][2]+hands[1][2])-z;
   const reach=fx*reachX+fz*reachZ;
   const lean=Math.min(.135,Math.max(-.054,(reach-.46)*.58));
   const shift=Math.max(-.101,Math.min(.101,(fz*reachX-fx*reachZ)*.35));
   const settle=ease(step/.22),dip=lean*.34+.021*Math.sin(settle*Math.PI);
   const h=(stand?1.236:.781)*(1+.037*Math.cos(1.91*id))-dip;
   const hip=(stand?.82:.38)-.54*dip;
   const p=(u,v,f)=>{
    const w=ease((v-.29)/(h-.29));
    u+=shift*w;f+=lean*w;
    return [x+fz*u+fx*f,v,z-fx*u+fz*f];
   };
   const head=p(0,h+.195,.212);
   const skin13=c.player&&!!globalThis.People13,legs=[];
   if(!skin13){
   rod(p(0,hip-.08,-.065),p(0,h,.135),.175*wide,suit,.227*wide,7);
   rod(p(0,h-.12,.067),p(0,h-.062,.098),.218*wide,trim,.226*wide,7);
   rod(p(0,h,.135),p(0,h+.072,.153),.227*wide,suit,.073,7);
   }
   if(far)bulb(...head,.142,.171,helmet,8);
   else{
    // Chin piece, visor gasket, impact shell and earpieces. The diameter
    // narrows at each end, with a small forward slant at the chin bar.
    rod(p(0,h+.033,.223),p(0,h+.081,.233),.081,carbon,.124,9);
    rod(p(0,h+.081,.233),p(0,h+.159,.218),.124,helmet,.143,10);
    rod(p(0,h+.159,.218),p(0,h+.242,.21),.144,'#122132',.141,10,14);
    rod(p(0,h+.242,.21),p(0,h+.298,.203),.141,helmet,.112,10);
    rod(p(0,h+.298,.203),p(0,h+.331,.201),.112,suit,.061,10);
    rod(p(0,h+.331,.201),p(0,h+.338,.201),.061,suit,.001,10);
    rod(p(0,hip+.032,-.025),p(0,hip+.089,.001),.181*wide,carbon,.184*wide,8);
   }
   if(!far){
    rod(p(0,h+.237,.213),p(0,h+.253,.209),.144,trim,.139,10);
    rod(p(.082,h-.27,-.119),p(.082,h-.11,-.094),.044,carbon);
    rod(p(.082,h-.11,-.094),p(.082,h+.02,-.067),.009,rubber);
   }
   for(const side of [-1,1]){
    // Alternate the weight transfer while clearing the wheel. Blend the
    // stepping heel into its planted end position without translating the toe.
    const travel=ease((settle-(side>0?.46:0))/.54);
    const lift=Math.sin(Math.PI*travel),stride=.22*(settle-travel);
    const heelF=(stand?.14*side:side<0?-.224:.142)+stride;
    const heel=p(side*.162,.097+.056*lift,heelF);
    const pelvis=p(side*.091,hip,.001);
    const dx=heel[0]-pelvis[0],dy=heel[1]-pelvis[1],dz=heel[2]-pelvis[2];
    const d2=Math.max(.001,dx*dx+dy*dy+dz*dz),d=Math.sqrt(d2);
    const bias=stand?0:side<0?-.72:.24;
    const axis=(fx*dx+bias*dy+fz*dz)/d2;
    const legax=fx-axis*dx,legay=bias-axis*dy,legaz=fz-axis*dz;
    const h2=Math.min(d-.02,Math.max(.02,(d2+.422**2-.41**2)/2/d));
    const legbend=Math.sqrt(Math.max(.001,.422**2-h2*h2))/Math.max(.0001,Math.hypot(legax,legay,legaz));
    const k=[pelvis[0]+dx*h2/d+legax*legbend,hip+dy*h2/d+legay*legbend,pelvis[2]+dz*h2/d+legaz*legbend];
    k[1]=Math.max(k[1],.106+.035*lift);
    if(!skin13){rod(pelvis,k,.101,suit,.082);rod(k,heel,.086,carbon,.067)}
    const toe=p(side*.162,.056+.042*lift,heelF+(!stand&&side<0?-.133:.164));
    if(!skin13)rod(heel,toe,.081,rubber,.057);
    if(!far){
     rod([heel[0],heel[1]-.067,heel[2]],[toe[0],toe[1]-.027,toe[2]],.026,trim,.023,5);
     bulb(...toe,.057,.054,rubber,6);
    }
    if(skin13){
     legs.push({hip:pelvis,knee:k,ankle:heel,toe});
     rod(p(side*.119,h+.185,.207),p(side*.151,h+.185,.207),.048,carbon,.041,6);
     rod(p(side*.151,h+.185,.207),p(side*.155,h+.185,.207),.041,trim,.001,6);
     continue;
    }
    const hand=hands[+(side>0)],shoulder=p(side*.193,h-.054,.114);
    // Law-of-cosines midpoint for an equal-length two-link chain. Project
    // the bend preference off the reach vector; out-of-range reaches extend.
    const [ax,ay,az]=hand.map((u,i)=>u-shoulder[i]);
    const len2=ax*ax+ay*ay+az*az;
    const dot=(side*fz*ax-.8*ay-side*fx*az)/Math.max(.000001,len2);
    const ex=side*fz-dot*ax,ey=-.8-dot*ay,ez=-side*fx-dot*az;
    const bend=Math.sqrt(Math.max(0,(.324*wide)**2-len2*.25))/Math.max(.0001,Math.hypot(ex,ey,ez));
    const elbow=[shoulder[0]+.5*ax+ex*bend,shoulder[1]+.5*ay+ey*bend,shoulder[2]+.5*az+ez*bend];
    rod(shoulder,elbow,.084,suit,.069);rod(elbow,hand,.067,suit,.047);
    rod(hand,hand.map((u,i)=>u+.3*(elbow[i]-u)),.052,rubber,.054);
    if(!far){
     rod(shoulder,shoulder.map((u,i)=>u+.31*(elbow[i]-u)),.085,trim,.079);
     bulb(...elbow,.073,.076,suit,6);
     bulb(...hand,.049,.049,rubber,6);
     if(c.player){
      const atGrip=(a,b,r)=>[hand[0]+fz*a+fx*r,hand[1]+b,hand[2]-fx*a+fz*r];
      for(let n=0;n<4;n++){
       const a=(n-1.5)*.018;
       const base=atGrip(a,.027,.014),joint=atGrip(a,.028,.041),tip=atGrip(a,-.005,.054);
       rod(base,joint,.011,rubber,.0098,4);
       rod(joint,tip,.0098,carbon,.009,4);
       rod(tip,atGrip(a,-.021,.036),.009,rubber,.007,4);
      }
      rod(atGrip(side*.03,-.018,.007),atGrip(side*.044,-.022,.042),.015,rubber,.01,5);
     }
     bulb(...k,.088,.098,carbon,6);
     rod(p(side*.119,h+.185,.207),p(side*.151,h+.185,.207),.048,carbon,.041,6);
     rod(p(side*.151,h+.185,.207),p(side*.155,h+.185,.207),.041,trim,.001,6);
    }
   }
   if(skin13){
    const pose=People13.pitPose({p,fx,fz,h,hip,wide,legs,hands,id,team:c.team},s.time);
    const active=stand||operator;
    m.cloth13(id,pose,suit,trim,s.time,[xx,yy,Z,at([0,0,0])],active);
   }
  }
  function wheel(side,cx,y,z,w,col){
   const point=dx=>[side*(cx+dx),y,z];
   const n=far?6:20;
   rod(point(-w+.031),point(w-.031),.356,rubber,.356,n);
   for(const face of [-1,1]){
    rod(point(face*(w-.031)),point(face*(w-.008)),.356,rubber,.347,n);
    rod(point(face*(w-.008)),point(face*(w+.007)),.347,rubber,.312,n);
    rod(point(face*(w+.007)),point(face*(w+.008)),.312,col,.298,n);
    rod(point(face*(w+.008)),point(face*(w+.012)),.298,carbon,.24,n);
    rod(point(face*(w+.012)),point(face*(w+.016)),.24,chrome,.226,n);
    rod(point(face*(w+.016)),point(face*(w+.001)),.226,'#383b3e',.055,n);
    rod(point(face*(w+.001)),point(face*(w+.006)),.055,chrome,.032,10,14);
    rod(point(face*(w+.006)),point(face*(w+.008)),.032,carbon,.001,10);
   }
  }
  for(const side of [-1,1]){
   for(const front of [true,false]){
    const j=(front?0:2)+Number(side>0),w=c.wheels[j];
    const z=(front?1.74:-1.82)+(front?.5:-.5)*(D.wb-3.56);
    const axle=(front?D.tf:D.tr)+(w.shift||0)+(w.bend||0)+(w.arm<.16?.127:0);
    const y=.356+height(side*axle,z)+(w.travel||0)-(w.flex||0)-(!phase.newTyre&&w.puncture?.084*(1-w.pressure/w.nominal):0);
    const width=front?.1775:.225;
    // Recess at the centre of the cover is 22 mm. The nut profile reaches
    // .542 of the full rim width (same profile as Model.formula).
    const seat=width*1.084-.022;
    const reach=1-phase.gun,gx=axle+seat+.825*reach+step;
    const pt=(u,v=0,delta=0)=>[side*(gx+u),y+v,z+delta];
    rod(pt(0),pt(.12),.043,chrome,.048,7);
    rod(pt(.106),pt(.327),.065,phase.gun>.88?trim:carbon,.079,7);
    rod(pt(.284),pt(.295,-.147),.033,rubber);
    const A=pt(.115,-.046),B=pt(.29,-.087);
    if(!far){
     const spin=(q<.4?-1:1)*s.time*39*phase.gun;
     const notch=u=>pt(u,.046*Math.cos(spin),.046*Math.sin(spin));
     rod(notch(.025),notch(.095),.006,rubber);
     rod(pt(.112),A,.028,carbon);rod(pt(.295,-.143),pt(.34,-y+.026),.014,chrome);
     rod(pt(.34,-y+.026),[side*2.72,.024,z+.33],.016,rubber);
     rod([side*2.72,.024,z+.33],[side*2.76,.024,z+.91],.016,rubber);
    }
    person(side*(gx+.635),z,-side,0,[A,B],false,true);
    if(far)continue;
    // At q=.345 and .535 the carried wheel is coincident with the detachable
    // assembly in the vehicle shader. Old and new wheels move to opposite sides.
    for(const used of [true,false]){
     const handoff=used?sat((q-.345)/.122):1-sat((q-.412)/.123);
     const plane=used?-1:1;
     const cx=axle+(handoff>0?.48+.16*handoff:phase.detach)+step;
     const cz=z+plane*.871*handoff;
     const cy=y+(.42-y)*handoff;
     const carried=used?q>=.345:q<.535;
     const i=used?(c.job?.previousTyre??c.tire):c.pitTire>=0?c.pitTire:c.tire;
     if(carried)wheel(side,cx,cy,cz,width,Grid.tires[i][2]);
     // Blend the reach into the sidewall instead of snapping the hands
     // between their parked and carrying positions.
     const active=used?ease((q-.036)/.113):1-ease((q-.672)/.11);
     const hx=(1.34+step)*(1-active)+(cx+width*.64)*active,hz=(z+plane*.595)*(1-active)+cz*active;
     const hands=[0,1].map(j=>[side*hx,cy+(j?.201:-.117),hz+plane*(j?.279:.33)]);
     if(side*plane<0)hands.reverse();
     person(side*(1.40+.27*handoff+step),z+plane*(.77+.49*handoff),-side*.66,-plane*.751,hands);
    }
   }
   // Nose and rear crash structure receive the jack at the same height as
   // the chassis rig. Pull both jacks clear before a release is granted.
   const front=side>0,jack=phase.jack,jz=(front?2.50:-2.426)+side*.78*(1-jack);
   const x=(front?1.48:1.17)*(1-jack),jy=(front?.092:.133)+height(0,jz);
   const A=[x,.062,jz+.43*side],B=[x,jy-.022,jz],H=[x,.91-.19*phase.lift/.105,jz+1.07*side];
   rod(A,B,.042,chrome,.043);rod(A,H,.036,chrome);
   for(const f of [-1,1]){
    rod([x+f*.165,.062,A[2]],[x+f*.238,.062,A[2]],.063,rubber,.063,7);
   }
   const bars=[-1,1].map(f=>[x+f*.205,H[1],H[2]]);
   rod(...bars,.032,rubber);rod([x-.182,B[1],jz],[x+.182,B[1],jz],.021,trim);
   person(x,jz+side*1.50,0,-side,front?[bars[1],bars[0]]:bars,true);
   if(!far){
    const grip=.754+step;
    person(side*(1.281+step),-.151,-side,0,[-.18,.18].map(u=>[side*grip,.618+phase.lift,-.13+u*side]),true);
    if(c.job?.wing||c.flapDelta){
     const target=[side*(.77+step),.216+phase.lift,2.51];
     rod(target,[target[0],target[1]+.24,2.57],.019,chrome);
     person(side*(1.271+step),2.834,-side,0,[target,[target[0],target[1]+.24,2.57]]);
    }
   }
  }
 }
 return {create,servicing,batch};
})();
