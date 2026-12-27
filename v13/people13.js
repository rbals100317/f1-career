// APEX SHIFT 13.0 • articulated figures, skin and garment dynamics.
// All distances in metres. No dependency on rendering API, steering or simulation writes.
"use strict";
globalThis.People13=(()=>{
 const tau=Math.PI*2,UP=[0,1,0],X=[1,0,0],Z=[0,0,1];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=v=>Math.sqrt(dot(v,v));
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const mul=(a,f)=>[a[0]*f,a[1]*f,a[2]*f],along=(a,b,t)=>[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2]];
 const mix=(a,b,t)=>along(a,sub(b,a),t),unit=v=>mul(v,1/(len(v)||1));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v)),ease=u=>{u=clamp(u);return u*u*(3-2*u)};
 const bell=v=>Math.exp(-v*v);
 const local=(o,x,y,z)=>(a,b,c)=>[o[0]+x[0]*a+y[0]*b+z[0]*c,o[1]+x[1]*a+y[1]*b+z[1]*c,o[2]+x[2]*a+y[2]*b+z[2]*c];
 // Pole-constrained two-link IK. Retreat from singular extension by a few degrees.
 // If a tool target has moved farther than both links, keep the grip and distribute
 // residual stretch rather than letting it slip during a tyre hand-off.
 function mid(a,b,pole,upper,lower){
  const d=sub(b,a),distance=Math.max(.0001,len(d)),axis=mul(d,1/distance);
  let side=along(pole,axis,-dot(axis,pole));
  if(dot(side,side)<.000001)side=cross(axis,Math.abs(axis[1])<.9?UP:X);
  const span=clamp(distance,Math.abs(upper-lower)+.015,upper+lower-.0015);
  const t=clamp((upper*upper-lower*lower+span*span)/(2*span*span),.04,.96);
  const h=Math.sqrt(Math.max(.000001,upper*upper-span*span*t*t));
  return along(mix(a,b,t),unit(side),h);
 }
 function turn(v,z,y=0){
  const c=Math.cos(z),s=Math.sin(z),r=Math.cos(y),t=Math.sin(y);
  const x=v[0]*c-v[1]*s,h=v[1]*c+v[0]*s;
  return [x,h*r-v[2]*t,v[2]*r+h*t];
 }
 const spinWheel=(v,steer)=>turn(turn(v,0,-.369),-steer*4.67,.369);
 function rim(q,steer,cut){
  const p=turn([q[0]*(.84+.18*cut),(q[1]-.657)*(.8+.25*cut),q[2]-.49],-steer*4.67,.369);
  return add(p,[0,.640,.49]);
 }
 // Forward finger chains. The driver wraps around the outer grip first and
 // bends the distal joints inwards towards the paddle. Thumbs oppose the grip.
 function glove(side,steer,cut,pull,force){
  const at=(x,y,z)=>rim([side*x,y,z],steer,cut);
  const fingers=[];
  for(let j=0;j<4;j++){
   const a=.697-.024*j;
   const curl=j===0?pull:.15*force*(1-.11*j);
   const bend=[0,.0006,.0038,.011];
   const kn=(i,x,y,z)=>at(x-bend[i]*curl*.27,y,z-bend[i]*curl);
   fingers.push([kn(0,.174,a,.393),kn(1,.190,a,.432),kn(2,.177,a-.003,.465),
    kn(3,.129+.005*j,a-(j===0?.012:.006),j===0?.486:.477)]);
  }
  fingers.push([at(.14,.642,.373),at(.118,.663,.382),at(.116,.687,.395),at(.126,.701,.415+.002*force)]);
  return {wrist:at(.149,.612,.383),palm:at(.157,.692,.402),fingers};
 }
 function driverPose(v={},steer=v.roadAngle||0,time=0){
  const cut=v.design?.cut??.85,brake=clamp(v.brake||0),gas=clamp(v.throttle||0);
  const p=v.powertrain,shift=p?.shift?p.up*clamp(p.shift/.014):0;
  const lean=clamp(steer,-.23,.23)*.035;
  const chest=[lean,.581+.0016*Math.sin(time*2.5),-.053+.007*brake];
  const root=[0,.436,.228],neck=[lean,.67,-.07+.006*brake];
  const pose={pilot:true,team:v.team??2,steer,time,root,chest,neck,head:[0,.805,-.071],
   spine:mix(root,chest,.46),right:X,legs:[],arms:[],wind:clamp((v.v||0)/85),belt:brake};
  for(const k of [-1,1]){
   const command=k<0?brake:gas;
   // Match the tilt of the pedal-pad hinge (car part 39).
   const py=.111,pz=-.053,r=.209*command;
   const toe=[k*.073,.241+py*Math.cos(r)-pz*Math.sin(r),1.375+py*Math.sin(r)+pz*Math.cos(r)];
   const hip=[k*.075,.42,.249],ankle=[k*.073,.239,1.171+.013*command];
   const knee=mid(hip,ankle,[.1*k,1,.15],.491,.49);
   pose.legs.push({hip,knee,ankle,toe});
   const shoulder=add(chest,[k*.153,.003,-.012]);
   const hand=glove(k,steer,cut,shift*k>0?Math.abs(shift):0,brake+Math.abs(steer));
   const elbow=mid(shoulder,hand.wrist,[.23*k,-1,.07],.302,.292);
   pose.arms.push({shoulder,elbow,...hand});
  }
  return pose;
 }
 // Grip orientation follows the tool's frame. A finger can tap independently
 // while the others rest. For the other crew, progressively close around the shaft.
 function grip(center,right,front,side,t,keyboard,id,tension=1){
  const p=local(center,right,UP,front),wrist=p(0,.002,-.048),palm=p(0,.005,.027),fingers=[];
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.018;
   let q=p(x,.005,.022);
   const curve=keyboard?[.08,.31,.48]:[-.24,.77,1.12];
   const tap=keyboard?ease(.5+.55*Math.sin(10.7*t+id*5+i*2.31)):.08*Math.sin(t*3.2+i*.8+id);
   const finger=[q];
   let angle=0;
   for(let j=0;j<3;j++){
    angle+=curve[j]*(keyboard?1:tension)+tap*(keyboard?.19:.12);
    const segment=[.028,.021,.017][j]*(i===3?.84:i===1?1:.955);
    q=along(along(q,front,segment*Math.cos(angle)),UP,-segment*Math.sin(angle));
    finger.push(q);
   }
   fingers.push(finger);
  }
  fingers.push([p(-side*.018,0,-.022),p(-side*.041,-.003,-.005),p(-side*.045,-.015,.02),p(-side*.035,-.021,.038)]);
  return {wrist,palm,fingers};
 }
 function bayPose(cfg,t){
  const {p,fx,fz,hip,sh,tilt,kneel,index,hands,size}=cfg,front=[fx,0,fz],right=[-fz,0,fx];
  const phase=t*(.79+.12*index)+index*3.27;
  const motion=[(index>1?.031:.012)*Math.sin(phase)+.007*Math.sin(phase*.43),
   .006*Math.sin(phase*1.57)+(index>1?.015*Math.sin(phase*.807):0),.016*Math.cos(phase*.84)];
  const move=v=>along(v,motion,ease((v[1]-(kneel?.39:.84))/.595));
  const root=p(0,hip,0),spine=move(p(0,hip+.217,tilt*.35)),chest=move(p(0,sh-.031,tilt));
  const neck=move(p(0,sh+.051,tilt+.017)),head=move(p(0,sh+.221,tilt+.052));
  const pose={root,spine,chest,neck,head,right,arms:[],legs:[],wind:.17+.09*Math.cos(t*.64),time:t,team:cfg.team};
  for(const k of [-1,1]){
   const j=+(k>0),q=t*1.31+(13-j)*2.9;
   const hand=index===0?add(hands[j],[.039*Math.sin(q),.009*(.5+.5*Math.sin(q*7.3))*ease((Math.sin(q*.59)+.7)/.9),.009*Math.cos(q*.8)]):hands[j];
   const arm=grip(hand,right,front,k,t,index===0,2*index+j);
   const shoulder=move(p(k*.204,sh-.035,tilt));
   const pole=sub(p(k*.328,sh-(index===1&&k>0?.147:.277),tilt+.05),shoulder);
   const elbow=mid(shoulder,arm.wrist,pole,.305*size,.279*size);
   pose.arms.push({shoulder,elbow,...arm});
   const ankle=kneel?(k>0?p(k*.16,.104,.167):p(k*.166,.09,-.26)):p(k*.151,.116,k*.075);
   const pelvis=along(p(k*.089,hip,-.012),motion,.1);
   const knee=mid(pelvis,ankle,add(front,[0,kneel&&k<0?-.77:.09,0]),.407*size,.391*size);
   knee[1]=Math.max(.097,knee[1]);
   const toe=along(ankle,front,.14);toe[1]=.056;
   pose.legs.push({hip:pelvis,knee,ankle,toe});
  }
  return pose;
 }
 function pitPose({p,fx,fz,h,hip,wide,legs,hands,id,team},t){
  const front=[fx,0,fz],right=[fz,0,-fx];
  const pose={root:p(0,hip,-.046),spine:p(0,hip+.18,.025),chest:p(0,h-.03,.109),
   neck:p(0,h+.063,.151),head:p(0,h+.195,.212),arms:[],right,legs,team,wind:.34,time:t};
  for(const k of [-1,1]){
   const arm=grip(hands[+(k>0)],right,front,k,t,false,id);
   const shoulder=p(k*.193,h-.054,.114),elbow=mid(shoulder,arm.wrist,add(mul(right,k),[0,-.8,0]),.31*wide,.278*wide);
   pose.arms.push({shoulder,elbow,...arm});
  }
  return pose;
 }
 // The pose graph is ordered parent first. Store local offsets relative to
 // two intersecting bones at each bind vertex, then evaluate both world frames.
 function graph(p){
  const bones=[],chains={};
  function chain(name,parent,points,hand=false){
   const ids=chains[name]=[];
   for(let i=1;i<points.length;i++){
    const id=bones.length;
    bones.push({name:name+'.'+i,parent:i===1?parent:id-1,a:points[i-1],b:points[i],hand});
    ids.push(id);
   }
   return ids;
  }
  const spine=chain('spine',-1,[p.root,p.spine,p.chest,p.neck,p.head]);
  for(let j=0;j<2;j++){
   const {hip,knee,ankle,toe}=p.legs[j],{shoulder,elbow,wrist,palm,fingers}=p.arms[j];
   const pelvis=chain('pelvis'+j,spine[0],[p.root,hip]);
   const clavicle=chain('clavicle'+j,spine[1],[p.chest,shoulder]);
   chain('leg'+j,pelvis[0],[hip,knee,ankle,toe]);
   const arm=chain('arm'+j,clavicle[0],[shoulder,elbow,wrist]);
   const palmId=chain('palm'+j,arm[1],[wrist,palm],true);
   for(let i=0;i<5;i++)chain('digit'+j+i,palmId[0],[fingers[i][0],fingers[i][1],fingers[i][2],fingers[i][3]],true);
  }
  return {bones,chains};
 }
 function frame(bones,p,rest){
  for(let i=0;i<bones.length;i++){
   const b=bones[i],v=sub(b.b,b.a),l=len(v),axis=unit(v);
   let lateral;
   if(!rest)lateral=Math.abs(dot(axis,p.right))<.96?p.right:Z;
   else{
    const base=rest[i],hand=b.hand&&p.pilot;
    const from=hand?spinWheel(base.y,p.steer):base.y;
    const ref=hand?spinWheel(base.x,p.steer):base.x;
    const rot=cross(from,axis),d=dot(from,axis);
    lateral=d<-.995?ref:add(add(ref,cross(rot,ref)),mul(cross(rot,cross(rot,ref)),1/(1+d)));
   }
   let depth=cross(lateral,axis);
   if(dot(depth,depth)<1e-8)depth=cross(Math.abs(axis[1])<.8?UP:X,axis);
   b.z=unit(depth);b.x=cross(axis,b.z);b.y=axis;b.l=l;
  }
 }
 function localBind(b,q){
  const v=sub(q,b.a);return [dot(v,b.x),dot(v,b.y)/Math.max(.00001,b.l),dot(v,b.z)];
 }
 function config(p,kind){
  const {bones,chains}=graph(p);frame(bones,p,null);
  const isDriver=kind==='driver',quick=kind==='pit';
  const weights=[],tags=[],seed=[],normals=[],indices=[],links=[],groups=[];
  const radial=quick?8:isDriver?16:20;
  // Continuous closed cross sections along each joint chain. Angular skin
  // weights span the elbow and knee so they do not have independent end caps.
  function tube(name,shape,n=radial,cloth=true){
   const ids=chains[name],start=seed.length/3,ringCount=shape.length;
   const arm=name.startsWith('arm'),leg=name.startsWith('leg'),chest=name==='spine';
   const pts=[];
   let lastRef=null;
   for(let i=0;i<ringCount;i++){
    const [t,rx,rz=rx,mat=0,dy=0]=shape[i];
    const k=clamp(Math.floor(t),0,ids.length-1),b=bones[ids[k]];
    let pos=along(b.a,b.y,(t-k)*b.l);
    const joint=clamp(Math.round(t),1,ids.length-1);
    const blend=ids.length===1?1:ease(.5+(t-joint)/(arm||leg?.55:.69));
    const a0=ids.length===1?ids[0]:ids[joint-1],a1=ids.length===1?a0:ids[joint];
    const tangent=unit(mix(bones[a0].y,bones[a1].y,blend));
    // Quadratic fillet across the elbow or knee avoids a sharp junction.
    if((arm||leg)&&t>.68&&t<1.32){
     const q=(t-.68)/.64,center=bones[a0].b;
     const inPoint=along(center,bones[a0].y,-.32*bones[a0].l);
     const outPoint=along(center,bones[a1].y,.32*bones[a1].l);
     pos=mix(mix(inPoint,center,q),mix(center,outPoint,q),q);
    }
    // Transport, do not rebuild, the rail frame through steep joints.
    if(!lastRef)lastRef=b.x;
    let z=unit(cross(lastRef,tangent)),x=cross(tangent,z);lastRef=x;
    pts.push({pos,tangent,x,z,t,rx,rz,mat,a0,a1,blend,dy});
   }
   for(let r=0;r<ringCount;r++){
    const {pos,x,z,t,rx,rz,mat,a0,a1,blend,dy}=pts[r];
    for(let j=0;j<n;j++){
     const w=tau*j/n,c=Math.cos(w),s=Math.sin(w),v=seed.length/3;
     const active=cloth&&r>0&&r<ringCount-1&&(!leg||t<1.89);
     const angular=active?.0016*Math.cos(5*w+.71*r)*Math.sin(Math.PI*r/(ringCount-1)):0;
     const rad=unit(add(mul(x,c/rx),mul(z,s/rz)));
     const q=along(add(along(pos,x,rx*c),mul(z,rz*s+dy)),rad,angular);
     const dist=Math.exp(-((t-1)**2)/.074),stretch=active?(arm||leg?dist:1):0;
     const cuff=arm?ease((t-1.45)/.44):0;
     const seams=arm&&(j===0||j===n/2)||chest&&j===n/4;
     const harness=isDriver&&chest&&s>.12?bell((Math.abs(q[0])-(.048+.093*ease(t/2)))/.022):0;
     const mobility=active?(seams?.36:1)*(1-.84*harness)*(1-.71*cuff):0;
     const color=arm&&t>.89&&t<1.14&&s<-.32?3:mat;
     weights.push(a0,a1,blend,...localBind(bones[a0],q),...localBind(bones[a1],q));
     tags.push(color,mobility,stretch,harness,t,w,cuff,leg?1:arm?2:chest?3:0);
     seed.push(...q);normals.push(...rad);
     const next=start+r*n+((j+1)%n);
     if(r)indices.push(v-n,v,next,next,next-n,v-n);
     if(active){
      links.push(v,next,.79);
      if(r)links.push(v,v-n,.82,v,next-n,.29);
      if(r>=2)links.push(v,v-2*n,.15);
      if(r===ringCount-2)links.push(v,v+n,.85);
     }
    }
   }
   groups.push({name,start,n,ringCount,region:arm?1:leg?2:chest?3:name.startsWith('palm')?4:5});
  }
  const torso=isDriver?[
   [-.04,.098,.038],[.1,.139,.062],[.31,.146,.069],[.54,.15,.075],[.82,.155,.077],
   [1,.157,.078],[1.25,.161,.081],[1.5,.163,.084],[1.72,.165,.086],[1.95,.168,.078],[2.25,.152,.069],[2.66,.112,.054],[3,.063,.048]
  ]:[
   [-.27,.157,.103],[-.11,.189,.132],[.1,.193,.14],[.27,.191,.142,2],[.42,.19,.138,2],
   [.6,.18,.131],[.77,.177,.13],[.9,.174,.133],[1,.175,.13],[1.16,.182,.137],[1.35,.193,.138],[1.63,.213,.14],[1.65,.213,.139,1],[1.755,.215,.139,1],[1.774,.217,.138],[2.05,.214,.116],[2.4,.189,.101],[2.6,.147,.092],[2.8,.109,.086,2],[3,.077,.07,2]
  ];
  const slim=rows=>quick?rows.filter((_,i)=>!(i%2)||i===rows.length-1):rows;
  tube('spine',slim(torso));
  for(let i=0;i<2;i++){
   const size=isDriver?.8:1;
   const arms=[
    [-.187,.012],[-.139,.055],[-.06,.079],[.039,.089],[.196,.085],[.216,.084,1],[.273,.084,1],[.291,.084],[.48,.082],[.606,.077],[.74,.073],
    [.82,.071],[.89,.07],[.95,.068],[1,.067],[1.06,.067],[1.12,.067],[1.21,.068],[1.32,.069],[1.45,.066],[1.59,.06],[1.68,.057],[1.798,.054],[1.826,.053,1],[1.868,.054,1],[1.89,.054,2],[1.975,.053,2],[2.04,.044,2]
   ].map(([t,r,m=0])=>[t,r*size,r*size*.963,m]);
   tube('arm'+i,slim(arms));
   const pants=[[-.09,.076],[0,.10],[.17,.108],[.34,.106],[.52,.101],[.68,.096],[.82,.091],[.91,.09],[1,.089],[1.08,.088],[1.18,.083],[1.35,.086],[1.52,.078],[1.68,.068],[1.83,.063],[1.95,.063],[2,.063],[2.16,.061],[2.52,.059],[2.82,.054],[2.97,.042],[3.05,.008]].map(([t,r])=>[t,r*(isDriver?.69:1),r*(isDriver?.65:t>2?.81:1),t>=1.84?2:!isDriver&&kind==='bay'?3:t>=.86&&t<1.15?3:0]);
   tube('leg'+i,slim(pants),quick?6:12);
   const bare=kind==='bay'&&p.bare;
   const palm=bare?4:2;
   tube('palm'+i,slim([[-.24,.019,.016,palm],[-.09,.036,.031,bare?4:1],[.13,.043,.037,bare?4:0],[.46,.045,.036,bare?4:0],[.49,.045,.035,bare?4:1],[.548,.045,.035,bare?4:1],[.578,.044,.034,palm],[.78,.04,.029,palm],[.95,.035,.023,palm],[1.05,.022,.014,palm],[1.09,.009,.005,palm]]),quick?6:14,false);
   for(let j=0;j<5;j++){
    const r=(isDriver?.0123:.0098)*(j===4?1.23:1-.035*j);
    const digit=[[-.15,.74],[.16,1],[.62,.96],[.94,1.02],[1.32,.95],[1.8,.92],[2,.92],[2.55,.85],[2.9,.74],[3.1,.44],[3.18,.14]];
    tube('digit'+i+j,slim(digit).map(([t,width])=>[t,r*width,r*width,bare?4:t<.46?3:2]),quick?4:8,false);
   }
  }
  const constraints=[];
  for(let i=0;i<links.length;i+=3){
   const a=links[i]*3,b=links[i+1]*3;
   const dx=seed[a]-seed[b],dy=seed[a+1]-seed[b+1],dz=seed[a+2]-seed[b+2];
   constraints.push(a,b,Math.sqrt(dx*dx+dy*dy+dz*dz),links[i+2]);
  }
  return {bones,chains,groups,seed:Float32Array.from(seed),normals:Float32Array.from(normals),
   weights:Float32Array.from(weights),tags:Float32Array.from(tags),indices:Uint16Array.from(indices),links:Float32Array.from(constraints)};
 }
 // Pose palette, three rows per bone. Reuse matrices and vertex storage.
 function palette(out,bones){
  for(let j=0;j<bones.length;j++){
   const b=bones[j],k=j*12;
   for(let u=0;u<3;u++){
    const a=k+4*u;out[a]=b.x[u];out[a+1]=b.y[u]*b.l;out[a+2]=b.z[u];out[a+3]=b.a[u];
   }
  }
 }
 function skin(bind,bones,M,target,dir,pose){
  const W=bind.weights,T=bind.tags;
  palette(M,bones);
  for(let i=0,k=0,j=0;k<W.length;i+=3,k+=9,j+=8){
   const b0=W[k]*12,b1=W[k+1]*12,t=W[k+2];
   for(let a=0;a<3;a++){
    const x=b0+a*4,y=b1+a*4;
    const p=M[x]*W[k+3]+M[x+1]*W[k+4]+M[x+2]*W[k+5]+M[x+3];
    const q=M[y]*W[k+6]+M[y+1]*W[k+7]+M[y+2]*W[k+8]+M[y+3];
    target[i+a]=p+(q-p)*t;
   }
  }
  // Corrective shapes from actual joint angles: muscle volume on flexion,
  // gathered fabric, harness pressure on the chest and a fitted cuff.
  for(const g of bind.groups){
   const {name,n,start,ringCount}=g,a=bind.chains[name];
   const y=bones[a[0]].y,z=bones[a[1]??a[0]].y;
   const flex=clamp((1-dot(y,z))*.65);
   for(let r=0;r<ringCount;r++){
    let cx=0,cy=0,cz=0;
    const base=(start+r*n)*3;
    for(let j=base;j<base+n*3;j+=3){cx+=target[j];cy+=target[j+1];cz+=target[j+2]}
    cx/=n;cy/=n;cz/=n;
    for(let h=0;h<n;h++){
     const j=base+h*3,k=(start+r*n+h)*8;
     const vx=target[j]-cx,vy=target[j+1]-cy,vz=target[j+2]-cz;
     const inv=1/Math.sqrt(vx*vx+vy*vy+vz*vz+1e-12);
     const nx=dir[j]=vx*inv,ny=dir[j+1]=vy*inv,nz=dir[j+2]=vz*inv;
     if(T[k+1]===0)continue;
     const u=T[k+4],theta=T[k+5],cuff=T[k+6],part=T[k+7];
     const inside=clamp(.5+.33*((z[0]-y[0])*nx+(z[1]-y[1])*ny+(z[2]-y[2])*nz));
     const compression=T[k+2]*(.18+flex*(.42+inside));
     const trouser=part===1;
     const bulge=part===3?0:flex*(trouser?.007:.005)*inside*bell((u-.54)/.32);
     const buckle=(.001+compression*.006+cuff*.0032)*Math.sin((part===3?23:37)*u+Math.sin(theta*2)+inside*3.2);
     const pressure=T[k+3]*(.006+.0033*(pose.belt||0));
     const gap=bulge+buckle-(pressure||0);
     target[j]+=gap*nx;target[j+1]+=gap*ny;target[j+2]+=gap*nz;
    }
   }
  }
 }
 function garment(bind){
  const count=bind.seed.length,live=bind.seed.slice(),prev=live.slice(),prior=live.slice();
  const tags=bind.tags,links=bind.links,inv=new Float32Array(count/3);
  for(let i=0;i<inv.length;i++)inv[i]=tags[i*8+1];
  const constraintRests=new Float32Array(links.length/4);
  let last=NaN,solved=0;
  function update(target,normal,time,near,wind){
   const dt=time-last;
   if(!near||!Number.isFinite(last)||dt<0||dt>.09){
    prev.set(target);prior.set(target);live.set(target);last=time;return live;
   }
   if(!dt){ // Poses can change during a frozen photo session. Never integrate twice.
    for(let i=0;i<count;i++){const delta=target[i]-prior[i];prev[i]+=delta;live[i]+=delta}
    prior.set(target);return live;
   }
   last=time;
   const steps=Math.min(4,Math.max(1,Math.ceil(dt*90))),ds=dt/steps;
   const speed=wind*(2.7+1.66*Math.sin(time*4.41)+.81*Math.sin(time*11.23));
   // A compliant bias allows the hem to bunch up when the elbow bends.
   for(let j=0;j<links.length;j+=4){
    const a=links[j],b=links[j+1],dx=target[b]-target[a],dy=target[b+1]-target[a+1],dz=target[b+2]-target[a+2];
    constraintRests[j>>2]=links[j+2]*.32+Math.sqrt(dx*dx+dy*dy+dz*dz)*.68;
   }
   for(let substep=0;substep<steps;substep++){
    for(let i=0,j=0;i<count;i+=3,j++){
     const m=inv[j];
     if(!m){
      live[i]=target[i];live[i+1]=target[i+1];live[i+2]=target[i+2];continue;
     }
     const drag=.56*m,transport=1-.15*m;
     const force=speed*(.35+normal[i+2]*.77)*m*ds*ds;
     for(let a=i;a<i+3;a++){
      const p=live[a],d=substep===0?(target[a]-prior[a])*transport:0;
      const q=p+(p-prev[a])*drag+d+force*normal[a]-(a===i+1?6.5*m*ds*ds:0);
      prev[a]=p+d;
      live[a]=q+(target[a]-q)*(.65-.44*m);
     }
    }
    // Distance, diagonal shear and two-edge bending constraints (PBD).
    for(let iter=0;iter<2;iter++){
     for(let j=0;j<links.length;j+=4){
      const a=links[j],b=links[j+1],dx=live[b]-live[a],dy=live[b+1]-live[a+1],dz=live[b+2]-live[a+2];
      const m=inv[a/3],n=inv[b/3],length=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-10;
      const factor=(1-constraintRests[j>>2]/length)*links[j+3]/(m+n+.000001);
      const x=m*factor,y=n*factor;
      live[a]+=x*dx;live[a+1]+=x*dy;live[a+2]+=x*dz;
      live[b]-=y*dx;live[b+1]-=y*dy;live[b+2]-=y*dz;
     }
    }
    // The signed offset surface is the collision proxy for the skinned body.
    // The tether limits stretch at severe impacts and across skipped frames.
    for(let i=0,j=0;i<count;i+=3,j++){
     const m=inv[j];if(!m)continue;
     let x=live[i]-target[i],y=live[i+1]-target[i+1],z=live[i+2]-target[i+2];
     const offset=x*normal[i]+y*normal[i+1]+z*normal[i+2];
     if(offset<-.002*m){
      const c=-.002*m-offset;x+=c*normal[i];y+=c*normal[i+1];z+=c*normal[i+2];
     }
     const limit=.008*m,f=Math.min(1,limit/(Math.sqrt(x*x+y*y+z*z)+1e-12));
     live[i]=target[i]+x*f;live[i+1]=target[i+1]+y*f;live[i+2]=target[i+2]+z*f;
    }
    solved++;
   }
   prior.set(target);return live;
  }
  return {update,get steps(){return solved}};
 }
 function writeSurface(out,bind,live,dir,colors){
  const T=bind.tags;
  for(const {start,n,ringCount,region} of bind.groups){
   for(let r=0;r<ringCount;r++)for(let h=0;h<n;h++){
    const i=start+r*n+h,j=i*3,k=i*12;
    const a=h===0?j+(n-1)*3:j-3,b=h===n-1?j-(n-1)*3:j+3,c=r?j-n*3:j,d=r<ringCount-1?j+n*3:j;
    const ux=live[b]-live[a],uy=live[b+1]-live[a+1],uz=live[b+2]-live[a+2];
    const vx=live[d]-live[c],vy=live[d+1]-live[c+1],vz=live[d+2]-live[c+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const f=(nx*dir[j]+ny*dir[j+1]+nz*dir[j+2]<0?-1:1)/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-20);
    out[k]=live[j];out[k+1]=live[j+1];out[k+2]=live[j+2];
    out[k+3]=f*nx;out[k+4]=f*ny;out[k+5]=f*nz;
    const col=colors[T[i*8]];
    out[k+6]=col[0];out[k+7]=col[1];out[k+8]=col[2];
    out[k+9]=63*32+24;out[k+10]=h/n;out[k+11]=region+r/(ringCount-1)*.99;
   }
  }
 }
 function actor(kind,rest,colors){
  const bind=config(rest,kind),M=new Float32Array(bind.bones.length*12),cloth=garment(bind);
  const target=bind.seed.slice(),dir=bind.normals.slice();
  const mesh={data:new Float32Array(bind.seed.length*4),indices:bind.indices};
  let latest;
  function update(p,time,near=true){
   const {bones}=graph(p);frame(bones,p,bind.bones);latest=bones;
   skin(bind,bones,M,target,dir,p);
   const live=cloth.update(target,dir,time,near,p.wind);
   if(kind==='driver'){
    const palette=Model.palette(p.team,1,0);
    colors=[palette[0],palette[2],[.083,.098,.127],[.184,.201,.238],palette[1]];
   }
   writeSurface(mesh.data,bind,live,dir,colors);
   return mesh;
  }
  return {update,mesh,bind,cloth,target,get bones(){return latest}};
 }
 function driver(){return actor('driver',driverPose({},0,0))}
 function bay(options,suit,trim,skin){
  const pose=t=>({...bayPose(options,t),bare:options.index===0});
  const rig=actor('bay',pose(0),[suit,trim,'#161b22','#222632',skin].map(Model.rgb));
  rig.sample=(t,near)=>rig.update(pose(t),t,near);
  return rig;
 }
 function pit(p,suit,trim){return actor('pit',p,[suit,trim,'#171b21','#272f3a'].map(Model.rgb))}
 return {driver,driverPose,bay,bayPose,pit,pitPose,mid};
})();
