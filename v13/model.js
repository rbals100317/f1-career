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
globalThis.Model=(function createModel12(){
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
 // Fitted offsets at inlet / crown / ramp / tail, in metres. The two
 // splines control width and top height separately. An extra section
 // describes mirror offset, nose flattening, diffuser edge and grip arch.
 const lofts=[
  [[ .010, .021,-.016,-.009],[ .004, .005,-.027,-.012],[-.018,.003,.013,-.004]], // MCL60
  [[-.012,-.022, .018, .037],[ .009, .024, .031, .012],[ .008,.016,.008, .003]], // SF-23
  [[ .023, .012,-.012,-.018],[ .011, .008,-.029,-.011],[ .019,.010,.015, .005]], // RB19
  [[-.039,-.067,-.034, .024],[-.003,-.018, .017, .028],[ .057,.004,.005,-.006]], // W14
  [[ .014,-.016,-.026,-.011],[-.009, .009,-.014,-.009],[ .018,.001,.008, .004]], // FW45
  [[ .014, .025,-.008,-.028],[ .018, .031, .006,-.017],[ .016,.009,.019, .001]], // AMR23
  [[-.013,-.021, .013, .033],[ .003, .017, .019, .011],[-.014,.017,.004, .008]], // VF-23
  [[ .009,-.006, .016,-.019],[ .006,-.013,-.011, .021],[-.012,.006,.011,-.001]], // AT04
  [[-.012, .014,-.018, .014],[ .016, .026,-.013,-.012],[ .021,.008,.017,-.005]], // A523
  [[-.008,-.022,-.031,-.006],[ .001,-.017,-.024, .009],[-.016,.002,.007, .006]]  // C43
 ];
 // AS11 controls in grid order. Outboard incidence gradient, spoon depth [m],
 // roll-hoop taper and carbon wheel cover dishing [m]. Artistic fits.
 const aero11=[
  [-.108,.021,.086,.003],[-.044,.017,.176,.006],[-.133,.026,.064,.005],
  [-.069,.019,.025,.004],[-.089,.013,.137,.006],[-.148,.029,.108,.007],
  [-.051,.022,.153,.005],[-.081,.014,-.079,.003],[-.124,.023,-.031,.006],
  [-.094,.015,-.048,.007]
 ];
 // Cockpit modules for the AS12 per-team near meshes. Millimetres in the
 // control drawings, metres in the tub. Reference silhouettes, not CAD measurements.
 // Web stations = x, upper edge, lower edge. Switch centres are left/right pairs.
 const cockpit12=[
  {car:'MCL60',web:[[0,707,551],[57,707,551],[79,697,556],[99,701,558],[113,691,573],[121,664,594],[123,632,617]],
   keys:[[90,670],[110,666],[92,648],[101,627],[92,605],[91,581]],tone:'#ff8420',rings:['#2abce8','#f7d151','#fb6827'],collar:[.192,.711,.063],roll:695,arc:3,shift:1,cuff:2},
  {car:'SF-23',web:[[0,706,545],[45,706,548],[73,706,552],[88,705,557],[112,688,579],[123,662,600],[124,641,622]],
   keys:[[91,681],[109,666],[90,655],[107,643],[90,631],[105,619],[90,605],[96,582]],tone:'#fbd944',rings:['#f8ce31','#d93236','#f8ce31'],collar:[.196,.703,.082],roll:701,arc:0,shift:0,cuff:3},
  {car:'RB19',web:[[0,711,548],[40,710,555],[67,704,553],[83,698,560],[109,697,584],[119,690,602],[119,639,619]],
   keys:[[96,665],[96,639],[96,615],[92,589]],tone:'#ed3a3f',rings:['#259fcb','#dab348','#aaef5b'],collar:[.189,.717,.046],roll:689,arc:5,shift:2,cuff:1},
  {car:'W14',web:[[0,708,545],[55,708,545],[87,704,549],[104,697,558],[118,685,570],[121,668,599],[121,645,613]],
   keys:[[89,672],[106,659],[89,646],[107,634],[91,621],[101,602],[90,584]],tone:'#3ae5d0',rings:['#eda7ee','#ffd25c','#32f0cc'],collar:[.203,.706,.088],roll:699,arc:0,shift:1,cuff:2},
  {car:'FW45',web:[[0,612,549],[37,609,554],[69,622,553],[82,654,554],[93,675,570],[108,679,590],[121,653,615]],
   keys:[[93,651],[91,628],[91,605],[89,583],[67,609],[48,601]],tone:'#37baff',rings:['#408ffe','#f0343e','#37d8f0'],collar:[.199,.695,.053],roll:675,arc:1,shift:1,cuff:3,fixed:true},
  {car:'AMR23',web:[[0,708,548],[51,707,550],[71,702,552],[97,706,559],[111,697,568],[121,678,578],[125,655,618]],
   keys:[[89,677],[107,671],[91,654],[108,646],[91,631],[108,622],[91,608],[93,584]],tone:'#94f55f',rings:['#b69aeb','#68df62','#f7cb51'],collar:[.187,.723,.071],roll:697,arc:2,shift:0,cuff:1},
  {car:'VF-23',web:[[0,705,548],[35,705,554],[69,705,551],[86,702,555],[107,692,577],[121,675,599],[124,641,615]],
   keys:[[89,678],[106,665],[90,653],[107,640],[90,627],[107,615],[89,602],[94,580]],tone:'#f1f1f8',rings:['#e33b37','#efebec','#54d2ac'],collar:[.202,.718,.06],roll:698,arc:1,shift:0,cuff:2},
  {car:'AT04',web:[[0,709,551],[34,708,556],[65,705,552],[79,700,558],[107,699,569],[119,683,594],[122,638,619]],
   keys:[[98,667],[96,643],[94,619],[91,594]],tone:'#a6cdf8',rings:['#f89b37','#5cc9ea','#e4434e'],collar:[.194,.72,.09],roll:692,arc:4,shift:2,cuff:1},
  {car:'A523',web:[[0,712,533],[35,708,547],[64,704,561],[83,697,576],[108,685,593],[115,673,608],[122,647,618]],
   keys:[[89,668],[106,655],[88,644],[101,630],[87,615],[82,592]],tone:'#ff9ada',rings:['#229af2','#e7eef7','#ff8bcd'],collar:[.188,.7,.051],roll:692,arc:6,shift:1,cuff:2,one:true},
  {car:'C43',web:[[0,706,540],[34,706,553],[65,704,550],[85,699,561],[110,682,581],[122,665,606],[125,647,617]],
   keys:[[88,673],[106,661],[88,650],[105,629],[88,618],[92,593]],tone:'#ce233d',rings:['#2ab7fe','#2ab7fe','#2ab7fe'],collar:[.197,.713,.043],roll:692,arc:2,shift:0,cuff:3}
 ];
 const stations=cages.map((row,id)=>row.concat(lofts[id],[aero11[id]]));
 const cageShader=stations[0].map((_,c)=>
  'const vec4 station'+c+'[10]=vec4[10]('+stations.map(row=>
   'vec4('+row[c].map(n=>n.toFixed(5)).join(',')+')').join(',')+');'
 ).join('\n');
 // One rig across all seven tessellations. Team and compound are instanced,
 // never baked into the shared GPU mesh. LOD -1 is the editable source.
 // AS10.1 binds vertex numbers, not positions. Preserve the exact original
 // topology when reading old GLBs. AS11.1 has its own signed station table.
 function formula(teamId=2,tire=1,simple=false,paint=0,open=false,lod=simple?2:0,legacy=false,spec=null){
  const net=spec?Bodies12.select(spec.team,spec.round):null;
  const art=net&&spec.revision!==12010&&globalThis.Sculpt13?Sculpt13.make(net):null;
  const mesh=new Mesh(),master=lod===-1,bench=lod<=0,near=lod<=1,far=lod>=4;
  const level=clamp(lod+1,0,6),steps=[6,4,3,2,1,1,1][level],n=[64,44,32,22,16,12,8][level];
  // The indexed production model can contain >1,100,000 vertex records.
  // Allocate a bounded typed slab once. AS10/11 retain their Float64 rounding.
  let cursor12=0;
  const size12=()=>spec?cursor12:mesh.data.length;
  if(spec){
   mesh.data=new Float32Array([405000,270000,170000,36000,23000,5800,3700][level]*36);
   mesh.vert=function(p,n,c,m,u,v){
    let d=this.data,i=cursor12;
    if(i+12>d.length){const next=new Float32Array(d.length+Math.ceil(d.length/6));next.set(d);this.data=d=next}
    d[i]=p[0];d[i+1]=p[1];d[i+2]=p[2];
    d[i+3]=n[0];d[i+4]=n[1];d[i+5]=n[2];
    d[i+6]=c[0];d[i+7]=c[1];d[i+8]=c[2];
    d[i+9]=m;d[i+10]=u;d[i+11]=v;cursor12=i+12;
   };
  }
  const radial=[48,32,24,18,14,10,8][level];
  const dark='#1c2027',carbon='#20232a',black='#090b10',alloy='#858c96',silver='#c1c9d0',white='#f3f5f3';
  function tube(a,b,r,col=carbon,m=14,k=near?9:5,r2=r){
   if(!near||k<=6)return mesh.rod(a,b,r,col,m,k,r2);
   if(master&&k>=9)k=Math.ceil(k*1.38);
   // Radial normals for round pipes. Keep small hex fasteners faceted.
   const axis=unit(sub(b,a)),U=unit(cross(axis,Math.abs(axis[1])>.92?[0,0,1]:[0,1,0])),V=cross(axis,U);
   patch(mesh,1,k,(u,v)=>add(u?b:a,add(scale(U,(u?r2:r)*Math.cos(tau*v)),scale(V,-(u?r2:r)*Math.sin(tau*v)))),col,m,true);
  }
  const box=(x,y,z,w,h,l,c=carbon,m=14)=>mesh.box(x,y,z,w,h,l,c,m);
  const surface=(...p)=>patch(mesh,...p);
  // C1 continuous fairing along a spline. Frame roll is fixed by the reference
  // direction. This avoids visible polygon joints at bends in the halo.
  function sweep(rows,col,m,ref=[0,1,0],rings=near?24:9,sides=near?12:6){
   if(master){rings+=Math.ceil(rings*.35);sides+=2}
   else if(lod===1){rings=Math.ceil(rings*.78);sides=Math.max(6,sides-2)}
   else if(lod===2){rings=Math.ceil(rings*1.4);sides+=2}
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
   // Short bevels adjacent to long straight panels must never turn a loft
   // inside out. Restrict the longitudinal tangent to the shorter segment.
   const list=Array.from({length:(rows.length-1)*amount+1},(_,i)=>{
    const p=spline(rows,i/((rows.length-1)*amount));
    if(i%amount===0)return p;
    const j=Math.floor(i/amount),t=i/amount-j,s=1-t;
    const z=rows[j][0],d=rows[j+1][0]-z;
    const slope=h=>h*d>0?Math.sign(d)*Math.min(Math.abs(h),Math.abs(d)):0;
    const m0=j===0?d:slope(z-rows[j-1][0]);
    const m1=j+2===rows.length?d:slope(rows[j+2][0]-d-z);
    p[0]=z+t*t*(3-2*t)*d+t*s*s*m0-t*t*s*m1;
    return p;
   });
   surface(list.length-1,res,(u,v)=>{
    let [z,x,y,w,h]=list[Math.round(u*(list.length-1))];
    return [x+Math.max(.0003,w)*signed(Math.cos(v*tau),shape),y-Math.max(.0003,h)*signed(Math.sin(v*tau),shape),z];
   },col,m,true);
  }
  function ellipse(x,y,z,w,h,l,c,m=4,shape=1){
   const small=Math.max(w,h,l)<.069;
   surface(small?[10,8,6,5,4,3,3][level]:[22,16,12,9,6,5,4][level],small?[18,14,10,8,7,6,6][level]:radial,(u,v)=>{
    let f=(u-.5)*3.139,cs=signed(Math.cos(f),shape);
    return [x+w*cs*signed(Math.cos(v*tau),shape),y+h*signed(Math.sin(f),shape),z+l*cs*signed(Math.sin(v*tau),shape)];
   },c,m,true);
  }
  // Airfoil sections meet along a thin trailing edge. span() returns
  // x, y, z, chord length and pitch at each station on the span.
  function foil(span,c,m=14,thick=.07,segments=near?26:far?4:8){
   if(master)segments=Math.ceil(segments*1.42);
   if(lod===2||lod===4)segments+=4;
   surface(segments,[34,24,16,12,8,6,4][level],(u,v)=>{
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
   surface([9,6,4,2,1,1,1][level],[20,16,12,10,6,6,4][level],(u,v)=>{
    const f=Math.cos(tau*v),z=chord*(f*.5-.084)*(1-.18*u)*(art?1+art.T[8]*6*Math.sin(Math.PI*u):1);
    const y=h*Math.sin(tau*v)*(1+.32*f);
    return add(add(add(a,scale(sub(b,a),u)),scale(ch,z)),scale(normal,y))
   },carbon,material,true);
  }
  // Tag contiguous ranges. Shared geometry stays instanced while the vertex stage
  // evaluates packaging, kinematics and damage independently for each chassis.
  let sectionMark=0;
  const articulate=id=>{for(let i=sectionMark+9;i<size12();i+=12)mesh.data[i]=mesh.data[i]%32+id*32};
  function assembly(id,build){
   const saved=sectionMark;sectionMark=size12();
   build();articulate(id);sectionMark=saved;
  }
  // Flag AS11 surfaces without touching any of the exported UV channels or
  // changing the integer part/material namespace. Decoded before CAR shading.
  function station11(start){
   for(let i=start+7;i<size12();i+=12)mesh.data[i]+=16;
  }
  // Turned parts follow a measured axial profile, with independent corner
  // bands for the machined bevel and end faces. Avoid a pole at radius zero.
  function lathe(p,axis,profile,color,mat=15,N=radial){
   const z=unit(axis),a=unit(cross(z,Math.abs(z[1])>.95?[1,0,0]:[0,1,0])),b=cross(a,z);
   surface(profile.length-1,N,(u,v)=>{
    const [t,r]=profile[Math.round(u*(profile.length-1))];
    return add(add(p,scale(z,t)),add(scale(a,r*Math.cos(tau*v)),scale(b,r*Math.sin(tau*v))));
   },color,mat,true);
  }
  function capBolt(p,axis,r,col=silver,mat=15){
   const b=add(p,scale(axis,r*.64)),c=add(b,scale(axis,r*.15));
   tube(p,b,r,col,mat,6);tube(b,c,r,col,mat,6,r*.52);
   tube(c,add(c,scale(axis,-.0003)),r*.515,black,mat===15?14:mat,6,.0001);
  }
  function line(rows,r,c=alloy,m=15,ref=[1,0,0],sides=6){
   sweep(rows.map(v=>v.concat(r,r)),c,m,ref,Math.max(5,(rows.length-1)*(master?5:bench?3:2)),sides);
  }
  function flange(z,w,h,y,col,m,curve=.62){
   surface(1,radial,(u,v)=>[(u?w:.0002)*signed(Math.cos(v*tau),curve),y+(u?h:.0002)*signed(Math.sin(v*tau),curve),z],col,m,true);
  }
  // Continuous rubber or paint return around a fairing edge. The endpoints
  // coincide with the outer shell, so a removed panel also has a visible rim.
  function reveal(section,bore,back,shape,col=carbon,mat=14,N=radial){
   const [z,x,y,w,h]=section;
   const rows=[[0,0],[bore*.68,0],[bore,Math.sign(back)*bore*.31],[bore,back]];
   surface(3,N,(u,v)=>{
    const [r,d]=rows[Math.round(u*3)];
    return [x+(w-r)*signed(Math.cos(v*tau),shape),y+(h-r)*signed(Math.sin(v*tau),shape),z+d];
   },col,mat,true);
  }
  function duct13(k){
    const q=art.T[8],p=art.T[9]-.5;
    const link=[[-2.04,.095,.455,.039,.044],[-1.66,.12+q,.507+p*.18,.084,.077+q*.6],
    [-1.09,.163+q,.566+p*.39,.126+q,.114+q],[-.73,.168+q,.648+p*.36,.128+q,.144],[-.41,.12,.729,.08,.13]];
    if(net.team===3||net.team===8)link.splice(2,0,[-1.35,.165,.568,.109,.096]);return link
   }
   // Carbon survival cell, anti-intrusion nose, sculpted top and airbox.
  sectionMark=size12();
   const stem=net?[...Bodies12.shell([[-568,367,368,274],[-521,370,383,281],[-230,362,362,282],[170,354,352,283],[580,355,295,244],...net.tub,[2049,276,125,113]])]:null;
   if(art)art.skin("tub",stem,steps,n,{surface,base,signed,spline});else shell(stem||[[-.568,0,.367,.368,.274],[-.521,0,.37,.383,.281],[-.23,0,.362,.362,.282],[.17,0,.354,.352,.283],[.58,0,.355,.295,.244],[1.17,0,.362,.219,.194],[1.46,0,.348,.177,.168],[1.67,0,.33,.154,.144],[2.049,0,.276,.125,.113]],base,4,.67);
   if(!legacy&&near){
    // Service seam around the upper damper cover and quick releases along
    // the sides of the nose. Bind the strip to the same survival-cell cage.
    const tub=stem?stem.slice(4):[[.58,0,.355,.295,.244],[1.17,0,.362,.219,.194],[1.46,0,.348,.177,.168],[1.67,0,.33,.154,.144],[2.049,0,.276,.125,.113]];
    const lid=(t,a,r=0)=>{
     const [z,x,y,w,h]=spline(tub,t);
     return [x+(w+r)*signed(Math.sin(a),.67),y+(h+r)*signed(Math.cos(a),.67),z];
    };
    for(const k of [-1,1]){
     surface(36,1,(u,v)=>lid(.20+u*.59,k*(.815+v*.014),.0026),dark,14);
     for(const t of [.235,.364,.617,.755]){
      const p=lid(t,k*.749,.002);
      const D=unit([k*.611,.78,.31]);
      lathe(p,D,[[-.004,.0065],[.001,.0065],[.0015,.004],[.0015,.001]],alloy,15,9);
     }
    }
    for(const t of [.2,.79]){
     surface(24,1,(u,v)=>lid(t+v*.0016,1.65*(u-.5),.0023),carbon,14);
    }
   }
   if(near){
    flange(-.565,.371,.277,.368,carbon,14);
    flange(2.048,.125,.113,.276,black,14);
    for(const s of [-1,1])for(const j of [-1,1])
     capBolt([.086*s,.276+j*.064,2.048],[0,0,1],.0138);
   }
  articulate(11);
  assembly(29,()=>{
   if(art)art.skin("nose",Bodies12.shell(net.nose),steps,n,{surface,base,signed,spline});else shell(net?Bodies12.shell(net.nose):[[2.052,0,.276,.125,.113],[2.17,0,.254,.117,.101],[2.332,0,.225,.11,.087],[2.47,0,.2,.105,.074],[2.59,0,.187,.108,.069],[2.696,0,.177,.111,.064],[2.744,0,.178,.095,.055],[2.768,0,.175,.064,.031],[2.779,0,.174,.003,.003]],base,4,net?net.perimeter[4]:.61);
   if(near){
    shell([[2.05,0,.276,.122,.11],[2.066,0,.274,.121,.105],[2.124,0,.26,.115,.096]],carbon,14,.66,radial,1);
    flange(2.12,.115,.095,.26,dark,14);
    for(const side of [-1,1]){
     line([[side*.122,.281,2.057],[side*.109,.228,2.326],[side*.105,.193,2.55],[side*.105,.18,2.696]],.00185,carbon,14,[0,1,0],5);
     for(let j=0;j<3;j++)capBolt([side*.12,.25+.026*j,2.071],[side,0,0],.0045);
    }
   }
  });
   sectionMark=size12();
   shell([[-2.211,0,.324,.107,.091],[-2.01,0,.333,.173,.143],[-1.72,0,.32,.193,.167],[-1.445,0,.308,.243,.184],[-1.23,0,.315,.293,.207],[-.884,0,.36,.343,.255],[-.723,0,.363,.363,.268],[-.521,0,.37,.383,.281]],base,4,.69);
   if(art)art.skin("spine",Bodies12.shell([[-2120,435,41,29],...net.cover,[-423,740,189,342],[-320,730,166,346],[-279,723,110,254]]),steps,n,{surface,base,signed,spline});else shell(net?Bodies12.shell([[-2120,435,41,29],...net.cover,[-423,740,189,342],[-320,730,166,346],[-279,723,110,254]]):[[-2.12,0,.435,.041,.029],[-1.72,0,.478,.112,.085],[-1.33,0,.54,.168,.139],[-.84,0,.63,.255,.237],[-.59,0,.696,.216,.325],[-.423,0,.74,.189,.342],[-.32,0,.73,.166,.346],[-.279,0,.723,.11,.254]],base,4,.89);
   if(!legacy&&!far){
    // Roll-hoop fairing closes the open front of the engine cowl. The
    // visible front face below the intake is a removable carbon seat back.
    reveal([-.279,0,.723,.11,.254],.009,-.04,.89);
    flange(-.286,.106,.248,.723,'#14171b',14,.89);
    if(near){
     reveal([-.521,0,.37,.383,.281],.006,-.037,.69);
     reveal([-2.211,0,.324,.107,.091],.006,.051,.69);
     reveal([-2.12,0,.435,.041,.029],.004,.036,.89);
     for(const k of [-1,1]){
      // Carbon lower lip of the cooling cannon, with an internal wall
      // continuing into the hollow cover in the exploded view.
      reveal([-2.04,k*.095,.455,.039,.044],.0037,.06,.76);
      const spine=art?duct13(k):[[-2.04,.095,.455,.039,.044],[-1.66,.12,.507,.084,.077],[-1.09,.163,.566,.126,.114],[-.73,.168,.648,.128,.144],[-.41,.12,.729,.08,.13]];
      const cut=(u,a,r)=>{
       const [z,x,y,w,h]=spline(spine,u);
       return [k*(x+(w+r)*signed(Math.cos(a),.76)),y+(h+r)*signed(Math.sin(a),.76),z];
      };
      for(const t of [.19,.51,.712]){
       surface(21,1,(u,v)=>cut(t+v*.0016,-.96+u*2.21,.0025),dark,14);
       if(bench)for(const a of [-.31,.69])capBolt(cut(t+.013,a,.002),[k*Math.cos(a),Math.sin(a),0],.0044);
      }
     }
    }
   }
   if(art&&bench){
     // Beaded alloy return, ceramic band and safety wire on each outlet.
     for(const k of [-1,1]){
      for(const [a,col] of [[.0396,'#846044'],[.0382,'#706982'],[.036,'#33353c']]){
       surface(48,6,(u,v)=>[k*(.095+(a+.0012*Math.sin(v*tau))*Math.cos(u*tau)),.455+(a+.0048+.0012*Math.sin(v*tau))*Math.sin(u*tau),-2.041+.0012*Math.cos(v*tau)+.88*(a-.0396)],col,15,true)
      }
     }
    }
    articulate(22);
   if(!far){
    // Cooling exit around the exhaust, fairing and gearbox.
    if(!bench)assembly(31,()=>shell([[-2.098,0,.312,.093,.061],[-1.937,0,.296,.161,.135],[-1.695,0,.313,.172,.161],[-1.339,0,.334,.211,.157]],carbon,14,.62,16,2));
    for(let k of [-1,1]){
     sectionMark=size12();
     shell(art?duct13(k).map(([z,x,...a])=>[z,x*k,...a]):[[-2.04,k*.095,.455,.039,.044],[-1.66,k*.12,.507,.084,.077],[-1.09,k*.163,.566,.126,.114],[-.73,k*.168,.648,.128,.144],[-.41,k*.12,.729,.08,.13]],base,4,.76,16,2);
     ellipse(k*.103,.454,-2.041,.036,.04,.005,black,14);
     articulate(22);
     if(legacy&&near)for(let j=0;j<6;j++){
      let z=1.052+.039*j;
      tube([.112*k,.498,z],[.154*k,.472,z+.026],.003,alloy,15,5)
     }
    }
   }
  if(!far){
    sectionMark=size12();
   if(net?.team===9)Bodies12.blade({surface,signed,shell,near,sweep,tube,edge,base});else{
   shell([[-.45,0,.972,.126,.077],[-.33,0,.968,.148,.119],[-.275,0,.966,.138,.119],[-.247,0,.967,.107,.092]],edge,4,.81,18,2);
   if(legacy||!near){
    ellipse(0,.965,-.252,.12,.097,.014,black,14,.79);
    for(const k of [-1,1])tube([0,1.064,-.238],[.084*k,.882,-.238],.009);
   }else{
    shell([[-.274,0,.968,.088,.066],[-.254,0,.966,.094,.077],[-.237,0,.966,.104,.081]],'#12161c',14,.75,36,2);
    flange(-.273,.089,.068,.968,'#07090c',14,.75);
    // An inclined web with a profiled nose casts a narrow shadow into the intake.
    for(const k of [-1,1]){
     sweep([[0,1.047,-.243,.006,.009],[k*.021,1.01,-.244,.0052,.013],[k*.044,.946,-.246,.004,.013],[k*.076,.895,-.249,.009,.009]],carbon,14,[0,0,1],10,8);
     for(let i=0;i<3;i++){
      const x=k*(.018+.019*i);
      tube([x,.914,-.268],[x,1.014,-.268],.0017,'#272d35',15,5);
     }
    }
   }
   if(near){
    // Split inlet, radiused rim, carbon return and internal roll-hoop.
    shell([[-.253,0,.966,.13,.107],[-.235,0,.966,.117,.094],[-.233,0,.966,.105,.082],[-.254,0,.966,.098,.081]],edge,4,.77,26,2);
    if(legacy){
     shell([[-.257,0,.966,.094,.077],[-.237,0,.966,.105,.082]],dark,14,.75,26,2);
     tube([0,.87,-.232],[0,1.041,-.232],.008,dark);
    }else{
     tube([0,.87,-.245],[0,1.041,-.245],.0049,dark);
     lathe([0,1.076,-.368],[0,1,0],[[-.004,.038],[.009,.036],[.014,.024],[.036,.024],[.04,.026]],carbon,14,20);
    }
   }
   }
   tube([0,1.065,-.368],[0,1.142,-.368],.023,dark);
   shell([[-.436,0,1.138,.07,.006],[-.39,0,1.14,.116,.024],[-.35,0,1.14,.119,.025],[-.317,0,1.14,.106,.023],[-.299,0,1.14,.011,.014]],edge,4,.59,near?20:10,2);
   if(near)for(const k of [-1,1]){
    tube([k*.077,1.141,-.326],[k*.077,1.141,-.308],.017,carbon,14,12);
    tube([k*.077,1.141,-.308],[k*.077,1.141,-.306],.015,black,16,12,.0005);
    tube([k*.091,1.14,-.394],[k*.092,1.14,-.421],.016,alloy,15,12,.011);
    if(!legacy){
     const F=[k*.077,1.141,-.305];
     lathe(F,[0,0,1],[[-.008,.016],[.001,.016],[.003,.014],[.003,.011],[0,.011]],dark,14,18);
     tube(F,add(F,[0,0,.002]),.011,'#1b2e42',16,16,.0002);
     tube([k*.092,1.14,-.42],[k*.092,1.14,-.422],.011,black,16,16,.0002);
     capBolt([k*.044,1.162,-.365],[0,1,0],.004);
    }
   }
   if(!legacy)station11(sectionMark);
   articulate(26);
   sectionMark=size12();
   const vane=art?art.fin():[[-.47,1.081,.82],[-.62,1.058,.78],[-.92,.951,.695],[-1.24,.846,.559],[-1.61,.728,.456],[-1.911,.619,.419],[-1.977,.584,.437]];
   surface(near?24:9,3,(u,v)=>{const [z,y,b]=spline(vane,u);return [0,b+v*(y-b),z]},base,4);
   sweep(vane.map(([z,y])=>[0,y,z,.006,.005]),accent,4,[0,1,0],near?22:8,6);
   articulate(10);
  }
  // Recess the cockpit floor. The old opaque cap sliced through the driver's forearms.
  sectionMark=size12();
  shell([[-.48,0,.601,.154,.035],[-.29,0,.587,.267,.057],[-.07,0,.471,.237,.038],[.21,0,.426,.215,.034],[.49,0,.431,.185,.037],[.535,0,.48,.105,.026]],black,14,.72,near?16:8,2);
  articulate(30);
  // Horizontal sections of a full-face shell. Every paint band follows
  // the same surface. Layering three spheres left a stepped crown and an
  // exposed seam across the shield when looking from the cockpit rim.
  const helmet=[
   [.547,-.009,.101,.102],[.566,.007,.122,.132],[.599,.019,.137,.171],
   [.637,.017,.144,.182],[.702,.009,.150,.182],[.752,.001,.151,.177],
   [.805,-.006,.141,.168],[.849,-.011,.113,.137],[.878,-.015,.066,.081],
   [.890,-.018,.024,.031],[.891,-.018,.001,.001]
  ];
  const casque=(u,a,raise=0)=>{
   const [y,z,w,l]=spline(helmet,u);
   const chin=Math.max(0,Math.cos(a))**4*Math.exp(-((u-.233)**2)/.023);
   return [(w+raise)*Math.sin(a),y-.018*chin,z+(l+raise)*Math.cos(a)+.012*chin];
  };
  surface([40,28,21,14,10,7,5][level],radial,(u,v)=>casque(u,-tau*v),edge,164,true);
  if(!far){
   const shield=(u,v,d=0)=>{
    const a=1.39*(2*u-1),t=Math.abs(a/1.39),f=.417+.181*v+(.011-.057*v)*t**5;
    const p=casque(f,a,.006+d);
    p[2]+=.026*Math.cos(a)**2*(1-.15*(v-.5)**2);
    return p;
   };
   const arc=bench?42:near?32:16;
   surface(arc,near?8:4,shield,'#293c54',176);
   surface(arc,2,(u,v)=>shield(u,.857+.142*v,.0019),white,164);
   for(const rim of [0,1]){
    surface(arc,1,(u,v)=>shield(u,rim,-.004*v),black,174);
    if(near)surface(arc,1,(u,v)=>shield(u,rim+(rim?-.029:.035)*v,.0014),dark,174);
   }
   for(const k of [-1,1]){
    // Swept stripes wrap the crown and temple. Keep the top cap intact.
    const strip=(u,v,h)=>casque(.306+.542*u+.016*Math.cos(u*PI*2),
     k*(1.57-.945*Math.sin(PI*u*.642)+v*(.54+.42*Math.sin(PI*u))),h);
    surface(near?24:10,near?6:3,(u,v)=>strip(u,v,.0028),accent,164);
    if(near)surface(24,2,(u,v)=>strip(u,.093*v-.127,.0034),white,164);
    if(near){
     const axle=shield(k>0?1:0,.56),axis=[k,0,.135];
     lathe(axle,axis,[[-.013,.014],[-.004,.018],[.001,.018],[.004,.014],[.005,.008]],alloy,175,16);
     capBolt(add(axle,scale(axis,.004)),axis,.008,black,175);
     // Chin ventilation slots, intake surround and low-impact seal.
     for(let j=0;j<3;j++){
      const slot=(u,v,h)=>casque(.264+.039*j+.021*v+.018*u,k*(.10+.33*u),h);
      surface(7,2,(u,v)=>slot(u,v,.0027),black,174);
      surface(7,1,(u,v)=>slot(u,.76+v*.24,.0037),alloy,175);
     }
     surface(16,3,(u,v)=>casque(.632+.106*u,k*(.15+.062*v+.073*u),.0037),dark,174);
     surface(18,2,(u,v)=>casque(.094+.036*v,PI*k*u,.004),dark,174);
     const tab=shield(k>0?.74:.26,.14,.0033);
     capBolt(tab,[k*.42,0,.9075],.0045,alloy,175);
    }
   }
   for(let k of [-1,1]){
    const points=[[-.335,.583,.237],[-.18,.808,.279],[.15,.907,.28],[.39,.947,.226],[.535,.957,.127],[.575,.956,0]];
    if(legacy)sweep(points.map(([z,y,x],j)=>[k*x,y,z,j===0?.041:.026,j===0?.038:.018]),black,14);
    else {
     // Stiff collar, centre ridge and aerodynamic strip share a smooth
     // radius through the transition from rear post to horizontal halo.
     const halo=[[-.306,.633,.234,.043,.036],[-.254,.738,.26,.033,.029],[-.159,.819,.278,.028,.024],[.017,.875,.285,.027,.021],[.191,.917,.273,.026,.02],[.373,.945,.232,.026,.02],[.51,.955,.158,.027,.02],[.564,.956,.084,.028,.02],[.575,.956,0,.029,.021]];
     sweep(halo.map(([z,y,x,w,h])=>[k*x,y,z,w,h]),'#181b22',14,[0,1,0],near?40:15,near?14:7);
     if(near){
      const lip=(t,v)=>{
       const [z,y,x,w,h]=spline(halo,t);
       return [k*(x+w*(.36+.34*v)),y+h-.002+.0095*v*Math.sin(Math.PI*(t-.24)/.568),z];
      };
      surface(26,3,(u,v)=>lip(.24+u*.568,v),carbon,14);
      surface(26,1,(u,v)=>add(lip(.24+u*.568,1),[k*v*.0022,0,0]),dark,14);
      sweep([[k*.232,.604,-.31,.069,.063],[k*.247,.674,-.273,.06,.044],[k*.259,.734,-.249,.039,.033],[k*.266,.768,-.222,.032,.027]],base,4,[0,0,1],12,12);
      lathe([k*.287,.685,-.268],[k,0,0],[[-.025,.018],[.002,.017],[.003,.012],[.001,.002]],dark,14,16);
      capBolt([k*.29,.685,-.268],[k,0,0],.009,alloy);
     }
    }
    sweep([[k*.217,.655,-.326,.072,.05],[k*.258,.677,-.191,.044,.049],[k*.266,.652,.098,.036,.034],[k*.248,.644,.314,.031,.029],[k*.19,.621,.493,.023,.026],[k*.087,.608,.549,.019,.022],[0,.603,.559,.016,.021]],base,4);
    if(near){
     // Lower rim, head rest and halo brackets. Rear brackets attach to the survival cell.
     sweep([[k*.191,.696,-.238,.038,.054],[k*.193,.683,-.136,.037,.059],[k*.2,.66,.046,.034,.033],[k*.211,.64,.26,.026,.031],[k*.175,.62,.48,.026,.026]],black,14);
     tube([k*.244,.645,-.286],[k*.256,.731,-.242],.039,dark,14,14,.027);
     for(const z of [-.261,-.198])tube([k*.263,.682,z],[k*.276,.689,z],.009,silver,15,8,.005);
    }
   }
   sweep([[0,.958,.56,.025,.022],[0,.926,.577,.019,.018],[0,.782,.591,.014,.014],[0,.657,.593,.023,.015],[0,.606,.583,.037,.02]],black,14,[1,0,0],near?12:5,near?12:6);
   if(!legacy)assembly(30,()=>{
    // A lined, curved coaming spans the gap between the survival cell,
    // halo foot and instrument panel. Supports stay in the tub when stripped.
    const frame=[[-.308,.65,.25,.184,.571],[-.132,.663,.272,.184,.545],[.107,.649,.271,.204,.545],[.327,.644,.243,.201,.534],[.468,.627,.203,.158,.512],[.541,.61,.129,.084,.48],[.573,.613,.088,.024,.478],[.599,.612,.058,.006,.477]];
    for(const k of [-1,1]){
     const seat=(u,v,r=0)=>{
      const [z,y,w,x,b]=spline(frame,u);
      return [k*(x+(w-x)*v),y+.009*Math.sin(PI*v)+r,z];
     };
     const seg=near?36:12;
     surface(seg,near?6:2,(u,v)=>seat(u,v),base,4);
     for(const s of [0,1])surface(seg,3,(u,v)=>{
      const [z,y,w,x,b]=spline(frame,u);
      return [k*((s?w:x)+(s?.026:-.006)*v),y+(b-y)*v,z];
     },s?base:carbon,s?4:14);
     if(near){
      surface(seg,2,(u,v)=>seat(u,.06*v,.0013),edge,4);
      surface(seg,2,(u,v)=>seat(u,.95+.046*v,.0014),carbon,14);
      // Glare shield, raised rim, retaining studs.
      sweep([[k*.211,.64,.339,.012,.009],[k*.178,.64,.465,.011,.018],[k*.11,.641,.534,.011,.028],[k*.025,.651,.56,.013,.031],[0,.653,.561,.013,.031]],'#17191e',14,[0,1,0],17,9);
      for(const t of [.285,.448,.649,.866])capBolt(seat(t,.63,.01),[0,1,0],.0048,alloy);
     }
    }
    shell([[.536,0,.602,.025,.025],[.567,0,.594,.072,.045],[.603,0,.58,.078,.042],[.641,0,.567,.052,.027],[.675,0,.559,.007,.011]],carbon,14,.72,near?24:10,near?3:1);
    if(near){
     lathe([0,.612,.59],[0,1,0],[[-.011,.036],[.012,.037],[.02,.031],[.026,.024]],'#363a43',14,18);
     for(const k of [-1,1])capBolt([k*.044,.623,.594],[0,1,0],.0053);
    }
   });
  }
  const rim=.098+Grid.spec.floorRaise/1000;
  // Venturi tunnels, stepped floor edges and diffuser.
  sectionMark=size12();
  shell([[-2.286,0,.16,.094,.032],[-1.93,0,.122,.177,.053],[-1.53,0,.078,.188,.041],[-.7,0,.068,.205,.034],[.29,0,.074,.227,.038],[1.12,0,.088,.219,.043],[1.364,0,.124,.127,.037]],carbon,14,.36,near?20:8,2);
  articulate(18);
  for(const k of [-1,1]){
   sectionMark=size12();
   const edgeRows=art?art.floor(rim):net?Bodies12.floor(net,rim):[[-2.24,.526,.19],[-1.76,.56,.118],[-1.283,.756,.085],[-.93,.821,.076],[.05,.85,.079],[.62,.834,rim],[.978,.588,.128]];
   const edgeSkin=(u,v,layer=0)=>{
    const [z,w,h]=spline(edgeRows,u);
    return [k*(.178+(w-.178)*v),h+.021*Math.sin(v*PI)+.041*(1-v)+layer,z];
   };
   const stations=art&&near?(edgeRows.length-1)*steps:[48,32,24,18,12,9,6][level];
   surface(stations,near?8:2,edgeSkin,carbon,14);
   if(!far){
    surface(stations,2,(u,v)=>edgeSkin(u,1,-.014*v),dark,14);
    surface(stations,3,(u,v)=>edgeSkin(u,1-.16*v,-.014+.002*v),black,14);
   }
   if(near){
    sweep(edgeRows.map(([z,w,h])=>[w*k,h-.006,z,.006,.008]),dark,14,[0,1,0],stations,8);
    // Real sectioned flow fences, staggered and turned outwards at the exit.
    for(let j=0;j<(net?.floor[5]??4);j++){
     const arc=(u,v)=>{
      const h=.109+.03*j-.072*u*u;
      return [k*(.287+(net?.floor[5]===5?.09:.118)*j+.095*u*u+.006*Math.sin(v*tau)),.103+h*(.5+.5*Math.cos(v*tau))-.038*u,1.063-.048*j-u*(.623-.042*j)];
     };
     surface(13,8,arc,carbon,14,true);
     for(let i=0;i<4;i++)tube(arc(i/4,0),arc((i+1)/4,0),.006,alloy,15,6);
    }
    if(legacy)for(let j=0;j<3;j++)tube([k*.76,.125,-1.114+j*.075],[k*.79,.168,-1.056+j*.075],.014,black);
    else{
     // Flow guide over the floor edge. Locate all fasteners from edgeSkin
     // instead of pasting rods across the air next to the sidepod.
     const camber=(u,v,d=0)=>{
      const t=.356+.494*u-.012*v;
      const lift=.013+.014*Math.sin(PI*u);
      const p=edgeSkin(t,.881+.121*v,d+lift*Math.sin(PI*u)**.57*(.3+.7*v*v));
      p[0]+=k*.014*v*Math.sin(PI*u);return p;
     };
     const N=bench?44:26;
     surface(N,6,(u,v)=>camber(u,v),carbon,14);
     surface(N,3,(u,v)=>camber(u,v,-.004),black,14);
     for(const s of [0,1])surface(N,1,(u,v)=>camber(u,s,-.004*v),dark,14);
     for(let i=0;i<7;i++){
      const u=.124+.122*i;
      surface(3,3,(a,b)=>{
       const p=camber(u+.014*a,.94-.05*b,-.002);
       const q=edgeSkin(.356+.494*(u+.014*a)-.012,.99,-.005);
       return add(scale(p,1-b),scale(q,b));
      },alloy,15);
      if(bench)capBolt(camber(u+.007,.89),[0,1,0],.0037,alloy);
     }
     for(let i=0;i<3;i++){
      const t=.347+.027*i;
      surface(9,3,(u,v)=>edgeSkin(t+.019*u,.915-.066*u+v*.015,.001+.018*v*Math.sin(PI*u*.85)),carbon,14);
     }
    }
   }
   articulate(18);
   // Undercut sidepod, recessed inlet, shoulder and cooling channels.
   sectionMark=size12();
   if(net){
    Bodies12.pod(net,k,{art,surface,lathe,tube,capBolt,sweep,spline,signed,foil,shell,ellipse,level,near,bench,master,far,base,edge,accent});
    // AS12 plate marker on green channel, stripped by CAR before shading.
    for(let i=sectionMark+7;i<size12();i+=12)mesh.data[i]-=32;
   }else{
   const pod=[[-1.78,.32*k,.201,.028,.019],[-1.54,.322*k,.226,.119,.094],[-1.29,.376*k,.261,.187,.136],[-.95,.443*k,.318,.26,.196],[-.604,.491*k,.386,.31,.229],[-.307,.518*k,.43,.316,.225],[-.104,.535*k,.459,.31,.207],[.127,.546*k,.479,.298,.177],[.282,.547*k,.49,.274,.151],[.389,.537*k,.496,.248,.118],[.442,.534*k,.496,.221,.092]];
   shell(pod,base,4,.624,[88,64,46,28,16,12,8][level]);
   if(!far){
    // Rolled intake lip with a recessed throat. All stations follow the same team-specific warp.
    shell([[.39,.534*k,.496,.177,.061],[.449,.534*k,.496,.188,.064],[.461,.534*k,.496,.2,.076],[.455,.534*k,.496,.218,.09],[.432,.534*k,.496,.226,.094]],base,4,.59,near?32:12,2);
    shell([[.372,.534*k,.496,.17,.055],[.403,.534*k,.496,.184,.062],[.45,.534*k,.496,.189,.065]],black,14,.55,near?24:10,1);
    if(near){
     // Continue past the rolled lip into a real flared inlet. The core is
     // behind the mesh and sloped to meet the upper coolant manifold.
     shell([[.168,.512*k,.445,.164,.09],[.245,.526*k,.474,.154,.063],[.318,.533*k,.49,.158,.052],[.372,.534*k,.496,.17,.055]],'#191d22',14,.56,bench?36:22,2);
     surface(8,3,(u,v)=>[k*(.351+.322*u),.357+v*.176,.174+.02*v],black,14);
     const count=master?42:bench?28:14;
     for(let i=0;i<count;i++){
      const x=k*(.36+.303*i/(count-1));
      tube([x,.36,.176],[x,.525,.197],.0023,'#6d757a',15,4);
     }
     for(let j=0;j<5;j++)tube([k*.355,.382+j*.029,.192],[k*.666,.382+j*.029,.192],.0024,dark,14,4);
    }else ellipse(k*.534,.496,.37,.184,.063,.007,black,14,.55);
    if(legacy||!near)tube([k*.338,.429,.447],[k*.731,.429,.43],.013,edge,4);
    // The rear-facing glass is set into the housing. Previously an extra
    // bulb of painted bodywork projected back through the glass.
    shell([[.298,.59*k,.666,.108,.037],[.311,.59*k,.666,.113,.04],[.37,.59*k,.66,.102,.036],[.409,.59*k,.654,.054,.021],[.414,.59*k,.654,.001,.001]],base,4,.58,near?22:12,near?3:1);
    if(near){
     shell([[.301,.59*k,.666,.109,.037],[.295,.59*k,.666,.107,.036],[.293,.59*k,.666,.1,.031],[.302,.59*k,.666,.098,.03]],black,14,.58,26,2);
     surface(5,26,(u,v)=>{
      const a=tau*v,r=.006+.994*u;
      return [k*(.59+.101*r*signed(Math.cos(a),.58)),.666+.031*r*signed(Math.sin(a),.58),.293+.006*r*r];
     },'#89a2bb',16,true);
    }else ellipse(k*.59,.666,.296,.103,.033,.006,'#8aa6bc',16,.55);
    sweep([[k*.276,.556,.449,.025,.013],[k*.378,.637,.402,.018,.012],[k*.51,.655,.363,.013,.012],[k*.554,.652,.324,.018,.013]],carbon,14,[0,1,0],near?11:5,6);
    tube([k*.609,.552,.409],[k*.632,.641,.353],.009);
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
      tube([k*(.592+.077*d),.668,.364],[k*(.59+.083*d),.719,.366],.004,carbon,14,6);
     }
     foil(u=>[k*(.486+.2*u),.71+.014*Math.sin(u*PI),.4,.088,.075],black,14,.069,8);
     // Overhanging intake shelf with a recessed radiator grid.
     if(legacy)surface(16,5,(u,v)=>[k*(.332+.409*u),.429-.015*Math.sin(PI*u)+.011*v,.442-.025*u+.062*Math.sin(v*1.45)],base,4);
     else{
      // Return the sides of the overhanging lower lip into the pod. This
      // closes the wafer-thin silver shelf and anchors the mirror to its fairing.
      const ledge=(u,v,d=0)=>{
       const curve=Math.sin(PI*u),rise=.035*(1-curve)**2;
       return [k*(.327+.414*u),.414+rise-.012*curve+.008*v+d,.412+.049*v+.053*curve*v];
      };
      surface(28,5,(u,v)=>ledge(u,v),base,4);
      surface(28,4,(u,v)=>ledge(u,v,-.012+.009*v),carbon,14);
      surface(28,2,(u,v)=>ledge(u,1,-.003*v),edge,4);
      for(const u of [0,1])surface(8,2,(v,t)=>ledge(u,v,(-.012+.009*v)*t),base,4);
      surface(28,2,(u,v)=>ledge(u,.937+.062*v,.0009),edge,4);
      reveal([.442,k*.534,.496,.221,.092],.006,-.023,.624,base,4,32);
      // The same opening cage drives the lip, internal vanes and grille.
      for(const s of [-1,1]){
       const X=k*(.534+s*.083);
       surface(6,6,(u,v)=>[X+k*.008*(.5-u),.433+.126*v,.384+.061*u-.018*(v-.5)**2],carbon,14);
      }
      sweep([[k*.581,.581,.358,.027,.012],[k*.613,.623,.357,.013,.009],[k*.622,.647,.354,.017,.008]],dark,14,[1,0,0],8,8);
      if(bench)for(const d of [-1,1])capBolt([k*(.59+d*.089),.694,.323],[0,1,0],.0042,alloy);
     }
     const cols=bench?12:7,rows=bench?5:3;
     for(let i=0;i<rows;i++){
      const y=.496+.097*(i/(rows-1)-.5);
      tube([k*.362,y,.417],[k*.706,y,.412],.00165,'#494e57',15,4);
     }
     for(let i=0;i<cols;i++){
      const x=k*(.378+.312*i/(cols-1));
      tube([x,.433,.416],[x,.559,.416],.0016,dark,15,5);
     }
    }
   }

   if(near){
     // Overlapping brackets are avoided by following the pod's curved
     // section. Panel lines and quick-release fasteners share that warp.
     for(const p of [.3,.5,.8]){
      const [z,x,y,w,h]=spline(pod,p),point=(a,d=0)=>[x+k*(w+d)*signed(Math.cos(a),.624),y+(h+d)*signed(Math.sin(a),.624),z];
      surface(22,1,(u,v)=>add(point(-.855+2.15*u,.0017),[0,0,.0021*(v-.5)]),dark,14);
      if(bench)for(const a of [-.66,.89]){
       const dir=unit([k*signed(Math.cos(a),1.376)/w,signed(Math.sin(a),1.376)/h,0]);
       const fastener=add(point(a,.0009),[0,0,.016]);
       lathe(fastener,dir,[[-.004,.006],[.001,.006],[.002,.004],[.002,.001]],alloy,15,9);
      }
     }
   }
   }
   articulate(9);
   // Front outwash elements, inboard pylons and sculpted tip plates.
   sectionMark=size12();
   function station(j,u){
    const shoulder=Math.exp(-((u-.49)**2)/.061),tip=u**6,b=u*u;
    if(!legacy){
     // Sweep inboard elements back into the sides of the impact structure.
     // At full span the last 4 cm turn upwards into the endplate foot.
     const center=Math.max(0,1-u/.26)**3,rise=.018*u**22;
     const st=[k*u*(.9675-.0014*Math.sin(j*.85)),.078+[0,.049,.098,.149][j]+.026*b+.008*shoulder-.002*j*tip+rise,2.891-[0,.198,.351,.472][j]-.076*b-.032*tip-.017*j*center,[.218,.171,.143,.144][j]+.004*shoulder-.014*tip,[.138,.224,.303,.411][j]+.033*b-.151*tip-.063*center];
     if(art){
      const bell=Math.exp(-(((u-art.T[9])/.217)**2)),twist=art.T[8]*Math.sin(Math.PI*u);
      st[1]+=twist*(.4+j*.18)*bell;st[2]+=.011*bell*(j-1.5);st[4]-=twist*j*bell;
     }
     return net?Bodies12.wing(net,k,j,u,st):st;
    }
    return [k*u*(.966-.004*Math.sin(j*.85)),.077+[0,.049,.103,.16][j]+.032*b+.007*shoulder-.002*j*tip,2.891-[0,.198,.351,.472][j]-.078*b-.03*tip,[.218,.171,.143,.144][j]+.004*shoulder-.007*tip,[.143,.23,.308,.422][j]+.033*b-.124*tip];
   }
   for(let j=0;j<4;j++){
    if(lod>=5&&j%2===1)continue;
    foil(u=>station(j,u),j===2?accent:j===3?base:carbon,j>=2?4:14,.084,near?(legacy?28:38):7);
   }
   if(!far){
    const cap=art?[[2.811,.117,.019],[2.68,.179,.105],[2.51,.211+art.T[8],.148],[2.37,.218+art.T[8],.169],[2.172,.232,.158-art.T[8]],[2.119,.212,.035]]:[[2.811,.117,.019],[2.68,.179,.105],[2.4,.221,.16],[2.172,.232,.158],[2.119,.212,.035]];
    const wingCap=(u,v)=>{const [z,y,h]=spline(cap,u);return [k*(.968+.011*v-.003*Math.sin(u*PI)),y+h*(v*2-1),z]};
    surface(near?22:11,5,wingCap,base,4);
    if(near){
     const inside=(u,v)=>add(wingCap(u,v),[-k*.008,0,0]);
     surface(22,5,inside,carbon,14);
     for(const v of [0,1])surface(22,1,(u,d)=>d?inside(u,v):wingCap(u,v),dark,14);
     for(const u of [0,1])surface(8,1,(v,d)=>d?inside(u,v):wingCap(u,v),dark,14);
     // Anchor adjusters to chord stations on the actual third and fourth
     // elements. An arbitrary vertical offset can punch through a flap.
     const mount=(j,u,f)=>{
      const [x,y,z,ch,p]=station(j,u),lift=ch*.104*f*(1-f);
      return [x,y+ch*f*Math.sin(p)+lift*Math.cos(p),z-ch*f*Math.cos(p)+lift*Math.sin(p)];
     };
     for(const t of [.31,.771]){
      const A=mount(2,t,.716),B=mount(3,t,.252);
      const at=f=>add(A,scale(sub(B,A),f)),axis=unit(sub(B,A));
      tube(A,B,.0049,alloy,15,9,.004);
      tube(at(.44),at(.65),.008,dark,14,6);
      for(const p of [A,B])tube(add(p,[-.011,0,0]),add(p,[.011,0,0]),.008,black,14,10);
      capBolt(add(B,scale(axis,.005)),axis,.0062);
      if(bench)for(const f of [.22,.265,.31,.355])tube(at(f),at(f+.02),.0056,silver,15,8);
     }
     for(const t of [.18,.35,.51,.71,.85]){
      const seat=wingCap(t,.225);
      capBolt(seat,[k,0,0],.0064);
      tube(inside(t,.225),[.949*k,seat[1]-.014,seat[2]-.013],.007,alloy,15,6);
     }
    }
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
     // Retainer rail is set inboard of the plate to avoid exposed rod ends.
     sweep([.18,.32,.49,.68,.82].map(t=>[...add(wingCap(t,.185),[-k*.012,0,0]),.006,.006]),carbon,14,[1,0,0],12,7);
    }
    if(legacy)tube([k*.962,.382,2.19],[k*.965,.295,2.612],.009,edge,4);
    else{
     // A rolled foot and an outside flick replace the detached straight
     // rod. Sample width and height directly from each endplate station.
     const flick=(u,v,h=0)=>{
      const s=Math.sin(PI*u),p=wingCap(.29+.547*u,.687+.129*u+.029*v*v);
      return [p[0]+k*v*(.003+.022*s),p[1]+.029*s*v+h,p[2]-.012*s*v];
     };
     const count=near?21:8;
     surface(count,5,(u,v)=>flick(u,v),base,4);
     if(near){
      surface(count,4,(u,v)=>flick(u,v,-.005+.003*v),carbon,14);
      surface(count,2,(u,v)=>flick(u,1,-.002*v),edge,4);
      surface(count,2,(u,v)=>flick(u,.851+.147*v,.0007),edge,4);
      for(const t of [0,1])surface(5,1,(u,v)=>flick(t,u,(-.005+.003*u)*v),carbon,14);
      surface(23,5,(u,v)=>{
       const p=wingCap(.05+.86*u,.017),s=.105+.895*Math.sin(PI*u);
       return [p[0]+k*.019*s*v,p[1]+.0115*v*v*s,p[2]];
      },carbon,14);
      // Return between the mainplane and plate. Finite width at both ends.
      for(let j=0;j<4;j++){
       const [x,y,z,ch,beta]=station(j,1);
       surface(14,4,(u,v)=>{
        const f=.05+.83*u,lift=.103*f*(1-f)*ch;
        return [x-k*.023*(1-v)**2,y+f*ch*Math.sin(beta)+.009*v*v+lift,z-f*ch*Math.cos(beta)];
       },carbon,14);
      }
     }
    }
    // Shallow nose pylons terminate beneath the top flap.
    arm([k*.077,.195,2.357],[k*.122,.106,2.631],.049,.011);
   }
   if(!legacy)station11(sectionMark);
   articulate(13);
   for(let z of [-1.82,1.74]){
    const rear=z<0,w=rear?.450:.355,x=k*(rear?.770:.8175),R=.36,part=rear?64:32;
    sectionMark=size12();
    const bearing=x-k*(w*.5+.016);
    for(const sign of [-1,1]){
     // Root positions lie inside the tapered survival cell, including the W14's high pivot.
     const upper=[k*(rear?.061:.043),rear?.36:sign>0?.308:.398,z+sign*(rear?.268:.269)],U=[bearing,.413,z+.026];
     arm(upper,U,far?.081:.097,.0145);
     if(!far){
      const lower=[k*.056,rear?.263:.251,z+sign*.285],B=[bearing,.241,z-.016];
      arm(lower,B,.083,.013);
      if(near)for(const loc of sign<0?[upper,lower,U,B]:[upper,lower]){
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
     sectionMark=size12();
     const trackJoint=[bearing,.336,z-.122];
     arm([k*.086,.298,z-.152],trackJoint,.042,.009);
     if(rear)tube([k*.114,.344,z],[bearing,.34,z],.028,black);
     if(near){
      // Wrench flats and a locking collar on the final tie-rod segment.
      const rodAxis=unit([bearing-k*.086,.038,.03]),toward=L=>sub(trackJoint,scale(rodAxis,L));
      tube(toward(.083),toward(.037),.0125,alloy,15,8);
      tube(toward(.073),toward(.059),.0143,'#a39774',15,6);
      tube(toward(.04),trackJoint,.0102,black,14,9);
     }
     articulate(6);sectionMark=size12();
     // Upright-side bearing plate stops short of the rotor. The original
     // long, open drum cylinder went through the entire brake and caliper.
     const axle=x-k*(w*.5+.028);
     if(near){
      const edge=rear?.145:.167;
      lathe([axle,R,z],[k,0,0],[[-.046,.078],[-.044,.116],[-.035,edge-.004],[-.03,edge],[-.02,edge],[-.019,edge-.005],[-.026,edge-.015],[-.031,.083]],carbon,14,bench?40:24);
      // A short steering arm and clevis attach the tie rod to the upright.
      const foot=[axle-k*.02,.359,z-.029];
      for(const s of [-1,1]){
       const L=add(trackJoint,[0,s*.018,0]);
       tube(add(foot,[0,s*.019,0]),L,.018,alloy,15,8,.014);
       tube(add(L,[0,.004,0]),add(L,[0,-.004,0]),.016,dark,14,8);
      }
      tube(add(trackJoint,[0,-.022,0]),add(trackJoint,[0,.022,0]),.009,silver,15,9);
      capBolt(add(trackJoint,[0,.022,0]),[0,1,0],.011);
      if(bench)for(let j=0;j<8;j++){
       const a=j*tau/8;
       capBolt([axle-k*.042,R+.113*Math.cos(a),z+.113*Math.sin(a)],[-k,0,0],.006);
      }
     }else tube([axle-k*.027,R,z],[axle,R,z],.165,carbon,14,10);
     if(!rear){
      // Stationary aerodynamic brow above the rotating front tyre.
      const brow=(u,v,d=0)=>{
       const phi=u*1.42-.9,r=.398+.0055*Math.sin(PI*v)-d;
       return [x-k*w*.45+k*(v*.064-.018),R+r*Math.cos(phi),z+r*Math.sin(phi)];
      };
      surface(near?18:6,3,brow,carbon,14);
      if(near){
       surface(18,3,(u,v)=>brow(u,v,.005),black,14);
       for(const b of [0,1]){
        surface(18,1,(u,v)=>brow(u,b,.005*v),dark,14);
        surface(3,1,(u,v)=>brow(b,u,.005*v),dark,14);
       }
       // Streamlined support ends at the inner lip instead of poking through it.
       sweep([[axle-k*.026,.433,z-.11,.021,.009],[axle-k*.021,.583,z-.114,.017,.007],[axle+.005*k,.708,z-.11,.014,.007],[...brow(.44,.08,.003),.018,.007]],carbon,14,[1,0,0],9,8);
       capBolt(brow(.44,.08,.001),[0,.962,-.27],.005);
      }else tube(brow(.44,0),[axle,.421,z-.117],.014);
     }
    }
    if(!far)articulate(15);
    if(near){
     assembly(40,()=>{
      // Pivot through the upper end of the spring link. The vertex rig
      // rotates the bellcrank around this bearing and mirrors pull layouts.
      const axle=[k*.067,.416,z-.074],eye=[k*.096,.405,z-.072];
      tube([k*.067,.416,z-.132],[k*.067,.416,z+.021],.017,alloy,15,10);
      tube(axle,eye,.013,dark,14,8);
      tube(axle,[k*.041,.366,z-.073],.016,alloy,15,10,.009);
      capBolt([k*.067,.416,z-.132],[0,0,-1],.013);
     });
     assembly(12,()=>{
      tube([k*.042,.366,z-.071],[k*.042,.366,z+.084],.016,alloy,15,10);
      tube([k*.042,.366,z+.03],[k*.042,.366,z+.139],.022,dark,14,12);
      tube([k*.042,.366,z+.107],[k*.042,.366,z+.138],.024,'#bd8243',15,12);
      tube([k*.078,.411,z+.027],[k*.003,.411,z+.027],.008,alloy,15,8);
     });
     // Fixed upright, caliper, gap to the rotating rotor, bell and brake scoop.
     const hub=x-k*(w*.5+.028);
     tube([hub,.187,z-.034],[hub,.44,z+.034],.04,alloy,495,9,.026);
     tube([hub-k*.057,R,z],[hub+k*.006,R,z],.078,black,495,18);
     const discR=rear?.14:.162;
     const axis=[k,0,0];
     // Split the rotor into two friction rings around a real open channel.
     // Cooling vanes join the rings and rotate with the disc and bell.
     if(bench){
      const vCount=master?48:28;
      for(const s of [-1,1]){
       const profile=[[.004,.087],[.004,discR-.002],[.006,discR],[.012,discR],[.015,discR-.003],[.015,.087],[.004,.087]];
       lathe([hub,R,z],axis,(s>0?profile:profile.reverse()).map(([t,r])=>[.006+s*t,r]),'#444650',281,56);
      }
      for(let j=0;j<vCount;j++){
       const phi=tau*j/vCount;
       const at=(r,t,a)=>[hub+k*t,R+r*Math.sin(phi+a),z+r*Math.cos(phi+a)];
       for(const s of [-1,1])mesh.quad(at(.095,.002,.094+.011*s),at(.095,.01,.094+.011*s),at(discR-.002,.01,.011*s),at(discR-.002,.002,.011*s),'#333842',270);
       mesh.quad(at(discR-.002,.002,-.011),at(discR-.002,.01,-.011),at(discR-.002,.01,.011),at(discR-.002,.002,.011),'#514b49',281);
       if(j%2===0)capBolt(at(.075,.036,0),axis,.005,silver,271);
      }
     }else lathe([hub,R,z],axis,[[-.009,.087],[-.009,discR-.003],[-.006,discR],[.018,discR],[.021,discR-.003],[.021,.087]],'#444650',281,36);
     // A hollow wheel spindle runs through the centre-lock socket. Locate
     // its end from the actual rim section so front and rear stay aligned.
     const seat=w+.028-.022;
     lathe([hub,R,z],axis,[[.018,.103],[.022,.105],[.031,.09],[.045,.068],[.046,.036],[.117,.036],[.125,.031],[seat-.062,.031],[seat-.059,.026],[seat-.008,.026],[seat-.006,.024],[seat-.006,.018],[seat-.045,.018],[seat-.046,.001]],'#70737c',271,bench?36:18);
     if(bench)for(let j=0;j<8;j++){
      const t=seat-.012-j*.0048;
      lathe([hub,R,z],axis,[[t-.0019,.0257],[t,.027],[t+.0019,.0257]],'#aaa198',271,18);
     }
     for(let j=0;j<6;j++){
      const phi=tau*j/6;
       tube([hub+k*.031,R+.067*Math.cos(phi),z+.067*Math.sin(phi)],[hub+k*.063,R+.067*Math.cos(phi),z+.067*Math.sin(phi)],.009,alloy,271,8);
     }
     if(bench){
      for(const side of [-1,1]){
       const pad=hub+k*(.006+.019*side);
       surface(14,2,(u,v)=>{
        const a=(u-.5)*.77,r=discR-.027+v*.026;
        return [pad,R+r*Math.sin(a),z-r*Math.cos(a)];
       },'#2e292c',494);
      }
      const route=[[hub-.038*k,.412,z-.103],[hub-.056*k,.42,z-.151],[hub-.047*k,.379,z-.173],[hub-.023*k,.355,z-.154]];
      line(route,.0045,'#ad9255',495);
      tube([hub-k*.048,.411,z-.108],[hub+k*.025,.411,z-.108],.008,black,494,7);
      // A thermocouple and its line stay on the non-rotating upright.
      const sensor=[hub-k*.023,R+.109,z+.019];
      tube(sensor,add(sensor,[k*.011,0,0]),.0075,'#c18246',495,8,.004);
      line([sensor,add(sensor,[-k*.031,.008,0]),[hub-k*.061,R+.093,z-.054],[hub-k*.048,.411,z-.108]],.0027,black,494,[0,1,0]);
     }
     tube([hub-k*.018,R,z],[hub-k*.01,R,z],.108,'#646978',271,24);
     for(let j=0;j<12;j++){
      let a=j*tau/12,b=[hub-k*.02,R+.088*Math.cos(a),z+.088*Math.sin(a)];
      tube(b,[b[0]-k*.008,b[1],b[2]],.006,silver,271,5);
     }
     // U-section caliper straddling the hot ring. The three transverse
     // bridges clear the circumference by 5 mm, leaving the pads visible.
     const piston=(s,a,r)=>[hub+k*(.006+s),R+r*Math.sin(a),z-r*Math.cos(a)];
     const cast='#af8853';
     for(const s of [-1,1]){
      surface(14,8,(u,v)=>{
       const a=(u-.5)*.92,b=tau*v;
       return piston(s*(.032+.012*signed(Math.cos(b),.52)),a,discR-.005+.027*signed(Math.sin(b),.57));
      },cast,495,true);
      if(bench)for(const a of [-.28,0,.28]){
       const p=piston(s*.04,a,discR-.009);
       lathe(p,[k*s,0,0],[[0,.017],[.006,.016],[.008,.012],[.008,.002]],'#c5a66e',495,12);
       capBolt(add(p,[k*s*.008,0,0]),[k*s,0,0],.0065,silver,495);
      }
     }
     for(const a of [-.32,0,.32]){
      const P=piston(-.032,a,discR+.016),Q=piston(.032,a,discR+.016);
      tube(P,Q,.011,cast,495,8);
      if(bench)capBolt(add(Q,[k*.011,0,0]),axis,.007,silver,495);
     }
     // Rounded brake scoop with a rolled carbon lip, recessed throat
     // and split channels. Retain the same upright transform when steering.
     const aperture=(t,w,h,a)=>[hub-k*(.038+.061*t+w*signed(Math.cos(tau*a),.54)),R+.009*t+h*signed(Math.sin(tau*a),.54),z+.081+.097*t];
     const section=[[0,.019,.043],[.46,.024,.056],[.93,.031,.065],[1,.031,.065],[1.03,.027,.061],[1,.024,.057],[.89,.024,.057],[.49,.019,.051]];
     surface(section.length-1,bench?22:14,(u,v)=>aperture(...section[Math.round(u*(section.length-1))],v),carbon,494,true);
     surface(6,4,(u,v)=>[hub-k*(.072+.039*(u-.5)),R+.005+.1*(v-.5),z+.136],black,494);
     for(const i of [-1,0,1]){
      const y=R+.009+i*.028;
      tube([hub-k*.074,y,z+.176],[hub-k*.122,y,z+.176],.0028,alloy,495,5);
     }
     // Braided wheel restraint shares the control arm's moving end point.
     tube([k*.096,.254,z-.037],[hub,.31,z+.023],.006,'#505059',206,6);
    }
    const sections=[128,88,64,36,24,18,12][level];
    function ring(profile,color,m=5,number=sections){
     const texU=profile.map(([a],i)=>a+.5+(profile[i+1]?.[0]===a?(a<0?.0013:-.0013):0));
     surface(profile.length-1,number,(u,v)=>{
      const [a,b]=profile[Math.round(u*(profile.length-1))];
      const dish=a>0&&m!==5&&m!==18?.022*(1-clamp((b-.072)/.156,0,1)):0;
      return [x+k*(a*w-dish),R+b*Math.cos(v*tau),z-k*b*Math.sin(v*tau)];
     },color,m+part,true,(u,v)=>[texU[Math.round(u*(profile.length-1))],v]);
    }
    const inner=[[-.487,.2],[-.487,.228],[-.499,.259],[-.502,.277],[-.499,.303],[-.492,.322],[-.487,.328],[-.473,.338],[-.452,.348],[-.426,.354],[-.403,.357]];
    const outer=inner.slice(1).reverse().map(([a,r])=>[-a,r]);
    const crown=a=>[a,.362-.005*(a/.403)**2];
    if(near){
     const bands=[.064,.082,.10,.159,.199,.217,.235,.299,.35,.403];
     ring(inner,'#26272b');
     ring([...bands.map(x=>-x).reverse(),0,...bands].map(crown),'#252629',5,master?256:128);
     ring(outer,'#26272b');
    }else ring(far?[[-.5,.001],[-.5,.314],[-.395,.358],[0,.362],[.395,.358],[.5,.314],[.5,.001]]:
     [...inner,crown(-.217),crown(0),crown(.217),...outer],'#27272a');
    if(!far){
     if(!legacy&&near){
      const mark=size12();
      // Continuous dished aero cover, with shallow curved ribs and stepped
      // inner and outer returns. No open spokes over a solid disc.
      const disk=[[.482,.229],[.503,.224],[.504,.213],[.496,.206],[.49,.197],[.489,.188],[.493,.181],[.489,.176],[.483,.161],[.477,.148],[.473,.127],[.476,.109],[.482,.087],[.488,.076],[.497,.07],[.5,.057],[.506,.044],[.499,.001]];
      const count=master?180:bench?144:90;
      surface(disk.length-1,count,(u,v)=>{
       const [f,r]=disk[Math.round(u*(disk.length-1))],phi=tau*v;
       const dish=.022*(1-clamp((r-.072)/.156,0,1));
       const rib=.0028*Math.sin(Math.PI*clamp((r-.076)/.105,0,1))*Math.pow(.5+.5*Math.cos(18*(phi+r*1.91)),3);
       return [x+k*(w*f-dish+rib),R+r*Math.cos(phi),z-k*r*Math.sin(phi)];
      },'#282c31',14,true);
      station11(mark);
      if(bench)for(let j=0;j<9;j++){
       const a=tau*(j+.5)/9;
       const p=[x+k*(w*.496-.002),R+.205*Math.cos(a),z+.205*Math.sin(a)];
       lathe(p,[k,0,0],[[-.005,.0055],[.001,.005],[.002,.003],[.002,.001]],'#797d84',part+15,8);
      }
     }else ring([[.482,.229],[.503,.224],[.504,.213],[.496,.206],[.481,.18],[.482,.076],[.5,.057],[.506,.044],[.499,.001]],'#1d2026',14);
     if(near){
      // Inner bead, barrel, balance strips and the surface moulding seam.
      ring([[-.486,.23],[-.491,.219],[-.483,.208],[-.437,.202],[.379,.198],[.468,.205],[.482,.229]],'#353842',15);
      ring([[.501,.263],[.503,.266],[.504,.269],[.503,.273]],'#35353a',5);
      for(let j=0;j<4;j++){
       const a=.145*j+.85;
       surface(3,1,(u,v)=>[x+k*w*(-.472+v*.061),R+.198*Math.cos(a+.126*u),z+.198*Math.sin(a+.126*u)],'#858b92',part+15);
      }
     }
     ring([[.508,.226],[.512,.218]],'#767c83',15);
     ring([[.504,.285],[.506,.279]],compound,18);
     ring([[.493,.325],[.496,.322]],compound,18);
     ring([[.513,.059],[.522,.05],[.521,.04]],alloy,15,near?24:12);
     ring([[.523,.042],[.537,.033],[.537,.001]],edge,15,near?12:7);
     if(near){
      // Recessed six-sided socket sits in a crown of drive splines.
      ring([[.535,.031],[.54,.028],[.544,.0255],[.544,.019]],'#535965',15,18);
      ring([[.544,.019],[.545,.016],[.536,.015],[.529,.013],[.529,.001]],black,15,6);
      if(bench){
       const tooth=(a,offset,r)=>[x+k*(.54*w-.022+offset),R+r*Math.cos(a),z+r*Math.sin(a)];
       for(let j=0;j<12;j++){
        const phi=j*PI/6;
        surface(3,2,(u,v)=>tooth(phi+.268*u,.003*Math.sin(PI*u),.027+.006*v),edge,part+15);
       }
       // Two raised mould codes and concentration marks between the
       // compound legends, following the curved sidewall at every corner.
       for(let j=0;j<2;j++){
        const phi=PI*(.5+j);
        for(let i=0;i<17;i++){
         const span=.004+(i*7%4)*.0014;
         surface(1,2,(u,v)=>{
          const a=phi+(i-8)*.014+u*span,r=.288+v*(i===0||i===16?.025:.019);
          return [x+k*w*(.505-.151*(r-.288)),R+r*Math.cos(a),z+r*Math.sin(a)];
         },i%5===0?'#93887d':'#64646b',part+5);
        }
        for(let j=0;j<3;j++){
         const a=phi+.172+j*.037;
         surface(2,1,(u,v)=>{
          const t=a+.012*u+.018*v,r=.308+.010*v;
          return [x+k*w*(.501-.004*v),R+r*Math.cos(t),z+r*Math.sin(t)];
         },compound,part+18);
        }
       }
      }
      ring([[.498,.243],[.506,.248],[.501,.251]],'#383840',5,60);
      if(legacy)ring([[.488,.191],[.493,.19],[.491,.185]],'#383b42',14,60);
      tube([x+k*w*.469,R+.195,z],[x+k*w*.493,R+.195,z],.005,alloy,part+15,6);
      tube([x+k*w*.493,R+.195,z],[x+k*w*.496,R+.195,z],.004,black,part+14,6,.001);
      if(legacy)for(let j=0;j<18;j++){
       const point=(u,v,r)=>[x+k*(w*(.486+.013*v)-.022*(1-clamp((r-.072)/.156,0,1))),R+r*Math.cos(u),z+r*Math.sin(u)];
       let a=j*tau/18;
       mesh.quad(point(a,0,.076),point(a+.055,0,.076),point(a+.227,1,.202),point(a+.21,1,.202),'#4a4e54',part+15);
      }
      for(let j=0;j<2;j++){
       surface(28,3,(u,v)=>[x+k*w*(.507-.011*v*v),R+(.285+v*.037)*Math.cos(u*1.17+j*PI-.58),z+(.285+v*.037)*Math.sin(u*1.17+j*PI-.58)],compound,part+19,false,(u,v)=>[k<0?1-u:u,1-v]);
      }
     }
    }
   }
   sectionMark=size12();
   arm([k*.093,.277,-1.966],[k*.174,.712,-2.263],.092,.021);
   if(!far)sweep([[k*.171,.675,-2.23,.021,.017],[k*.174,.702,-2.267,.025,.018],[k*.175,.719,-2.298,.022,.015],[k*.175,.744,-2.343,.013,.011]],carbon,14,[1,0,0],7,6);
   articulate(23);
   // Endplates blend into the rising outer span of the rear wing.
   sectionMark=size12();
   const end=net?.team===4&&net.stage>=7?[[-2.015,.568,.038],[-2.137,.653,.151],[-2.324,.768,.195],[-2.52,.812,.173],[-2.62,.853,.062]]:[[-2.015,.568,.036],[-2.165,.646,.157],[-2.32,.754,.213],[-2.566,.814,.165],[-2.611,.846,.083]];
   function endPanel(u,v,d=0){
    let [z,y,h]=spline(end,u);if(art){y+=art.T[8]*Math.sin(Math.PI*u);h-=art.T[8]*v*(1-v);z+=.053*(art.T[9]-.49)*Math.sin(u*Math.PI);}
    return [k*(.549+.025*Math.sin(PI*v)-.026*v**6-d),y+h*(2*v-1),z];
   }
   surface(far?4:near?24:13,far?2:9,endPanel,base,4);
   if(near){
    surface(24,9,(u,v)=>endPanel(u,v,.009),carbon,14);
    for(const v of [0,1])surface(24,1,(u,d)=>endPanel(u,v,.009*d),dark,14);
    for(const u of [0,1])surface(9,1,(v,d)=>endPanel(u,v,.009*d),dark,14);
    for(let j=0;j<6;j++)capBolt(endPanel(.21+.123*j,.37),[k,0,0],.0055);
   }
   if(legacy||!near){
    tube([k*.558,.487,-2.19],[k*.582,.803,-2.588],.016,dark);
    tube([k*.58,.598,-2.41],[k*.581,.812,-2.582],.012,'#e32218',7);
   }else{
    // Return and diffusion lens wrap the actual lower edge of each endplate.
    const strip=(u,v,r)=>{
     const p=endPanel(.385+.461*u,.027+v*.076,-r);
     p[2]-=.004*u;return p;
    };
    surface(24,5,(u,v)=>strip(u,v,.003),dark,14);
    for(const s of [0,1])surface(24,2,(u,v)=>strip(u,s,.003*v),black,14);
    for(let i=0;i<12;i++){
     const s=i/12,t=(i+.9)/12;
     surface(3,3,(u,v)=>strip(s+(t-s)*u,.157+.66*v,.004+.003*Math.sin(PI*v)),'#e52a14',7);
    }
    // Inner endplate cove joins the mainplane's swept leading edge.
    surface(16,8,(u,v)=>{
     const x=.473+.069*Math.sin(PI*v*.5),w=x/.5665;
     return [k*x,.685+.122*w**4+.373*u*Math.sin(.362-.201*w*w)+.018*Math.sin(PI*u)+.061*(1-Math.cos(v*PI*.5)),-2.063-.37*u];
    },base,4);
    for(const u of [.24,.395,.7]){
     const p=endPanel(u,.755);
     lathe(p,[k,0,0],[[-.003,.009],[.001,.009],[.002,.006],[.001,.002]],'#595f69',15,10);
    }
   }
   articulate(27);
   if(!far){
    sectionMark=size12();
    for(let j=1;j<=4;j++){
     const X=k*(.093+.115*j);
     mesh.quad([X,.05,-1.89],[X,.055,-2.325],[X,.244+Grid.spec.throatRaise/1000,-2.325],[X,.112,-1.89],carbon,14);
    }
    articulate(18);
    sectionMark=size12();
    tube([k*.548,.973,-2.554],[k*.536,.921,-2.274],.012,accent,4);
    tube([k*.511,.949,-2.539],[k*.569,.949,-2.539],.018,silver,15,12);
    if(near)capBolt([k*.569,.949,-2.539],[k,0,0],.012);
    articulate(27);
   }
  }
  sectionMark=size12();
  foil(u=>[(u-.5)*1.02,.396+Math.pow(u-.5,2)*.34,-2.02,net?net.wing[5]/1000:.285,.33],dark);
  foil(u=>[(u-.5)*1.04,.477+.059*Math.cos(tau*u),-2.22,.18,.39],carbon);
  foil(u=>[(u-.5)*1.133,.684+.122*Math.pow(2*u-1,4)+(art?art.T[8]*Math.sin(2*Math.PI*u)**2:0),-2.062,.392,.362-.201*Math.pow(2*u-1,2)],base,4,.092);
  articulate(27);
  // The flap and its printed face pivot about the same hinge.
  foil(u=>[(u-.5)*1.078,.781+.032*Math.pow(2*u-1,6),-2.425,.203,1.012],base,100,.062);
  box(0,.953,-2.538,1.041,.018,.027,accent,100);
  if(!far){
   mesh.label([-.489,.932,-2.547],[.489,.932,-2.547],[.489,.817,-2.474],[-.489,.817,-2.474],8);
   for(let j=size12()-63;j<size12();j+=12)mesh.data[j]+=96;
   assembly(27,()=>{
    shell([[-2.364,0,.866,.016,.017],[-2.299,0,.865,.032,.038],[-2.195,0,.826,.029,.041],[-2.11,0,.782,.013,.019]],carbon,14,.67,near?20:10,3);
    tube([0,.683,-2.22],[0,.85,-2.245],.021);
    tube([0,.861,-2.305],[0,.868,-2.361],.014,dark,15);
    tube([-.032,.949,-2.539],[.032,.949,-2.539],.014,alloy,15,12);
    if(near)for(const s of [-1,1])capBolt([s*.032,.949,-2.539],[s,0,0],.008);
   });
   assembly(14,()=>{
    tube([0,.868,-2.353],[0,.811,-2.443],.007,silver,15,12);
    tube([-.017,.811,-2.443],[.017,.811,-2.443],.011,alloy,15,12);
    if(near)for(const k of [-1,1])capBolt([k*.017,.811,-2.443],[k,0,0],.007);
   });
   if(near)assembly(3,()=>{
    for(const k of [-1,1]){
     tube([k*.012,.811,-2.443],[k*.012,.859,-2.474],.009,carbon,14,10);
     for(let j=0;j<3;j++){
      let x=k*(.079+.188*j);
      tube([x,.941,-2.53],[x,.955,-2.539],.005,alloy,15,6);
     }
    }
   });
  }
  sectionMark=size12();
  shell([[-2.492,0,.254,.062,.088],[-2.424,0,.264,.084,.126],[-2.14,0,.286,.13,.135],[-1.97,0,.316,.173,.153]],dark,14,.52,near?16:8,1);
  articulate(33);
  sectionMark=size12();
  if(legacy||!near){
   tube([0,.437,-2.192],[0,.437,-2.507],.078,'#9c8978',15,near?32:9,.073);
   tube([0,.437,-2.508],[0,.437,-2.513],.066,black,14,near?24:9,.001);
   if(near)for(let j=0;j<4;j++)tube([0,.437,-2.42-.022*j],[0,.437,-2.427-.022*j],.084,silver,15,18);
  }else{
   // A hollow, rolled outlet. Thin mixed-colour heat bands sit flush
   // with the tapered wall. Internal soot is set 15 cm inside the exit.
   const p=[0,.437,-2.19],axis=[0,0,-1],seg=master?64:bench?48:30;
   lathe(p,axis,[[0,.077],[.102,.076],[.227,.074],[.312,.073],[.319,.073],[.321,.071],[.319,.069]],'#9d8975',15,seg);
   lathe(p,axis,[[.319,.069],[.31,.068],[.232,.068],[.166,.066],[.164,.001]],'#1a1517',14,seg);
   for(const [a,b,c] of [[.151,.179,'#907660'],[.179,.22,'#786a6d'],[.22,.247,'#70697b'],[.247,.297,'#807b78']]){
    lathe(p,axis,[[a,.0778-.012*a],[b,.0778-.012*b]],c,15,seg);
   }
   for(const a of [.152,.246,.299]){
    const r=.0778-.012*a;
    lathe(p,axis,[[a-.003,r-.0004],[a,r+.0013],[a+.003,r-.0004]],'#a59988',15,seg);
   }
   if(bench)for(const k of [-1,1]){
    const boss=[.072*k,.437,-2.361];
    tube(boss,[k*.096,.437,-2.361],.012,'#a6895d',15,10);
    capBolt([k*.093,.437,-2.361],[k,0,0],.009);
    line([[k*.096,.437,-2.361],[k*.107,.428,-2.337],[k*.107,.417,-2.262],[k*.083,.401,-2.204]],.0026,'#736e61',15,[0,1,0]);
   }
  }
  articulate(32);
  sectionMark=size12();
  const lampRows=near?5:2;
  if(legacy||!near)for(let i=0;i<lampRows;i++)box(0,.192+i*.134/lampRows,-2.484,.104,.112/lampRows,.015,'#c41209',7);
  else{
   // A recessed rain light with individual convex lenses, perimeter
   // gasket and a heat-spreading backplate fixed into the crash structure.
   reveal([-2.492,0,.254,.062,.088],.005,.032,.52);
   flange(-2.491,.06,.086,.254,black,14,.52);
   shell([[-2.51,0,.249,.053,.072],[-2.505,0,.249,.059,.078],[-2.478,0,.249,.06,.078]],carbon,14,.36,28,2);
   flange(-2.509,.053,.072,.249,'#39151b',14,.36);
   for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
    const pt=[j*.032,.249+i*.026,-2.508];
    lathe(pt,[0,0,-1],[[0,.0124],[.004,.0124],[.006,.0099]],'#632428',15,12);
    lathe(pt,[0,0,-1],[[.004,.01],[.007,.0099],[.009,.006],[.01,.0005]],'#e4200e',7,12);
   }
   for(const k of [-1,1])for(const t of [-1,1])capBolt([.046*k,.249+t*.067,-2.508],[0,0,-1],.0047,alloy);
  }
  articulate(33);
  if(near){
   // Survival cell seat shell, shoulder straps, buckle and a padded collar.
   for(const k of [-1,1]){
    assembly(30,()=>{
     tube([.205*k,.448,-.134],[.22*k,.645,-.187],.063,black,14,11,.041);
     tube([.194*k,.582,-.102],[.144*k,.652,-.052],.074,base,24,14,.058);
     sweep([[k*.124,.68,-.174,.033,.019],[k*.146,.652,-.075,.029,.019],[k*.161,.625,.019,.022,.012],[k*.153,.595,.083,.017,.01]],carbon,14,[0,1,0],10,8);
     const belts=[[.156*k,.67,-.156],[.147*k,.657,-.075],[.142*k,.65,.023],[.129*k,.618,.071],[.086*k,.585,.141],[.041*k,.556,.194]];
     sweep(belts.map(p=>p.concat(.024,.0045)),'#b13529',24,[0,1,0],16,8);
     for(const s of [-1,1])line(belts.map(([x,y,z])=>[x+s*.016,y+.004,z]),.00085,'#d78c67',24,[1,0,0],4);
     box(.131*k,.619,.071,.059,.009,.03,alloy,15);
     tube([k*.108,.625,.048],[k*.156,.625,.048],.005,black,14,8);
     for(let j=0;j<4;j++){
      const x=k*(.124+.016*j);
      tube([x,.625,.052],[x,.625,.071],.0025,silver,15,5);
     }
    });
    sectionMark=size12();
    if(legacy)for(let j=0;j<5;j++){
     const z=-.61+j*.145;
     tube([k*.825,.104,z],[k*.84,.11,z+.096],.009,alloy,15,6);
    }
    // Curved throat, diffuser ramp and inner floor seam.
    surface(22,7,(u,v)=>[k*(.18+(.49-.15*u)*v),.047+.036*Math.sin(v*PI)+.182*Math.pow(u,5)+.061*(1-u)**6,.946-u*3.21],dark,14);
    articulate(18);
   }
   sectionMark=size12();
   lathe([0,.55,.19],[0,0,1],[[-.018,.002],[-.018,.042],[-.011,.05],[.003,.05],[.008,.044],[.008,.003]],alloy,15,16);
   tube([0,.55,.196],[0,.55,.21],.028,'#bd2119',4,12,.021);
   tube([-.02,.55,.21],[.02,.55,.21],.007,silver,15,6);
   // FP cockpit fit. The head support, lacing, backing, seat pan and side
   // fairing stop at the joint to the removable wheel and shoulder belts.
   const cabin=spec?cockpit12[spec.team]:null;
   if(cabin){
    const [width,top,lip]=cabin.collar;
    shell([[-.224,0,.521,.092,.084],[-.191,0,.549,.181,.145],[-.117,0,.494,.182,.123],[.012,0,.433,.164,.062],[.132,0,.391,.14,.036],[.279,0,.404,.131,.017],[.304,0,.427,.114,.006]],carbon,14,.64,18,3);
    for(const k of [-1,1]){
     const border=[[k*(width+.01),top-.006,-.2],[k*width,top,-.091],[k*(width-.004),top-.013,lip],[k*.217,.659,.2],[k*.221,.671,.374],[k*.16,.658,.499]];
     sweep(border.map((p,i)=>p.concat([.04,.039,.036,.024,.018,.014][i],[.053,.048,.044,.029,.019,.013][i])),'#28282d',24,[0,1,0],16,10);
     line(border.map(([x,y,z],i)=>[x-k*[.037,.036,.031,.021,.016,.012][i],y+.015,z]),.0023,cabin.tone,24,[0,1,0],5);
     surface(8,5,(u,v)=>[k*(width+.042*u+.018*Math.sin(v*PI)),.404+v*(top-.454-.06*u),lip-.166+u*.5],carbon,14);
     for(let j=0;j<cabin.cuff;j++){
      const z=.176+j*.052;
      tube([k*.185,.581,z],[k*.193,.581,z],.0145,alloy,15,8,.0165);
      tube([k*.184,.581,z],[k*.181,.581,z],.012,j===0?'#bb272c':black,14,8,.001);
     }
     if(bench){
      // Harness tab around the upper metal adjuster, with two rows of bar tacks.
      for(let i=0;i<7;i++)tube([k*(.122+i*.004),.621,.073],[k*(.122+i*.004),.607,.098],.00066,'#f2b089',24,4);
      tube([k*.077,.572,.155],[k*.043,.547,.195],.018,alloy,15,10,.014);
     }
    }
   }
   // Dash surround, carbon column and the front edge of the cockpit tub.
   tube([0,.616,.47],[0,.548,.63],.041,carbon,14,14);
   for(let k of [-1,1]){
    surface(9,12,(u,v)=>[k*(.127+.116*u+.036*Math.sin(v*PI)),.402+v*.238,.602-.346*u*u-.045*v],carbon,14);
    tube([.208*k,.65,.068],[.218*k,.659,.393],.023,black,14,12);
    tube([.218*k,.659,.393],[.129*k,.638,.548],.022,black,14,12);
    tube([.129*k,.638,.548],[.001*k,.642,.584],.021,black,14,12);
    for(let j=0;j<3;j++){
     const x=k*(.21-.009*j);
     line([[x,.61,.21],[x,.607,.38],[x*.78,.602,.511],[x*.41,.598,.589]],.003,
      j===0?'#9e3322':j===1?'#cf9940':black,14,[0,1,0]);
    }
    for(const z of [.19,.362])capBolt([k*.222,.65,z],[0,1,0],.007);
    if(bench){
     tube([k*.038,.241,1.391],[k*.117,.241,1.391],.018,dark,14,12);
     tube([k*.19,.44,.416],[k*.094,.29,1.363],.016,black,14,12);
     capBolt([k*.117,.241,1.391],[k,0,0],.015);
    }
   }
   articulate(30);
   if(bench)assembly(39,()=>{
    for(let k of [-1,1]){
     const x=k*.073;
     tube([x,.241,1.391],[x,.357,1.343],.014,alloy,15,10,.018);
     surface(6,5,(u,v)=>[x+.061*(u-.5),.31+.096*v,1.354-v*.034+.004*Math.sin(PI*u)],'#373b42',14);
     for(let i=0;i<6;i++)tube([x-.029,.32+.014*i,1.347-.00495*i],[x+.029,.32+.014*i,1.347-.00495*i],.003,silver,15,6);
    }
   });
   // Race steering wheel and backlit dash.
   const wheelOffset=size12();
   // Carbon bridge with a flat instrument centre and scalloped side wings.
   const wheelSilhouette=cabin?cabin.web.map(p=>p.map(mm=>mm*.001)):[[0,.707,.55],[.063,.706,.552],[.08,.7,.559],[.099,.695,.56],[.111,.689,.572],[.118,.67,.584],[.122,.639,.615]];
   for(const k of [-1,1]){
    const shape=(u,v,h)=>{
     const [x,t,b]=spline(wheelSilhouette,u);
     return [k*x,b+(t-b)*v,.339+h+.004*u*u];
    };
    for(const h of [0,.048])surface(14,4,(u,v)=>shape(u,v,h),dark,142);
    for(const v of [0,1])surface(14,2,(u,h)=>shape(u,v,h*.048),carbon,142);
    line([[k*.097,.602,.387],[k*.102,.602,.398],[k*.085,.61,.411],[k*.038,.636,.411]],.0038,'#c68136',142,[0,1,0]);
   }
   tube([0,.628,.394],[0,.628,.53],.029,black,142,18);
   for(const z of [.402,.423,.456]){
    tube([0,.628,z-.008],[0,.628,z+.008],.044,z===.423?edge:alloy,143,16,.038);
   }
   if(cabin){
    // FW45 LCD stays on the tub. Its edge and shift lights do not rotate.
    const fixed=cabin.fixed,y=fixed?.718:.642,z=fixed?.45:.328,part=fixed?30:4;
    if(fixed){
     box(0,y-.063,z+.018,.058,.074,.034,black,30*32+14);
     for(const k of [-1,1])tube([k*.062,y-.02,z+.027],[k*.081,.601,z+.03],.008,carbon,30*32+14);
    }
    box(0,y+.004,z+.009,.159,.105,.026,black,part*32+14);
    box(0,y+.001,z-.004,.147,.08,.004,'#30323a',part*32+15);
    mesh.quad([-.071,y+.039,z-.007],[.071,y+.039,z-.007],[.071,y-.037,z-.007],[-.071,y-.037,z-.007],white,part*32+20);
    for(let i=0;i<15;i++){
     const x=(i-7)*.01015,h=y+.047+.001*cabin.arc*(1-((i-7)/7)**2);
     box(x,h,z-.006,.0092,.007,.003,carbon,part*32+14);
     box(x,h,z-.008,.0072,.005,.002,i<5?'#37db90':i<10?'#fe5252':'#7babff',part*32+21);
    }
    for(let k of [-1,1]){
     for(const d of [-1,1])tube([k*.0755,y+d*.044,z-.003],[k*.0755,y+d*.044,z-.006],.0021,silver,part*32+15,6);
     // Independent shift lever, lower clutch and trigger pivots.
     const reach=[.135,.142,.139][cabin.shift],dy=[.002,-.001,.004][cabin.shift];
     for(const [s,h] of [[1,.625+dy],[0,.568-dy]]){
      sweep([[k*.052,h,.41,.006,.008],[k*.085,h+.017,.411,.005,.013],[k*.119,h+.024,.407,.005,s?.023:.016],[k*reach,h+.031,.399,.004,s?.018:.01]],s?alloy:carbon,s?527:142,[0,1,0],9,8);
      tube([.056*k,h,.387],[.058*k,h,.41],.008,black,142,8);
      tube([.058*k,h-.008,.412],[.058*k,h+.01,.412],.0029,silver,143,6);
     }
     const roll=cabin.roll*.001,bevel=.002*cabin.cuff;
     sweep([[k*.088,roll-.004,.349,.014,.014],[k*.118,roll+.003,.342,.016,.016],[k*.146,.688,.348,.013,.014],[k*.161,.66,.35,.014,.014]],black,142,[0,0,1],10,8);
     tube([k*.093,roll,.32],[k*.116,roll,.32],.0105,alloy,143,10);
     for(let j=0;j<7;j++)tube([k*(.093+j*.003),roll,.32],[k*(.0946+j*.003),roll,.32],.0116,j===2?cabin.tone:black,142,10);
     if(cabin.car==='MCL60'){
      tube([k*.102,.697,.351],[k*.112,.713,.354],.004,alloy,143,8);
      tube([k*.112,.713,.354],[k*.112,.713,.365],.0084,k<0?'#ed4727':'#3085f1',132,9,.006);
     }
     if(cabin.shift===2&&k===1){
      sweep([[.039,.679,.386,.006,.008],[.061,.681,.411,.009,.011],[.121,.682,.403,.004,.012]],black,36*32+14,[0,1,0],8,6);
     }
     sweep([[k*.091,.562,.361,.012,.012],[k*.127,.562,.361,.019,.022],[k*.153,.578,.354,.021,.024],[k*.156,.624,.352,.021+bevel,.025],[k*.154,.655,.351,.022,.022],[k*.145,.688,.351,.017,.019]],'#202126',142,[0,0,1],18,12);
     line([[k*.117,.56,.34],[k*.146,.571,.337],[k*.147,.606,.329],[k*.146,.652,.329],[k*.143,.68,.33]],.0015,cabin.tone,152,[0,0,1],5);
     const inks=[cabin.tone,'#ef293f','#72dfa0','#3185ee',white,'#ffb828','#c881ef','#85b7ed'];
     const r=cabin.keys.length<6?.0107:.0091;
     cabin.keys.forEach(([mm,yy],j)=>{
      const x=k*mm*.001,h=yy*.001,solid=j===0&&(k<0||cabin.shift!==2);
      const ink=inks[(j+(k>0?1:0))%inks.length];
      lathe([x,h,.341],[0,0,-1],[[0,r],[.019,r],[.022,r*.94],[.022,r*.75],[.017,r*.75]],alloy,143,12);
      lathe([x,h,.327],[0,0,-1],[[0,r*.73],[.012,r*.73],[.014,r*.59],[.0148,.0002]],ink,solid?36*32+4:132,12);
      if(bench){
       const l=.00335;
       box(x,h,.3119,l*2,.001,.0005,black,solid?36*32+14:142);
       if(!(j%3))box(x,h,.3119,.001,l*2,.0005,black,solid?36*32+14:142);
      }
     });
    }
   }else{
   box(0,.642,.328,.153,.083,.008,black,142);
   mesh.quad([-.071,.681,.321],[.071,.681,.321],[.071,.605,.321],[-.071,.605,.321],white,148);
   for(let i=0;i<15;i++)box((i-7)*.011,.693,.326,.008,.006,.007,i<5?'#37db90':i<10?'#fe5252':'#7babff',149);
   }
   for(let k of [-1,1]){
    if(!cabin){
    for(const y of [.62,.566]){
     sweep([[k*.05,y,.41,.006,.01],[k*.088,y+.017,.411,.005,.016],[k*.119,y+.024,.407,.005,.021],[k*.14,y+.027,.397,.004,.014]],alloy,527,[0,1,0],10,8);
     tube([.058*k,y,.387],[.063*k,y,.41],.009,black,142,8);
    }
    // Upper thumb rolls and grip cut-out with exposed carbon.
    sweep([[k*.088,.689,.349,.014,.014],[k*.118,.694,.342,.016,.016],[k*.146,.688,.348,.013,.014],[k*.161,.66,.35,.014,.014]],black,142,[0,0,1],10,8);
    tube([k*.101,.69,.32],[k*.123,.69,.32],.011,alloy,143,10);
    for(let j=0;j<5;j++)tube([k*(.101+j*.004),.69,.32],[k*(.102+j*.004),.69,.32],.0124,black,142,10);
    for(let j=0;j<3;j++)box(k*.084,.673-j*.018,.32,.005,.009,.005,j===1?'#ffa444':white,149);
    sweep([[k*.091,.562,.361,.012,.012],[k*.127,.562,.361,.019,.022],[k*.153,.578,.354,.021,.024],[k*.156,.624,.352,.024,.025],[k*.154,.655,.351,.022,.022],[k*.145,.688,.351,.017,.019]],'#202126',142,[0,0,1],18,12);
    for(let j=0;j<4;j++){
     let y=.668-j*.025;
     lathe([k*.097,y,.341],[0,0,-1],[[0,.011],[.019,.0115],[.022,.0102],[.022,.0086],[.017,.0086]],alloy,143,14);
     lathe([k*.097,y,.327],[0,0,-1],[[0,.0085],[.012,.0085],[.014,.0072],[.0148,.0002]],[edge,'#e32738','#2174ca',white][j],j===0?36*32+4:132,14);
    }
    for(let d of [-1,1])tube([k*.073,.642+d*.044,.332],[k*.073,.642+d*.044,.318],.0022,silver,143);
    }
    // Gloves encircle the grip. The wrist and fingers move with the rim.
    sectionMark=size12();
    const x=k*.151;
    ellipse(x,.627,.316,.049,.066,.047,'#181b24',142,.78);
    ellipse(x,.61,.275,.042,.043,.019,base,152,.68);
    for(let j=0;j<3;j++)tube([k*(.13+.009*j),.634,.256],[k*(.146+.009*j),.595,.256],.0029,j===0?edge:white,152,6);
    if(cabin){
     // Opposition of the thumb to the four closed fingers. Leave the switch
     // banks clear and round the seam where the thumb meets the palm.
     const thumb=[[k*.151,.617,.288],[k*.134,.636,.286],[k*.122,.65,.297],[k*.121,.668,.31],[k*.128,.675,.325]];
     sweep(thumb.map((p,j)=>p.concat(.020-.0016*j,.018-.0013*j)),'#303441',152,[0,0,1],12,10);
     line(thumb.slice(1).map(([x,y,z])=>[x-k*.011,y+.008,z-.008]),.0014,cabin.tone,152,[0,0,1],5);
     ellipse(k*.128,.675,.325,.013,.012,.011,'#313445',152);
    }else ellipse(k*.122,.661,.298,.017,.041,.029,'#303441',142);
    ellipse(k*.132,.648,.28,.008,.032,.011,accent,152);
    tube([k*.155,.594,.311],[k*.149,.581,.291],.043,base,152,14,.045);
    tube([k*.153,.589,.303],[k*.149,.581,.291],.045,edge,152,14);
    articulate(35);
    for(let j=0;j<4;j++)assembly(j===0?38:35,()=>{
     const H=.669-j*.026,r=.013-j*.0008;
     const curve=cabin?[[k*.169,H,.296],[k*.186,H,.322],[k*.187,H,.355],[k*.166,H-.002,.381],[k*(.13+j*.0055),H-(j===0?.012:.006),j===0?.389:.384]]:[[k*.17,H,.295],[k*.188,H,.327],[k*.185,H,.36],[k*.165,H-.002,.383],[k*(.126+j*.006),H-.007,.388]];
     line(curve,r,'#272b35',24,[0,1,0],9);
     line(curve.slice(0,4).map(([x,y,z])=>[x+k*r*.685,y+.007,z]),.0013,edge,24,[0,1,0],5);
     tube(curve[3],curve[4],r+.00064,'#373d42',14,8,r-.001);
     if(cabin&&bench){
      ellipse(...curve[4],r*.94,r*.92,r*.92,'#393c42',24);
      tube(curve[1],curve[2],r+.00045,'#333645',24,9,r+.0006);
      for(const w of [.2,.36,.52])tube(add(curve[1],scale(sub(curve[2],curve[1]),w)),add(curve[1],scale(sub(curve[2],curve[1]),w+.058)),r+.00092,'#141621',24,8);
     }
    });
   }
   // Three separately coloured knurled rotaries, tick marks and indicator fins.
   for(let j=-1;j<=1;j++){
    if(cabin&&cabin.one&&j!==0){
     const x=.054*j;
     tube([x,.586,.338],[x,.586,.32],.011,cabin.rings[j+1],132,12);
     tube([x,.586,.32],[x,.586,.31],.009,black,142,10,.0001);
     continue;
    }
    const x=.056*j,y=.578,c=cabin?cabin.rings[j+1]:j===-1?'#f8ce31':j===1?'#42deac':'#be73e6';
    tube([x,y,.335],[x,y,.316],.023,dark,142,18);
    tube([x,y,.316],[x,y,.314],.022,c,132,18,.015);
    sectionMark=size12();
    tube([x,y,.314],[x,y,.302],.015,black,142,24,.012);
    tube([x,y,.302],[x,y,.301],.012,alloy,143,24,.001);
    if(bench)for(let i=0;i<24;i++){
     const a=tau*i/24,at=(r,z)=>[x+r*Math.cos(a),y+r*Math.sin(a),z];
     tube(at(.0149,.314),at(.012,.302),.00095,alloy,15,5);
    }
    tube([x,y,.3],[x+j*.006,y+.011,.3],.0027,white,132,6);
    articulate(37);
    for(let i=0;i<12;i++){
     const a=i*tau/12,at=r=>[x+r*Math.sin(a),y+r*Math.cos(a),.312];
     tube(at(.017),at(.021),.0013,black,142,4);
    }
   }
   if(cabin?.shift===2)for(const k of [-1,1]){
    const x=.028*k,y=.584;
    tube([x,y,.34],[x,y,.318],.0087,k>0?'#64ceac':'#e56d42',132,12);
    tube([x,y,.318],[x,y,.306],.0077,black,142,14,.0069);
    tube([x,y,.306],[x,y,.305],.0069,dark,142,14,.0001);
    tube([x,y,.304],[x-.002*k,y+.005,.304],.0011,white,132,5);
   }
   for(let i=wheelOffset;i<size12();i+=12){mesh.data[i+1]+=.031;mesh.data[i+2]+=.092}
   // Sleeves. U is the distance along each bone, carried through to the IK pass.
   for(const k of [-1,1]){
    const A=[k*.15,.584,-.065],B=[k*.205,.389,.16],C=[k*.149,.612,.383];
    for(const [a,b,id]of [[A,B,24],[B,C,25]]){
     const axis=unit(sub(b,a)),X=unit(cross(axis,[0,1,0])),Y=unit(cross(axis,X));
     const sleeve=(u,v)=>{
      const r=(id===24?.067-u*(cabin?.013:.014):.054-u*.011)+.004*Math.sin(8*PI*u+1.2*Math.sin(tau*v))*Math.sin(PI*u);
      return add(add(a,scale(sub(b,a),u)),add(scale(X,r*Math.cos(v*tau)),scale(Y,r*Math.sin(v*tau))));
     };
     surface(16,12,sleeve,base,id*32+24,true);
     surface(16,2,(u,v)=>{
      const p=sleeve(u,.69+.036*v);p[1]+=.001;return p;
     },edge,id*32+24);
    }
   }
   // Rear crash structure, rain lamp surround and the load-bearing diffuser lip.
   sectionMark=size12();
   for(const side of [-1,1]){
    mesh.quad([side*.08,.084,-2.415],[side*.09,.299,-2.419],[side*.535,.239,-2.32],[side*.535,.07,-2.32],black,14);
    assembly(33,()=>tube([side*.046,.335,-2.481],[side*.073,.124,-2.48],.012,carbon,14));
    tube([side*.09,.074,-2.413],[side*.53,.071,-2.326],.013,carbon,14);
    tube([side*.092,.283,-2.416],[side*.535,.234,-2.329],.009,alloy,15);
    for(let j=0;j<5;j++){
     let x=(.093+j*.103)*side;
     tube([x,.093,-2.415+.017*j],[x,.243,-2.415+.017*j],.011,dark,14,5);
    }
   }
   for(let i=sectionMark+9;i<size12();i+=12)if(mesh.data[i]<32)mesh.data[i]+=18*32;
  }
  // In the inspection model, removing the bodywork exposes a compact
  // hybrid V6 installation. Only externally observable fittings are modelled.
  // Packaging, suppliers' castings and cable routing are artistic estimates.
  const manifold='#3d444d',brass='#bd8953',braid='#686f79';
  if(bench){
   const nickel='#8c8379',cast='#555e68',titanium='#908782',oxide='#7b635e';
   const hv='#e67822',rearward=[0,0,-1];
   const banks=[-.715,-.902,-1.089];
   assembly(28,()=>{
    shell([[-1.265,0,.307,.14,.126],[-1.211,0,.288,.158,.145],[-.719,0,.288,.166,.148],[-.592,0,.285,.189,.162],[-.567,0,.281,.184,.159]],cast,15,.42,32,2);
    flange(-1.263,.139,.124,.307,manifold,15);
    shell([[-1.219,0,.486,.07,.057],[-1.163,0,.495,.113,.081],[-.927,0,.523,.144,.089],[-.743,0,.534,.156,.091],[-.633,0,.547,.112,.073],[-.611,0,.549,.037,.034]],carbon,14,.57,32,4);
    flange(-1.219,.07,.057,.486,black,14);
    // Air duct retained under the removable roll-hoop cover.
    sweep([[0,.59,-.755,.078,.071],[0,.646,-.648,.09,.073],[0,.721,-.532,.079,.077],[0,.855,-.431,.072,.067],[0,.955,-.39,.093,.075]],dark,14,[1,0,0],20,24);
    lathe([0,.939,-.397],[0,.939,.343],[[-.01,.085],[-.008,.089],[.001,.089],[.003,.082]],alloy,15,24);
    for(const k of [-1,1]){
     const x=k*.145,normal=[k*.7071,.7071,0];
     // The head covers lie on two inclined banks. The bolt pattern and
     // individual ignition boots follow the same frame as the castings.
     const station=(a,h,z)=>[x+(a+h)*k*.7071,.397+(h-a)*.7071,z];
     for(const [height,width,length,center,col,m] of [[.016,.09,.557,-.91,manifold,15],[.069,.082,.55,-.91,cast,15],[.102,.073,.529,-.909,carbon,14]]){
      const q=size12();
      shell([[center-length*.5,0,0,width*.83,.016],[center-length*.425,0,0,width,.029],[center,0,0,width,.029],[center+length*.425,0,0,width,.029],[center+length*.5,0,0,width*.84,.016]],col,m,.43,20,2);
      for(let i=q;i<size12();i+=12){
       const [xx,yy]=station(k*mesh.data[i],mesh.data[i+1],0),nx=k*mesh.data[i+3],ny=mesh.data[i+4];
       mesh.data[i]=xx;mesh.data[i+1]=yy;
       mesh.data[i+3]=(nx+ny)*k*.70710678;mesh.data[i+4]=(ny-nx)*.70710678;
      }
     }
     for(const z of banks){
      const plug=station(0,.133,z);
      lathe(plug,normal,[[-.01,.023],[0,.024],[.006,.022],[.008,.013],[.018,.013],[.021,.001]],alloy,15,14);
      line([station(0,.149,z),station(-.04,.164,z-.01),station(-.081,.14,z-.037),[k*.10,.519,z-.052]],.004,black,14,[0,0,1]);
      for(const a of [-.05,.05])for(const dz of [-.048,.048])capBolt(station(a,.131,z+dz),normal,.0063);
      tube([k*.057,.321,z],[k*.166,.429,z],.058,manifold,15,16,.045);
      tube([k*.117,.152,z],[k*.171,.332,z],.013,alloy,15,8);
     }
     line([[k*.12,.493,-1.171],[k*.112,.532,-1.086],[k*.107,.567,-.735],[k*.096,.535,-.605]],.0085,braid,15);
     for(let j=0;j<6;j++){
      const z=-1.133+.075*j;
      tube([k*.12,.519,z],[k*.112,.522,z-.01],.01,black,14,8);
     }
     // Three separate primaries converge on each collector.
     banks.forEach((z,j)=>{
      const h=.288+.044*j;
      const reach=.281-.014*j;
      const path=[[k*.19,.342,z],[k*.239,.342,z-.013],[k*reach,h,z-.078],[k*(reach-.014),h,-1.103-.049*j],[k*.19,.349+.013*j,-1.256],[k*.113,.367,-1.302]];
      line(path,.0185,j===1?oxide:nickel,15,[0,1,0],12);
      tube([k*.201,.342,z],[k*.222,.342,z-.006],.029,titanium,15,15);
      for(const r of [-1,1])capBolt([k*.214,.342+.03*r,z],[k,0,0],.0055);
     });
     line([[k*.199,.36,-1.23],[k*.137,.369,-1.294],[k*.068,.392,-1.341]],.043,oxide,15,[0,1,0],14);
     // Reflective inner heat shields split to expose the primary pipes.
     surface(14,5,(u,v)=>[k*(.183+.043*Math.sin(PI*u)+.014*v),.238-.042*Math.sin(PI*v)+.016*Math.cos(PI*u),-.644-.58*u],nickel,15);
     for(const z of [-.718,-.993,-1.177]){
      tube([k*.175,.215,z],[k*.156,.273,z],.01,cast,15,8);
      capBolt([k*.175,.215,z],[k,0,0],.0085);
     }
    }
   });
   assembly(31,()=>{
    // Bell housing, narrow casing, final drive and ribbed end face.
    shell([[-2.078,0,.313,.096,.083],[-1.991,0,.336,.14,.11],[-1.845,0,.333,.158,.13],[-1.72,0,.287,.145,.121],[-1.528,0,.241,.102,.09],[-1.382,0,.244,.114,.097],[-1.271,0,.267,.143,.117],[-1.239,0,.271,.144,.122]],manifold,15,.64,32,3);
    lathe([0,.276,-1.24],rearward,[[-.02,.143],[-.012,.148],[.001,.148],[.009,.142],[.039,.131]],alloy,15);
    for(let j=0;j<16;j++){
     const a=j*tau/16;
     capBolt([.132*Math.cos(a),.276+.132*Math.sin(a),-1.275],rearward,.0075);
    }
    for(const k of [-1,1]){
     const axis=[k,0,0];
     lathe([k*.11,.344,-1.82],axis,[[-.02,.098],[.008,.103],[.044,.094],[.053,.073],[.067,.073],[.068,.058],[.074,.058],[.1,.046],[.116,.029]],cast,15);
     for(let j=0;j<10;j++){
      const a=j*tau/10;
      capBolt([k*.156,.344+.082*Math.cos(a),-1.82+.082*Math.sin(a)],axis,.0062);
     }
     for(let j=0;j<6;j++){
      const z=-1.376-j*.059;
      line([[k*.089,.185,z],[k*.112,.257,z-.03],[k*.092,.317,z-.053]],.0055,alloy,15,[0,0,1]);
     }
     tube([k*.147,.263,-1.84],[k*.164,.415,-1.917],.017,alloy,15,10,.011);
    }
   });
   assembly(32,()=>{
    // MGU housing, high-voltage leads, turbine volute and exhaust transition.
    lathe([0,.395,-1.224],rearward,[[0,.05],[.019,.071],[.055,.071],[.061,.081],[.092,.087],[.117,.084],[.138,.063],[.164,.058]],titanium,15);
    for(const k of [-1,1]){
     const rad=.075;
     surface(32,12,(u,v)=>{
      const a=(.055+u*.915)*tau,b=v*tau,r=.019+.022*u;
      return [k*(rad+r*Math.cos(b))*Math.sin(a),.399+(rad+r*Math.cos(b))*Math.cos(a),-1.275-.049*k+r*Math.sin(b)];
     },k===1?oxide:alloy,15,true);
    }
    line([[0,.418,-1.351],[0,.448,-1.459],[0,.472,-1.608],[0,.481,-1.864],[0,.437,-2.193]],.058,titanium,15,[1,0,0],22);
    for(const z of [-1.497,-1.735,-1.808,-2.083]){
     const y=z<-2?.453:z>-1.55?.457:.48;
     lathe([0,y,z],rearward,[[-.009,.058],[-.005,.063],[.006,.063],[.009,.058]],brass,15,24);
    }
    lathe([.178,.238,-.61],rearward,[[0,.041],[.016,.053],[.23,.053],[.25,.049],[.257,.001]],cast,15,22);
    for(let j=0;j<10;j++)tube([.178,.238,-.632-j*.02],[.178,.238,-.641-j*.02],.055,manifold,15,18);
    for(const k of [-1,1]){
     line([[k*.17,.197,-.51],[k*.18,.196,-.637],[k*.197,.188,-.81],[k*.18,.219,-1.172],[k*.083,.319,-1.25]],.008,hv,14);
     line([[k*.121,.137,-.51],[k*.149,.138,-.645],[k*.166,.153,-.831],[k*.177,.173,-1.174]],.0055,braid,15);
     for(let j=0;j<5;j++)tube([k*.16,.139,-.632-j*.102],[k*.192,.196,-.643-j*.102],.007,black,14,8);
    }
   });
  }
  // Service components stay visible when the outer shells separate.
  if(!far){
   for(const k of [-1,1]){
    const X=x=>k*x;
    sectionMark=size12();
    if(bench){
     shell([[-.194,X(.45),.388,.12,.071],[-.144,X(.453),.393,.135,.095],[.086,X(.459),.396,.133,.101],[.147,X(.458),.395,.115,.083]],manifold,15,.48,20,2);
     for(const y of [.287,.494]){
      tube([X(.296),y,-.146],[X(.597),y,-.146],.013,alloy,15,10);
      tube([X(.296),y,.15],[X(.597),y,.15],.013,alloy,15,10);
      tube([X(.592),y,-.147],[X(.592),y,.148],.014,dark,14,8);
      for(const z of [-.141,.135])capBolt([X(.595),y,z],[k,0,0],.009);
     }
     for(const y of [.341,.382,.423,.464])tube([X(.589),y,-.15],[X(.611),y,.159],.004,'#858b91',15,6);
     line([[X(.56),.433,-.139],[X(.532),.394,-.258],[X(.36),.389,-.43],[X(.229),.419,-.687]],.026,braid,15,[0,1,0],10);
     line([[X(.52),.309,-.139],[X(.501),.274,-.331],[X(.289),.229,-.627],[X(.205),.208,-.818]],.014,manifold,15,[0,1,0],9);
     for(const z of [-.167,-.201]){
      tube([X(.557),.43,z],[X(.546),.418,z-.011],.029,brass,15,14);
     }
    }else box(X(.433),.391,.037,.318,.242,.304,dark,15);
    for(let j=0;j<(near?18:5);j++){
     const z=.158-.26*j/(near?17:4);
     tube([X(.574),.295,z],[X(.61),.488,z],.0048,alloy,15,4);
    }
    tube([X(.53),.488,.133],[X(.34),.401,-.624],.024,silver,15);
    tube([X(.52),.268,.11],[X(.279),.276,-.557],.016,alloy,15);
    tube([X(.315),.29,.201],[X(.621),.311,.188],.037,carbon);
    if(net){
     const w=net.team===3&&!net.stage?.57:net.team===9?.89:.94;
     for(let p=sectionMark;p<size12();p+=12){mesh.data[p]=k*(.27+(Math.abs(mesh.data[p])-.27)*w);mesh.data[p+3]/=w}
    }
    articulate(17);
    sectionMark=size12();
    for(let j=0;j<5;j++){
     let z=.86-j*.225;
     foil(u=>[X(.741+.107*u),.082+u*u*.041,z-.08*u,.169,.1+.17*u],carbon,14,.033,5);
    }
    articulate(21);sectionMark=size12();
    for(let j=0;j<3;j++){
     const x=X(.245+j*.169);
     surface(12,6,(u,v)=>[x+k*v*.16,.078+.071*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)+.092*u**5,.89-3.11*u],carbon,14);
    }
    tube([X(.43),.103,-2.14],[X(.43),.206,-2.36],.011,alloy,15);
    articulate(18);
    sectionMark=size12();
    tube([X(.073),.195,2.59],[X(.117),.096,2.64],.021,carbon);
    articulate(19);

   }
   sectionMark=size12();
   box(0,.032,-.165,.296,.01,3.14,'#aa8761',15);
   for(const z of [1.11,.33,-.383,-1.348])for(const k of [-1,1]){
    const X=.09*k;
    box(X,.025,z,.078,.006,.107,silver,15);
    if(near)for(const dz of [-.032,.032]){
     tube([X,.0222,z+dz],[X,.0209,z+dz],.011,alloy,15,10,.0002);
     tube([X,.0213,z+dz],[X,.0202,z+dz],.005,black,14,6,.0003)
    }
   }
   articulate(34);
   if(near){
    sectionMark=size12();
    for(let z of [-1.121,-.7,.03,.822]){
     tube([0,.028,z],[0,.025,z],.032,alloy,15,22,.0002);
     tube([0,.025,z],[0,.022,z],.021,black,14,18,.0002)
    }
    articulate(34);
    for(let k of [-1,1]){
     sectionMark=size12();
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
    // Probe head with a hollow dynamic port, support foot with shoulder fasteners,
    // insulated aerial boot. The probes travel with the survival cell, not the floor.
    if(net)assembly(11,()=>{
     lathe([0,.582,.725],[0,1,0],[[-.024,.018],[.013,.016],[.016,.009],[.021,.005]],carbon,14,16);
     lathe([0,.725,.714],[0,0,1],[[-.018,.001],[-.015,.004],[-.004,.004],[.038,.0031],[.041,.0028],[.041,.0016],[.034,.0016]],alloy,15,14);
     tube([0,.725,.747],[0,.725,.749],.0016,black,14,8);
     lathe([.038,.581,.812],[0,1,0],[[-.027,.012],[.009,.011],[.014,.008],[.017,.003]],dark,14,12);
     for(const k of [-1,1])capBolt([k*.011,.595,.725],[0,1,0],.002,alloy);
    });
    // Pitot and aerials.
    tube([0,.59,.725],[0,.725,.714],.0045,carbon,net?366:14,8,.0019);
    tube([.038,.58,.812],[.038,.683,.806],.003,alloy,net?367:15,7,.0018);
   }
  }
  if(spec){mesh.data=mesh.data.subarray(0,cursor12);delete mesh.vert}
  return mesh;
 }
 return {createModel12,Mesh,formula,palette,patch,rgb,add,sub,scale,unit,cross,cages,lofts,aero11,cageShader};
})();
