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
 out vec3 n,w,col,uv;
 void main(){
  w=pos;n=normal;col=albedo;uv=mark;
  if(mark.z>=5.0&&mark.z<9.0){
   float phase=clock*1.4+mark.z*3.2;
   float hinge=smoothstep(.75,1.68,pos.y);
   w.x+=.049*sin(phase)*hinge;w.z+=.079*cos(phase*.84)*hinge;
   if(mark.z>7.)w.y+=.07*sin(phase*1.81)*hinge;
  }
  vec3 q=w-eye;float z=dot(q,F);
  gl_Position=vec4(dot(q,R)*lens.x,dot(q,U)*lens.y,z*1.000156-.124,z);
 }`;
 const fs=`#version 300 es
 precision highp float;
 in vec3 n,w,col,uv;out vec4 outColor;
 uniform sampler2D board,polish;
 uniform vec2 glassSize;
 uniform float capture;
 uniform vec3 light,eye;uniform float gloss,hasCar;
 void main(){
  vec3 c=col,view=normalize(eye-w);float kind=round(uv.z);
  vec3 N=gl_FrontFacing?n:-n;N=faceforward(N,-view,N);
  float edge=1.-abs(dot(N,view));float ao=mix(.63,1.,smoothstep(0.,.85,w.y));
  float bounce=.50+.27*max(0.,N.y)+.20*max(0.,dot(N,normalize(vec3(-.5,.45,.76))))+.105*edge;
  float lights=.11*max(0.,1.-length(w.xz)*.13)+.08*cos(w.z*1.52);
  c*=light*(bounce+lights)*ao;
  if(kind==1.){
    vec2 tile=abs(fract(w.xz*.75)-.5);float seam=1.-smoothstep(.002,.002+fwidth(w.x)*.84,.5-max(tile.x,tile.y));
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
    c+=vec3(.011*(fract(sin(dot(floor(w.xz*540.),vec2(17.6,73.2)))*8733.)-.5));
  }else if(kind==2.)c=light*col;
  else if(kind==3.)c=texture(board,vec2(1.-uv.x,uv.y)).rgb;
  else if(kind==4.){
    float f=dot(w,vec3(1.,1.,1.))*685.;
    c*=.93+.07*cos(f)*(1.-smoothstep(.2,2.,fwidth(f)));
  }
  if(kind==0.||kind>4.){
    float s=pow(max(0.,dot(reflect(-view,N),normalize(vec3(-.42,.82,.62)))),22.);
    c+=vec3(.15,.17,.19)*s*ao;
    c*=.83+.17*smoothstep(0.,.3,abs(w.y-2.17));
   }
   if(kind==9.)c+=vec3(.46,.42,.27)*(.14+.64*pow(abs(sin(w.x*19.+w.z*8.+view.x*3.)),6.));
   outColor=vec4(c,1.);
 }`;
 function create(gl,allocate){
  const p=allocate('Program'),m=allocate('VertexArray'),vb=allocate('Buffer'),map=allocate('Texture');
  for(let [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const x=gl.createShader(type);gl.shaderSource(x,src);gl.compileShader(x);
   if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));
   gl.attachShader(p,x);gl.deleteShader(x)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const loc={};for(let k of 'eye F R U lens clock light gloss board hasCar polish glassSize capture'.split(' '))loc[k]=gl.getUniformLocation(p,k);
  let count=0,last='',traceId=null,traceKey=0;
  gl.bindVertexArray(m);gl.bindBuffer(gl.ARRAY_BUFFER,vb);
  for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,12*i)}
  gl.bindVertexArray(null);
  const palette=new Map();
  const rgb=hex=>{if(!palette.has(hex))palette.set(hex,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));return palette.get(hex)};
  function build(d){
   palette.clear();
   const a=[],l=d.pit,t=Grid.teams[d.team],metal='#929baa',black='#0e1116',rubber='#1e2126',trim=d.trim,accent=d.paint,panel=d.wall===0?'#383d46':d.wall===1?'#9ba1a8':'#20232a',chalk='#d1d7df',lit='#fffdf9';
   const v=(q,n,c,b,u,z)=>a.push(...q,...n,...rgb(c),u,z,b);
   function quad(A,B,C,D,n,c,b=0,r=0){
    let y=.001+r/4,h=(r+1)/4-.001;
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
     let X=Math.cos((j+.5)*Math.PI*2/n),Y=Math.sin((j+.5)*Math.PI*2/n);
     quad(q(j,A,-H/2),q(j+1,A,-H/2),q(j+1,A,H/2),q(j,A,H/2),axis===0?[0,X,Y]:axis===1?[X,0,Y]:[X,Y,0],c,b);
     for(let h of [-1,1])quad(q(j,A,h*H/2),q(j+1,A,h*H/2),q(j+1,B,h*H/2),q(j,B,h*H/2),axis===0?[h,0,0]:axis===1?[0,h,0]:[0,0,h],c,b)
    }
   }
   const sign=(x,y,z,width,height,row=0)=>quad([x+width/2,y-height/2,z],[x-width/2,y-height/2,z],[x-width/2,y+height/2,z],[x+width/2,y+height/2,z],[0,0,1],lit,3,row);
   // Back wall and right return use the sign atlas, in local bay space.
   const wallSign=(y,z,W,H,row)=>quad([4.891,y-H/2,z+W/2],[4.891,y-H/2,z-W/2],[4.891,y+H/2,z-W/2],[4.891,y+H/2,z+W/2],[-1,0,0],lit,3,row);
   const cv=document.createElement('canvas');cv.width=1024;cv.height=1024;const ctx=cv.getContext('2d');
   ctx.fillStyle='#14171c';ctx.fillRect(0,0,1024,1024);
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
   for(let r=2;r<4;r++){
    let y=256*r;
    ctx.fillStyle='#17202a';ctx.fillRect(0,y,1024,256);ctx.fillStyle=trim;ctx.font='bold 39px Arial';
    ctx.fillText(r===2?(d.trace?'TELEMETRY     •     CAR ':'SAMPLE     •     CAR ')+d.no:'PIT   /   SYSTEM CHECK',24,y+49);
    for(let k=0;k<5;k++){ctx.fillStyle='#2a3541';ctx.fillRect(25,y+67+37*k,968,2)}
    for(let j=0;j<3;j++){
     ctx.strokeStyle=[accent,'#6beece','#e3bd6f'][j];ctx.lineWidth=4;ctx.beginPath();
     for(let i=0;i<=180;i++){
      let value=d.trace?.[i]?.[j];if(!Number.isFinite(value))value=.5+.27*Math.sin(i*.073*(1+j)+j)+.14*Math.cos(i*.6);
      ctx.lineTo(30+i*5.36,y+219-128*value)
     }ctx.stroke()
    }
   }
   gl.activeTexture(gl.TEXTURE0+12);gl.bindTexture(gl.TEXTURE_2D,map);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);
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
   for(let i=0;i<3+Math.min(5,l[5]);i++){
    const x=(i-(2+l[5])*.5)*1.156;
    box(x,.508,-4.816,1.125,.924,.684,d.cab===1?black:d.cab===2?d.second:'#29313a');
    for(let j=0;j<3+l[0];j++){
     const y=.175+.73*j/(2+l[0]);
     box(x,y,-4.469,1.072,.537/(2+l[0]),.034,j===2?accent:rubber);
     box(x,y+.024,-4.44,.621,.017,.022,metal)
    }
    box(x,1.,-4.782,1.162,.073,.806,d.table===1?d.second:d.table===2?black:metal);
   }
   for(let i=0;i<l[9]+1;i++){
    const x=(i-l[9]*.5)*(d.display===2?1.21:1.12),y=d.display===1?1.36+(i%2)*.47:1.634;
    box(x,y,-4.961,1.087,.593,.12,black);sign(x,y,-4.893,.99,.536,2+i%2);
    box(x,1.3,-5.038,.055,.62,.035,metal);
   }
   for(let i=0;i<l[3];i++){
    box(4.36,1.42,-2.5+1.04*i,.15,.556,.947,black);
    const z=-2.5+1.04*i;
    quad([4.271,1.17,z+.44],[4.271,1.17,z-.44],[4.271,1.67,z-.44],[4.271,1.67,z+.44],[-1,0,0],chalk,3,2+i%2);
    box(4.511,.492,z,.68,.951,.983,rubber);
    box(4.119,.964,z,.51,.056,.977,metal);
    box(4.09,1.005,z,.21,.036,.45,black)
   }
   for(let i=0;i<l[2];i++){box(3.986,1.127,-2.647+i*.22,.19,.235,.155,black);box(3.885,1.13,-2.647+i*.22,.012,.19,.134,i%2?accent:chalk)}
   for(let i=0;i<l[4];i++){box(2.53+i*.14,1.18,-4.716,.102,.276,.235,metal);box(2.53+i*.14,1.25,-4.594,.068,.044,.009,accent,2)}
   // Compound rack and wheeled service carts.
   const rowZ=d.rack===1?1.03:-1.14;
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
     ring(-4.23,y,z+.194,.308,.3,.004,i?'#f9f9ed':'#ddc550',2)
    }
   }
   for(let j=0;j<l[1];j++){
    const x=2.694+j*.292;
    ring(x,.521,-3.645,.121,0,1.039,metal,1);ring(x,.991,-3.645,.124,.105,.092,j%2?accent:trim,1);
    ring(x,1.101,-3.645,.051,0,.132,black,1)
   }
   for(let j=0;j<l[10];j++){const x=3.768-j*.274;
    box(x,1.314,-4.658,.223,.13,.238,accent);box(x,1.211,-4.659,.221,.091,.236,black)}
   for(let j=0;j<l[11];j++){let z=3.58-j*.618;
    box(-4.584,.29,z,.696,.46,.588,rubber);box(-4.893,.663,z,.155,.574,.592,black);box(-4.52,.523,z,.625,.077,.586,accent)}
   // Overhead air lines, connectors and inspection lights for the larger service bays.
   if(l[1]>=3)for(let f of [-1,1]){
    const x=f*1.247;
    box(x,3.22,.017,.077,.089,6.62,metal);box(x,3.31,-2.85,.091,.646,.085,black);
    box(x,3.31,2.85,.091,.646,.085,black);
    for(let z of [-2.08,2.05]){
     box(x,3.162,z,.132,.146,.328,accent);box(x,3.045,z,.054,.165,.06,rubber);
     if(l[1]>=4){
      for(let i=0;i<35;i++)ring(x,2.98-.016*i,z,.056,.044,.018,i%3===1?rubber:metal,1,0,10);
      ring(x,2.31,z,.022,.009,.256,black,1);
      ring(x,2.129,z,.041,0,.118,accent,1)
     }
    }
   }
   if(l[8]>=4)for(let f of [-1,1])for(let j=-4;j<=4;j++){
    box(4.87*f,1.092,j*1.177,.019,1.876,.012,d.trim,2);
    if(l[8]>=5)box(4.87*f,3.15,j*1.177,.09,.08,1.161,trim,2)
   }
   if(l[4]>=4){
    const x=2.24,z=-3.21;box(x,.52,z,.388,.894,.49,black);box(x,.962,z,.474,.046,.518,metal);
    for(let i=0;i<4;i++)box(x,.175+i*.18,z+.253,.34,.128,.026,i===3?accent:rubber);
    box(x,1.14,z,.07,.39,.046,metal);box(x,1.4,z,.678,.396,.065,black);sign(x,1.4,z+.036,.64,.35,2);
    for(let f of [-1,1])ring(x+f*.15,.055,z,.05,0,.067,black,0)
   }
   // Driver locker, equipment cabinet and trophy shelf on the free wall of the bay.
   const metalGold='#e8be61', silver='#c5cad8',bronze='#b78765';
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
   // Simple articulated, clothed crew. Upper arms and hands have a separate motion channel.
   function person(x,z,j){
    const suit='#262c34',b=5+(j%2),face='#343b42';
    for(let f of [-1,1]){
     box(x+f*.129,.065,z-.041,.149,.103,.287,black);
     ring(x+f*.128,.14,z,.085,0,.082,rubber,1);
     ring(x+f*.123,.47,z,.086,0,.158,suit,1,b);
     ring(x+f*.216,1.29,z,.074,.052,.041,accent,1,b);
     ring(x+f*.213,1.074,z-.243,.062,.038,.044,accent,2,b+3);
     ring(x+f*.121,.49,z,.079,0,.788,suit,1,b);
     ring(x+f*.216,1.224,z,.073,0,.364,suit,1,b);
     ring(x+f*.216,1.084,z-.145,.057,0,.304,black,2,b+3);
     ring(x+f*.216,1.096,z-.328,.066,0,.134,suit,2,b+3)
    }
    const clothed=(rows,c)=>{
     const point=(j,r)=>[x+Math.cos(j*Math.PI/9)*r[1],r[0],z+Math.sin(j*Math.PI/9)*r[2]];
     for(let i=1;i<rows.length;i++)for(let j=0;j<18;j++){
      const a=rows[i-1],r=rows[i],ang=(j+.5)*Math.PI/9;
      quad(point(j,a),point(j+1,a),point(j+1,r),point(j,r),[Math.cos(ang),0,Math.sin(ang)],c,b)
     }
    };
    clothed([[.795,.179,.13],[.91,.199,.162],[1.05,.17,.139],[1.31,.217,.153],[1.39,.236,.132],[1.46,.109,.106]],suit);
    ring(x,.946,z,.183,0,.053,black,1,b);
    ring(x,1.407,z,.108,0,.122,black,1,b);
    clothed([[1.24,.213,.158],[1.303,.223,.163]],accent);
    clothed([[1.451,.086,.084],[1.513,.121,.122],[1.645,.131,.139],[1.695,.113,.126]],face);
    box(x,1.573,z-.115,.181,.061,.031,'#152137',b);
    clothed([[1.636,.138,.148],[1.694,.131,.138],[1.743,.086,.085],[1.759,0,0]],black);
    box(x,1.647,z-.089,.232,.018,.218,black,b);
    for(let f of [-1,1])ring(x+f*.135,1.576,z,.069,0,.048,accent,0,b);
   }
   if(d.crew){person(-2.38,-3.705,0);if(l[10]>=3)person(1.236,-3.787,1);if(l[10]>=5)person(3.66,-1.945,2)}
   // The opening faces a pit apron and grandstand.
   box(0,1.416,10.1,24,3.8,.16,'#728599',2);box(0,1.56,8.66,22,2.38,.95,'#505966');
   box(0,2.881,8.66,22,.086,2.44,metal);
   for(let i=-9;i<=9;i++){box(i,1.57,8.118,.973,1.95,.11,'#8899a3');box(i,1.62,8,.046,2.089,.081,black)}
   box(0,.344,7.65,23,.69,.094,metal);box(0,.037,6.44,21,.01,.096,lit);
   gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);count=a.length/12
  }
  return (d,eye,F,R,U,lx,ly,clock,w,h,capture)=>{
   if(traceId!==d.trace){traceId=d.trace;traceKey++}
   const key=JSON.stringify([d.team,d.driver,d.no,d.pit,d.paint,d.second,d.trim,d.wall,d.finish,d.floor,d.lights,d.display,d.cab,d.table,d.rack,d.logo,d.flag,d.crew,d.number,d.name,d.palmares,traceKey]);
   if(key!==last){build(d);last=key}
   gl.useProgram(p);gl.bindVertexArray(m);gl.activeTexture(gl.TEXTURE0+12);gl.bindTexture(gl.TEXTURE_2D,map);gl.uniform1i(loc.board,12);gl.uniform1i(loc.polish,6);gl.uniform2f(loc.glassSize,w,h);gl.uniform1f(loc.capture,+!!capture);
   for(const [k,value]of Object.entries({eye,F,R,U}))gl.uniform3fv(loc[k],value);
   const s=(.75+.25*d.light/100)*(.89+d.pit[7]*.033),b=(d.temp-5300)/5000;
   gl.uniform3f(loc.light,s*(1-b*.19),s,s*(1+b*.42));gl.uniform1f(loc.hasCar,+d.car);
   gl.uniform1f(loc.gloss,[.85,.11,.45][d.finish]);gl.uniform1f(loc.clock,clock);gl.uniform2f(loc.lens,lx,ly);
   gl.drawArrays(gl.TRIANGLES,0,count);gl.bindVertexArray(null);return count/3
  }
 }
 return {create};
})();
