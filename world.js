// APEX SHIFT  •  world.js
"use strict";
globalThis.World=(()=>{
 const {Mesh,add,scale,rgb}=Model,{clamp,seeded}=Grid;
 const pick=(a,b,r)=>a+(b-a)*r();
 function makeTrack(t,quality=2,compatibility=false){
  const {path,step,width:w,scene,length:L}=t,mesh=new Mesh(),detail=new Mesh(),trees=new Mesh(),line=new Mesh(),horizon=new Mesh(),r=seeded(4520+t.i*340);
  const night=scene==='night',desert=scene==='desert'||scene==='dusk',city=scene==='city'||night,park=!desert&&!city;
  const verge=city?4.1:7.6,barrier=w+verge;
  const vegetation=trees.sites=[],lux=detail.lights=[],fence=new Mesh();
  const grass=desert?'#b79b72':city?'#626571':scene==='field'?'#787d4d':'#536242';
  const trim=({UAE:'#0588a5',JPN:'#286947',SGP:'#355262',KSA:'#24524a',LVG:'#77303e',BHR:'#b7975e',MON:'#574c50',AZE:'#426378',QAT:'#64425e',USA:'#934435',BEL:'#355f48',GBR:'#37645e',ESP:'#9c4731',MIA:'#388e95',NED:'#cd712f',ITA:'#1f573e'})[t.code]||'#246450';
  const simple=(p,x=0,y=0,z=0)=>[p.x-p.dz*x+p.dx*z,p.y+y+p.slope*z+(p.bank||0)*clamp(x,-w-9,w+9),p.z+p.dx*x+p.dz*z];
  // The pit building includes a recessed glazed gallery and an exposed
  // roof structure. The opposite stand has a separate raked lower bowl.
  function booth(p,side,type){
   const u=barrier+(city?1.25:3.8),v=u+(city?10.5:15);
   if(Math.abs(p.bend)>.009)return;
   for(const z of [-12,0,12])for(const offset of [u,(u+v)/2,v])if(!free(simple(p,side*offset,0,z),w+4))return;
   const loc=(x,y,z)=>simple(p,x*side,y,z);
   function plane(x1,y1,x2,y2,color,m=0,l=12.02,repeat=1,rows=1){
    detail.quad(loc(x1,y1,-l),loc(x1,y1,l),loc(x2,y2,l),loc(x2,y2,-l),color,m,0,0,repeat,rows);
   }
   const beam=(a,b,c,d,e,f,r=.071,col='#687079')=>detail.rod(loc(a,b,c),loc(d,e,f),r,col,15,quality>1?6:4);
   if(type==='garage'){
    plane(u,-1,u,10.4,'#9d9c99',17);
    plane(u-.1,4,u-.1,7.89,'#354b60',10,12,10,1);
    plane(u-.1,8.1,u-.1,10.02,'#637a89',10,12,10,1);
    plane(u-.22,3.45,u-.22,3.76,trim);
    plane(u-1.12,3.91,u,3.91,'#282f38',15);
    plane(u-1.1,3.91,u-1.1,4.23,'#dde1de',15);
    plane(u-1.11,4.24,u-1.11,4.29,'#fff1db',3);
    plane(u-2.35,11.31,v,10.25,'#a2a9b0',15);plane(u-2.35,10.99,u-2.35,11.31,'#dbdfe3',15);
    plane(u-2.4,10.94,u-2.4,11,'#ffeace',3);
    plane(u-.55,7.75,u-.55,8.1,'#dcdddb',15);
    for(let i=-10;i<12;i+=4){
     detail.quad(loc(u-.09,.17,i-1.75),loc(u-.09,.17,i+1.75),loc(u-.09,3.31,i+1.75),loc(u-.09,3.31,i-1.75),'#161c25',10,0,.2,1,1);
     detail.quad(loc(u-.14,3.07,i-1.64),loc(u-.14,3.07,i+1.64),loc(u-.14,3.18,i+1.64),loc(u-.14,3.18,i-1.64),'#feede0',3);
     beam(u-.28,.15,i-1.94,u-.28,10.99,i-1.94,.096,'#c9cbc7');
     if(quality>0)beam(u,9.24,i,u-2.38,11.01,i,.066);
    }
    if(quality>0)for(let j=0;j<3;j++)beam(u-.67,4.63+.21*j,-12,u-.67,4.63+.21*j,12,.023,'#c3c9cc');
   }else{
    const h=city?9.9:12;
    plane(u,-1,u,2.62,'#a09f9e',17);plane(u,2.62,v,h,'#373c4a',9,12,1,1);
    plane(v,h,v,h+2.42,'#888f94',15);plane(v,-1,v,h,'#5a626b',17);
    const yaw=t.code==='UAE'?1.3:0;
    const roof=(s,z)=>loc(u-3+(v-u+4)*s,h+4.91-s*2.55+yaw*Math.sin((z+12)*Math.PI/24)*Math.cos(s*2.4),z);
    for(let i=0;i<6;i++){
     const z=i*4-12;
     detail.quad(roof(0,z),roof(0,z+4),roof(1,z+4),roof(1,z),'#b3b8bc',15);
     detail.rod(roof(0,z),roof(0,z+4),.18,'#e2e0de',15,6);
     detail.rod(roof(0,z),roof(1,z),.095,'#606771',15,5);
    }
    for(let z of [-11.9,0]){
     beam(v-.12,h-2,z,v-.12,h+4.28,z,.197,'#afb5b3');
     if(quality>0)for(let i=0;i<6;i++){
      const a=roof(i/6,z),b=roof((i+1)/6,z);a[1]-=.9;b[1]-=.9;
      detail.rod(a,b,.059,'#878b8a',15,4);
      detail.rod(i%2?a:b,roof((i+(i%2?1:0))/6,z),.042,'#767b81',15,4);
     }
    }
    for(let i=0;i<4;i++){
     const f=(i+1)/5,x=u+(v-u)*f,y=2.62+(h-2.62)*f;
     beam(x,y+.14,-12,x,y+.14,12,.041,'#959ba0');
    }
    for(let z of [-12,12])detail.tri(loc(u,2.54,z),loc(v,h,z),loc(v,2.54,z),'#646770',17);
    for(let j=0;j<2;j++){
     beam(u-.24,2.65+j*.47,-12,u-.24,2.65+j*.47,12,.046,'#74787b');
     if(night||desert)beam(u-.48,h+3.1-j*.53,-12,u-.48,h+3.1-j*.53,12,.062,'#f6ebdd');
    }
   }
  }
  function tower(x,z,y,size,height,index){
   // A different setback and roof line keeps blocks distinct even at a distance.
   const c=['#89868d','#6f818b','#b4afa8','#595963','#82909d'][index%5];
   const a=[x-size,y-18,z-size],b=[x+size,y-18,z-size],d=[x-size,y-18,z+size],e=[x+size,y-18,z+size];
   const top=q=>[q[0],y+height,q[2]];
   for(const [from,to]of [[a,b],[b,e],[e,d],[d,a]])trees.quad(from,to,top(to),top(from),c,10,0,0,size*.97,(height+18)*.325);
   trees.quad(top(a),top(b),top(e),top(d),'#8a8592');
   if(quality>0){
    let cap=height*(.02+.087*r());
    trees.box(x,y+height+cap*.46,z,size*1.46,cap,size*1.46,'#555c62',10);
    if(index%3===0)trees.rod([x,y+height,z],[x,y+height+cap+8,z],.27,'#757678',15,5,.084);
    if(t.code==='MON'||index%4===1)for(let floor=3;floor<height;floor+=4.26)trees.box(x,y+floor,z,size*2+.63,.24,size*2+.63,'#b4b1ac',17);
    if(index===0||index===2||index===4){
     const mid=height*.5;
     for(let k of [-1,1])for(let j of [-1,1]){
      const trim=night?(index===0?'#e91964':index===2?'#e6a968':'#1e91cb'):'#9d9b98';
      trees.box(x+k*size,y+mid,z+j*size,.28,height,.31,trim,night?3:15);
     }
    }
    if(height>50){
     for(let a=0;a<3;a++)trees.box(x+size*.3,y+height+cap+a*1.63,z+size*.22,size*(1.-a*.21),1.7,size*(1.-a*.21),'#5d6774',15);
     trees.box(x+size*.3,y+height+cap+5.1,z+size*.22,.44,.32,.44,'#e02a23',3);
    }
   }
   if(night||desert)trees.box(x,y+height+.25,z,size*2.04,.41,size*2.04,['#e99c71','#f995d5','#68e0ff','#fff2dc'][index%4],3);
  }
  function tree(pos,size){
   const [x,y,z]=pos;
   const species=desert||city?7:(scene==='forest'&&r()<.78?Math.floor(r()*3):3+Math.floor(r()*4));
   const width=(species<3?.72:species===7?1.04:1.12)*(.8+.36*r());
   if(!free(pos,w+3.2+.5*(size+1.2)*width))return;
   if(compatibility){
    trees.rod([x,y-3,z],[x,y+size*.88,z],size*.031,'#4a3f32',0,4,size*.014);
    trees.rod([x,y+size*.3,z],[x,y+size,z],size*width*.39,'#35553a',0,5,.26);
   }else vegetation.push([x,y-2.1,z,size+1.2,width,species,.77+r()*.35,r()]);
  }
  function gantry(p,id){
   const q=(x,y,z=0)=>simple(p,x,y,z),W=barrier+.25;
   for(let k of [-1,1]){
    detail.rod(q(k*W,-1),q(k*W,8.55),.34,'#67717a',0,7);
    detail.rod(q(k*W,3),q(k*(W-4),6.37),.167,'#5c6771',0,5);
   }
   detail.quad(q(-W,8.61),q(W,8.61),q(W,6.34),q(-W,6.34),'#242939');
   detail.quad(q(-W,6.32),q(W,6.32),q(W,6.26,1.45),q(-W,6.26,1.45),'#1c2129');
   detail.label(q(-W,8.54,-.18),q(W,8.54,-.18),q(W,6.4,-.18),q(-W,6.4,-.18),id);
   if(quality!==0){
    for(let j=0;j<12;j++){
     let a=-W+j*2*W/12,b=-W+(j+1)*2*W/12;
     detail.rod(q(a,8.62,0),q(b,8.62,0),.063,'#acafb3',15,5);
     detail.rod(q(a,6.29,.09),q(b,6.29,1.483),.061,'#747679',15,4);
     detail.rod(q(a,6.29,1.483),q(b,6.29,.09),.061,'#747679',15,4);
    }
   }
   if(id===0){
    detail.quad(q(-1.85,6.31),q(1.85,6.31),q(1.85,5.15),q(-1.85,5.15),'#16191e');
    for(let j=-2;j<=2;j++)detail.rod(q(.68*j,5.73,-.02),q(.68*j,5.73,-.1),.198,'#c42117',0,8,.001);
   }
  }
  const ranges=[];
  // Avoid placing scenery in a nearby section of track, especially at hairpins.
  const cells=new Map(),cell=(x,z)=>Math.floor(x/38)*1000+Math.floor(z/38);
  for(let j=0;j<path.length;j+=2){
   const p=path[j],key=cell(p.x,p.z);
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(p);
  }
  function free([x,y,z],margin){
   const k=cell(x,z);
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    const group=cells.get(k+u*1000+v);if(!group)continue;
    for(let a of group)if((a.x-x)**2+(a.z-z)**2<margin**2)return false;
   }
   return true;
  }


  const batches=[mesh,detail,trees,line,fence];
  for(const b of batches)b.sections=[];
  const group=28;
  for(let i=0;i<path.length;i++){
   const p=path[i],q=path[(i+1)%path.length],d=i*step,dist=d>L/2?d-L:d;
   if(i%group===0){
    const mid=path[Math.min(path.length-1,i+group/2)];
    for(const b of batches)b.sections.push({x:mid.x,z:mid.z,start:b.data.length/12,pad:b===trees?146:82});
   }
   const adjust=(point,x)=>x+clamp(x/w,-1,1)*(point.half-w);
   const a=(x,y=0)=>simple(p,adjust(p,x),y),b=(x,y=0)=>simple(q,adjust(q,x),y);
   const strip=(x1,x2,col,h=0,h2=h,m=0,obj=mesh)=>obj.quad(a(x1,h),a(x2,h2),b(x2,h2),b(x1,h),col,m);
   const pit=dist>-215&&dist<170;
   const grid=Grid.wrap(t.offset-d+L/2,L)-L/2;
   mesh.quad(a(-w),a(w),b(w),b(-w),'#53555a',1,0,d,1,d+step);
   if(i===0){
    mesh.quad(a(-w,.022),a(w,.022),simple(p,w,.022,.92),simple(p,-w,.022,.92),'#ffffff',11);
   }
   if(t.offset>0&&Math.abs(grid)<step/2)mesh.quad(a(-w,.024),a(w,.024),simple(p,w,.024,.45),simple(p,-w,.024,.45),'#fff');
   if(grid>=0&&grid<160&&grid%8<step){
    let x=Math.floor(grid/8)%2===0?-2.65:2.65;
    mesh.quad(a(x-1.24,.018),a(x+1.24,.018),simple(p,x+1.24,.018,.122),simple(p,x-1.24,.018,.122),'#dbd9d2');
    for(let h of [-1,1])mesh.quad(a(x+1.24*h,.018),a(x+1.13*h,.018),simple(p,x+1.13*h,.018,-1.6),simple(p,x+1.24*h,.018,-1.6),'#dddddc');
   }
   const fast=p.limit>79,braking=p.limit>path[(i+4)%path.length].limit+1;
   if(i%2===0){
    const col=braking&&p.limit<78?'#ff4930':fast?'#4cf5b2':p.cap<52?'#ffd451':'#54e5ac';
    line.quad(a(p.line-.24,.038),a(p.line+.24,.038),b(q.line+.24,.038),b(q.line-.24,.038),col,12);
   }
   for(let k of [-1,1]){
    const curbed=p.kerb,wall=barrier*k;
    const apron=pit&&k===1;
    strip(k*w,k*(w+.208),'#e3e1db',.005,.005,17);
    const paint=curbed?(i%2?'#dddeda':'#c9332c'):apron?'#63666c':trim;
    if(curbed){
     strip(k*(w+.208),k*(w+.439),paint,.005,.056,17);
     strip(k*(w+.439),k*(w+1.18),paint,.056,.064,17);
     strip(k*(w+1.18),k*(w+1.26),'#cccac4',.063,.003,17);
    }else strip(k*(w+.208),k*(w+1.26),paint,.004,.004,17);
    strip(k*(w+1.26),k*(w+1.5),curbed?'#e2e0de':paint,.003,.003,17);
    strip(k*(w+1.5),wall,apron?'#595960':city?'#68686d':curbed?'#626368':grass,.002,0,apron||city||curbed||desert?17:2);
    if(!(t.code==='JPN'&&Math.abs(d-4788)<75))strip(wall,k*(barrier+32),grass,-.13,-2.5,desert||city?17:2);
    if(p.zone>=0&&i%5<3)strip(k*(w+.28),k*(w+.392),'#5cbc9f',.079,.079,17);
    if(apron){
     const road=w+2.65;
     if(!city&&i%5===0&&quality>0){
      // Pit crew stand clear of the lane. Mesh coordinates follow the local grade.
      const kit=['#b62b34','#f1a424','#338679','#243858'][i%4];
      const crew=(x,y,z)=>simple(p,w+x,y,z);
      for(let k of [-1,1]){
       detail.rod(crew(6.23,.102,k*.14),crew(6.27,.84,k*.088),.092,'#292d35',17,6);
       detail.rod(crew(6.28,1.33,k*.172),crew(6.11,1.07,k*.22),.068,kit,17,6);
       detail.rod(crew(6.11,1.07,k*.22),crew(5.92,1.19,k*.13),.064,kit,26,6);
      }
      detail.rod(crew(6.28,.77,0),crew(6.3,1.401,0),.183,kit,17,9,.228);
      detail.rod(crew(6.28,1.402,0),crew(6.28,1.701,0),.145,kit,14,9,.115);
      detail.rod(crew(6.25,1.56,0),crew(6.25,1.63,0),.154,'#192838',16,10);
     }
     strip(road-1.24,road-1.13,'#eeece1',.028,.028,17);
     strip(road+1.13,road+1.24,'#eeece1',.028,.028,17);
     if(Math.abs(dist+33)<3.1){
      strip(road-1.05,road-.92,'#ffcf49',.041,.041,17);
      strip(road+.92,road+1.05,'#ffcf49',.041,.041,17);
     }
     if(!city&&dist>-138&&dist<105&&i%4<3){
      strip(w+4.3,w+6.3,i%8<4?'#595e63':'#6a6e75',.04,.04,17);
      strip(w+4.28,w+4.35,'#d7dbdf',.055,.055,17);
     }
    }
    if(!pit&&!city&&curbed&&i%4<3&&Math.sign(p.bend)!==k){
     const x=wall-k*.13;
     strip(x,x,i%8<4?'#a3282b':'#e8e4dc',.03,.84,17);
     strip(x,wall,'#b3b5b4',.84,.84,17);
    }
    let railHeight=city?1.45:1.08;
    if(park&&!pit&&[8,17,26,35,44].every(h=>free(a(k*(barrier+h)),w+6))){
     const ridges=o=>.8+1.4*Math.sin(o*6*Math.PI/L)+1.9*Math.sin(o*12*Math.PI/L);
     mesh.quad(a(k*(barrier+1),-.03),a(k*(barrier+21),ridges(d)),b(k*(barrier+21),ridges(d+step)),b(k*(barrier+1),-.03),'#404f39',2);
     mesh.quad(a(k*(barrier+21),ridges(d)),a(k*(barrier+51),-3),b(k*(barrier+51),-3),b(k*(barrier+21),ridges(d+step)),'#384d33',2);
    }
    strip(wall,wall,city?'#aaadb3':'#a6aaac',-.11,railHeight,17);
    if(!city&&!pit&&Math.floor(i/9)%3!==1){
     for(let j=0;j<2;j++)strip(wall-k*.084,wall-k*.084,'#9ca0a5',.411+.263*j,.59+.263*j,15);
    }
    strip(wall-k*.035,wall-k*.035,'#424856',.18,.356);strip(wall-k*.04,wall-k*.04,'#e5e6dc',railHeight-.105,railHeight);
    if(Math.floor(i/9)%3===1||pit){
     const id=1+(Math.floor(i/(pit?27:9))+t.i)%4;
     const part=(i%3)/3;
     const uv=id/16;
     mesh.quad(a(wall-k*.09,railHeight),b(wall-k*.09,railHeight),b(wall-k*.09,.041),a(wall-k*.09,.041),'#ffffff',6,k<0?part:1-part,uv+.0002,k<0?part+1/3:1-part-1/3,uv+.0622);
    }
    if(city||pit||i%90<36){
     fence.quad(a(wall,railHeight),b(wall,railHeight),b(wall,3.82),a(wall,3.82),'#626672',13);
     strip(wall,wall,'#555961',3.78,3.839,15);
     strip(wall,wall-k*.64,'#555961',3.81,4.24,13,fence);
     if(i%2===0){
      detail.rod(a(wall,1),a(wall,3.82),.054,'#5d6266',15,4);
      detail.rod(a(wall,3.81),a(wall-k*.64,4.24),.044,'#5d6266',15,4);
     }
    }
    if(i%8===0&&(pit||i%192>=128&&i%192<=156&&k===-1))booth(p,k,pit&&k>0?'garage':'stands');
    else if(!pit&&i%3===0&&park){
     for(let h=0;h<(scene==='forest'?7:4);h++)tree(simple(p,k*(barrier+5+r()*(scene==='forest'?57:32)),-1.7,r()*9),6+r()*(scene==='forest'?19:12));
    }else if(!pit&&desert&&i%8===0)tree(a(k*(barrier+4+r()*6),-1),6+r()*5);
    if(!pit&&park&&i%2===0&&quality>0){
     const h=simple(p,k*(barrier+5+r()*5),-.4,r()*4);
     if(free(h,w+6.3))vegetation.push([h[0],h[1]-1,h[2],2.6+2*r(),1.51,3+Math.floor(r()*3),.661+.24*r(),r()]);
    }
    if(!pit&&city&&i%6===0&&r()>.36)tree(a(k*(barrier+4+r()*7),-1),5+r()*6);
    if(!pit&&city&&i%24===0){
     const [x,y,z]=a(k*(barrier+96+r()*78));if(free([x,y,z],w+27))tower(x,z,y,pick(8,17,r),pick(41,132,r),Math.floor(r()*7));
    }
    if(!pit&&(city||desert)&&i%16===0&&r()<(city?.89:.18)){
     const [x,y,z]=a(k*(barrier+32+r()*43));
     if(free([x,y,z],w+19))tower(x,z,y,pick(4,12,r),pick(10,city?77:41,r),i%7);
    }
    if(i%(night||desert?11:42)===0&&free(a(wall+k*.48),w+2)&&!(t.code==='JPN'&&Math.abs(d-2418)<58)){
     const x=wall+k*.48,y=12+r()*2;
     lux.push(a(x-k*2,y+.3));
     detail.rod(a(x,-.15),a(x,y),.148,'#737980',15,6,.089);
     detail.rod(a(x,y),a(x-k*3,y+.32),.078,'#424957',0,5);
     for(let j=0;j<2;j++){
      const z=y+j*.36;
      detail.quad(a(x-k*.7,z+.37),a(x-k*3.24,z+.37),a(x-k*3.24,z-.04),a(x-k*.7,z-.04),'#555b60',15);
      const l=(dx,h)=>simple(p,x-k*dx,h,-.055);
      detail.quad(l(.78,z+.277),l(3.16,z+.277),l(3.16,z),l(.78,z),'#f9f7ef',3);
     }
    }
   }
  }
  detail.sections.push({start:detail.data.length/12,permanent:true});
  gantry(t.at(t.offset+5),0);
  for(let i=1;i<=4;i++)gantry(t.at(L*i/5),i);
  for(let i=0;i<path.length;i++){
   const p=path[i],prev=path[(i+path.length-1)%path.length];
   if(p.cap<62&&prev.cap>=62&&(!ranges.length||i-ranges.at(-1)>32)){
    ranges.push(i);
    for(let j=0;j<3;j++){
     const q=t.at(i*step-50*(j+1)),k=p.bend>0?-1:1,at=(x,y)=>simple(q,x+k*(barrier-.83),y);
     detail.label(at(-1,2.05),at(1,2.05),at(1,.85),at(-1,.85),5+j);
    }
   }
  }
  for(const [,start] of t.drs){
   const p=t.at(start),q=(x,y)=>simple(p,x+barrier-1.5,y);
   detail.label(q(-1.22,2.4),q(1.22,2.4),q(1.22,1.3),q(-1.22,1.3),9);
  }
  if(t.code==='MON'){
   for(let d=1550;d<2025;d+=step){
    const p=t.at(d),q=t.at(d+step);
    detail.quad(simple(p,-10,5.8),simple(p,10,5.8),simple(q,10,5.8),simple(q,-10,5.8),'#716c67',17);
    for(const k of [-1,1]){
     if(k<0||d%15<step)detail.quad(simple(p,k*9,0),simple(p,k*9,6),simple(q,k*9,6),simple(q,k*9,0),'#9d9487',17);
     detail.rod(simple(p,k*3.8,5.5),simple(q,k*3.8,5.5),.064,'#fff1ca',3,5);
    }
   }
  }
  if(t.code==='JPN'){
   for(let i=-9;i<10;i++){
    const a=t.at(4788+i*step),b=t.at(4788+(i+1)*step);
    detail.quad(simple(a,-barrier,-.45),simple(a,barrier,-.45),simple(b,barrier,-.45),simple(b,-barrier,-.45),'#424853');
   }
  }
  // Local skyline silhouettes and over-track roof sections are decorative.
  if(t.code==='BHR'){
   const site=simple(t.at(29),-71,-2);
   if(free(site,w+22)){
    for(let i=0;i<10;i++){
     let R=9+i*.5,h=4.2*i,A=add(site,[0,h,0]),B=add(site,[0,h+4.2,0]);
     detail.rod(A,B,R,'#6b757e',10,26,R+.51);
     detail.rod(A,add(A,[0,.47,0]),R+2,'#f25d3c',3,26);
    }
    detail.rod(add(site,[0,42,0]),add(site,[0,45,0]),18,'#efded2',17,28,1);
    detail.rod(add(site,[0,41,0]),add(site,[0,58,0]),.31,'#c3c1b8',15);
   }
  }
  if(t.code==='UAE'){
   const p=t.at(L*.799),at=(i,j)=>{
    let a=j/20*Math.PI;
    return simple(p,35*Math.cos(a),10+Math.sin(a)*(13+4*Math.cos(i*.2)),i*3);
   };
   for(let i=-12;i<12;i++)for(let j=0;j<20;j++){
    let a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);
    detail.quad(a,b,c,d,((i+j)&1)?'#7055ab':'#9888c9',16);
    detail.rod(a,c,.108,'#d8c7fa',3,4);detail.rod(b,d,.085,'#816fc5',3,4);
   }
  }
  if(t.code==='MON'||t.code==='UAE'){
   const port=t.code==='MON'?2610:3930;
   for(let i=0;i<15;i++){
    const p=t.at(port+i*13),side=t.code==='MON'?1:-1;
    if(!free(simple(p,side*41),w+14))continue;
    const point=(x,y,z)=>simple(p,(x+41)*side,y,z);
    detail.quad(point(-18,-.33,-9),point(47,-.33,-9),point(47,-.33,12),point(-18,-.33,12),'#13506a',16);
    for(let j=0;j<2;j++){
     const x=j*20+(i%2)*3,deck=(u,h,z)=>point(x+u,h,z);
     for(let k of [-1,1]){
      detail.quad(deck(-8,.15,2.1*k),deck(10,.4,.1*k),deck(8,1.5,1.8*k),deck(-8,1.45,2.4*k),'#e0e3e1',4);
      detail.quad(deck(-5,1.47,1.9*k),deck(6,1.49,1.9*k),deck(3,3.52,1.51*k),deck(-4,3.43,1.51*k),'#243649',16);
     }
     detail.quad(deck(-4,3.55,-1.7),deck(-4,3.55,1.7),deck(3,3.55,1.7),deck(3,3.55,-1.7),'#fdfbf8',4);
     detail.rod(deck(-.5,3,0),deck(-.2,8+(i*3%7),0),.087,'#ecedee',15,6);
    }
   }
  }
  horizon.quad([-3200,-45,-3200],[-3200,-45,3200],[3200,-45,3200],[3200,-45,-3200],grass,2);
  return {mesh,detail,trees,line,horizon,fence};
 }
 function atlas(number=27){
  let canvas=document.createElement('canvas');canvas.width=1024;canvas.height=2048;
  const ctx=canvas.getContext('2d');
  const words=['A P E X    /    S H I F T','///  APEX   SHIFT','VELOCITY','P U L S E    +','VERTEX    MOTORSPORT','50','100','150','A P E X   S H I F T','D R S','APEX   ///   RS 23',String(clamp(Math.floor(+number||27),1,99)),'A P E X','F O R M U L A','88','P I T  L A N E'];
  for(let i=0;i<words.length;i++){
   const col=['#141620','#e5331e','#f5f5f6','#113d39','#242766','#fff','#fff','#fff','#101019'];
   ctx.fillStyle=i>=10?'#14181d':col[i]||'#00785f';ctx.fillRect(0,i*128,1024,128);
   ctx.fillStyle=i===2||(i>=5&&i<=7)?'#12131a':'#fff';
   ctx.font='italic 1000 96px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.save();ctx.translate(512,i*128+68);ctx.scale((i===0?680:i===8?775:i===11?675:820)/ctx.measureText(words[i]).width,1);ctx.fillText(words[i],0,0);ctx.restore();
  }
  ctx.fillStyle='#080d12';ctx.fillRect(0,13*128,1024,256);
  ctx.fillStyle='#e4eef0';ctx.font='bold 88px Arial';
  for(let i=0;i<=9;i++)ctx.fillText(String(i),64*i+32,13*128+66);
  for(let i=0;i<9;i++){
   ctx.fillStyle='#53e4df';ctx.fillRect(64*i+1,14*128+6,62,3);
   ctx.fillStyle='#e5eee9';ctx.font='bold 87px Arial';ctx.fillText(i||'N',64*i+32,14*128+65);
   ctx.fillStyle='#ffc646';ctx.fillRect(64*i+8,14*128+117,48,4);
  }
  return canvas;
 }
 return {makeTrack,atlas};
})();

