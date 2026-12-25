// APEX SHIFT  •  model.js
"use strict";
// Mesh construction shared by the track, chassis and showroom.
// Merge identical GPU records, including UV seams, material, rig and normal attributes.
// Verify all twelve words after lookup. The draw order and the triangle list are unchanged.
globalThis.IndexedCar=function(source){
 const count=source.length/12,capacity=2**Math.ceil(Math.log2(count*2));
 const table=new Uint32Array(capacity),words=new Uint32Array(source.buffer,source.byteOffset,source.length);
 const ids=new Uint32Array(count);let used=0;
 for(let i=0;i<count;i++){
  const base=i*12;let hash=0;
  for(let j=0;j<12;j++)hash=Math.imul(hash^words[base+j],16777619);
  let ix=(hash^(hash>>>16))&(capacity-1);
  while(table[ix]){
   const p=(table[ix]-1)*12;let j=0;
   while(j<12&&words[p+j]===words[base+j])j++;
   if(j===12)break;
   ix=(ix+1)&(capacity-1);
  }
  if(!table[ix]){
   words.copyWithin(used*12,base,base+12);table[ix]=++used;
  }
  ids[i]=table[ix]-1
 }
 return {data:source.slice(0,used*12),indices:used<65535?new Uint16Array(ids):ids}
};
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
 // Four independent stations per axis. The GPU uses the same control cages for
 // both colour and depth. Units are metres except for slopes and scale factors.
 // In grid order. Each row gives
 //   wing: spanwise peak, outwash washout, sweep, nose section fullness
 //   duct: lip angle, corner radius bias, cooling cannon width, leading shoulder
 //   spine: intake width, intake taper, rear spoon depth, fin relief
 const cages=[
  [[.39,.033,.054,.89],[-.15,.034,.019,.024],[1.03,.21,.035,.037]], // MCL60
  [[.46,.012,.017,1.20],[.13,.019,-.054,.036],[.84,.37,.007,.066]], // SF-23
  [[.56,.048,.018,1.16],[-.17,.001,.028,.012],[.99,.16,.048,.016]], // RB19
  [[.36,.025,.009,1.06],[.03,.027,.035,-.016],[1.16,.08,.023,.103]], // W14
  [[.49,.019,.036,.86],[-.10,.008,.022,.013],[.92,.18,.027,.027]], // FW45
  [[.59,.04,.067,.94],[-.063,.013,.025,.047],[1.05,.11,.064,.058]], // AMR23
  [[.48,.023,.007,1.18],[.19,.029,-.045,.038],[.87,.29,.016,.043]], // VF-23
  [[.38,.017,.046,1.03],[-.11,.018,.01,.031],[1.16,-.16,.037,.079]], // AT04
  [[.53,.036,.025,.87],[-.14,.024,.018,.044],[1.08,-.08,.047,.087]], // A523
  [[.62,.024,.032,.78],[-.06,.01,-.027,.019],[1.19,-.12,.02,.052]] // C43
 ];
 const cageShader=cages[0].map((_,c)=>
  'const vec4 station'+c+'[10]=vec4[10]('+cages.map(row=>
   'vec4('+row[c].map(n=>n.toFixed(5)).join(',')+')').join(',')+');'
 ).join('\n');
 function formula(teamId=2,tire=1,simple=false,paint=0,open=false,lod=simple?1:0){
  const mesh=new Mesh(),near=lod===0,far=lod>=2,steps=near?4:1,n=near?32:far?8:14;
  const dark='#1c2027',carbon='#20232a',black='#090b10',alloy='#858c96',silver='#c1c9d0',white='#f3f5f3';
  function tube(a,b,r,col=carbon,m=14,k=near?9:5,r2=r){
   if(!near||k<=6)return mesh.rod(a,b,r,col,m,k,r2);
   // Radial normals for round pipes. Keep small hex fasteners faceted.
   const axis=unit(sub(b,a)),U=unit(cross(axis,Math.abs(axis[1])>.92?[0,0,1]:[0,1,0])),V=cross(axis,U);
   patch(mesh,1,k,(u,v)=>add(u?b:a,add(scale(U,(u?r2:r)*Math.cos(tau*v)),scale(V,(u?r2:r)*Math.sin(tau*v)))),col,m,true);
  }
  const box=(x,y,z,w,h,l,c=carbon,m=14)=>mesh.box(x,y,z,w,h,l,c,m);
  const surface=(...p)=>patch(mesh,...p);
  // C1 continuous fairing along a spline. Frame roll is fixed by the reference
  // direction. This avoids visible polygon joints at bends in the halo.
  function sweep(rows,col,m,ref=[0,1,0],rings=near?24:9,sides=near?12:6){
   const stations=Array.from({length:rings+1},(_,i)=>spline(rows,i/rings));
   const pts=stations.map(([x,y,z])=>[x,y,z]);
   const frames=stations.map(([x,y,z,w,h],i)=>{
    const t=unit(sub(pts[Math.min(i+1,rings)],pts[Math.max(0,i-1)]));
    const a=unit(cross(t,ref)),b=cross(a,t);
    return [pts[i],scale(a,w),scale(b,h)];
   });
   surface(rings,sides,(u,v)=>{
    const [p,a,b]=frames[Math.round(u*rings)];
    return add(p,add(scale(a,Math.cos(v*tau)),scale(b,Math.sin(v*tau))));
   },col,m,true);
  }
  function shell(rows,col,m=4,shape=.78,res=n,amount=steps){
   const list=Array.from({length:(rows.length-1)*amount+1},(_,i)=>spline(rows,i/((rows.length-1)*amount)));
   surface(list.length-1,res,(u,v)=>{
    let [z,x,y,w,h]=list[Math.round(u*(list.length-1))];
    return [x+Math.max(.0003,w)*signed(Math.cos(v*tau),shape),y+Math.max(.0003,h)*signed(Math.sin(v*tau),shape),z];
   },col,m,true);
  }
  function ellipse(x,y,z,w,h,l,c,m=4,shape=1){
   const small=Math.max(w,h,l)<.069;
   surface(near?(small?7:12):5,near?(small?14:22):10,(u,v)=>{
    let f=(u-.5)*3.139,cs=signed(Math.cos(f),shape);
    return [x+w*cs*signed(Math.cos(v*tau),shape),y+h*signed(Math.sin(f),shape),z+l*cs*signed(Math.sin(v*tau),shape)];
   },c,m,true);
  }
  // Airfoil sections meet along a thin trailing edge. span() returns
  // x, y, z, chord length and pitch at each station on the span.
  function foil(span,c,m=14,thick=.07,segments=near?26:far?4:8){
   surface(segments,near?18:far?4:7,(u,v)=>{
    const [x,y,z,ch,p]=span(u),f=.5-.5*Math.cos(tau*v);
    // Closed trailing edge, finite nose radius and a cambered mean line.
     const t=5*thick*(.2969*Math.sqrt(f)-.126*f-.3516*f*f+.2843*f**3-.1036*f**4);
     const H=ch*(Math.sign(Math.sin(tau*v))*t+.104*f*(1-f));
    return [x,y+H*Math.cos(p)+ch*f*Math.sin(p),z+H*Math.sin(p)-ch*f*Math.cos(p)];
   },c,m,true);
  }
  // Swept wishbone fairing with an elliptical leading edge and a thin trailing edge.
  function arm(a,b,chord,h,material=14){
   const axis=unit(sub(b,a)),ch=unit(cross(axis,[0,1,0])),normal=unit(cross(ch,axis));
   if(ch[2]<0)for(let j=0;j<3;j++)ch[j]*=-1;
   surface(near?4:1,near?12:6,(u,v)=>{
    const f=Math.cos(tau*v),z=chord*(f*.5-.084)*(1-.18*u);
    const y=h*Math.sin(tau*v)*(1+.32*f);
    return add(add(add(a,scale(sub(b,a),u)),scale(ch,z)),scale(normal,y))
   },carbon,material,true);
  }
  // Tag contiguous ranges. Shared geometry stays instanced while the vertex stage
  // evaluates packaging, kinematics and damage independently for each chassis.
  let sectionMark=0;
  const articulate=id=>{for(let i=sectionMark+9;i<mesh.data.length;i+=12)mesh.data[i]=mesh.data[i]%32+id*32};
  // Carbon survival cell, anti-intrusion nose, sculpted top and airbox.
  sectionMark=mesh.data.length;
   shell([[-2.42,0,.324,.076,.061],[-2.01,0,.333,.198,.14],[-1.23,0,.315,.347,.235],[-.53,0,.37,.386,.287],[.17,0,.354,.352,.283],[.58,0,.355,.295,.244],[1.17,0,.362,.219,.194],[1.67,0,.33,.154,.144],[2.23,0,.245,.113,.096],[2.59,0,.187,.113,.069],[2.696,0,.177,.111,.064],[2.744,0,.178,.095,.055],[2.768,0,.175,.064,.031],[2.779,0,.174,.003,.003]],base,4,.72);
  articulate(11);
   sectionMark=mesh.data.length;
   shell([[-2.12,0,.435,.041,.029],[-1.72,0,.478,.112,.085],[-1.33,0,.54,.168,.139],[-.84,0,.63,.255,.237],[-.59,0,.696,.216,.325],[-.423,0,.74,.189,.342],[-.32,0,.73,.166,.346],[-.279,0,.723,.11,.254]],base,4,.89);
   articulate(22);
   if(!far){
    // Cooling exit around the exhaust, fairing and gearbox.
    shell([[-2.098,0,.312,.093,.061],[-1.937,0,.296,.188,.155],[-1.695,0,.313,.197,.192],[-1.339,0,.334,.264,.185]],carbon,14,.62,16,2);
    for(let k of [-1,1]){
     sectionMark=mesh.data.length;
     shell([[-2.04,k*.095,.455,.039,.044],[-1.66,k*.12,.507,.084,.077],[-1.09,k*.163,.566,.126,.114],[-.73,k*.168,.648,.128,.144],[-.41,k*.12,.729,.08,.13]],base,4,.76,16,2);
     ellipse(k*.103,.454,-2.041,.036,.04,.005,black,14);
     articulate(22);
     if(near)for(let j=0;j<6;j++){
      let z=1.052+.039*j;
      tube([.112*k,.498,z],[.154*k,.472,z+.026],.003,alloy,15,5)
     }
    }
   }
  if(!far){
    sectionMark=mesh.data.length;
   shell([[-.45,0,.972,.126,.077],[-.33,0,.968,.148,.119],[-.275,0,.966,.138,.119],[-.247,0,.967,.107,.092]],edge,4,.81,18,2);
   ellipse(0,.965,-.252,.12,.097,.014,black,14,.79);
   for(const k of [-1,1])tube([0,1.064,-.238],[.084*k,.882,-.238],.009);
   if(near){
    // Split inlet, radiused rim, carbon return and internal roll-hoop.
    shell([[-.253,0,.966,.13,.107],[-.235,0,.966,.117,.094],[-.233,0,.966,.105,.082],[-.254,0,.966,.098,.081]],edge,4,.77,26,2);
    shell([[-.257,0,.966,.094,.077],[-.237,0,.966,.105,.082]],dark,14,.75,26,2);
    tube([0,.87,-.232],[0,1.041,-.232],.008,dark);
   }
   articulate(26);
   tube([0,1.065,-.368],[0,1.142,-.368],.023,dark);
   shell([[-.436,0,1.138,.07,.006],[-.39,0,1.14,.116,.024],[-.35,0,1.14,.119,.025],[-.317,0,1.14,.106,.023],[-.299,0,1.14,.011,.014]],edge,4,.59,near?20:10,2);
   if(near)for(const k of [-1,1]){
    tube([k*.077,1.141,-.326],[k*.077,1.141,-.308],.017,carbon,14,12);
    tube([k*.077,1.141,-.308],[k*.077,1.141,-.306],.015,black,16,12,.0005);
    tube([k*.091,1.14,-.394],[k*.092,1.14,-.421],.016,alloy,15,12,.011);
   }
   sectionMark=mesh.data.length;
   const vane=[[-.47,1.081,.82],[-.62,1.058,.78],[-.92,.951,.695],[-1.24,.846,.559],[-1.61,.728,.456],[-1.911,.619,.419],[-1.977,.584,.437]];
   surface(near?24:9,3,(u,v)=>{const [z,y,b]=spline(vane,u);return [0,b+v*(y-b),z]},base,4);
   sweep(vane.map(([z,y])=>[0,y,z,.006,.005]),accent,4,[0,1,0],near?22:8,6);
   articulate(10);
  }
  // Recess the cockpit floor. The old opaque cap sliced through the driver's forearms.
  shell([[-.48,0,.601,.154,.035],[-.29,0,.587,.267,.057],[-.07,0,.471,.237,.038],[.21,0,.426,.215,.034],[.49,0,.431,.185,.037],[.535,0,.48,.105,.026]],black,14,.72,near?16:8,2);
  ellipse(0,.712,.004,.15,.184,.187,edge,164);
  if(!far){
   ellipse(0,.748,.062,.155,.082,.155,'#253957',176,.8);
   ellipse(0,.823,.026,.124,.06,.16,accent,164);
   ellipse(0,.846,.039,.083,.04,.149,white,164);
   for(let k of [-1,1]){
    const points=[[-.335,.583,.237],[-.18,.808,.279],[.15,.907,.28],[.39,.947,.226],[.535,.957,.127],[.575,.956,0]];
    sweep(points.map(([z,y,x],j)=>[k*x,y,z,j===0?.041:.026,j===0?.038:.018]),black,14);
    sweep([[k*.217,.655,-.326,.072,.05],[k*.258,.677,-.191,.044,.049],[k*.266,.652,.098,.036,.034],[k*.248,.644,.314,.031,.029],[k*.19,.621,.493,.023,.026],[k*.087,.608,.549,.019,.022],[0,.603,.559,.016,.021]],base,4);
    if(near){
     // Lower rim, head rest and halo brackets. Rear brackets attach to the survival cell.
     sweep([[k*.191,.696,-.238,.038,.054],[k*.193,.683,-.136,.037,.059],[k*.2,.66,.046,.034,.033],[k*.211,.64,.26,.026,.031],[k*.175,.62,.48,.026,.026]],black,14);
     tube([k*.244,.645,-.286],[k*.256,.731,-.242],.039,dark,14,14,.027);
     for(const z of [-.261,-.198])tube([k*.263,.682,z],[k*.276,.689,z],.009,silver,15,8,.005);
     for(const layer of [-1,1]){
      // Curved face shield follows brow and chin. Separate visor pivot, seal and tear-off tab.
      surface(18,3,(u,v)=>{
       const a=u*1.425;
       return [k*.158*Math.sin(a),.752+layer*(.044+.012*v+.011*u),.061+.166*Math.cos(a)-.006*v];
      },layer>0?white:dark,layer>0?164:174);
     }
     tube([k*.15,.754,.086],[k*.161,.754,.086],.019,alloy,175,14,.013);
     tube([k*.161,.754,.086],[k*.162,.754,.086],.011,black,174,8,.006);
     tube([k*.074,.721,.206],[k*.084,.723,.207],.005,silver,175,7);
    }
   }
   sweep([[0,.958,.56,.025,.022],[0,.926,.577,.019,.018],[0,.782,.591,.014,.014],[0,.657,.593,.023,.015],[0,.606,.583,.037,.02]],black,14,[1,0,0],near?12:5,near?12:6);
  }
  const rim=.098+Grid.spec.floorRaise/1000;
  // Venturi tunnels, stepped floor edges and diffuser.
  shell([[-2.286,0,.16,.094,.032],[-1.93,0,.122,.177,.053],[-1.53,0,.078,.188,.041],[-.7,0,.068,.205,.034],[.29,0,.074,.227,.038],[1.12,0,.088,.219,.043],[1.364,0,.124,.127,.037]],carbon,14,.36,near?20:8,2);
  for(const k of [-1,1]){
   const edgeRows=[[-2.24,.526,.19],[-1.76,.56,.118],[-1.283,.756,.085],[-.93,.821,.076],[.05,.85,.079],[.62,.834,rim],[.978,.588,.128]];
   surface(near?19:6,near?6:2,(u,v)=>{let [z,w,h]=spline(edgeRows,u);return [k*(.28+(w-.28)*v),h+.018*Math.sin(v*PI)+.041*(1-v),z]},carbon,14);
   if(near){
    for(let j=1;j<edgeRows.length;j++){
     const line=r=>[r[1]*k,r[2],r[0]];tube(line(edgeRows[j-1]),line(edgeRows[j]),.017,dark);
    }
    // Real sectioned flow fences, staggered and turned outwards at the exit.
    sectionMark=mesh.data.length;
    for(let j=0;j<4;j++){
     const arc=(u,v)=>{
      const h=.109+.03*j-.072*u*u;
      return [k*(.287+.118*j+.095*u*u+.006*Math.sin(v*tau)),.103+h*(.5+.5*Math.cos(v*tau))-.038*u,1.063-.048*j-u*(.623-.042*j)];
     };
     surface(13,8,arc,carbon,14,true);
     for(let i=0;i<4;i++)tube(arc(i/4,0),arc((i+1)/4,0),.006,alloy,15,6);
    }
    articulate(18);
    for(let j=0;j<3;j++)tube([k*.76,.125,-1.114+j*.075],[k*.79,.168,-1.056+j*.075],.014,black);
   }
   // Undercut sidepod, recessed inlet, shoulder and cooling channels.
   sectionMark=mesh.data.length;
   const pod=[[-1.78,.32*k,.201,.028,.019],[-1.54,.322*k,.226,.119,.094],[-1.29,.376*k,.261,.187,.136],[-.95,.443*k,.318,.26,.196],[-.604,.491*k,.386,.31,.229],[-.307,.518*k,.43,.316,.225],[-.104,.535*k,.459,.31,.207],[.127,.546*k,.479,.298,.177],[.282,.547*k,.49,.274,.151],[.389,.537*k,.496,.248,.118],[.442,.534*k,.496,.221,.092]];
   shell(pod,base,4,.624,near?52:far?8:16);
   if(!far){
    // Rolled intake lip with a recessed throat. All stations follow the same team-specific warp.
    shell([[.39,.534*k,.496,.177,.061],[.449,.534*k,.496,.188,.064],[.461,.534*k,.496,.2,.076],[.455,.534*k,.496,.218,.09],[.432,.534*k,.496,.226,.094]],base,4,.59,near?32:12,2);
    shell([[.372,.534*k,.496,.17,.055],[.403,.534*k,.496,.184,.062],[.45,.534*k,.496,.189,.065]],black,14,.55,near?24:10,1);
    ellipse(k*.534,.496,.395,.195,.069,.007,black,14,.55);
    tube([k*.338,.429,.447],[k*.731,.429,.43],.013,edge,4);
    shell([[.272,.59*k,.654,.022,.008],[.312,.59*k,.666,.113,.04],[.377,.59*k,.656,.099,.036],[.421,.59*k,.655,.022,.01]],base,4,.6,12,2);
    ellipse(k*.59,.666,.306,.098,.034,.009,'#8aa6bc',16,.49);
    sweep([[k*.276,.556,.449,.025,.013],[k*.378,.637,.402,.018,.012],[k*.51,.655,.363,.013,.012],[k*.554,.652,.324,.018,.013]],carbon,14,[0,1,0],near?11:5,6);
    tube([k*.609,.579,.409],[k*.632,.651,.353],.009);
    if(near){
     // Sample the very same superellipse as the skin. Project a raised leading edge and
     // a recessed slit at each radiator exit. Encode row in UV to hide whole vanes.
     for(let j=0;j<11;j++){
      const vent=(u,v,cap)=>{
       const [z,x,y,w,h]=spline(pod,.613-j*.022-.017*u-.014*v);
       const a=.04+u*.52;
       return [x+k*w*signed(Math.sin(a),.624),y+h*signed(Math.cos(a),.624)+.0025+(cap?.012*Math.sin(PI*v*.54)*Math.sin(PI*u)**.26:0),z];
      };
      const id=(u,v)=>[u,j+v*.75];
      surface(8,1,(u,v)=>vent(u,v,false),black,27,false,id);
      surface(8,2,(u,v)=>vent(u,v*.52,true),dark,28,false,id);
     }
     for(const d of [-1,1]){
      // Mirror winglets follow the same structural warp as the fairing.
      tube([k*(.592+.08*d),.678,.39],[k*(.59+.098*d),.724,.389],.004,carbon,14,6);
     }
     foil(u=>[k*(.486+.2*u),.71+.014*Math.sin(u*PI),.4,.088,.075],black,14,.069,8);
     // Overhanging intake shelf with a recessed radiator grid.
     surface(16,5,(u,v)=>[k*(.332+.409*u),.429-.015*Math.sin(PI*u)+.011*v,.442-.025*u+.062*Math.sin(v*1.45)],base,4);
     for(let i=0;i<3;i++)tube([k*.374,.46+.024*i,.421],[k*.685,.46+.024*i,.415],.0024,'#373f49',15,4);
     for(let i=0;i<4;i++)tube([k*(.38+i*.077),.433,.418],[k*(.38+i*.077),.559,.418],.003,dark,15,5);
    }
   }

   articulate(9);
   // Front outwash elements, inboard pylons and sculpted tip plates.
   sectionMark=mesh.data.length;
   function station(j,u){
    const shoulder=Math.exp(-((u-.49)**2)/.042),tip=u**6,b=u*u;
    return [k*u*(.967-.015*Math.sin(j*.85)),.075+[0,.048,.099,.154][j]+.046*b+.018*shoulder-.012*j*tip,2.891-[0,.198,.351,.472][j]-.078*b-.03*tip,[.218,.171,.143,.144][j]+.009*shoulder-.011*tip,[.143,.23,.308,.422][j]+.068*b-.085*tip];
   }
   for(let j=0;j<4;j++){
    if(far&&j%2===1)continue;
    foil(u=>station(j,u),j===2?accent:j===3?base:carbon,j>=2?4:14,.084,near?28:7);
   }
   if(!far){
    const cap=[[2.811,.117,.019],[2.68,.179,.105],[2.4,.221,.16],[2.172,.232,.158],[2.119,.212,.035]];
    const wingCap=(u,v)=>{const [z,y,h]=spline(cap,u);return [k*(.965+.027*v-.032*Math.sin(u*PI)),y+h*(v*2-1),z]};
    surface(16,5,wingCap,base,4);
    if(near){
     for(const v of [0,1]){
      const lip=Array.from({length:9},(_,i)=>[...wingCap(i/8,v),.006,.007]);
      sweep(lip,v?base:carbon,v?4:14,[1,0,0],16,6);
     }
     for(let j=0;j<3;j++)for(let u of [.24,.46,.708,.88]){
      const [x,y,z,ch,p]=station(j,u),[X,Y,Z]=station(j+1,u+.013);
      const pin=[x,y+.935*ch*Math.sin(p),z-.935*ch*Math.cos(p)];
      tube(pin,[X,Y+.005,Z-.009],.0054,silver,15,7);
      tube([X-.008,Y,Z-.008],[X+.008,Y,Z-.008],.008,black,14,7);
     }
     for(let j=0;j<4;j++){
      const z=2.22+.117*j;
      tube([k*.97,.152,z],[k*.997,.152,z],.006,silver,15,8);
     }
     tube([k*.954,.106,2.652],[k*.971,.091,2.252],.011,carbon,14,7);
    }
    tube([k*.962,.382,2.19],[k*.965,.295,2.612],.009,edge,4);
    tube([k*.117,.253,2.374],[k*.161,.092,2.613],.02);
    for(const u of [.28,.773]){
     const [X,Y,Z]=station(3,u);
     tube([X,Y-.084,Z+.079],[X,Y+.018,Z-.028],.0075,alloy,15);
     tube([X,Y+.009,Z-.017],[X,Y+.023,Z-.031],.012,dark,14,6);
    }
   }
   articulate(13);
   for(let z of [-1.82,1.74]){
    const rear=z<0,w=rear?.450:.355,x=k*(rear?.770:.8175),R=.36,part=rear?64:32;
    sectionMark=mesh.data.length;
    const bearing=x-k*(w*.5+.016);
    for(const sign of [-1,1]){
     // Root positions lie inside the tapered survival cell, including the W14's high pivot.
     const upper=[k*(rear?.061:.043),rear?.36:sign>0?.308:.398,z+sign*(rear?.268:.269)],U=[bearing,.413,z+.026];
     arm(upper,U,far?.081:.097,.0145);
     if(!far){
      const lower=[k*.056,rear?.263:.251,z+sign*.285],B=[bearing,.241,z-.016];
      arm(lower,B,.083,.013);
      if(near)for(const loc of [upper,lower,U,B]){
       tube([loc[0]-.018,loc[1],loc[2]],[loc[0]+.018,loc[1],loc[2]],.023,'#666f7a',15,9)
      }
     }
    }
    articulate(6);
    if(!far){
     arm([k*.059,.417,z-.075],[bearing,.238,z-.023],.056,.0115,398);
     if(near){
      // Both rod-end assemblies use the pull/push inversion of the rod itself.
      for(const [a,y,dz] of [[.096,.405,-.072],[Math.abs(bearing),.238,-.023]]){
       tube([k*(a-.018),y,z+dz],[k*(a+.018),y,z+dz],.021,alloy,399,10);
       tube([k*(a-.021),y,z+dz],[k*(a-.017),y,z+dz],.015,dark,398,6,.012);
       tube([k*(a-.021),y,z+dz],[k*(a-.022),y,z+dz],.007,silver,399,6,.002);
      }
     }
     sectionMark=mesh.data.length;
     arm([k*.086,.298,z-.152],[bearing,.336,z-.122],.042,.009);
     if(rear)tube([k*.114,.344,z],[bearing,.34,z],.028,black);
     articulate(6);sectionMark=mesh.data.length;
     tube([x-k*(w*.5+.031),R,z],[x,R,z],.165,carbon,14,near?24:10);
     if(!rear){
      // Stationary aerodynamic brow above the rotating front tyre.
      surface(near?14:6,3,(u,v)=>[x-k*w*.45+k*(v*.064-.018),R+.398*Math.cos(u*1.42-.9),z+.398*Math.sin(u*1.42-.9)],carbon,14);
      tube([x-k*.188,.747,z-.11],[x-k*.206,.421,z-.117],.014);
     }
    }
    if(!far)articulate(15);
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
     tube([k*.096,.254,z-.037],[hub,.31,z+.023],.006,'#505059',206,6);
    }
    const sections=near?72:far?14:24;
    function ring(profile,color,m=5,number=sections){
     surface(profile.length-1,number,(u,v)=>{
      const [a,b]=profile[Math.round(u*(profile.length-1))];
      const dish=a>0&&m!==5&&m!==18?.022*(1-clamp((b-.072)/.156,0,1)):0;
      return [x+k*(a*w-dish),R+b*Math.cos(v*tau),z+b*Math.sin(v*tau)];
     },color,m+part,true,(u,v)=>[profile[Math.round(u*(profile.length-1))][0]+.5,v]);
    }
    ring(far?[[-.5,.001],[-.5,.314],[-.395,.358],[.395,.358],[.5,.314],[.5,.001]]:
    [[-.487,.008],[-.487,.223],[-.502,.267],[-.499,.303],[-.48,.328],[-.444,.349],[-.403,.357],[-.32,.360],[-.17,.3615],[0,.362],[.17,.3615],[.32,.36],[.403,.357],[.444,.349],[.48,.328],[.499,.303],[.502,.267],[.488,.228]],'#27272a');
    if(!far){
     ring([[.488,.232],[.507,.224],[.51,.213],[.499,.206],[.481,.18],[.482,.076],[.503,.057],[.514,.044],[.507,.001]],'#1d2026',14);
     ring([[.508,.226],[.512,.218]],'#767c83',15);
     ring([[.504,.285],[.509,.279]],compound,18);
     ring([[.505,.325],[.509,.322]],compound,18);
     ring([[.513,.059],[.522,.05],[.521,.04]],alloy,15,near?24:12);
     ring([[.523,.042],[.537,.033],[.537,.001]],edge,15,near?12:7);
     if(near){
      ring([[.537,.029],[.54,.024],[.54,.017]],'#41434b',15,12);
      ring([[.54,.017],[.542,.013],[.542,.001]],alloy,15,6);
      ring([[.498,.243],[.506,.248],[.501,.251]],'#383840',5,60);
      ring([[.488,.191],[.493,.19],[.491,.185]],'#383b42',14,60);
      tube([x+k*w*.469,R+.195,z],[x+k*w*.493,R+.195,z],.005,alloy,part+15,6);
      tube([x+k*w*.493,R+.195,z],[x+k*w*.496,R+.195,z],.004,black,part+14,6,.001);
      for(let j=0;j<18;j++){
       const point=(u,v,r)=>[x+k*(w*(.486+.013*v)-.022*(1-clamp((r-.072)/.156,0,1))),R+r*Math.cos(u),z+r*Math.sin(u)];
       let a=j*tau/18;
       mesh.quad(point(a,0,.076),point(a+.055,0,.076),point(a+.227,1,.202),point(a+.21,1,.202),'#4a4e54',part+15);
      }
      for(let j=0;j<2;j++){
       surface(24,1,(u,v)=>[x+k*w*.506,R+(.285+v*.037)*Math.cos(u*1.17+j*PI-.58),z+(.285+v*.037)*Math.sin(u*1.17+j*PI-.58)],compound,part+19,false,(u,v)=>[k<0?1-u:u,1-v]);
      }
     }
    }
   }
   sectionMark=mesh.data.length;
   arm([k*.093,.277,-1.966],[k*.174,.712,-2.263],.092,.021);
   if(!far)sweep([[k*.171,.675,-2.23,.021,.017],[k*.174,.702,-2.267,.025,.018],[k*.175,.719,-2.298,.022,.015],[k*.175,.744,-2.343,.013,.011]],carbon,14,[1,0,0],7,6);
   articulate(23);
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
   tube([0,.874,-2.365],[0,.83,-2.457],.009,silver,463);
   tube([0,.868,-2.346],[0,.894,-2.45],.015,dark,15);
   tube([-.032,.949,-2.539],[.032,.949,-2.539],.014,alloy,15,12);
  }
  shell([[-2.492,0,.254,.062,.088],[-2.424,0,.264,.084,.126],[-2.14,0,.286,.13,.135],[-1.97,0,.316,.173,.153]],dark,14,.52,near?16:8,1);
  tube([0,.437,-2.192],[0,.437,-2.507],.078,'#9c8978',15,near?32:9,.073);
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
   // Dash surround, carbon column and the front edge of the cockpit tub.
   tube([0,.616,.47],[0,.548,.63],.041,carbon,14,14);
   for(let k of [-1,1]){
    surface(9,12,(u,v)=>[k*(.127+.116*u+.036*Math.sin(v*PI)),.402+v*.238,.602-.346*u*u-.045*v],carbon,14);
    tube([.208*k,.65,.068],[.218*k,.659,.393],.023,black,14,12);
    tube([.218*k,.659,.393],[.129*k,.638,.548],.022,black,14,12);
    tube([.129*k,.638,.548],[.001*k,.642,.584],.021,black,14,12);
   }
   // Race steering wheel and backlit dash.
   const wheelOffset=mesh.data.length;
   ellipse(0,.626,.366,.144,.076,.033,dark,142,.28);
   tube([0,.628,.394],[0,.628,.53],.029,black,142,18);
   for(const z of [.402,.423,.456]){
    tube([0,.628,z-.008],[0,.628,z+.008],.044,z===.423?edge:alloy,143,16,.038);
   }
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
    // Upper thumb rolls and grip cut-out with exposed carbon.
    sweep([[k*.088,.689,.349,.014,.014],[k*.123,.694,.342,.016,.016],[k*.156,.688,.348,.019,.019],[k*.166,.667,.35,.017,.016]],black,142,[0,0,1],10,8);
    tube([k*.101,.69,.32],[k*.123,.69,.32],.011,alloy,143,10);
    for(let j=0;j<5;j++)tube([k*(.101+j*.004),.69,.32],[k*(.102+j*.004),.69,.32],.0124,black,142,10);
    for(let j=0;j<3;j++)box(k*.084,.673-j*.018,.32,.005,.009,.005,j===1?'#ffa444':white,149);
    tube([k*.143,.556,.357],[k*.146,.695,.356],.034,black,142);
    for(let j=0;j<4;j++){
     let y=.668-j*.025;
     tube([k*.097,y,.344],[k*.097,y,.315],.0104,alloy,143,12);
     tube([k*.097,y,.315],[k*.097,y,.314],.0095,[edge,'#e32738','#2174ca',white][j],132,12,.0001);
    }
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
    tube([k*.155,.594,.311],[k*.149,.581,.291],.043,base,152,14,.045);
    tube([k*.153,.589,.303],[k*.149,.581,.291],.045,edge,152,14);
   }
   // Three separately coloured knurled rotaries, tick marks and indicator fins.
   for(let j=-1;j<=1;j++){
    const x=.056*j,y=.578,c=j===-1?'#f8ce31':j===1?'#42deac':'#be73e6';
    tube([x,y,.335],[x,y,.316],.023,dark,142,18);
    tube([x,y,.316],[x,y,.314],.022,c,132,18,.015);
    tube([x,y,.314],[x,y,.302],.015,black,142,12,.012);
    tube([x,y,.302],[x,y,.301],.012,alloy,143,12,.001);
    for(let i=0;i<12;i++){
     const a=i*tau/12,at=r=>[x+r*Math.sin(a),y+r*Math.cos(a),.312];
     tube(at(.017),at(.021),.0013,black,142,4);
    }
    tube([x,y,.3],[x+j*.006,y+.011,.3],.0027,white,132,6);
   }
   for(let i=wheelOffset;i<mesh.data.length;i+=12){mesh.data[i+1]+=.031;mesh.data[i+2]+=.092}
   // Sleeves. U is the distance along each bone, carried through to the IK pass.
   for(const k of [-1,1]){
    const A=[k*.15,.584,-.065],B=[k*.205,.389,.16],C=[k*.149,.612,.383];
    for(const [a,b,id]of [[A,B,24],[B,C,25]]){
     const axis=unit(sub(b,a)),X=unit(cross(axis,[0,1,0])),Y=unit(cross(axis,X));
     const sleeve=(u,v)=>{
      const r=(id===24?.067-u*.014:.054-u*.011)+.004*Math.sin(8*PI*u+1.2*Math.sin(tau*v))*Math.sin(PI*u);
      return add(add(a,scale(sub(b,a),u)),add(scale(X,r*Math.cos(v*tau)),scale(Y,r*Math.sin(v*tau))));
     };
     surface(16,12,sleeve,base,id*32+24,true);
     surface(16,2,(u,v)=>{
      const p=sleeve(u,.69+.036*v);p[1]+=.001;return p;
     },edge,id*32+24);
    }
   }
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
      box(X(j?.523:.607),.369,z+.096,.059,.132,.106,carbon);
      box(X(j?.524:.607),.373,z+.153,.045,.092,.009,black);
      for(let i=0;i<4;i++)box(X(j?.525:.609),.34+.022*i,z+.16,.036,.004,.012,alloy,15);
      articulate(15);
     }
    }
   }
   box(0,.032,-.165,.296,.01,3.14,'#aa8761',15);
   for(const z of [1.11,.33,-.383,-1.348])for(const k of [-1,1]){
    const X=.09*k;
    box(X,.025,z,.078,.006,.107,silver,15);
    if(near)for(const dz of [-.032,.032]){
     tube([X,.0222,z+dz],[X,.0209,z+dz],.011,alloy,15,10,.0002);
     tube([X,.0213,z+dz],[X,.0202,z+dz],.005,black,14,6,.0003)
    }
   }
   if(near){
    for(let z of [-1.121,-.7,.03,.822]){
     tube([0,.028,z],[0,.025,z],.032,alloy,15,22,.0002);
     tube([0,.025,z],[0,.022,z],.021,black,14,18,.0002)
    }
    for(let k of [-1,1]){
     // Venturi throat narrows into a sweeping inner diffuser. Edge fences follow the roof.
     for(let j=0;j<4;j++){
      surface(28,3,(u,v)=>{
       const r=.208+.163*j+.037*Math.sin(u*3+j*.17)-.062*u;
       const h=.041+.065*Math.exp(-((u-.08)**2)*55)+.163*u**5;
       return [k*(r+.009*v),.031+v*(h-.01),1.072-3.357*u]
      },j%2?carbon:dark,14)
     }
     for(let j=0;j<10;j++)tube([k*.158,.041,.98-j*.265],[k*.199,.044,.99-j*.265],.004,alloy,15,6);
     // Outboard return and skid rails meet the rising throat under the coke bottle.
     sectionMark=mesh.data.length;
     for(let rail of [0,1]){
      const line=[[-1.94,.488,.157],[-1.57,.512,.082],[-1.32,.587,.06],[-1.12,.718,.039],[-.87,.793,.038],[-.36,.812,.048],[.227,.808,.049],[.59,.782,.064],[.83,.673,.082]];
      sweep(line.map(([z,x,y])=>[k*(x-.045*rail),y+.003*rail,z,.013,.009]),rail?'#33363c':carbon,14,[0,1,0],28,8);
     }
     for(let j=0;j<5;j++){
      const z=-1.025+j*.29;
      sweep([[k*.72,.078,z-.035,.007,.005],[k*.766,.049,z-.03,.007,.005],[k*.815,.048,z,.007,.005]],carbon,14,[0,1,0],5,6);
     }
     articulate(18);
     tube([k*.248,.664,-.241],[k*.261,.719,-.243],.014,alloy,15);
    }
    // Pitot, aerials and the raised visor seal.
    tube([0,.59,.725],[0,.725,.714],.0045,carbon,14,8,.0019);
    tube([.038,.58,.812],[.038,.683,.806],.003,alloy,15,7,.0018);
    for(let k of [-1,1])tube([k*.138,.803,.095],[k*.104,.805,.177],.005,black,174);
   }
  }
  return mesh;
 }
 return {Mesh,formula,palette,patch,rgb,add,sub,scale,unit,cross,cages,cageShader};
})();
