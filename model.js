// APEX SHIFT  •  model.js
"use strict";
// Mesh construction shared by the track, chassis and showroom.
globalThis.Model=(()=>{
 const {clamp,teams,tires}=Grid, PI=Math.PI;
 const add=(v,d)=>[v[0]+d[0],v[1]+d[1],v[2]+d[2]];
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const cross=(a,b)=>[a[1]*b[2]-b[1]*a[2],a[2]*b[0]-b[2]*a[0],a[0]*b[1]-a[1]*b[0]];
 const scale=(v,k)=>[v[0]*k,v[1]*k,v[2]*k];
 const unit=v=>scale(v,1/(Math.hypot(...v)||1));
 const colors=new Map();
 function rgb(c){
  if(Array.isArray(c))return c;
  if(c.length===4)c="#"+c.slice(1).split("").map(x=>x+x).join("");
  if(!colors.has(c)){
   const val=parseInt(c.slice(1),16);
   colors.set(c,[(val>>16)/255,((val>>8)&255)/255,(val&255)/255]);
  }
  return colors.get(c);
 }
 class Mesh{
  constructor(){this.data=[]}
  vert(p,n,c,material,u,v){this.data.push(...p,...n,...c,material,u,v)}
  tri(a,b,c,color,m=0){
   let n=unit(cross(sub(b,a),sub(c,a))),col=rgb(color);
   this.vert(a,n,col,m,0,0);this.vert(b,n,col,m,1,0);this.vert(c,n,col,m,1,1);
  }
  quad(a,b,c,d,color,m=0,u1=0,v1=0,u2=1,v2=1){
   let n=unit(cross(sub(b,a),sub(d,a))),col=rgb(color);
   this.vert(a,n,col,m,u1,v1);this.vert(b,n,col,m,u2,v1);this.vert(c,n,col,m,u2,v2);
   this.vert(c,n,col,m,u2,v2);this.vert(d,n,col,m,u1,v2);this.vert(a,n,col,m,u1,v1);
  }
  box(x,y,z,w,h,l,color,m=0,rot=0){
   let r=Math.cos(rot),s=Math.sin(rot);
   const at=(i,j,k)=>[x+i*w*.5*r+k*l*.5*s,y+j*h*.5,z-i*w*.5*s+k*l*.5*r];
   let a=at(-1,-1,-1),b=at(1,-1,-1),c=at(1,-1,1),d=at(-1,-1,1),e=at(-1,1,-1),f=at(1,1,-1),g=at(1,1,1),i=at(-1,1,1);
   this.quad(a,b,f,e,color,m);this.quad(c,d,i,g,color,m);this.quad(b,c,g,f,color,m);this.quad(d,a,e,i,color,m);this.quad(e,f,g,i,color,m);this.quad(d,c,b,a,color,m);
  }
  rod(a,b,r,col,m=0,n=6,r2=r){
   const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.92?[0,0,1]:[0,1,0])),v=cross(axis,u);
   const at=i=>add(scale(u,Math.cos(i*2*PI/n)),scale(v,Math.sin(i*2*PI/n)));
   for(let i=0;i<n;i++){
    let p=at(i),q=at(i+1);this.quad(add(a,scale(p,r)),add(a,scale(q,r)),add(b,scale(q,r2)),add(b,scale(p,r2)),col,m);
   }
  }
  // Sections are [z, transverse centre, height, half width, half height].
  loft(sections,col,m=4,n=12){
   const at=([z,x,y,w,h],a)=>[x+w*Math.cos(a*2*PI/n),y+h*Math.sin(a*2*PI/n),z];
   for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i];
    for(let j=0;j<n;j++)this.quad(at(a,j),at(a,j+1),at(b,j+1),at(b,j),col,m);
   }
  }
  ball(x,y,z,w,h,l,c,m=4,n=12){
   let a=[];
   for(let k=0;k<=8;k++){
    const q=k*PI/8;a.push([z-l*Math.cos(q),x,y,Math.max(.001,w*Math.sin(q)),Math.max(.001,h*Math.sin(q))]);
   }
   this.loft(a,c,m,n);
  }
  label(a,b,c,d,id){this.quad(a,b,c,d,'#ffffff',6,.002,(id+.01)/16,.998,(id+.99)/16)}
 }

 // Per-instance colours. Negative codes only occur on car vertices.
 const base=[-1,0,0],accent=[-2,0,0],edge=[-3,0,0],compound=[-4,0,0];
 const liveries=[
  ['#ff800d','#152235','#52beeb'],['#cd152a','#151722','#f9d24a'],['#112247','#eb263a','#ffbd13'],
  ['#181c24','#15d7bb','#bdc8d0'],['#2448ae','#59bafa','#f5f7ff'],['#026353','#b7ee3b','#eaeff4'],
  ['#e6e7e6','#d32936','#282d33'],['#e1e6ed','#1b2841','#ec4c3c'],['#1556a7','#ff88c7','#f8f8f8'],['#a31d3e','#20222b','#f6f7f7']
 ].map(row=>row.map(rgb));
 function palette(team,tire,paint=0){
  const [m,a,b]=liveries[team]||liveries[2];
  return [m,paint===1?rgb('#eaf8ff'):paint===2?rgb('#141920'):a,paint===1?rgb('#25d2d7'):paint===2?rgb('#f22637'):b,rgb((tires[tire]||tires[1])[2])];
 }
 const tau=2*PI;
 // Smooth, variable-section shells. A single normal is shared by both
 // triangles at each parametric sample, including the cylindrical seam.
 function patch(mesh,U,V,fn,col,mat,loop=false,map=null){
  const P=[],N=[],C=rgb(col);
  for(let i=0;i<=U;i++){
   let row=[];P.push(row);
   for(let j=0;j<=V;j++)row.push(fn(i/U,j/V));
  }
  for(let i=0;i<=U;i++){
   let row=[];N.push(row);
   for(let j=0;j<=V;j++){
    const a=sub(P[Math.min(i+1,U)][j],P[Math.max(0,i-1)][j]);
    const b=sub(P[i][j===V?loop?1:V:j+1],P[i][j===0?loop?V-1:0:j-1]);
    row.push(unit(cross(a,b)));
   }
  }
  function point(i,j){
   const uv=map?map(i/U,j/V):[i/U,j/V];mesh.vert(P[i][j],N[i][j],C,mat,uv[0],uv[1]);
  }
  for(let i=0;i<U;i++)for(let j=0;j<V;j++){
   point(i,j);point(i+1,j);point(i+1,j+1);point(i+1,j+1);point(i,j+1);point(i,j);
  }
 }
 function spline(rows,t){
  let x=clamp(t,0,1)*(rows.length-1),j=Math.min(rows.length-2,Math.floor(x)),f=x-j;
  const a=rows[Math.max(j-1,0)],b=rows[j],c=rows[j+1],d=rows[Math.min(rows.length-1,j+2)];
  return b.map((v,i)=>v+.5*f*(c[i]-a[i]+f*(2*a[i]-5*v+4*c[i]-d[i]+f*(3*(v-c[i])+d[i]-a[i]))));
 }
 const signed=(v,s)=>Math.sign(v)*Math.pow(Math.abs(v),s);
 function formula(teamId=2,tire=1,simple=false,paint=0,open=false,lod=simple?1:0){
  const mesh=new Mesh(),near=lod===0,far=lod>=2,steps=near?3:1,n=near?24:far?6:12;
  const dark='#1c2027',carbon='#20232a',black='#090b10',alloy='#858c96',silver='#c1c9d0',white='#f3f5f3';
  const tube=(a,b,r,col=carbon,m=14,k=near?9:5,r2=r)=>mesh.rod(a,b,r,col,m,k,r2);
  const box=(x,y,z,w,h,l,c=carbon,m=14)=>mesh.box(x,y,z,w,h,l,c,m);
  const surface=(...p)=>patch(mesh,...p);
  function shell(rows,col,m=4,shape=.78,res=n,amount=steps){
   const list=Array.from({length:(rows.length-1)*amount+1},(_,i)=>spline(rows,i/((rows.length-1)*amount)));
   surface(list.length-1,res,(u,v)=>{
    let [z,x,y,w,h]=list[Math.round(u*(list.length-1))];
    return [x+Math.max(.0003,w)*signed(Math.cos(v*tau),shape),y+Math.max(.0003,h)*signed(Math.sin(v*tau),shape),z];
   },col,m,true);
  }
  function ellipse(x,y,z,w,h,l,c,m=4,shape=1){
   surface(near?12:5,near?22:10,(u,v)=>{
    let f=(u-.5)*3.139,cs=signed(Math.cos(f),shape);
    return [x+w*cs*signed(Math.cos(v*tau),shape),y+h*signed(Math.sin(f),shape),z+l*cs*signed(Math.sin(v*tau),shape)];
   },c,m,true);
  }
  // Airfoil sections meet along a thin trailing edge. span() returns
  // x, y, z, chord length and pitch at each station on the span.
  function foil(span,c,m=14,thick=.07,segments=near?18:far?4:8){
   surface(segments,near?12:far?4:6,(u,v)=>{
    const [x,y,z,ch,p]=span(u),f=.5-.5*Math.cos(tau*v);
    const H=ch*(thick*Math.sin(tau*v)*(1.15-.64*f)+.08*f*(1-f));
    return [x,y+H*Math.cos(p)+ch*f*Math.sin(p),z+H*Math.sin(p)-ch*f*Math.cos(p)];
   },c,m,true);
  }
  // Tag contiguous ranges. Shared geometry stays instanced while the vertex stage
  // evaluates packaging, kinematics and damage independently for each chassis.
  let sectionMark=0;
  const articulate=id=>{for(let i=sectionMark+9;i<mesh.data.length;i+=12)mesh.data[i]=mesh.data[i]%32+id*32};
  // Carbon survival cell, anti-intrusion nose, sculpted top and airbox.
  sectionMark=mesh.data.length;
   shell([[-2.42,0,.324,.076,.061],[-2.01,0,.333,.198,.14],[-1.23,0,.336,.367,.219],[-.53,0,.39,.418,.264],[.17,0,.375,.365,.262],[.58,0,.355,.295,.244],[1.17,0,.362,.224,.194],[1.67,0,.33,.156,.144],[2.23,0,.245,.119,.096],[2.63,0,.185,.121,.067],[2.743,0,.182,.095,.054],[2.77,0,.18,.004,.002]],base,4,.72);
  articulate(11);
   shell([[-2.12,0,.435,.041,.029],[-1.72,0,.478,.112,.085],[-1.33,0,.54,.168,.139],[-.84,0,.63,.255,.237],[-.59,0,.696,.216,.325],[-.423,0,.74,.189,.342],[-.32,0,.73,.166,.346],[-.279,0,.723,.11,.254]],base,4,.89);
  if(!far){
   shell([[-.45,0,.972,.126,.077],[-.33,0,.968,.148,.119],[-.275,0,.966,.138,.119],[-.247,0,.967,.107,.092]],edge,4,.81,18,2);
   ellipse(0,.965,-.252,.12,.097,.014,black,14,.79);
   for(const k of [-1,1])tube([0,1.064,-.238],[.084*k,.882,-.238],.009);
   tube([0,1.065,-.368],[0,1.163,-.368],.025,dark);
   ellipse(0,1.145,-.362,.115,.025,.045,edge,4,.55);
   ellipse(0,1.144,-.326,.037,.021,.016,black,16);
   sectionMark=mesh.data.length;
   mesh.tri([0,1.062,-.51],[0,.607,-1.99],[0,.43,-1.32],base,4);
   mesh.tri([0,1.062,-.51],[0,.43,-1.32],[0,.464,-.48],base,4);
   tube([0,1.055,-.51],[0,.605,-1.985],.008,accent,4);
   articulate(10);
   // The centre stripe follows the curvature of the nose.
   sectionMark=mesh.data.length;
   const nose=[[.57,.602,.038],[1.16,.559,.054],[1.67,.476,.039],[2.22,.343,.032],[2.63,.255,.064],[2.747,.238,.07],[2.761,.199,.063]];
   surface(27,3,(u,v)=>{const [z,y,b]=spline(nose,u);return [(v*2-1)*b,y+.006-.005*(2*v-1)**2,z]},edge,4);articulate(20);
  }
  shell([[-.48,0,.601,.154,.035],[-.29,0,.627,.277,.065],[.21,0,.63,.297,.05],[.49,0,.601,.212,.042],[.535,0,.59,.025,.01]],black,174,.72);
  ellipse(0,.712,.004,.15,.184,.187,edge,164);
  if(!far){
   ellipse(0,.748,.062,.155,.082,.155,'#253957',176,.8);
   ellipse(0,.823,.026,.124,.06,.16,accent,164);
   ellipse(0,.846,.039,.083,.04,.149,white,164);
   for(let k of [-1,1]){
    const points=[[-.335,.583,.237],[-.18,.76,.279],[.15,.823,.28],[.39,.848,.226],[.535,.85,.127],[.575,.849,0]];
    let last=null;
    for(let j=0;j<=(near?23:7);j++){
     const [z,y,x]=spline(points,j/(near?23:7)),a=[x*k,y,z];
     if(last)tube(last,a,.0205,black,14,near?11:5);last=a;
    }
    tube([k*.258,.649,-.289],[k*.284,.689,.25],.041,base,4);
   }
   tube([0,.855,.575],[0,.584,.594],.0145,black,14,10,.022);
  }
  const rim=.098+Grid.spec.floorRaise/1000;
  // Venturi tunnels, stepped floor edges and diffuser.
  box(0,.068,-.332,.666,.065,3.1,black);
  for(const k of [-1,1]){
   const edgeRows=[[-2.24,.526,.19],[-1.76,.56,.118],[-1.283,.756,.085],[-.93,.821,.076],[.05,.85,.079],[.62,.834,rim],[.978,.588,.128]];
   surface(near?19:6,near?6:2,(u,v)=>{let [z,w,h]=spline(edgeRows,u);return [k*(.28+(w-.28)*v),h+.018*Math.sin(v*PI)+.041*(1-v),z]},carbon,14);
   if(near){
    for(let j=1;j<edgeRows.length;j++){
     const line=r=>[r[1]*k,r[2],r[0]];tube(line(edgeRows[j-1]),line(edgeRows[j]),.017,dark);
    }
    for(let j=0;j<4;j++)box(k*(.383+.116*j),.145,.76-j*.05,.015,.121,.375,carbon);
    for(let j=0;j<3;j++)tube([k*.76,.125,-1.114+j*.075],[k*.79,.168,-1.056+j*.075],.014,black);
   }
   // Undercut sidepod, recessed inlet, shoulder and cooling channels.
   sectionMark=mesh.data.length;
   shell([[-1.72,.325*k,.242,.052,.054],[-1.29,.38*k,.283,.156,.112],[-.953,.446*k,.33,.244,.158],[-.503,.51*k,.41,.299,.205],[-.104,.539*k,.46,.305,.195],[.214,.556*k,.495,.274,.155],[.367,.54*k,.489,.238,.122],[.452,.512*k,.506,.197,.075]],base,4,.69,near?26:far?6:12);
   if(!far){
    const belt=[[-1.43,.45,.322,.008],[-1.18,.604,.38,.025],[-.89,.731,.468,.052],[-.4,.825,.516,.062],[-.012,.848,.535,.059],[.292,.81,.547,.025],[.416,.729,.57,.006]];
    const stripe=(u,v)=>{const [z,x,y,b]=spline(belt,u);return [(x-.041*v*v)*k,y+b*(2*v-1),z]};
    surface(26,5,stripe,accent,4);surface(26,2,(u,v)=>{let p=stripe(u,.79+v*.12);p[0]+=.002*k;return p},edge,4);
    ellipse(k*.535,.496,.437,.218,.084,.034,black,14,.55);
    tube([k*.338,.429,.447],[k*.731,.429,.43],.013,edge,4);
    shell([[.272,.59*k,.654,.022,.008],[.312,.59*k,.666,.113,.04],[.377,.59*k,.656,.099,.036],[.421,.59*k,.655,.022,.01]],base,4,.6,12,2);
    ellipse(k*.59,.666,.306,.098,.034,.009,'#8aa6bc',16,.49);
    tube([k*.272,.556,.46],[k*.55,.65,.324],.012);
    tube([k*.609,.579,.409],[k*.632,.651,.353],.009);
    if(near){
     // Parallel machined outlets, varying both length and incidence along the shoulder.
     for(let j=0;j<11;j++){
      const z=-.113-j*.052;
      const y=.661-.0037*j-.00053*j*j;
      const x=.72-.0014*j;
      const vent=(v,t)=>[k*(x-v*.147),y-.016*(1-v)**2-t*.006,z-t*.026-v*.042];
      mesh.quad(vent(0,0),vent(0,1),vent(1,1),vent(1,0),black,14);
      tube(vent(0,0),vent(1,0),.0041,alloy,15,5);
     }
     // Overhanging intake shelf with a recessed radiator grid.
     surface(16,5,(u,v)=>[k*(.332+.409*u),.429-.015*Math.sin(PI*u)+.011*v,.442-.025*u+.062*Math.sin(v*1.45)],base,4);
     for(let i=0;i<3;i++)tube([k*.374,.46+.024*i,.469],[k*.685,.46+.024*i,.461],.0024,'#373f49',15,4);
     for(let i=0;i<4;i++)tube([k*(.38+i*.077),.426,.466],[k*(.38+i*.077),.559,.46],.003,dark,15,5);
    }
   }

   articulate(9);
   // Front outwash elements, inboard pylons and sculpted tip plates.
   sectionMark=mesh.data.length;
   for(let j=0;j<(far?2:4);j++)foil(u=>{
    let x=.046+u*.941,b=u*u;
    return [x*k,.081+.039*j+.055*b+.019*Math.sin(u*6),2.851-.139*j-.102*b,.224-.025*j,.158+.109*j+.18*b];
   },j===2?accent:j===3?base:carbon,j>=2?4:14,.056,near?18:6);
   if(!far){
    const cap=[[2.811,.117,.019],[2.68,.179,.105],[2.4,.221,.16],[2.172,.232,.158],[2.119,.212,.035]];
    surface(12,5,(u,v)=>{const [z,y,h]=spline(cap,u);return [k*(.969+.027*v-.032*Math.sin(u*PI)),y+h*(v*2-1),z]},base,4);
    if(near){
     for(let j=0;j<3;j++){
      const X=.47+.186*j;
      tube([k*X,.16+.012*j,2.57],[k*(X+.018),.246+.019*j,2.394],.006,silver,15,6);
      tube([k*X,.161+.012*j,2.568],[k*(X+.02),.161+.012*j,2.569],.01,dark,14,7);
     }
     for(let j=0;j<4;j++){
      const z=2.22+.117*j;
      tube([k*.97,.152,z],[k*.997,.152,z],.006,silver,15,8);
     }
     tube([k*.954,.106,2.652],[k*.971,.091,2.252],.011,carbon,14,7);
    }
    tube([k*.962,.382,2.19],[k*.965,.295,2.612],.009,edge,4);
    tube([k*.117,.253,2.374],[k*.161,.092,2.613],.02);
    for(let j=0;j<2;j++)tube([k*(.36+j*.342),.108,2.727],[k*(.36+j*.342),.256,2.338],.008,alloy,15);
   }
   articulate(13);
   for(let z of [-1.82,1.74]){
    const rear=z<0,w=rear?.405:.305,x=k*(1-w*.5),R=.36,part=rear?64:32;
    sectionMark=mesh.data.length;
   for(let sign of [-1,1]){
     tube([k*.186,.402,z+sign*.476],[x,.392,z],far?.033:.023,carbon,14,near?10:4);
     if(!far)tube([k*.148,.141,z+sign*.326],[x,.215,z],.023,black);
    }
    articulate(6);
    if(!far){
   tube([k*.241,.468,z+.084],[x,.222,z],.019,alloy,399);
     sectionMark=mesh.data.length;
     tube([k*.248,.25,z-.173],[x,.334,z-.112],.014,carbon);
     tube([k*.153,.34,z],[x,.34,z],rear?.035:.018,black);
     tube([x-k*(w*.5+.031),R,z],[x,R,z],.165,carbon,14,near?24:10);
     if(!rear){
      // Stationary aerodynamic brow above the rotating front tyre.
      surface(near?14:6,3,(u,v)=>[x-k*w*.45+k*(v*.064-.018),R+.398*Math.cos(u*1.42-.9),z+.398*Math.sin(u*1.42-.9)],carbon,14);
      tube([x-k*.188,.747,z-.11],[x-k*.206,.421,z-.117],.014);
     }
    }
    if(!far)articulate(6);
    if(near){
     // Fixed upright, caliper, gap to the rotating rotor, bell and brake scoop.
     const hub=x-k*(w*.5+.028);
     tube([hub,.187,z-.034],[hub,.44,z+.034],.04,alloy,495,9,.026);
     tube([hub-k*.042,R,z],[hub+k*.088,R,z],.082,black,495,18);
     tube([hub-k*.008,R,z],[hub+k*.019,R,z],.155,'#444650',281,32);
     tube([hub-k*.018,R,z],[hub-k*.01,R,z],.108,'#646978',271,24);
     for(let j=0;j<12;j++){
      let a=j*tau/12,b=[hub-k*.02,R+.088*Math.cos(a),z+.088*Math.sin(a)];
      tube(b,[b[0]-k*.008,b[1],b[2]],.006,silver,271,5);
     }
     for(let j=0;j<3;j++){
      let a=(j-1)*.31;
      tube([hub-k*.025,R+.14*Math.sin(a),z-.147*Math.cos(a)],[hub+k*.035,R+.14*Math.sin(a),z-.147*Math.cos(a)],.036,'#be9152',495,9);
     }
     surface(7,12,(u,v)=>[hub-k*(.04+.062*u+.027*Math.cos(v*tau)),R+.064*Math.sin(v*tau),z+.08+.10*u],carbon,494,true);
     tube([hub-k*.105,R,z+.18],[hub-k*.105,R,z+.183],.037,black,494,12);
     // Braided wheel restraint shares the control arm's moving end point.
     tube([k*.225,.254,z-.037],[hub,.31,z+.023],.006,'#505059',206,6);
    }
    const sections=near?54:far?12:24;
    function ring(profile,color,m=5,number=sections){
     surface(profile.length-1,number,(u,v)=>{
      const [a,b]=profile[Math.round(u*(profile.length-1))];
      return [x+k*a*w,R+b*Math.cos(v*tau),z+b*Math.sin(v*tau)];
     },color,m+part,true,(u,v)=>[profile[Math.round(u*(profile.length-1))][0]+.5,v]);
    }
    ring(far?[[-.5,.001],[-.5,.314],[-.395,.358],[.395,.358],[.5,.314],[.5,.001]]:
    [[-.487,.008],[-.487,.223],[-.502,.267],[-.499,.303],[-.48,.328],[-.444,.349],[-.403,.357],[-.32,.359],[0,.36],[.32,.359],[.403,.357],[.444,.349],[.48,.328],[.499,.303],[.502,.267],[.488,.228]],'#27272a');
    if(!far){
     ring([[.488,.232],[.507,.224],[.51,.213],[.499,.206],[.481,.18],[.482,.076],[.503,.057],[.514,.044],[.507,.001]],'#1d2026',14);
     ring([[.508,.226],[.512,.218]],'#767c83',15);
     ring([[.504,.285],[.509,.279]],compound,18);
     ring([[.505,.325],[.509,.322]],compound,18);
     ring([[.513,.059],[.522,.05],[.521,.04]],alloy,15,near?24:12);
     ring([[.523,.042],[.537,.033],[.537,.001]],edge,15,near?12:7);
     if(near){
      for(let j=0;j<18;j++){
       const point=(u,v,r)=>[x+k*w*(.486+.013*v),R+r*Math.cos(u),z+r*Math.sin(u)];
       let a=j*tau/18;
       mesh.quad(point(a,0,.076),point(a+.055,0,.076),point(a+.227,1,.202),point(a+.21,1,.202),'#4a4e54',part+15);
      }
      for(let j=0;j<2;j++){
       surface(24,1,(u,v)=>[x+k*w*.517,R+(.285+v*.037)*Math.cos(u*1.17+j*PI-.58),z+(.285+v*.037)*Math.sin(u*1.17+j*PI-.58)],compound,part+19);
      }
     }
    }
   }
   tube([k*.123,.218,-1.966],[k*.174,.768,-2.263],.034,carbon);
   if(!far)tube([k*.175,.713,-2.26],[k*.176,.84,-2.47],.019,alloy,15);
   // Endplates blend into the rising outer span of the rear wing.
   const end=[[-2.015,.568,.036],[-2.165,.646,.157],[-2.32,.754,.213],[-2.566,.814,.165],[-2.611,.846,.083]];
   surface(far?4:13,far?2:9,(u,v)=>{
    let [z,y,h]=spline(end,u);
    return [k*(.549+.025*Math.sin(PI*v)-.026*v**6),y+h*(2*v-1),z];
   },base,4);
   tube([k*.558,.487,-2.19],[k*.582,.803,-2.588],.016,dark);
   tube([k*.58,.598,-2.41],[k*.581,.812,-2.582],.012,'#e32218',7);
   if(!far){
    for(let j=1;j<=4;j++){
     const X=k*(.093+.115*j);
     mesh.quad([X,.05,-1.89],[X,.055,-2.325],[X,.244+Grid.spec.throatRaise/1000,-2.325],[X,.112,-1.89],carbon,14);
    }
    tube([k*.548,.973,-2.554],[k*.536,.921,-2.274],.012,accent,4);
    tube([k*.549,.95,-2.494],[k*.584,.95,-2.494],.02,silver,15,9);
   }
  }
  foil(u=>[(u-.5)*1.02,.396+Math.pow(u-.5,2)*.34,-2.02,.285,.33],dark);
  foil(u=>[(u-.5)*1.04,.477+.059*Math.cos(tau*u),-2.22,.18,.39],carbon);
  foil(u=>[(u-.5)*1.133,.684+.122*Math.pow(2*u-1,4),-2.062,.392,.362-.201*Math.pow(2*u-1,2)],base,4,.092);
  // The flap and its printed face pivot about the same hinge.
  foil(u=>[(u-.5)*1.078,.781+.032*Math.pow(2*u-1,6),-2.425,.203,1.012],base,100,.062);
  box(0,.953,-2.538,1.041,.018,.027,accent,100);
  if(!far){
   mesh.label([-.489,.932,-2.547],[.489,.932,-2.547],[.489,.817,-2.474],[-.489,.817,-2.474],8);
   for(let j=mesh.data.length-63;j<mesh.data.length;j+=12)mesh.data[j]+=96;
   shell([[-2.493,0,.90,.023,.031],[-2.28,0,.86,.041,.049],[-2.11,0,.808,.024,.031]],carbon,14,.7,10,2);
   tube([0,.737,-2.22],[0,.85,-2.245],.021);
   tube([0,.894,-2.45],[0,.951,-2.534],.008,silver,463);
   tube([0,.868,-2.346],[0,.894,-2.45],.015,dark,15);
   tube([-.032,.949,-2.539],[.032,.949,-2.539],.014,alloy,15,12);
  }
  box(0,.272,-2.322,.178,.254,.302,dark);
  tube([0,.437,-2.192],[0,.437,-2.507],.078,'#9c8978',15,near?24:9,.073);
  tube([0,.437,-2.508],[0,.437,-2.513],.066,black,14,near?24:9,.001);
  if(near)for(let j=0;j<4;j++)tube([0,.437,-2.42-.022*j],[0,.437,-2.427-.022*j],.084,silver,15,18);
  const lampRows=near?5:2;
  for(let i=0;i<lampRows;i++)box(0,.192+i*.134/lampRows,-2.484,.104,.112/lampRows,.015,'#c41209',7);
  if(near){
   // Survival cell seat shell, shoulder straps, buckle and a padded collar.
   for(const k of [-1,1]){
    tube([.205*k,.448,-.134],[.22*k,.645,-.187],.063,black,174,11,.041);
    tube([.194*k,.582,-.102],[.144*k,.652,-.052],.074,base,164,14,.058);
    tube([.156*k,.67,-.156],[.131*k,.613,.074],.023,'#c13a2b',174,9);
    tube([.126*k,.62,.063],[.041*k,.556,.194],.02,'#c13a2b',174);
    tube([.143*k,.631,.038],[.126*k,.614,.071],.024,silver,175,8);
    for(let j=0;j<5;j++){
     const z=-.61+j*.145;
     tube([k*.825,.104,z],[k*.84,.11,z+.096],.009,alloy,15,6);
    }
    // Curved throat, diffuser ramp and inner floor seam.
    surface(22,7,(u,v)=>[k*(.18+(.49-.15*u)*v),.047+.036*Math.sin(v*PI)+.182*Math.pow(u,5)+.061*(1-u)**6,.946-u*3.21],dark,14);
   }
   tube([-.061,.55,.189],[.061,.55,.189],.033,silver,175);
   // Race steering wheel and backlit dash.
   const wheelOffset=mesh.data.length;
   ellipse(0,.626,.366,.147,.076,.033,dark,142,.28);
   box(0,.642,.328,.153,.083,.008,black,142);
   mesh.quad([-.071,.681,.321],[.071,.681,.321],[.071,.605,.321],[-.071,.605,.321],white,148);
   for(let i=0;i<15;i++)box((i-7)*.011,.693,.326,.008,.006,.007,i<5?'#37db90':i<10?'#fe5252':'#7babff',149);
   for(let k of [-1,1]){
    for(let j=0;j<4;j++){
     const y=.672-j*.025;
     tube([k*.127,y,.316],[k*.149,y+.004,.307],.011,'#282932',142,8);
     tube([k*.15,y+.004,.308],[k*.175,y+.008,.321],.012,'#373842',142,8);
    }
    for(const y of [.62,.566]){
     tube([.049*k,y,.41],[.125*k,y+.031,.411],.012,alloy,527,8,.018);
     tube([.058*k,y,.387],[.063*k,y,.41],.009,black,142,8);
    }
    for(let j=0;j<3;j++){
     const x=k*(.028+.031*j);
     tube([x,.581,.321],[x,.581,.299],.0128,j===0?edge:silver,143,12);
     tube([x,.581,.296],[x+.008*k,.589,.296],.002,black,142,6);
    }
    tube([k*.143,.556,.357],[k*.146,.695,.356],.034,black,142);
    for(let j=0;j<4;j++){
     let y=.668-j*.025;
     tube([k*.097,y,.344],[k*.097,y,.315],.0104,alloy,143,12);
     tube([k*.097,y,.315],[k*.097,y,.314],.0095,[edge,'#e32738','#2174ca',white][j],132,12,.0001);
    }
    tube([k*.079,.589,.335],[k*.079,.589,.315],.014,black,142,16);
    tube([k*.079,.589,.315],[k*.079,.589,.31],.0138,edge,132,16,.003);
    for(let d of [-1,1])tube([k*.073,.642+d*.044,.332],[k*.073,.642+d*.044,.318],.0022,silver,143);
    // Gloves encircle the grip. The wrist and fingers move with the rim.
    const x=k*.151;
    ellipse(x,.627,.316,.049,.066,.047,'#181b24',142,.78);
    ellipse(x,.61,.275,.042,.043,.019,base,152,.68);
    for(let j=0;j<3;j++)tube([k*(.13+.009*j),.634,.256],[k*(.146+.009*j),.595,.256],.0029,j===0?edge:white,152,6);
    ellipse(k*.122,.661,.298,.017,.041,.029,'#303441',142);
    ellipse(k*.132,.648,.28,.008,.032,.011,accent,152);
    for(let j=0;j<4;j++){
     const H=.675-j*.027;
     ellipse(k*.157,H,.35,.043,.018,.041,'#232631',142);
     tube([k*.183,H,.286],[k*.195,H-.007,.313],.003,edge,132,6);
    }
    tube([k*.155,.574,.321],[k*.169,.543,.295],.041,base,152,14,.047);
    tube([k*.164,.556,.305],[k*.169,.549,.298],.048,edge,152,14);
    tube([k*.169,.543,.295],[k*.197,.432,.215],.046,base,152,16,.058);
   }
   for(let i=wheelOffset;i<mesh.data.length;i+=12){mesh.data[i+1]+=.031;mesh.data[i+2]+=.144}
   // Rear crash structure, rain lamp surround and the load-bearing diffuser lip.
   for(const side of [-1,1]){
    mesh.quad([side*.08,.084,-2.415],[side*.09,.299,-2.419],[side*.535,.239,-2.32],[side*.535,.07,-2.32],black,14);
    tube([side*.046,.335,-2.481],[side*.073,.124,-2.48],.012,carbon,14);
    tube([side*.09,.074,-2.413],[side*.53,.071,-2.326],.013,carbon,14);
    tube([side*.092,.283,-2.416],[side*.535,.234,-2.329],.009,alloy,15);
    for(let j=0;j<5;j++){
     let x=(.093+j*.103)*side;
     tube([x,.093,-2.415+.017*j],[x,.243,-2.415+.017*j],.011,dark,14,5);
    }
   }
  }
  // Service components stay visible when the outer shells separate.
  if(!far){
   for(const k of [-1,1]){
    const X=x=>k*x;
    sectionMark=mesh.data.length;
    box(X(.433),.391,.037,.318,.242,.304,dark,15);
    for(let j=0;j<(near?18:5);j++){
     const z=.158-.26*j/(near?17:4);
     tube([X(.574),.295,z],[X(.61),.488,z],.0048,alloy,15,4);
    }
    tube([X(.53),.488,.133],[X(.34),.401,-.624],.024,silver,15);
    tube([X(.52),.268,.11],[X(.279),.276,-.557],.016,alloy,15);
    tube([X(.315),.29,.201],[X(.621),.311,.188],.037,carbon);
    articulate(17);
    sectionMark=mesh.data.length;
    for(let j=0;j<5;j++){
     let z=.86-j*.225;
     foil(u=>[X(.741+.107*u),.082+u*u*.041,z-.08*u,.169,.1+.17*u],carbon,14,.033,5);
    }
    articulate(21);sectionMark=mesh.data.length;
    for(let j=0;j<3;j++){
     const x=X(.245+j*.169);
     surface(12,6,(u,v)=>[x+k*v*.16,.078+.071*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)+.092*u**5,.89-3.11*u],carbon,14);
    }
    tube([X(.43),.103,-2.14],[X(.43),.206,-2.36],.011,alloy,15);
    articulate(18);
    sectionMark=mesh.data.length;
    tube([X(.073),.195,2.59],[X(.117),.096,2.64],.021,carbon);
    articulate(19);
    if(near){
     sectionMark=mesh.data.length;
     for(let j=0;j<2;j++){
      const z=j?-.955:-.352;
      tube([X(j?.668:.822),j?.345:.39,z],[X(j?.648:.802),j?.433:.53,z+.01],.0024,black,14,4);
     }
     articulate(9);
     for(let j=0;j<2;j++){
      sectionMark=mesh.data.length;const z=j?-1.82:1.74;
      box(X(.674),.369,z+.096,.059,.132,.106,carbon);
      box(X(.678),.373,z+.153,.045,.092,.009,black);
      for(let i=0;i<4;i++)box(X(.68),.34+.022*i,z+.16,.036,.004,.012,alloy,15);
      articulate(15);
     }
    }
   }
   box(0,.032,-.165,.296,.01,3.14,'#aa8761',15);
   for(const z of [1.11,.33,-.383,-1.348])for(const k of [-1,1])box(k*.09,.025,z,.075,.006,.102,silver,15);
  }
  return mesh;
 }
 return {Mesh,formula,palette,patch,rgb,add,sub,scale,unit,cross};
})();
