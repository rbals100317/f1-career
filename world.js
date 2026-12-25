// APEX SHIFT  •  world.js
"use strict";
globalThis.World=(()=>{
 const {Mesh,add,scale,rgb}=Model,{clamp,seeded}=Grid;
 const pick=(a,b,r)=>a+(b-a)*r();
 function makeTrack(t,quality=2,compatibility=false){
  const {path,step,width:w,scene,length:L}=t,mesh=new Mesh(),detail=new Mesh(),trees=new Mesh(),line=new Mesh(),horizon=new Mesh(),r=seeded(4520+t.i*340);
  const site=CircuitSite.sites[t.code],yas=t.code==='UAE',mon=t.code==='MON';
  const night=scene==='night',desert=site.apron==='sand'||yas,city=scene==='city'||night,park=!desert&&!city;
  const verge=city?4.1:7.6,barrier=w+verge;
  const vegetation=trees.sites=[],lux=detail.lights=[],fence=new Mesh();
  const grass=site.soil,trim=site.trim;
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
   const roll=r(),species=['palm','sparse'].includes(site.flora)||site.flora==='tropical'&&roll<.42?7:
    roll<(site.flora==='fir'?.88:site.flora==='mixed'?.53:site.flora==='gum'?.17:0)?Math.floor(r()*3):3+Math.floor(r()*4);
   if(site.flora==='dune'||site.flora==='hedge')size*=.49;
   if(site.flora==='olive')size*=.71;
   if(site.flora==='palm')size=Math.min(15,size);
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
   mesh.quad(a(-w),a(w),b(w),b(-w),site.road,1,0,d,1,d+step);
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
    const ramp=yas&&(k>0?i>=52&&i<77:i>=118&&i<148);
    const curbed=p.kerb&&!ramp,wall=barrier*k;
    const apron=pit&&k===1;
    strip(k*w,k*(w+.208),'#e3e1db',.005,.005,17);
    const paint=curbed?(i%2?(t.code==='BEL'?'#f0d141':'#dddeda'):site.paint):apron?'#63666c':trim;
    if(curbed){
     const e=CircuitSite.edge,type=CircuitSite.type(t,p,k),h=CircuitSite.heights[type];
     for(let j=0;j<5;j++)strip(k*(w+e[j]),k*(w+e[j+1]),j===4?'#cccac4':j===3&&type===3?'#f0a536':paint,h[j],h[j+1],17);
    }else strip(k*(w+.208),k*(w+(ramp?.65:1.26)),paint,.004,.004,17);
    if(!ramp)strip(k*(w+1.26),k*(w+1.5),curbed?'#e2e0de':paint,.003,.003,17);
    const outer=globalThis.TrackSurface?.runoff(t,p,k);
    const port=(yas&&k===1&&d>3835&&d<4540)||(mon&&k===-1&&d>2030&&d<2920);
    const pier=yas&&d>3890&&d<4870||mon&&d>2050&&d<2890;
    const bypass=yas&&k<0&&i>=148&&d<535;
    const paved=outer===2&&!apron&&!bypass&&(yas||t.code==='QAT'||site.apron==='lagoon'||site.apron==='stars');
    if(ramp){
     // Leave the descending and rising pit ramps open. The road surface below
     // is built by the same surveyed-distance sampler as the vehicles.
     strip(k*(w+4.65),wall,'#53555b',0,0,17);
     strip(k*(w+.59),k*(w+.59),i%6<3?'#cfd8d7':'#127f94',0,.82,17);
     strip(k*(w+.59),k*(w+.65),'#b8bec0',.82,.82,17);
    }else if(paved){
     const width=verge-1.5;
     const field=yas?'#10a4b5':site.apron==='lagoon'?'#26b4be':trim;
     strip(k*(w+1.5),wall,field,.004,.003,17);
     const run=x=>k*(w+1.5+x*width);
     for(const x of [.16,.28,.79])strip(run(x),run(x+.049),x>.7?'#e8e9e5':'#233444',.015,.015,17);
     if(i%5<2)mesh.quad(a(run(.41),.018),a(run(.51),.018),b(run(.69),.018),b(run(.59),.018),'#d3e3e4',17);
    }else strip(k*(w+1.5),wall,outer===7?'#af9e84':outer===4?'#bfab88':apron||bypass?'#595960':city?'#68686d':curbed?'#626368':grass,.002,0,outer===7||outer===4?30:apron||city||curbed||desert||bypass?17:2);
    if(bypass)strip(-w-4.65,-w-4.52,'#e1e3da',.02,.02,17);
    if(port){
     const shelf=(vec)=>[vec[0],yas?-2.3:-6.13,vec[2]];
     strip(wall,wall,'#888580',-.08,-5.5,17);
     mesh.quad(shelf(a(wall)),shelf(b(wall)),shelf(b(wall+k*76)),shelf(a(wall+k*76)),'#124c62',28);
    }
    else if(!(t.code==='JPN'&&Math.abs(d-4788)<75))strip(wall,k*(barrier+32),grass,-.13,-2.5,desert||city?17:2);
    if(p.zone>=0&&i%5<3)strip(k*(w+.28),k*(w+.392),'#5cbc9f',.079,.079,17);
    if(apron&&!ramp){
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
    const terminal=pit||yas&&d<276;
    if(pier)continue;
    if(i%8===0&&(terminal||i%192>=128&&i%192<=156&&k===-1))booth(p,k,terminal&&k>0?'garage':'stands');
    else if(!pit&&i%3===0&&park){
     for(let h=0;h<(scene==='forest'?7:4);h++)tree(simple(p,k*(barrier+5+r()*(scene==='forest'?57:32)),-1.7,r()*9),6+r()*(scene==='forest'?19:12));
    }else if(!terminal&&desert&&i%(site.flora==='sparse'?22:7)===0)tree(a(k*(barrier+4+r()*6),-1),6+r()*5);
    if(!pit&&park&&i%2===0&&quality>0){
     const h=simple(p,k*(barrier+5+r()*5),-.4,r()*4);
     if(free(h,w+6.3))vegetation.push([h[0],h[1]-1,h[2],2.6+2*r(),1.51,3+Math.floor(r()*3),.661+.24*r(),r()]);
    }
    if(!pit&&city&&i%6===0&&r()>.36)tree(a(k*(barrier+4+r()*7),-1),5+r()*6);
    if(!pit&&city&&!desert&&i%24===0){
     const [x,y,z]=a(k*(barrier+96+r()*78));if(free([x,y,z],w+27))tower(x,z,y,pick(8,17,r),pick(41,132,r),Math.floor(r()*7));
    }
    if(!terminal&&(city||desert)&&i%16===0&&r()<(desert?.11:.84)){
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
  // Independent bounding areas keep high-detail structures out of distant
  // shadow, probe and main passes. Pads include overhanging roof geometry.
  function area(name,x,z,pad){
   detail.sections.push({name,x,z,pad,start:detail.data.length/12});
  }
  if(yas){
   area('yas-underpass',200,37,142);
   for(let i=52;i<148;i++){
    const tunnel=i>=77&&i<118;
    const at=(j,x,h=0)=>{
     const p=YasExit.point(t,j*step,x);
     return [p.x,p.y+h,p.z];
    };
    const A=(x,h)=>at(i,x,h),B=(x,h)=>at(i+1,x,h);
    const road=(x,u,h,k,col,mat=17)=>detail.quad(A(x,h),A(u,k),B(u,k),B(x,h),col,mat);
    road(-2,2,.007,.007,tunnel?'#515861':'#56595d');
    if(tunnel){
     road(-2,2,3.94,3.94,'#828994');
     if(i%3===1){
      detail.rod(A(-2,3.83),A(2,3.83),.066,'#404752',15,5);
      for(const k of [-1,1])detail.rod(A(k*1.65,3.73),A(k*.46,3.73),.059,'#fff1d9',3,6);
     }
    }
    for(const k of [-1,1]){
     const high=j=>{
      const top=t.sample(j*step,YasExit.point(t,j*step).xPit+k*2);
      return [top.x,top.y+.82,top.z];
     };
     const x=k*2;
     detail.quad(A(x),B(x),tunnel?B(x,3.96):high(i+1),tunnel?A(x,3.96):high(i),i%2?'#a7adaf':'#b4b9ba',17);
     road(1.6*k,1.74*k,.025,.025,'#fbf5e3');
     road(x*.995,x*.995,.28,.54,i%5===0?'#f3e8d7':'#167f94');
     if(tunnel){
      road(x*.992,x*.992,1.01,1.08,'#52c2c8',3);
      road(1.97*k,1.97*k,2.78,2.97,'#434c51',15);
      if(i%6===0)lux.push(A(k*.94,3.69));
     }
    }
   }
   for(const j of [77,118]){
    const q=(x,h)=>{const a=YasExit.point(t,step*j,x);return [a.x,a.y+h,a.z]};
    detail.quad(q(-2.05,3.9),q(2.05,3.9),q(2.05,6.37),q(-2.05,6.37),'#9ba7ad',17);
    detail.rod(q(-2,3.89),q(2,3.89),.068,'#ffcd74',3,5);
   }
  }
  detail.sections.push({start:detail.data.length/12,permanent:true});
  gantry(t.at(t.offset+5),0);
  for(let i=1;i<=4;i++)gantry(t.at(yas&&i===4?3765:L*i/5),i);
  for(let i=0;i<path.length;i++){
   const p=path[i],prev=path[(i+path.length-1)%path.length];
   if(p.cap<62&&prev.cap>=62&&(!ranges.length||i-ranges.at(-1)>32)){
    // A linked corner may have fewer than 150 m after the previous apex.
    // Leave that braking zone clear of out-of-sequence boards.
    const room=ranges.length?(i-ranges.at(-1))*step:Infinity;
    ranges.push(i);
    for(let j=0;j<3&&(j+1)*50<room-45;j++){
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
  if(yas){
   // Two independent curving hotel wings. The skin is a triangulated doubly
   // curved grid with open diamond joints and a separate inhabited core.
   area('yas-hotel',5,475,168);
   const centre=t.sample(4356);
   const H=(u,h,v)=>[centre.x-centre.dz*u+centre.dx*v,centre.y+h,centre.z+centre.dx*u+centre.dz*v];
   const shell=(point,M,N,closed)=>{
    for(let j=0;j<N;j++)for(let i=0;i<M;i++){
     const a=point(i/M,j/N),b=point((i+1)/M,j/N),c=point((i+1)/M,(j+1)/N),e=point(i/M,(j+1)/N);
     const col=closed?'#9fbbcc':'#a5bfd1';
     detail.quad(a,b,c,e,col,27,i,j,i+1,j+1);
     if(quality>0&&(!closed||j%3===0)){
      // Diamond ribs raised off the skin for highlights in grazing views.
      const rib=(a,b)=>{
       const A=add(a,[0,.12,0]),B=add(b,[0,.12,0]);
       detail.quad(a,b,B,A,'#bdc4c9',15);
      };
      rib(a,c);rib(b,e);
     }
    }
   };
   for(const north of [true,false]){
    // A curved elliptical plan. The north wing runs alongside the exit from
    // T14, the narrower marina wing extends out over its own island.
    const ox=north?-58:72,oz=north?-39:13,L=north?87:49,W=north?21:14;
    const plan=(u,y,v)=>north?H(ox+v+7*u*u,y,oz+L*u):H(ox+L*u,y,oz+v+5*u*u);
    function oval(t,h,f=1){
     const a=t*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
     return plan(f*c,h,W*f*s*(1-.15*c));
    }
    const n=quality>1?60:36;
    for(let i=0;i<n;i++){
     const A=(h,f)=>oval(i/n,h,f),B=(h,f)=>oval((i+1)/n,h,f);
     detail.quad(A(-4,1.025),B(-4,1.025),B(4,1.025),A(4,1.025),'#d8d8ce',17);
     detail.quad(A(4),B(4),B(29),A(29),'#87a6b6',10,i*2,0,i*2+2,7);
     detail.tri(A(29),B(29),plan(0,29,0),'#738391',17);
     for(let j=0;j<=7;j++){
      const h=4+j*3.58;
      detail.quad(A(h,1.016),B(h,1.016),B(h+.32,1.016),A(h+.32,1.016),'#dadde0',15);
      if(quality>0)detail.quad(A(h),B(h),B(h,1.016),A(h,1.016),'#434854',15);
     }
    }
    shell((a,b)=>{
     const h=5+31*b+3*Math.sin(a*6.283+1.1)*b+2.2*Math.cos(a*12.566)*b*b;
     const f=1.04+.137*Math.sin(b*3.1)-.27*Math.pow(b,6);
     return oval(a,h,f);
    },quality<1?40:n*2,quality>1?12:8,true);
   }
   const bridge=(u,v,h)=>H(u,h+u*u*.0018,v+u*.13);
   const fixed=(u,v,h)=>bridge(u,v,h);
   for(const k of [-1,1]){
    const A=(v,h)=>fixed(-42,v,h),B=(v,h)=>fixed(42,v,h);
    detail.quad(A(k*6,7.6),B(k*6,7.6),B(k*6,12.25),A(k*6,12.25),'#557786',10,0,0,31,1);
    detail.rod(A(k*6,7.5),B(k*6,7.5),.34,'#d6dade',15,8);
    for(let j=0;j<16;j++){
     const at=(i,h)=>fixed(-42+i*5.25,k*6.18,h+3.2-(-42+i*5.25)**2*.0018);
     detail.rod(at(j,j%2?12.16:7.51),at(j+1,j%2?7.51:12.16),.17,'#dce3df',15,5);
    }
   }
   for(let h of [7.55,12.22])detail.quad(fixed(-42,-6,h),fixed(42,-6,h),fixed(42,6,h),fixed(-42,6,h),'#e3e2db',15);
   shell((a,b)=>{
    const x=a*2-1,z=(b*2-1)*(11.4+17*x*x);
    return bridge(x*46,z,15+17*x*x+6.5*Math.sin(b*Math.PI));
   },quality<1?28:42,quality<1?9:14,false);
   for(let u=-16;u<=16;u+=8)for(let v of [-5,5]){
    const p=H(u,10.46,v);lux.push(p);detail.rod(H(u-2,10.48,v),H(u+2,10.48,v),.104,'#fff1d5',3,5);
   }
  }
  if(mon||yas){
   // One level water body per venue, with vertical quay faces. Geometry stays
   // behind the wall and all boat anchors use this same plane.
   const sea=yas?-2.3:-6.13;
   const docks=yas?[[3926,17,47,1],[4108,7,46,1],[4482,7,48,1]]:[[2300,18,51,-1],[2683,8,44,-1]];
   const wet=yas?[[[110,356],[340,356],[340,675],[155,675],[59,610],[17,565],[17,500],[110,489]]]:
    [[[-264,32],[112,4],[143,284],[-223,384],[-257,226]]];
   for(const poly of wet){
    const center=poly.reduce(([x,z],[u,v])=>[x+u/poly.length,z+v/poly.length],[0,0]);
    area('harbour',center[0],center[1],295);
    const P=([x,z])=>[x,sea,z];
    for(let j=0;j<poly.length;j++)detail.tri(P(center),P(poly[j]),P(poly[(j+1)%poly.length]),'#124c62',28);
   }
   for(const [start,n,distance,sign] of docks){
    const o=t.sample(start);
    area('pontoons',o.x,o.z,n*5+90);
    for(let i=0;i<n;i++){
     const p=t.sample(start+(i-(n-1)*.5)*8.9);
     const boat=(x,y,z)=>[p.x-p.dz*x*sign+p.dx*z,sea+y,p.z+p.dx*x*sign+p.dz*z];
     const length=20+((i+start)%4)*3;
     if([18,26,distance].some(x=>!free(boat(x,0,0),w+4)))continue;
     const height=[1.25,.99,1.1,1.14,.91,.96][i%6];
     const q=(x,y,z)=>boat(21+x*length,height*y,z);
     const tone=i%5===1?'#314b5a':'#e2e7e7';
     const levels=i%4===2?1:2;
     for(const k of [-1,1]){
      let prior;
      for(const [x,w,h]of [[0,2.8,1.85],[.57,3.1,2.12],[.82,2.71,2.19],[1,.04,2.92]]){
       const pt=[q(x,-.15,w*k*.74),q(x,h,w*k),q(x,h+.53,w*k)];
       if(prior){
        detail.quad(prior[0],pt[0],pt[1],prior[1],tone,17);
        detail.quad(prior[1],pt[1],q(x,h,0),prior[3],'#b6956a',17);
        if(quality>0)detail.rod(prior[2],pt[2],.029,'#b6bdc2',15,4);
       }
       prior=[...pt,q(x,h,0)];
      }
      detail.quad(q(.14,1.77,2.68*k),q(.74,2.09,2.68*k),q(.57,4.22,2.1*k),q(.23,4.21,2.1*k),'#244152',16);
      if(levels===2)detail.quad(q(.25,4.22,2*k),q(.58,4.22,2*k),q(.47,5.75,1.61*k),q(.3,5.75,1.61*k),'#476475',16);
      detail.rod(q(.13,4.22,2.35*k),q(.61,4.22,2.35*k),.093,'#fff3de',3,5);
      if(quality>0){
       detail.rod(boat(15,1.5,k*3.45),q(.01,1.76,k*2.5),.045,'#9a967f',0,4);
       if(levels===2)detail.rod(q(.22,4.27,k*2.21),q(.32,5.76,k*1.82),.129,'#ecefe9',17,5);
       detail.rod(q(.015,1.88,k*2.63),q(.12,4.23,k*2.52),.13,'#eeeee8',17,5);
       detail.rod(q(.11,4.22,k*2.4),q(.11,4.78,k*2.4),.04,'#d9dbe1',15,4);
       detail.rod(q(.1,4.78,k*2.4),q(.34,4.78,k*2.22),.043,'#d9dbe1',15,4);
      }
     }
     for(const [x,to,w,h] of [[.11,.64,2.5,4.2],[.21,.52,2.05,5.74]].slice(0,levels)){
      detail.quad(q(x,h,-w),q(to,h,-w),q(to,h,w),q(x,h,w),'#eeefe6',15);
      const floor=h>5?4.21:1.87;
      detail.quad(q(x+.09,h-.22,-w),q(x+.09,h-.22,w),q(x+.08,floor,w),q(x+.08,floor,-w),'#22475d',16);
      detail.quad(q(x,h,-w),q(x,h,w),q(x,h-.32,w),q(x,h-.32,-w),'#f5f3ef',17);
      detail.quad(q(x+.07,floor,-w),q(x+.07,floor,w),q(x+.07,floor+.46,w),q(x+.07,floor+.46,-w),'#e3e3d6',17);
      for(let j=-2;j<=2;j++)detail.rod(q(x+.075,floor,j*w*.5),q(x+.085,h,j*w*.5),.062,'#e2e4e7',17,5);
      detail.rod(q(x,h-.3,-w),q(x,h-.3,w),.042,'#fff6d7',3,5);
     }
     detail.quad(q(0,-.22,-2.75),q(0,-.22,2.75),q(0,1.9,2.81),q(0,1.9,-2.81),tone,17);
     detail.rod(q(.36,levels===1?4.18:5.73,0),q(.31,9+i%4,0),.145,'#bdbab5',15,6,.057);
     detail.rod(q(.11,4.78,-2.4),q(.11,4.78,2.4),.045,'#f3e6d3',15,5);
     detail.rod(q(.34,7.21,-1.45),q(.34,7.21,1.45),.067,'#fbf9f3',15,5);
     detail.rod(q(.31,9+i%4,0),q(.31,9.3+i%4,0),.13,'#ff5939',3,6);
     detail.quad(boat(15,1.01,-4.5),boat(19,1.01,-4.5),boat(19,1.01,4.5),boat(15,1.01,4.5),'#b5a38e',17);
    }
   }
  }
  // Local frames use right, up and forward, with a horizontal building datum.
  // Large assets have their own draw ranges, never the permanent billboard batch.
  function zone(name,d,offset,pad){
   const p=t.sample(d,offset);
   area(name,p.x,p.z,pad);
   return (x,h,z=0)=>[p.x-p.dz*x+p.dx*z,p.y+h,p.z+p.dx*x+p.dz*z];
  }
  if(t.code==='JPN'){
   const at=zone('suzuka-wheel',5382,-90,51);
   const ring=(i,r,o=0)=>at(Math.sin(i*Math.PI/16)*r,37+Math.cos(i*Math.PI/16)*r,o);
   for(const k of [-1,1]){
    for(const j of [-1,1])detail.rod(at(k*17,-13,j*12),at(0,37,j*1.88),1.07,'#e9e6df',15,8,.67);
    for(let i=0;i<32;i++){
     for(let r of [27,30])detail.rod(ring(i,r,k),ring(i+1,r,k),.21,'#f3ede1',15,5);
     detail.rod(ring(i,30,k),ring(i+1,27,-k),.124,'#b9bebd',15,5);
     if(i%2===0)detail.rod(ring(0,2,k),ring(i,27,-k),.114,'#c83c2c',15,5);
    }
   }
   detail.rod(at(0,37,-3),at(0,37,3),3.5,'#b22f29',17,18);
   for(let i=0;i<32;i++){
    const p=ring(i,30),col=['#f4bc36','#c23825','#3b6bc1','#3c9160'][i%4];
    detail.box(p[0],p[1]-1.4,p[2],2.6,1.85,2.4,'#435967',16);
    for(const h of [-.41,-2.42])detail.box(p[0],p[1]+h,p[2],2.68,.58,2.55,col,15);
   }
  }
  if(t.code==='USA'){
   const at=zone('austin-observation-tower',4580,-91,44);
   for(let k of [-1,1])for(let z of [-1,1]){
    detail.rod(at(k*5,-13,z*5),at(k*3.6,70,z*3.6),.48,'#ecebe7',15,8,.34);
    for(let j=0;j<13;j++){
     const x=j%2?1:-1;
     detail.rod(at(k*4,j*5.3,x*z*4),at(k*4,j*5.3+5.3,-x*z*4),.123,'#d1d3d3',15,4);
    }
   }
   for(let i=-6;i<=6;i++){
    const ribbon=h=>at(h<0?-8-h*h*.069:h>20?-8+17*Math.sin((h-20)*.121):-8,h>20?71+5*Math.cos((33-h)*.121):h+51,i*.77);
    for(let h=-12;h<33;h+=1.5)detail.rod(ribbon(h),ribbon(h+1.5),.27,'#cf2923',15,5);
    detail.rod(at(-18,-19,i*.77),ribbon(-12),.27,'#cf2923',15,5);
   }
   detail.rod(at(0,65),at(0,66),9.6,'#ebe8e6',17,16);
   detail.rod(at(0,66),at(0,69),8.1,'#506176',16,16);
   detail.rod(at(0,69),at(0,69.6),9.6,'#e5e6df',17,16);
  }
  if(t.code==='LVG'){
   const at=zone('strip-sphere',1660,-176,91);
   const s=(i,j)=>at(Math.cos(i)*70*Math.cos(j),39+73*Math.sin(j),Math.sin(i)*70*Math.cos(j));
   const N=quality===0?28:56;
   for(let i=0;i<N;i++)for(let j=0;j<18;j++){
    const a=i*2*Math.PI/N,b=(i+1)*2*Math.PI/N,u=-.75+j*2.32/18,v=u+2.32/18;
    detail.quad(s(a,u),s(b,u),s(b,v),s(a,v),'#445072',29);
   }
  }
  if(t.code==='AZE'){
   const at=zone('old-town',2490,-25,154);
   for(let d=2398;d<2605;d+=4){
    const p=t.sample(d,-13.8),q=t.sample(d+4,-13.8);
    if(!free([p.x,p.y,p.z],w+3))continue;
    const A=h=>[p.x,p.y+h,p.z],B=h=>[q.x,q.y+h,q.z];
    detail.quad(A(-3),B(-3),B(11),A(11),'#b7a181',17);
    detail.box(p.x,p.y+11.4,p.z,1.37,1.74,2.26,'#baa685',17,Math.atan2(p.dx,p.dz));
    if(d%52===2){
     const a=t.sample(d,-18),u=h=>[a.x,a.y+h,a.z];
     if(!free(u(0),w+6))continue;
     detail.rod(u(-6),u(15),5.76,'#bfa986',17,14,5.18);
     detail.rod(u(12.8),u(13.4),5.65,'#998660',17,14);
     for(let i=0;i<10;i++)detail.box(a.x+5*Math.sin(i*.628),a.y+15,a.z+5*Math.cos(i*.628),1.54,2.08,1.54,'#ac936c',17);
    }
   }
  }
  if(t.code==='SGP'){
   const at=zone('bay-skyline',4080,218,194);
   for(let j of [-64,0,64]){
    const x=at(0,-15,j),y=at(0,164,j),z=at(-24,-6,j);
    detail.rod(x,y,22,'#647281',10,8,15);
    for(const side of [-1,1]){
     detail.rod(add(z,[0,0,side*14]),add(y,[0,0,side*14]),1.5,'#cec5b8',15,6);
     detail.rod(at(-20,-5,j+side*11),at(-15,166,j+side*11),.6,'#f2c578',3,6);
    }
   }
   for(let j=-100;j<100;j+=5){
    const h=162+6*(Math.abs(j)/100)**4;
    detail.rod(at(0,h,j),at(0,h,5+j),11.6,'#b6b9b7',15,10);
    detail.rod(at(-11,h+3,j),at(-11,h+3,5+j),.63,'#e7cca0',3,6);
   }
  }
  if(t.code==='MIA'||t.code==='MEX'){
   const stadium=t.code==='MIA',at=stadium?zone('miami-stadium',1190,142,128):zone('stadium-bowl',3810,-142,149);
   const color=stadium?'#5b8d9a':'#b9514a';
   const p=(f,r,h)=>at(Math.sin(f)*r,h,Math.cos(f)*r);
   for(let i=0;i<40;i++){
    const a=i*Math.PI/20,b=a+Math.PI/20;
    detail.quad(p(a,108,-16),p(b,108,-16),p(b,108,27),p(a,108,27),color,10,0,0,5,6);
    detail.quad(p(a,108,27),p(b,108,27),p(b,78,33),p(a,78,33),'#dfdfdb',17);
    detail.rod(p(a,108,-10),p(a,108,31),.8,'#b6babc',15,6);
    if(stadium&&i%10===0){
     detail.rod(p(a,110,-12),p(a,110,64),1.85,'#eff0e9',15,8,1.21);
     for(const k of [-1,1])for(let v=1;v<5;v++)detail.rod(p(a,110,61),p(a+k*v*.127,102,29),.26,'#c8c8c5',15,4);
    }
   }
   if(!stadium){
    zone('stadium-grandstands',3795,0,242);
    for(let d=3600;d<3990;d+=24)for(let k of [-1,1])booth(t.at(d),k,'stands');
   }
  }
  if(t.code==='AUT'){
   const at=zone('mountain-arch',2145,72,31);
   const arch=i=>at(20*Math.cos(i*.15),2+22*Math.sin(i*.15));
   for(let i=0;i<21;i++)detail.rod(arch(i),arch(i+1),.51,'#b13529',15,8);
   detail.rod(at(0,-8),at(0,7),1.8,'#434445',15,7);
   detail.rod(at(-8,9),at(7,12),4.1,'#5c534d',15,11,5.17);
   detail.rod(at(5,12),at(12,10),3.55,'#504b47',15,9,2.15);
   for(let k of [-1,1]){
    detail.rod(at(-6,9,k*2),at(-11,2,k*3),1,'#625753',15,6,.56);
    detail.rod(at(4,10,k*2),at(12,6,k*3),1,'#615755',15,6,.54);
    detail.rod(at(9,12,k*2),at(13,16,k*7),.71,'#c3b5a2',15,7,.08);
   }
  }
  if(t.code==='ITA'){
   const at=zone('historic-banking',3690,0,127);
   for(let i=-18;i<18;i++){
    const road=(j,v)=>at(j*6,6.2+v*.27,v-.004*j*j*36);
    detail.quad(road(i,0),road(i+1,0),road(i+1,18),road(i,18),'#959388',17);
    for(const k of [0,18]){
     detail.rod(road(i,k),road(i+1,k),.56,'#737670',17,6);
     detail.rod(add(road(i,k),[0,1,0]),add(road(i+1,k),[0,1,0]),.088,'#8e8981',15,5);
     if(i%3===0&&free(road(i,k),w+8))detail.rod(road(i,k),add(road(i,k),[0,-19,0]),1.2,'#999888',17,6);
    }
   }
  }
  if(t.code==='GBR'){
   const at=zone('wing-roof',42,0,184);
   for(let i=0;i<8;i++){
    const z=-150+i*37;
    const P=(u,v)=>at(16+22*v,11.52+(i%3===2?9:5)*u*(1-.72*v),z+u*37);
    detail.quad(P(0,0),P(1,0),P(1,1),P(0,1),'#b8c0c5',15);
    detail.rod(P(0,0),P(1,0),.37,'#c7362f',15,5);
    detail.tri(P(0,0),P(1,0),at(16,11.55,z+37),'#405765',16);
   }
  }
  if(['AUS','KSA','CAN'].includes(t.code)){
   const site=t.code==='AUS'?[2230,-132]:t.code==='KSA'?[3960,154]:[1920,132];
   const at=zone('shore',...site,165);
   const shore=(j,r)=>at(Math.cos(j)*r,-2.5,Math.sin(j)*r);
   for(let j=0;j<48;j++){
    const a=j*Math.PI/24,b=(j+1)*Math.PI/24;
    detail.tri(at(0,-2.5),shore(a,110),shore(b,110),'#26576c',28);
    detail.quad(shore(a,110),shore(b,110),add(shore(b,110),[0,2.3,0]),add(shore(a,110),[0,2.3,0]),'#8c8672',17);
   }
   if(t.code==='CAN')for(let j=-11;j<=11;j++){
    const A=(h,z)=>at(j*10,h,z),B=(h,z)=>at((j+1)*10,h,z);
    detail.quad(A(8,-8),B(8,-8),B(8,8),A(8,8),'#818683',15);
    for(let k of [-8,8]){
     detail.rod(A(8,k),B(16,k),.36,'#40837c',15,5);
     detail.rod(A(16,k),B(8,k),.36,'#40837c',15,5);
     detail.rod(A(16,k),B(16,k),.46,'#4c8e78',15,5);
     if(j%6===0)detail.rod(A(-8,k),A(8,k),1.4,'#8f9691',17,7);
    }
   }
  }
  if(['BEL','NED','HUN','ESP','BRA','QAT'].includes(t.code)){
   const [d,x]=({BEL:[1310,-62],NED:[2290,-67],HUN:[2230,-63],ESP:[2940,-93],BRA:[590,120],QAT:[370,-44]})[t.code];
   const at=zone(site.flora+'-rise',d,x,220);
   if(t.code==='BRA'){
    for(let j=-5;j<6;j++)for(let h=0;h<2;h++){
     const p=at(h*31,0,j*26+h*7);
     if(!free(p,w+16))continue;
     const [u,y,v]=p;
     for(const side of [-1,1])detail.quad([u+side*10,y-14,v-10],[u+side*10,y-14,v+10],[u+side*10,y+29+h*13,v+10],[u+side*10,y+29+h*13,v-10],h?'#e6cbba':'#cecbc2',10,0,0,6,15);
     detail.box(u,y+7,v,19.9,44+h*12,19.9,'#a8a099',10);
    }
   }else if(t.code==='QAT'){
    for(let j=-3;j<=4;j++){
     const p=at(0,0,j*30);if(!free(p,w+3))continue;
     detail.rod(add(p,[0,-4,0]),add(p,[0,27,0]),.44,'#989c9b',15,7,.23);
     for(let h=0;h<3;h++)detail.rod(at(0,h+25,j*30-3.5),at(0,h+25,j*30+3.5),.39,'#f8f9ff',3,6);
    }
   }else{
    const dune=t.code==='NED',steep=t.code==='BEL';
    for(let j=-16;j<16;j++){
     const node=(n,k)=>at(-k*20,k===0||k===4?-13:(steep?28:dune?10:14)*(1+.25*Math.sin(.54*n)+.17*Math.cos(.61*n+k)),n*10);
     for(let k=0;k<4;k++){
      const quad=[node(j,k),node(j,k+1),node(j+1,k+1),node(j+1,k)];
      if(quad.every(p=>free(p,w+18)))detail.quad(...quad,grass,dune?30:2);
     }
     if(steep&&j%4===0){
      const p=node(j,2);
      if(!free(p,w+17))continue;
      const [u,y,v]=p;
      detail.box(u,y-3,v,11,15,14,'#bb9f7d',10);
      for(let k of [-1,1])detail.quad([u,y+8,v-8],[u,y+8,v+8],[u+k*7,y+4,v+8],[u+k*7,y+4,v-8],'#764135',17);
     }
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

