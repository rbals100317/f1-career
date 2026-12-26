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

  // Positive bank is +X in the road frame. Scatter against the two actual
  // triangles, including the seam where the verge meets the drainage strip.
  const biome=trees.biome11={clumps:[],shale:[],stands:[],cast:0,banks:0,spires:0,blades:0,stones:0};
  const Q=clamp(quality,0,5),meadowRate=[0,4,12,23,37,48][Q];
  const spa=t.code==='BEL',monza=t.code==='ITA',sgp=t.code==='SGP';
  const dry=site.flora==='olive'||site.flora==='dune'||['USA','MEX'].includes(t.code);
  function scatter11(i,side,a,b,outer,wall){
   if(!meadowRate||compatibility||!(outer===3||outer===4||outer===7))return;
   const stone=outer!==3,chunk=stone?biome.shale:biome.clumps;
   const phase=seeded((i+1)*17011+side*7411+t.i*73321);
   const count=stone?Math.ceil(meadowRate*.36):meadowRate;
   const A=a(side*(w+1.5),.002),B=a(wall),C=b(wall),D=b(side*(w+1.5),.002);
   const n0=Model.cross(Model.sub(B,A),Model.sub(C,A)),n1=Model.cross(Model.sub(C,A),Model.sub(D,A));
   const id=i>>3;
   let cell=chunk[chunk.length-1];
   if(!cell||cell.id!==id){
    const p=path[Math.min(path.length-1,id*8+4)];
    chunk.push(cell={id,x:p.x,z:p.z,raw:[]});
   }
   const rasp=.5+.5*Math.sin(i*.115+side*2.36+Math.sin(i*.14)*.8);
   for(let j=0;j<count;j++){
    const s=.06+.85*phase()**1.31,u=.017+.968*phase();
    const n=s>u?n0:n1;
    if(Math.abs(n[1])<.33)continue;
    const P=s>u?B:D,f=Math.abs(s-u),g=Math.min(s,u);
    const x=A[0]*(1-f-g)+P[0]*f+C[0]*g,y=A[1]*(1-f-g)+P[1]*f+C[1]*g,z=A[2]*(1-f-g)+P[2]*f+C[2]*g;
    const scale=stone?.6+.64*phase():(.61+.56*phase())*(.77+.31*rasp+.21*s);
    const drought=stone?outer===4?.88:.16:clamp((dry?.47:.07)+.25*phase()+.18*rasp-.12*Math.cos(x*.37+z*.211),0,1);
    cell.raw.push(x,y,z,scale,-n[0]/n[1],drought,-n[2]/n[1],phase());
    if(stone)biome.stones++;else biome.blades++;
   }
  }
  // Prevent long ribbons behind the barriers from folding over adjacent
  // roads at the inside of a switchback. Test the full span, not just its tip.
  function landWidth11(p,side){
   let reach=32;
   const curve=side*p.bend;
   if(curve>0)reach=clamp(.87/curve-p.wall,0,reach);
   for(let h=4;h<reach+3;h+=6){
    if(!free(simple(p,side*(p.wall+Math.min(h,reach))),w+5.1))return Math.max(0,h-6);
   }
   return reach;
  }
  // The five ridge scales have different wavelengths, including a winding
  // river-valley depression. Normals are shared across cells. Neighbouring
  // road samples bound every grid vertex so that no hill can overtop a bend.
  function ardennes11(){
   const spacing=[52,41,32,26,22,20][Q],nx=Math.ceil(1400/spacing),nz=Math.ceil(1760/spacing);
   const rolling=(x,z)=>{
    const valley=z+156*Math.cos(x*.005)+111*Math.sin(x*.009+1.22);
    const y=.084*(x+310)+.063*z+88*Math.sin(x*.0034+Math.sin(z*.0031))*Math.cos(z*.0035)
      +32*Math.sin(x*.0087+.67)*Math.cos(z*.0103+1)+13*Math.cos(x*.023-z*.016)
      +6*Math.sin(x*.038+z*.029)+3.7*Math.sin(x*.07-z*.061);
    return 103+y*.58-57*Math.exp(-valley*valley/76000);
   };
   const points=[],control=path.filter((p,i)=>i%6===0);
   for(let i=-nx;i<=nx;i++){
    const row=[];points.push(row);
    for(let j=-nz;j<=nz;j++){
     const x=i*spacing,z=j*spacing;
     let limit=Infinity,near=Infinity,base=0,weight=0;
     for(let k=0;k<control.length;k++){
      const p=control[k],d=(p.x-x)**2+(p.z-z)**2;
      if(d<near)near=d;
      if(d<160000){
       const f=1/(d+1900)**2;base+=p.y*f;weight+=f;
       if(d<(1.45*spacing+27)**2)limit=Math.min(limit,p.y-6);
      }
     }
     const dist=Math.sqrt(near),fall=clamp((dist-spacing-4)/342,0,1);
     const h=rolling(x,z);
     const y=Math.min(limit,(weight?base/weight-7:h)*(1-fall)+fall*h+Math.min(33,dist*.17)*Math.sin(dist*.009));
     row.push({p:[x,y,z],dist});
    }
   }
   const field=(x,z)=>points[clamp(x,0,nx*2)][clamp(z,0,nz*2)].p;
   for(let i=0;i<=nx*2;i++)for(let j=0;j<=nz*2;j++){
    const o=points[i][j],p=o.p;
    const u=Model.sub(field(i+1,j),field(i-1,j)),v=Model.sub(field(i,j+1),field(i,j-1));
    o.n=Model.unit(Model.cross(v,u));
    const slope=1-o.n[1],teal=clamp(.35+p[1]*.0019+slope*1.5+.17*Math.sin(.021*p[0]-.014*p[2]),0,1);
    o.c=[.24-.066*teal,.335-.046*teal,.172+.076*teal];
   }
   const vertex=o=>mesh.vert(o.p,o.n,o.c,2,0,0);
   const forestRand=seeded(114117),cover=[0,.21,.54,.75,.85,.95][Q];
   for(let i=0;i<2*nx;i++)for(let j=0;j<2*nz;j++){
    const A=points[i][j],B=points[i][j+1],C=points[i+1][j+1],D=points[i+1][j];
    vertex(A);vertex(B);vertex(C);vertex(A);vertex(C);vertex(D);
    biome.banks+=2;
    if(!cover||A.dist<spacing+55||A.dist>690||A.n[1]<.68||forestRand()>cover)continue;
    const count=2+Math.floor(forestRand()*6);
    for(let h=0;h<count;h++){
     const u=forestRand(),v=forestRand(),a=Math.min(u,v),b=Math.abs(u-v),P=u>v?B:D;
     const y=A.p[1]*(1-a-b)+C.p[1]*a+P.p[1]*b;
     const x=A.p[0]+v*spacing,z=A.p[2]+u*spacing;
     vegetation.push([x,y-3.7,z,14+forestRand()*13,.62+forestRand()*.24,Math.floor(forestRand()*3),.58+.22*forestRand(),forestRand()]);
     biome.spires++;
    }
   }
  }
  function pack11(){
   for(const group of [biome.clumps,biome.shale])for(const block of group)block.raw=new Float32Array(block.raw);
   // Group tree sites in contiguous, fixed world cells. retain index to
   // preserve the original tree-density preference across quality tiers.
   const groups=new Map();
   for(let i=0;i<vegetation.length;i++){
    const ref=vegetation[i],x=Math.floor(ref[0]/54),z=Math.floor(ref[2]/54),k=x*100000+z;
    let block=groups.get(k);
    if(!block){block={x:x*54+27,z:z*54+27,ids:[]};groups.set(k,block);biome.stands.push(block)}
    block.ids.push(i);
   }
  }
  const serviceWidth=p=>{
   const d=p.d>L*.5?p.d-L:p.d;
   return verge+(10.2-verge)*clamp(Math.min((d+214)/34,(70-d)/40),0,1);
  };
  // Simulation times drive the rigs in Lighting for all passes, with the
  // same vertex buffers as the surrounding static world.
  const mark=(batch,from,part,offset)=>{
   const data=batch.data;
   for(let j=from;j<data.length;j+=12){
    data[j+9]+=part;
    if(offset)offset(data,j);
   }
  };
  const flag=(A,B,span,color)=>{
   const point=(p,u)=>[p[0]+u*span[0],p[1]-.19*u*u,p[2]+u*span[2]];
   for(let i=0;i<6;i++){
    const a=i/6,b=(i+1)/6;
    detail.quad(point(A,a),point(A,b),point(B,b),point(B,a),color,32,a,0,b,1);
   }
  };
  const simple=(p,x=0,y=0,z=0)=>[p.x-p.dz*x+p.dx*z,p.y+y+p.slope*z+(p.bank||0)*clamp(x,-w-9,w+9),p.z+p.dx*x+p.dz*z];
  // The pit building includes a recessed glazed gallery and an exposed
  // roof structure. The opposite stand has a separate raked lower bowl.
  function booth(p,side,type){
   const u=type==='garage'?Math.max(w,p.half)+10.65:barrier+(city?1.25:3.8),v=u+(city?10.5:15);
   if(Math.abs(p.bend)>.009)return;
   for(const z of [-12,0,12])for(const offset of [u,(u+v)/2,v])if(!free(simple(p,side*offset,0,z),w+4))return;
   const loc=(x,y,z)=>simple(p,x*side,y,z);
   function plane(x1,y1,x2,y2,color,m=0,l=12.02,repeat=1,rows=1){
    detail.quad(loc(x1,y1,-l),loc(x1,y1,l),loc(x2,y2,l),loc(x2,y2,-l),color,m,0,0,repeat,rows);
   }
   const beam=(a,b,c,d,e,f,r=.071,col='#687079')=>detail.rod(loc(a,b,c),loc(d,e,f),r,col,15,quality>1?6:4);
   if(type==='garage'){
    // Give each opening an actual floor, jambs and depth. The rear and
    // return elevations are also visible from the replay and high cameras.
    plane(u,3.31,u,11.16,'#9d9c99',17);
    plane(v,-2,v,3.81,'#76787c',17);
    plane(v,3.81,v,10.25,'#6c848f',10,12,8,2);
    plane(u,3.3,v,3.3,'#4c535b',15);
    plane(u,.022,v,.022,'#585e61',17);
    for(const z of [-11.98,11.98]){
     detail.quad(loc(u,-2,z),loc(v,-2,z),loc(v,10.25,z),loc(u,11.16,z),'#7c878d',17);
     detail.quad(loc(u+1,4.38,z*1.001),loc(v-1,4.38,z*1.001),loc(v-1,9.8,z*1.001),loc(u+1,9.8,z*1.001),'#526875',10,0,0,5,2);
    }
    plane(u-.1,4,u-.1,7.89,'#354b60',10,12,10,1);
    plane(u-.1,8.1,u-.1,10.02,'#637a89',10,12,10,1);
    plane(u-.22,3.45,u-.22,3.76,trim);
    plane(u-1.12,3.91,u,3.91,'#282f38',15);
    plane(u-1.1,3.91,u-1.1,4.23,'#dde1de',15);
    plane(u-1.11,4.24,u-1.11,4.29,'#fff1db',3);
    plane(u-2.35,11.31,v,10.25,'#a2a9b0',15);plane(u-2.35,10.99,u-2.35,11.31,'#dbdfe3',15);
    plane(u-2.4,10.94,u-2.4,11,'#ffeace',3);
    plane(u-.55,7.75,u-.55,8.1,'#dcdddb',15);
    if(Q>0&&!compatibility){
     // Follow the pitch and camber of each pit roof (front overhang to
     // rear eave). Mount air handlers, extraction fans and PV frames.
     const len=v-u+2.35,at=(x,y,z)=>loc(u-2.35+x,11.31-1.06*x/len+y,z);
     const section=(a,b,c,d,h,H,color,m=15)=>
      detail.quad(at(a,h,c),at(a,h,d),at(b,H,d),at(b,H,c),color,m);
     const frame=(x,h,z,x1,h1,z1,r=.04,c='#b4b4b0')=>detail.rod(at(x,h,z),at(x1,h1,z1),r,c,15,4);
     const cabinet=(x,z,dx,dz,h)=>{
      const a=x-dx,b=x+dx,c=z-dz,d=z+dz;
      section(a,b,c,d,h,h,'#b7bdbb');
      for(const X of [a,b])section(X,X,c,d,.006,h,'#828785',17);
      for(const Z of [c,d])detail.quad(at(a,.006,Z),at(b,.006,Z),at(b,h,Z),at(a,h,Z),'#939b9a',17);
     };
     const mark=Math.round(p.d/24);
     for(let z of [-8,1.3,8.7]){
      const x=len-2.25;
      cabinet(x,z,1.02,2.16,1.04);
      for(let k of [-1,1]){
       detail.rod(at(x,1.035,z+k),at(x,1.19,z+k),.73,'#4c555a',15,10);
       if(Q>1){
        detail.rod(at(x,1.18,z+k),at(x,1.28,z+k),.16,'#a6abaa',15,6);
        for(let j=0;j<6;j++){
         const a=j*1.0472;
         detail.tri(at(x,1.21,z+k),at(x+.69*Math.cos(a),1.21,z+k+.69*Math.sin(a)),at(x+.66*Math.cos(a+.59),1.23,z+k+.66*Math.sin(a+.59)),'#767e80',15);
        }
       }
      }
      if(Q>1)for(let i=0;i<4;i++)section(x-1.022,x-1.022,z-1.91,z+1.91,.17+i*.19,.23+i*.19,'#50585a');
     }
     if(yas||desert){
      for(let j=0;j<4;j++)for(let k=0;k<11;k++){
       const x=2.61+j*2.27,z=-11.4+k*2.08;
       section(x,x+1.94,z,z+1.99,.12,.57,'#838e98');
       section(x+.05,x+1.89,z+.05,z+1.94,.15,.58,'#273844',16);
      }
      for(let x of [2.61,4.88,7.15,9.42])section(x+1.94,x+1.94,-11.42,11.4,.02,.56,'#727c7e',15);
     }else{
      for(let z of [-8,-4,0,4,8]){
       section(3,7,z-1.34,z+1.34,.1,.51,'#819da5',16);
       section(7,7,z-1.34,z+1.34,.02,.51,'#adb6b7',15);
      }
     }
     for(let k=0;k<3;k++)frame(len-4.14-.21*k,.14,-11.97,len-4.14-.21*k,.14,11.97,.085,'#8b8f8c');
     for(let x of [.61,len-.29]){
      for(let h of [.58,1.07])frame(x,h,-12,x,h,12);
      for(let m=-12;m<12;m+=3)frame(x,.0,m,x,1.07,m);
     }
     if(Q>1&&mark%3===0){
      const x=len-2;
      frame(x,.04,-3,x,4.2,-3,.073);
      for(let n=0;n<4;n++)frame(x-.48,1.92+n*.53,-3,x+.48,1.92+n*.53,-3,.053);
      detail.rod(at(x,4.12,-3),at(x,4.31,-3),.121,'#fb4839',3,6);
     }
    }

    for(let i=-10;i<12;i+=4){
     const wall=(depth,l,r,base,top,col,m=17)=>detail.quad(loc(u+depth,base,i+l),loc(u+depth,base,i+r),loc(u+depth,top,i+r),loc(u+depth,top,i+l),col,m);
     for(const k of [-1,1]){
      const z=i+k*1.75;
      wall(0,1.75*k,2*k,-1,3.31,'#cbc9c3');
      detail.quad(loc(u,0,z),loc(u+5,0,z),loc(u+5,3.31,z),loc(u,3.31,z),'#656972',17);
      if(quality>0)detail.quad(loc(u+.2,3.25,i+1.2*k),loc(u+4.8,3.25,i+1.2*k),loc(u+4.8,3.25,i+1.36*k),loc(u+.2,3.25,i+1.36*k),'#fff9ef',3);
     }
     wall(5,-1.75,1.75,0,3.31,'#212a34');
     wall(.05,-1.75,1.75,-1,.08,'#8a8f91');
     if(quality>0){
      wall(4.95,-1.66,1.66,1.23,1.99,'#396576',16);
      wall(4.92,-1.66,1.66,2.09,2.18,trim);
      wall(2.83,.5,1.68,.04,1.09,'#282f36',15);
      for(const h of [.27,.52,.77])wall(2.81,.58,1.6,h,h+.04,'#a8adb3',15);
     }
     detail.quad(loc(u-.14,3.07,i-1.64),loc(u-.14,3.07,i+1.64),loc(u-.14,3.18,i+1.64),loc(u-.14,3.18,i-1.64),'#feede0',3);
     beam(u-.28,.15,i-1.94,u-.28,10.99,i-1.94,.096,'#c9cbc7');
     if(quality>0)beam(u,9.24,i,u-2.38,11.01,i,.066);
    }
    if(quality>0)for(let j=0;j<3;j++)beam(u-.67,4.63+.21*j,-12,u-.67,4.63+.21*j,12,.023,'#c3c9cc');
   }else{
    const h=city?9.9:12;
    plane(u,-1,u,2.62,'#a09f9e',17);
    const rows=city?11:14,rowDepth=(v-u)/rows,riser=(h-2.62)/rows;
    const crowd=seeded(Math.round(p.d*99)+101*t.i);
    if(quality===0)plane(u,2.62,v,h,'#373c4a',9,12,1,1);
    else{
     // Continuous treads and risers, interrupted by a central staircase.
     // Two spectator strips per row stay upright on the terraced seating.
     for(let j=0;j<rows;j++){
      const x=u+j*rowDepth,y=2.62+j*riser;
      plane(x,y,x+rowDepth,y,'#8d8d8d',17);
      plane(x+rowDepth,y,x+rowDepth,y+riser,'#696b6d',17);
      for(const k of [-1,1]){
       const A=(o,z)=>loc(x+o,y+z,k*.81),B=(o,z)=>loc(x+o,y+z,k*11.76);
       const seat=rowDepth*.75;
       detail.quad(A(seat,.25),B(seat,.25),B(seat,.86),A(seat,.86),j%6?trim:'#b1afa8',41,0,0,20,1);
       const x0=Math.floor(crowd()*43)/64,row=Math.floor(crowd()*16);
       const front=seat*.69,stand=crowd()>.77?1.52:1.29;
       detail.quad(A(front,.21),B(front,.21),B(front,stand),A(front,stand),'#ececec',38,x0,(row+.012)/16,x0+20/64,(row+.988)/16);
       if(quality>1&&j===0)for(let m=0;m<20;m++){
        const z=k*(.84+m*.548);
        detail.quad(loc(x+.17,y+.37,z),loc(x+.17,y+.37,z+.49*k),loc(x+seat,y+.37,z+.49*k),loc(x+seat,y+.37,z),trim,17);
       }
      }
      for(let m=1;m<3;m++){
       const l=x+m*rowDepth/3,top=y+m*riser/3;
       plane(l,top-riser/3,l,top,'#959592',17,.76);
       plane(l,top,l+rowDepth/3,top,'#b4b4ae',17,.76);
      }
      if(j%3===0)beam(x,y,0,x,y+1.21,0,.044,'#d8dcda');
     }
     beam(u,3.83,0,v,h+1.21,0,.051,'#e2e3dd');
     for(const sign of [-1,1]){
      const z=sign*10.8;
      beam(u,2.65,z,u,5.41,z,.033,'#bcc5c8');
      flag(loc(u,5.45,z),loc(u,4.59,z),scale([p.dx,0,p.dz],-1.44*sign),sign>0?trim:site.paint);
      if(quality>1){
       const box=loc(u-.82,h+2.9,z);
       detail.box(...box,.49,1.09,.46,'#34373c',14,Math.atan2(p.dx,p.dz));
       beam(u-.82,h+2.9,z,u-.82,h+4.99,z,.054);
      }
     }
    }
    plane(v,h,v,h+2.42,'#888f94',15);plane(v,-1,v,h,'#5a626b',17);
    if(yas){
     // Stretch a concave membrane from a scalloped perimeter up to an
     // octagonal compression ring. The steel legs carry the corner loads.
     const sections=quality>0?16:8,rings=quality>0?4:2;
     const mid=(u+v-2)/2,span=(v-u+4)/2;
     function sail(i,f){
      const az=(i%sections)*2*Math.PI/sections;
      const x=Math.cos(az),z=Math.sin(az),edge=Math.max(Math.abs(x),Math.abs(z));
      const X=x/edge,Z=z/edge;
      const camber=X*X*Z*Z;
      const rim=h+4.81-.72*X+1.51*camber;
      return loc(mid+(1-f)*X*(span+.64*camber)+.58*f*x,rim+(h+11.42-rim)*f**2.4,(1-f)*Z*(11+.98*camber)+.58*f*z);
     }
     const mast=loc(mid,h+11.47,0);
     for(let i=0;i<sections;i++){
      for(let j=0;j<rings;j++){
       const a=j/rings,b=(j+1)/rings;
       detail.quad(sail(i,a),sail(i+1,a),sail(i+1,b),sail(i,b),i%2?'#e8e4db':'#f2eee4',17);
      }
      detail.tri(sail(i,1),sail(i+1,1),mast,'#757e83',15);
      if(quality>0)detail.rod(sail(i,0),sail(i+1,0),.086,'#f1f1eb',15,4);
      if(quality>1&&i>=6&&i<10){
       const a=add(sail(i,0),[.15*side*p.dz,-.14,-.15*side*p.dx]),b=add(sail(i+1,0),[.15*side*p.dz,-.14,-.15*side*p.dx]);
       detail.rod(a,b,.057,'#ffe6bd',3,4);
      }
     }
     detail.rod(mast,loc(mid,h+12.3,0),.28,'#8d9ba5',15,6,.09);
     for(const k of [-1,1]){
      const root=loc(v-.26,h+2.73,k*7.6),front=sail(k>0?3*sections/8:5*sections/8,0),back=sail(k>0?sections/8:7*sections/8,0);
      detail.rod(loc(v-.26,h-1,k*7.6),root,.31,'#cecfc9',17,6,.24);
      for(const pivot of [front,back])detail.rod(root,pivot,.193,'#dde3e6',15,5,.125);
      const joint=loc(mid,h+3.55,k*6);
      detail.rod(joint,front,.14,'#c8cdd3',15,5,.092);
      detail.rod(joint,back,.14,'#c8cdd3',15,5,.092);
      detail.rod(joint,mast,.104,'#e0e1da',15,5,.066);
      // Behind the last row, the glazed stair landing faces the marina.
      const z=11.94*k;
      detail.quad(loc(u,-1,z),loc(v,-1,z),loc(v,2.54,z),loc(u,2.54,z),'#939ca0',17);
     }
     plane(v+.09,2.19,v+.09,h-.3,'#658697',10,11.91,8,3);
     for(const y of [2.1,5.34,8.43,h-.32])plane(v+.21,y,v+.21,y+.19,'#dddcd5',15);
     plane(u-.06,.32,u-.06,2.32,'#4a7181',10,11.9,7,1);
     plane(u-.27,2.36,u-.27,2.59,'#d7d7d3',15);
     plane(u-.28,2.32,u-.28,2.38,'#9feae6',3);
    }else{
    const roof=(s,z)=>loc(u-3+(v-u+4)*s,h+4.91-s*2.55,z);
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
    }
    if(quality===0)for(let i=0;i<4;i++){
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
   if(reserved(x,z,size*1.45))return;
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
   if(!free(pos,w+3.2+.5*(size+1.2)*width)||reserved(x,z,size*.45))return;
   const vary=seeded(Math.floor(939*x)+Math.floor(z*412));
   if(!compatibility&&quality>0&&species===7&&vary()<(yas?.62:park?.029:.29)*(quality>1?1:.38)){
    palm(pos,size,vary);
    return;
   }
   if(compatibility){
    trees.rod([x,y-3,z],[x,y+size*.88,z],size*.031,'#4a3f32',0,4,size*.014);
    trees.rod([x,y+size*.3,z],[x,y+size,z],size*width*.39,'#35553a',0,5,.26);
   }else {
    vegetation.push([x,y-2.1,z,size+1.2,width,species,.77+r()*.35,r()]);
    if(quality>1&&species!==7&&size>7&&vary()<.033){
     const fork=[x-.24,y+.29*size,z+.08],heel=[x,y-2.2,z];
     trees.rod(heel,fork,.038*size,'#6b533b',40,6,.017*size);
     for(let j=0;j<4;j++){
      const az=j*1.571+vary()*.49,c=Math.cos(az),s=Math.sin(az);
      trees.rod([x,y+.22,z],[x+c*1.58,y-.62,z+s*1.58],.22,'#60523f',40,4,.046);
      trees.rod(fork,[x+.144*size*c,y+size*(.44+.14*vary()),z+.144*size*s],.133,'#5c4937',40,4,.048);
     }
    }
   }
  }
  function palm([x,y,z],size,vary){
   const az=vary()*6.283,lean=.04+vary()*.054;
   const spine=f=>[x+lean*size*f*f*Math.cos(az),y+f*size,z+lean*size*f*f*Math.sin(az)];
   const tip=spine(.85),radius=.16+.065*vary();
   for(let j=-1;j<4;j++){
    const a=spine(j*.2125),b=spine((j+1)*.2125);
    trees.rod(a,b,radius*(1.22-.115*j),j%2?'#947252':'#927858',40,6,radius*(1.11-.115*j));
   }
   const blades=quality>1?15:10;
   trees.rod(spine(.767),tip,1.06*radius,'#6a5533',40,7,1.66*radius);
   for(let j=0;j<blades;j++){
    const age=j/(blades-1),a=az+2.4*j+vary()*.32,dx=Math.cos(a),dz=Math.sin(a);
    const reach=Math.min(3.8,size*(.27+.12*vary()))*(.66+.34*Math.sin(age*Math.PI));
    const drop=-.36+1.31*age+.08*vary(),arch=.24+vary()*.15;
    const twist=.36*(vary()-.5),curl=.11+vary()*.13;
    function leaflet(f,k){
     const span=(.012+.325*Math.sin(f*Math.PI))*k;
     const off=span+reach*f*f*twist;
     return add(tip,[reach*f*dx-dz*off,reach*(Math.sin(f*Math.PI)*arch-drop*f*f)+span*(curl+twist*f*4),reach*f*dz+dx*off]);
    }
    const col=j===blades-1?'#8a723f':['#57733f','#79854c','#526a3b','#81844d','#43623a'][j%5];
    const segments=quality>1&&age<.7?5:4;
    for(let n=0;n<segments;n++){
     const a=n/segments,b=(n+1)/segments;
     trees.quad(leaflet(a,-1),leaflet(b,-1),leaflet(b,1),leaflet(a,1),col,37,a,0,b,1);
    }
   }
  }
  function gantry(p,id){
   const q=(x,y,z=0)=>simple(p,x,y,z),W=barrier+.25;
   for(let k of [-1,1]){
    const base=k>0?serviceWidth(p)+w+.28:k*W;
    detail.rod(q(base,-1),q(base,8.55),.34,'#67717a',0,7);
    detail.rod(q(base,3),q(k*(W-4),6.37),.167,'#5c6771',0,5);
    if(base>W+.1)detail.rod(q(base,8.4),q(W,8.4),.27,'#757877',15,6);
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
  // Reserve a setback before placing trees and apartment blocks. These are
  // authored estimates, not surveyed building footprints. No supporting
  // equipment can straddle a neighbouring portion of a compact circuit.
  const yards=[];
  const reserved=(x,z,r)=>yards.some(p=>(p.x-x)**2+(p.z-z)**2<(27+r)**2);
  for(let k=0;k<(quality===0?3:7);k++){
   for(let j=0;j<42;j++){
    const d=Grid.wrap(391+L*k/7+j*39+t.i*17,L);
    if(d<290||d>L-290||yas&&d>3690||mon&&d>1390&&d<2930)continue;
    const side=(k+j)%2?1:-1,p=t.sample(d,side*(barrier+38));
    if(Math.abs(p.bend)>.005||Math.abs(p.slope)>.047||reserved(p.x,p.z,44)||!free([p.x,0,p.z],w+30))continue;
    yards.push({...p,d,k});
    break;
   }
  }



  const shelves11=park?[-1,1].map(side=>path.map(p=>landWidth11(p,side))):null;
  const batches=[mesh,detail,trees,line,fence];
  for(const b of batches)b.sections=[];
  const group=28;
  for(let i=0;i<path.length;i++){
   const p=path[i],q=path[(i+1)%path.length],d=i*step,dist=d>L/2?d-L:d;
   if(i%group===0){
    const mid=path[Math.min(path.length-1,i+group/2)];
    for(const b of batches)b.sections.push({x:mid.x,z:mid.z,start:b.data.length/12,pad:b===trees?146:82});
   }
   const adjust=(point,x)=>x+clamp(x/w,-1,1)*(point.half-w)+(x>barrier-.8?serviceWidth(point)-verge:0);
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
     const A=CircuitSite.profile(t,p,k),B=CircuitSite.profile(t,q,k);
     const node=(f,profile,j)=>f(k*(w+profile.edge[j]),profile.heights[j]);
     for(let j=0;j<5;j++)mesh.quad(node(a,A,j),node(a,A,j+1),node(b,B,j+1),node(b,B,j),
      j===4?'#cccac4':(j===2||j===3)&&A.type===5?'#e9a426':paint,36,j/5,0,(j+1)/5,1);
     mesh.quad(node(a,A,5),a(k*(w+1.5),.003),b(k*(w+1.5),.003),node(b,B,5),city?'#c7c3bc':trim,17);
    }else strip(k*(w+.208),k*(w+(ramp?.65:1.26)),paint,.004,.004,17);
    if(!ramp&&!curbed)strip(k*(w+1.26),k*(w+1.5),paint,.003,.003,17);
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
    }else if(apron){
     mesh.quad(a(w+1.5,.002),a(wall,.002),b(wall,.002),b(w+1.5,.002),'#818388',34,0,d,1,d+step);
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

    else if(!(t.code==='JPN'&&Math.abs(d-4788)<75)){
     const shelves=shelves11?.[k<0?0:1];
     const start=shelves?.[i]??32,end=shelves?.[(i+1)%path.length]??32;
     if(start+end>.2)mesh.quad(a(wall,-.13),a(wall+k*start,-.13-.074*start),b(wall+k*end,-.13-.074*end),b(wall,-.13),grass,desert||city?17:2);
    }
    if(!pit&&!ramp&&!port&&!bypass&&!paved)scatter11(i,k,a,b,outer,wall);
    
    if(p.zone>=0&&i%5<3)strip(k*(w+.28),k*(w+.392),'#5cbc9f',.079,.079,17);
    if(apron&&!ramp){

     const road=w+2.30+(yas?.35*clamp((dist-85)/68,0,1):0);
     const lane=(x,h)=>simple(p,p.half+x,h),end=(x,h)=>simple(q,q.half+x,h);
     for(const dir of [-1,1]){
      const delta=road-w;
      mesh.quad(lane(delta+dir*1.21,.012),lane(delta+dir*1.12,.012),end(delta+dir*1.12,.012),end(delta+dir*1.21,.012),'#e8e7e2',17);
     }
     if(dist>=-180&&dist<30){
      const start=mesh.data.length;
      strip(w+.59,w+.59,trim,0,.79,17);
      strip(w+.59,w+.82,'#d2d3d1',.79,.79,17);
      strip(w+.82,w+.82,'#9c9e9e',0,.79,17);
      strip(w+.58,w+.58,'#eeeae2',.61,.72,17);
      mark(mesh,start,300+Math.atan2(p.dx,-p.dz)/7);
     }
     for(let slot=0;slot<10;slot++){
      const station=globalThis.PitLane?.stall(t,slot)??(-143+14*slot+(t.code==='GBR'?9:0));
      if(dist>station||dist+step<=station)continue;
      function H(x,z){
       const along=station+z,n=t.sample(along),v=t.sample(along,n.half+6.65+x);
       return [v.x,v.y+.034,v.z];
      }
      const band=(x,z,u,v,col)=>mesh.quad(H(x,z),H(x,v),H(u,v),H(u,z),col,17);
      for(const k of [-1,1]){
       band(k*1.4,-3.05,k*1.28,3.05,'#ebe8e2');
       band(k*1.4,1.70,k*.58,1.88,'#f4bb3b');
       band(k*1.4,-1.82,k*.58,-1.69,'#f4bb3b');
      }
      band(-1.38,3,1.38,3.12,'#e5e4dd');
      band(1.49,-3.05,3.45,-2.8,globalThis.PitLane?Grid.teams[slot].color:trim);
     }
    }
    if(!pit&&!ramp&&(i%17===4||curbed&&i%8===1)&&quality>0){
     const x=k*(w+1.29),u=k*(w+1.49);
     mesh.quad(a(x,.036),a(u,.036),b(u,.036),b(x,.036),'#858481',33);
    }

   // Street furniture sits immediately behind the catch fencing. Keep the
   // pit apron, crossing roads and the concave side of tight turns clear.
   if(Q>0&&!compatibility&&!pit&&!ramp&&!port&&Math.abs(p.bend)<.0135){
    if(sgp&&i%11===0&&free(a(wall+k*2.25),w+3.4)){
     const P=(du,h,dz=0)=>simple(p,k*(p.wall+du),h,dz);
     const bay=(a,b,h,col)=>detail.quad(P(.69,a,-h),P(.69,a,h),P(.69,b,h),P(.69,b,-h),col,15);
     bay(.04,2.13,.56,'#5b6364');bay(1.88,2.04,.34,'#d7d4c7');
     if(Q>=2)for(const dz of [-.56,.56])detail.quad(P(.69,.04,dz),P(1.38,.04,dz),P(1.38,2.13,dz),P(.69,2.13,dz),'#42464b',15);
     for(const side of [-1,1]){
      const tip=P(.2,12.51);
      detail.rod(P(.44,10.41),P(-2.34,12.29,side*.59),.051,'#62666e',15,4);
      detail.rod(tip,P(.4,11.91,side*1.13),.064,'#9da8ac',15,4);
      if(Q>1)for(let m=0;m<4;m++)detail.quad(P(-1.86,11.72+m*.22,side*.96),P(-1.86,11.72+m*.22,side*1.43),P(-2.08,11.82+m*.22,side*1.43),P(-2.08,11.82+m*.22,side*.96),'#e4ecff',3);
     }
     if(i%33===0){
      detail.rod(P(1.6,-1),P(1.6,8.72),.092,'#92979a',15,6,.063);
      detail.rod(P(1.6,8.66),P(1.6,8.66,1.41),.06,'#a1a9a9',15,5);
      for(let j=0;j<4;j++){
       const A=(dz,h)=>P(1.62+.12*Math.sin(dz*4.39),h,dz),z=.1+.31*j;
       detail.quad(A(z,8.6),A(z+.31,8.6),A(z+.31,5.33),A(z,5.33),j===1?'#e3deda':i%2?'#99233c':'#3a6278',32,z/1.44,0,(z+.31)/1.44,1);
      }
     }
    }
    if((sgp||yas)&&i%36===8&&!(yas&&(d<580||d>3890&&d<4790))&&free(a(wall+k*4.34),w+8)){
     const X=(s,y,u)=>simple(p,k*(p.wall+s),y,u);
     for(const sign of [-1,1]){
      const A=(x,y)=>X(x,y,sign*5.1);
      detail.quad(A(1.7,-.6),A(3.6,-.6),A(3.6,.69),A(1.7,.69),'#9b9286',17);
     }
     for(const u of [1.7,3.6])detail.quad(X(u,-.6,5.1),X(u,-.6,-5.1),X(u,.69,-5.1),X(u,.69,5.1),'#c1bcb0',17);
     detail.quad(X(1.7,.69,5.1),X(1.7,.69,-5.1),X(3.6,.69,-5.1),X(3.6,.69,5.1),'#484131',17);
     if(Q>1)for(let j=0;j<7;j++){
      const pos=X(2.6,.18,j*1.39-4.17);
      if(free(pos,w+2.23))vegetation.push([pos[0],pos[1],pos[2],1.73+.46*Math.sin(i+j)**2,1.17,3+j%4,.72+.22*Math.sin(j*.88),j*.141]);
     }
    }
    if(monza&&i%7===4&&!(k<0&&i%192>=118&&i%192<168)){
     const rand=seeded(13399*i+k*553),size=15+rand()*9,z=rand()*4;
     const root=simple(p,k*(p.wall+3.32+rand()*4),-1.28,z);
     if(free(root,w+3.6+.41*size)&&!reserved(root[0],root[2],9)){
      vegetation.push([root[0],root[1],root[2],size,.82,3+Math.floor(rand()*4),.82+.23*rand(),rand()]);
      biome.cast++;
     }
    }
   }
    let railHeight=city?1.45:1.08;
    if(park&&!pit&&Math.max(p.bend*k,q.bend*k)<.012&&[8,17,26,35,44,51].every(h=>free(a(k*(barrier+h)),w+6))){
     const ridges=o=>.8+1.4*Math.sin(o*6*Math.PI/L)+1.9*Math.sin(o*12*Math.PI/L);
     mesh.quad(a(k*(barrier+1),-.03),a(k*(barrier+21),ridges(d)),b(k*(barrier+21),ridges(d+step)),b(k*(barrier+1),-.03),'#404f39',2);
     mesh.quad(a(k*(barrier+21),ridges(d)),a(k*(barrier+51),-3),b(k*(barrier+51),-3),b(k*(barrier+21),ridges(d+step)),'#384d33',2);
    }
    const openGarage=apron&&dist>=-180&&dist<30;
    if(openGarage){
     mesh.quad(a(wall,.002),simple(p,p.half+10.86,.002),simple(q,q.half+10.86,.002),b(wall,.002),'#87888d',17);
    }else{
    const wallStart=mesh.data.length,posts=detail.data.length,net=fence.data.length;
    const pad=!pit&&!city&&curbed&&Math.sign(p.bend)!==k;
    if(pad){
     const x=wall-k*.18;
     strip(x,x,i%8<4?'#a3282b':'#e8e4dc',.03,.94,39);
     strip(x,wall,'#b3b5b4',.94,.94,17);
     if(quality>0)mesh.quad(a(x,.03),a(wall,.03),a(wall,.94),a(x,.94),'#626664',17);
    }
    strip(wall,wall,city?'#aaadb3':'#a6aaac',-.11,railHeight,17);
    if(!pad&&!city&&!pit&&Math.floor(i/9)%3!==1){
     for(let j=0;j<2;j++)strip(wall-k*.084,wall-k*.084,'#9ca0a5',.411+.263*j,.59+.263*j,15);
     if(quality>0&&i%3===2)for(const y of [.498,.756]){
      const x=wall-k*.09;
      const edge=(z,h)=>simple(p,k*(p.wall-.092),h,z);
      mesh.quad(edge(-.056,y-.045),edge(.056,y-.045),edge(.056,y+.045),edge(-.056,y+.045),'#4a535d',15);
      if(quality>1)mesh.quad(a(x,y-.089),b(x,y-.089),b(x+k*.058,y-.13),a(x+k*.058,y-.13),'#747c85',15);
     }
    }
    strip(wall-k*.035,wall-k*.035,'#424856',.18,.356);strip(wall-k*.04,wall-k*.04,'#e5e6dc',railHeight-.105,railHeight);
    if((Math.floor(i/9)%3===1||pit)&&!pad){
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
      if(quality>0&&i%6===0){
       detail.rod(a(wall,.08),a(wall,1.23),.18,'#95928a',17,4,.14);
       for(const h of [1.54,3.12])detail.rod(a(wall,h),a(wall,h+.093),.078,'#b4b6ba',15,4);
      }
     }
     if(quality>0)strip(wall,wall,'#686e73',3.08,3.11,15);
    }
    // Keep each segment's outward vector in the fractional part of the world
    // material code. This preserves the atlas UVs of the painted panels.
    const rig=300+Math.atan2(p.dx*k,-p.dz*k)/7;
    mark(mesh,wallStart,rig);mark(fence,net,rig);mark(detail,posts,rig);
    }
    const terminal=pit||yas&&d<276;
    if(pier){
     if(yas&&quality>0&&!compatibility&&i%5===1&&((k<0&&d<4175)||(k>0&&d>4565))){
      const vary=seeded(i*1731+117),height=8.8+vary()*4.4;
      const at=a(k*(barrier+4.4+vary()*2.1),-.21);
      if(free(at,w+7.4))palm(at,height,vary);
     }
     continue;
    }
    const marinaStand=yas&&k===-1&&d>=3350&&d<3450;
    if(i%8===0&&(terminal||marinaStand||i%192>=128&&i%192<=156&&k===-1))booth(p,k,terminal&&k>0?'garage':'stands');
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
    if(!openGarage&&i%(night||desert?11:42)===0&&free(a(wall+k*.48),w+2)&&!(t.code==='JPN'&&Math.abs(d-2418)<58)){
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
     // Split conduits, suspended cable tray and strip-light brackets.
     for(const k of [-1,1]){
      const rail=k*1.7;
      road(rail,k*1.97,3.53,3.53,'#767c82',15);
      if(quality>0){
       for(const x of [1.76,1.9])detail.rod(A(k*x,3.62),B(k*x,3.62),.048,x>1.8?'#32373c':'#79523c',15,5);
       detail.rod(A(k*1.74,3.52),A(k*1.74,3.94),.025,'#a9a8a7',15,4);
      }
     }
     if(i%3===1){
      detail.rod(A(-2,3.83),A(2,3.83),.066,'#404752',15,5);
      for(const k of [-1,1]){
       detail.rod(A(k*1.65,3.73),A(k*.46,3.73),.059,'#fff1d9',3,6);
       for(const x of [1.58,.53])detail.rod(A(k*x,3.72),A(k*x,3.94),.044,'#626b73',15,4);
      }
     }
    }
    for(const k of [-1,1]){
     const high=j=>{
      const top=t.sample(j*step,YasExit.point(t,j*step).xPit+k*2);
      return [top.x,top.y+.82,top.z];
     };
     const x=k*2;
     const end=tunnel?B(x,3.96):high(i+1),begin=tunnel?A(x,3.96):high(i);
     detail.quad(A(x),B(x),end,begin,i%2?'#aaaeb0':'#aeb3b4',35,i*step,0,(i+1)*step,Math.max(.2,begin[1]-A(x)[1]));
     road(1.6*k,1.74*k,.025,.025,'#fbf5e3');
     road(x*.995,x*.995,.19,.32,i%5===0?'#f3e8d7':'#167f94');
     road(1.77*k,1.966*k,.016,.016,'#77797b',33);
     if(tunnel){
      road(x*.992,x*.992,1.01,1.08,'#52c2c8',3);
      road(1.97*k,1.97*k,2.78,2.97,'#434c51',15);
      if(i%6===0)lux.push(A(k*.94,3.69));
      if(i%8===3){
       // Directional evacuation arrow. The sign points to the shorter route.
       const route=i<97?-1:1;
       const at=(u,y)=>add(scale(A(k*1.943,y),.5-u*route),scale(B(k*1.943,y),.5+u*route));
       detail.quad(at(-.26,1.85),at(.26,1.85),at(.26,2.31),at(-.26,2.31),'#087453',3);
       const P=(u,y)=>add(scale(A(k*1.93,y),.5-u*route),scale(B(k*1.93,y),.5+u*route));
       detail.quad(P(-.18,2.03),P(.09,2.03),P(.09,2.12),P(-.18,2.12),'#f4fbef',3);
       detail.tri(P(.08,1.9),P(.22,2.08),P(.08,2.26),'#f4fbef',3);
      }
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
   const M=quality>1?120:quality>0?72:40,N=quality>1?12:8;
   const bridgeWidth=quality>1?14:quality>0?8:6,rails=[];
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
    const curtain=(a,b)=>{
     const h=5+31*b+3*Math.sin(a*2*Math.PI+1.1)*b+2.2*Math.cos(a*4*Math.PI)*b*b;
     const f=1.04+.137*Math.sin(b*3.1)-.27*Math.pow(b,6);
     return oval(a,h,f);
    };
    // The overhead veil lands on real vertices of each tower's third
    // quarter course. The long and short buildings have different radii.
    const start=north?Math.round(.235*M):M/2+bridgeWidth;
    rails.push(j=>curtain((start-j*(north?1:2))/M,.75));
    const supports=north?[.048,.173,.333,.558,.713,.87]:[.166,.356,.637,.852];
    for(const az of supports){
     const snap=Math.round(az*M);
     const shoe=oval(snap/M,.19,1.044);
     detail.rod(oval(snap/M,-3.57,1.044),shoe,.51,'#b1b4b3',17,6,.36);
     const spread=Math.max(1,Math.round(M*(north?.015:.027)));
     for(const sign of [-1,1]){
      const joint=curtain((snap+spread*sign)/M,0);
      detail.rod(shoe,joint,.195,'#e4e6e1',15,6,.122);
      if(quality>0)detail.rod(joint,add(joint,[0,.31,0]),.247,'#b9c6d0',15,6);
     }
    }
    for(let i=0;i<n;i++){
     const A=(h,f)=>oval(i/n,h,f),B=(h,f)=>oval((i+1)/n,h,f);
     detail.quad(A(-4,1.025),B(-4,1.025),B(.35,1.025),A(.35,1.025),'#bdbdb9',17);
     detail.quad(A(.35),B(.35),B(4),A(4),'#607989',10,i*2,0,i*2+2,1);
     detail.quad(A(.35),B(.35),B(.35,1.029),A(.35,1.029),'#bfc6c6',17);
     detail.quad(A(3.68),B(3.68),B(3.68,1.032),A(3.68,1.032),'#535968',15);
     detail.quad(A(3.68,1.032),B(3.68,1.032),B(4,1.032),A(4,1.032),'#cfd7d7',15);
     if(quality>0)detail.quad(A(3.58,1.024),B(3.58,1.024),B(3.67,1.024),A(3.67,1.024),'#ffe0ac',3);
     detail.quad(A(4),B(4),B(29),A(29),'#87a6b6',10,i*2,0,i*2+2,7);
     detail.tri(A(29),B(29),plan(0,29,0),'#738391',17);
     if(quality>0&&i%2===0){
      detail.rod(A(-5,1.034),A(4.3,1.034),.43,'#b9bfc0',17,7,.29);
      detail.rod(A(4,1.01),A(29.7,1.01),.103,'#d7d4ce',15,5);
      if(i%4===0)detail.rod(A(3.1,1.038),B(3.1,1.038),.066,'#fff0cf',3,5);
     }
     for(let j=0;j<=7;j++){
      const h=4+j*3.58;
      detail.quad(A(h,1.016),B(h,1.016),B(h+.32,1.016),A(h+.32,1.016),'#dadde0',15);
      if(quality>0)detail.quad(A(h),B(h),B(h,1.016),A(h,1.016),'#434854',15);
      if(quality>1&&j<7){
       detail.quad(A(h+1.21,1.015),B(h+1.21,1.015),B(h+1.28,1.015),A(h+1.28,1.015),'#d4d1cd',15);
       detail.quad(A(h+.38,1.015),A(h+.38,1.013),A(h+1.22,1.013),A(h+1.22,1.015),'#e8e7de',15);
      }
     }
    }
    shell(curtain,M,N,true);
    // Finish the open rooftop terrace with a rolled inner lip.
    if(quality>0)for(let i=0;i<M;i++){
     const l=curtain(i/M,1),r=curtain((i+1)/M,1);
     detail.quad(l,r,add(r,[0,-.31,0]),add(l,[0,-.31,0]),'#dce3e7',15);
    }
   }
   const deck=(u,v,h)=>H(u,h,v+u*.21+u*u*.003);
   for(let j=0;j<16;j++){
    const A=(v,h)=>deck(-42+5.25*j,v,h),B=(v,h)=>deck(-42+5.25*(j+1),v,h);
    for(const k of [-1,1]){
     detail.quad(A(k*6,10.72),B(k*6,10.72),B(k*6,15.43),A(k*6,15.43),'#557786',10,j*2,0,j*2+2,1);
     detail.rod(A(k*6,10.69),B(k*6,10.69),.34,'#d6dade',15,6);
     detail.rod(A(k*6.18,j%2?15.36:10.71),B(k*6.18,j%2?10.71:15.36),.17,'#dce3df',15,5);
     if(quality>0)detail.rod(A(k*5,10.46),B(k*5,10.46),.058,'#fbe6bd',3,4);
    }
    for(const h of [10.51,15.42])detail.quad(A(-6,h),B(-6,h),B(6,h),A(6,h),'#e3e2db',15);
    if(quality>0)detail.rod(A(-6,10.42),A(6,10.42),.11,'#657583',15,5);
   }

   // Suspended soffit, glazed infill transoms and blue under-rail strips.
   // The strips follow the same deck curve as the overhead pedestrian way.
   if(Q>0)for(let j=0;j<16;j++){
    const A=(z,h)=>deck(-42+5.25*j,z,h),B=(z,h)=>deck(-42+5.25*(j+1),z,h);
    for(const s of [-1,1]){
     detail.quad(A(s*6.09,10.36),B(s*6.09,10.36),B(s*6.09,10.13),A(s*6.09,10.13),'#62a7ef',3);
     detail.rod(A(s*6.1,10.82),A(s*6.1,15.4),.071,'#888d92',15,4);
     for(let h of [11.72,14.8])detail.rod(A(s*6.09,h),B(s*6.09,h),.052,'#ced8d2',15,4);
    }
    if(Q>1)for(let u=0;u<4;u++){
     const P=(z,h)=>deck(-42+j*5.25+u*1.3125,z,h);
     detail.quad(P(-4.61,10.46),P(4.61,10.46),P(4.61,10.27),P(-4.61,10.27),'#708494',15);
     if((u+2*j)%4===0)detail.rod(P(-1.58,10.24),P(1.58,10.24),.063,'#e6f6ff',3,4);
    }
   }
   const veil=(a,b)=>{
    const side=a>.5?1:0,u=Math.abs(a*2-1);
    const edge=rails[side](Math.round(b*bridgeWidth));
    const mid=H(0,16.52+5.7*Math.sin(b*Math.PI),11.4*(2*b-1));
    const x=add(scale(mid,1-u),scale(edge,u));
    x[1]=mid[1]+(edge[1]-mid[1])*u*u;
    return x;
   };
   const steps=quality<1?22:36;
   shell(veil,steps,bridgeWidth,false);
   if(quality>0)for(const k of [0,1])for(let j=0;j<steps;j++)detail.rod(veil(j/steps,k),veil((j+1)/steps,k),.124,'#ced5d8',15,5);
   for(let u=-16;u<=16;u+=8)for(let v of [-5,5]){
    const p=deck(u,v,10.46);lux.push(p);detail.rod(deck(u-2,v,10.37),deck(u+2,v,10.37),.104,'#fff1d5',3,5);
   }
   for(const u of [-26,26])for(const v of [-4,4]){
    const foot=deck(u,v,-6);
    if(!free(foot,w+7))continue;
    detail.rod(foot,deck(u,v,6),1.09,'#c2c6c8',17,9,.84);
    for(const k of [-1,1])detail.rod(deck(u,v,4.35),deck(u+5*k,v,10.83),.46,'#e1e0d8',17,7,.34);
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
     const station=start+(i-(n-1)*.5)*8.9,p=t.sample(station);
     const boat=(x,y,z)=>[p.x-p.dz*x*sign+p.dx*z,sea+y,p.z+p.dx*x*sign+p.dz*z];
     const length=20+((i+start)%4)*3;
     if([18,26,distance].some(x=>!free(boat(x,0,0),w+4)))continue;
     const height=[1.25,.99,1.1,1.14,.91,.96][i%6];
     const q=(x,y,z)=>boat(21+x*length,height*y,z);
     const tone=i%5===1?'#314b5a':'#e2e7e7';
     const levels=i%4===2?1:2;
     const hull=detail.data.length;
     for(const k of [-1,1]){
      let prior;
      for(const [x,w,h]of [[0,2.8,1.85],[.57,3.1,2.12],[.82,2.71,2.19],[1,.04,2.92]]){
       const pt=[q(x,-.15,w*k*.74),q(x,h,w*k),q(x,h+.53,w*k)];
       if(prior){
        detail.quad(prior[0],pt[0],pt[1],prior[1],tone,17);
        detail.quad(prior[1],pt[1],q(x,h,0),prior[3],'#b6956a',17);
        if(quality>0){
         detail.rod(prior[2],pt[2],.029,'#b6bdc2',15,4);
         if(x<1||k>0)detail.rod(pt[1],pt[2],.033,'#d7d9d9',15,4);
        }
       }
       prior=[...pt,q(x,h,0)];
      }
      detail.quad(q(.14,1.77,2.68*k),q(.74,2.09,2.68*k),q(.57,4.22,2.1*k),q(.23,4.21,2.1*k),'#244152',16);
      if(levels===2)detail.quad(q(.25,4.22,2*k),q(.58,4.22,2*k),q(.47,5.75,1.61*k),q(.3,5.75,1.61*k),'#476475',16);
      detail.rod(q(.13,4.22,2.35*k),q(.61,4.22,2.35*k),.093,'#fff3de',3,5);
      if(quality>0){
       if(levels===2)detail.rod(q(.22,4.27,k*2.21),q(.32,5.76,k*1.82),.129,'#ecefe9',17,5);
       detail.rod(q(.015,1.88,k*2.63),q(.12,4.23,k*2.52),.13,'#eeeee8',17,5);
       detail.rod(q(.11,4.22,k*2.4),q(.11,4.78,k*2.4),.04,'#d9dbe1',15,4);
       detail.rod(q(.1,4.78,k*2.4),q(.34,4.78,k*2.22),.043,'#d9dbe1',15,4);
       for(const x of [.14,.31,.56,.77])detail.rod(q(x,1.02,k*2.79),q(x,1.62,k*2.79),.159,'#d6dad7',17,6);
       for(let j=0;j<5;j++){
        const v=.145+j*.116;
        detail.rod(q(v,2.35,k*2.66),q(v+.041,3.98,k*2.23),.047,'#c6d2dc',15,4);
       }
       // Recessed flybridge bench and raised aft safety rails.
       detail.quad(q(.014,2.17,k*1.47),q(.115,2.17,k*1.47),q(.115,2.17,k*2.26),q(.014,2.17,k*2.26),'#e7ddc7',17);
       detail.quad(q(.014,2.17,k*2.26),q(.115,2.17,k*2.26),q(.115,2.64,k*2.38),q(.014,2.64,k*2.38),'#d6c7aa',17);
       detail.rod(q(.015,1.82,k*2.67),q(.015,2.43,k*2.67),.041,'#d6dcd9',15,4);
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
     detail.quad(q(.74,2.09,-2.68),q(.74,2.09,2.68),q(.57,4.22,2.1),q(.57,4.22,-2.1),'#365869',16);
     if(levels===2)detail.quad(q(.58,4.22,-2),q(.58,4.22,2),q(.47,5.75,1.61),q(.47,5.75,-1.61),'#446979',16);
     const heel=levels===1?4.18:5.73,top=9+i%4;
     const mast=(h,z=0)=>q(.36-.05*(h-heel)/(top-heel),h,z);
     detail.rod(mast(heel),mast(top),.145,'#bdbab5',15,6,.057);
     detail.rod(q(.11,4.78,-2.4),q(.11,4.78,2.4),.045,'#f3e6d3',15,5);
     detail.rod(mast(7.21,-1.45),mast(7.21,1.45),.067,'#fbf9f3',15,5);
     detail.rod(mast(top),mast(top+.3),.13,'#ff5939',3,6);
     if(quality>1){
      for(const k of [-1,1]){
       detail.rod(mast(7.2,k*1.17),mast(7.51,k*1.17),.084,k===sign?'#46dca3':'#ff5036',3,5);
       detail.rod(mast(7.47,k*.69),mast(7.97,k*.69),.193,'#ebeced',17,6,.061);
       detail.rod(mast(7.2,k*.69),mast(7.47,k*.69),.052,'#939899',15,4);
       detail.rod(q(.74,2.09,k*1.27),q(.57,4.22,k*.99),.063,'#e4e8ea',15,4);
      }
      detail.quad(q(-.044,.53,-2.36),q(-.044,.53,2.36),q(0,.53,2.36),q(0,.53,-2.36),'#bfa282',17);
      detail.quad(q(-.044,.32,-2.36),q(-.044,.32,2.36),q(-.044,.53,2.36),q(-.044,.53,-2.36),tone,17);
     }
     const phase=start*.77+i*2.71;
     mark(detail,hull,200,(data,j)=>{data[j+10]=phase;data[j+11]=1});
     // Shared cross-sections keep the pier continuous through bends,
     // independent of each moored yacht's heading and wave phase.
     const dock=(x,h,k)=>{
      const a=t.sample(station+k*4.45,x*sign);
      return [a.x,sea+h,a.z];
     };
     detail.quad(dock(15,1.01,-1),dock(19,1.01,-1),dock(19,1.01,1),dock(15,1.01,1),'#b5a38e',17);
     for(const x of [15,19])detail.quad(dock(x,1.01,-1),dock(x,-.2,-1),dock(x,-.2,1),dock(x,1.01,1),'#6c6459',17);
     if(quality>0){
      detail.quad(dock(18.87,1.02,-1),dock(19,1.02,-1),dock(19,1.02,1),dock(18.87,1.02,1),'#eee4ca',17);
      if(i%2===0){
       detail.rod(boat(15.4,-.19,0),boat(15.4,2.08,0),.171,'#39434b',15,6);
       detail.rod(boat(15.4,2.08,0),boat(15.4,2.41,0),.179,'#ffe1b2',3,6);
      }
     }
     if(quality>0)for(const k of [-1,1]){
      const root=boat(18.67,1.39,k*3.45),cleat=q(.01,1.76,k*2.5),rope=add(scale(add(root,cleat),.5),[0,-.27,0]);
      detail.rod(boat(18.67,.98,k*3.45),root,.127,'#343941',15,7);
      detail.rod(root,add(root,[0,.08,0]),.23,'#b3b8bc',15,7);
      const first=detail.data.length;
      detail.rod(root,rope,.032,'#9a967f',0,4);
      detail.rod(rope,cleat,.032,'#9a967f',0,4);
      mark(detail,first,200,(data,j)=>{
       const dist=Math.hypot(data[j]-root[0],data[j+2]-root[2]);
       data[j+10]=phase;data[j+11]=clamp(dist/Math.hypot(cleat[0]-root[0],cleat[2]-root[2]),0,1);
      });
     }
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
   const point=zone('suzuka-wheel',5382,-90,51);
   const at=(x,y,z=0)=>point(.75*x,.75*y,.75*z);
   const hub=at(0,37),axis=scale(add(at(1,37),scale(hub,-1)),1/.75),bearing=Math.atan2(axis[2],axis[0])/7;
   const delta=p=>[(p[0]-hub[0])*axis[0]+(p[2]-hub[2])*axis[2],p[1]-hub[1]];
   const ring=(i,r,o=0)=>at(Math.sin(i*Math.PI/16)*r,37+Math.cos(i*Math.PI/16)*r,o);
   for(const k of [-1,1])for(const j of [-1,1]){
    detail.rod(at(k*17,-13,j*12),at(0,37,j*1.88),.86,'#e9e6df',15,8,.54);
    detail.rod(at(k*17,-16,j*12),at(k*17,1,j*12),1.9,'#a9a7a1',17,8);
    detail.rod(at(k*17,.64,j*12),at(-k*17,.64,j*12),.43,'#b7b5ab',15,6);
   }
   const rim=detail.data.length;
   for(const k of [-1,1]){
    for(let i=0;i<32;i++){
     for(let r of [27,30])detail.rod(ring(i,r,k),ring(i+1,r,k),.21,'#f3ede1',15,5);
     detail.rod(ring(i,30,k),ring(i+1,27,-k),.124,'#b9bebd',15,5);
     if(i%2===0)detail.rod(at(0,37,k),ring(i,27,-k),.114,'#c83c2c',15,5);
     detail.rod(ring(i,30,k),ring(i,30,0),.108,'#d7d5cf',15,4);
    }
   }
   detail.rod(at(0,37,-3),at(0,37,3),3.5,'#b22f29',17,18);
   mark(detail,rim,100+bearing,(d,j)=>{
    const [x,y]=delta([d[j],d[j+1],d[j+2]]);
    d[j+10]=x;d[j+11]=y;
   });
   for(let i=0;i<32;i++){
    const p=ring(i,30),col=['#f4bc36','#c23825','#3b6bc1','#3c9160'][i%4];
    const cabin=detail.data.length,[x,y]=delta(p),yaw=-Math.atan2(axis[2],axis[0]);
    detail.box(p[0],p[1]-1.4,p[2],2.14,1.74,1.94,'#435967',16,yaw);
    for(const h of [-.41,-2.42])detail.box(p[0],p[1]+h,p[2],2.22,.53,2.05,col,15,yaw);
    detail.rod(p,add(p,[0,-.34,0]),.124,'#ebe5d9',15,5);
    for(const k of [-1,1])detail.rod(add(add(p,scale(axis,.98*k)),[0,-.5,0]),add(add(p,scale(axis,.98*k)),[0,-2.18,0]),.099,col,15,4);
    mark(detail,cabin,150+bearing,(d,j)=>{d[j+10]=x;d[j+11]=y});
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

  // Two curved curtain walls per tower, a recessed spine and a continuous
  // cantilever. Repeated UV units are in storeys, rather than building heights.
  if(t.code==='SGP'){
   const A=zone('bay-skyline',4080,218,204),N=Q>1?16:10;
   for(const j of [-64,0,64]){
    const P=(u,y,s,off=0)=>{
     const v=y/164,curve=1-u*u;
     return A(1+curve*4+s*(9+off+curve*2.6)-(1-v)**2*(s<0?20:8),y,j+(20+4*(1-v))*u+3*v);
    };
    for(const s of [-1,1]){
     for(let k=0;k<N;k++){
      const a=k*2/N-1,b=(k+1)*2/N-1;
      for(let z=0;z<6;z++){
       const y=z*28-5,v=y+28;
       detail.quad(P(a,y,s),P(b,y,s),P(b,v,s),P(a,v,s),s<0?'#546a7f':'#687785',10,18*k/N,8*z,18*(k+1)/N,8*z+8);
       detail.quad(P(a,v-.41,s,.23),P(b,v-.41,s,.23),P(b,v,s,.23),P(a,v,s,.23),'#ccc0af',15);
       if(Q>1&&k%2===0)detail.quad(P(a,y,s,.27),P(a+.016,y,s,.27),P(a+.016,v,s,.27),P(a,v,s,.27),'#b5b9b5',15);
      }
     }
     for(let z=0;z<6;z++){
      const y=z*28-5,v=y+28;
      detail.quad(P(s,y,-1),P(s,y,1),P(s,v,1),P(s,v,-1),'#667782',10,0,z*8,9,8*z+8);
      detail.rod(P(s,y,-1,.3),P(s,v,-1,.3),.38,'#ffdd99',3,5);
      detail.rod(P(s,y,1,.3),P(s,v,1,.3),.48,'#c5c4bd',15,5);
     }
    }
   }
   const deck=(z,s,h)=>{
    const x=Math.min(1,Math.abs(z)/122);
    return A(2+s*18.7*Math.sqrt(1-.997*x**6),162+h+6*x**4,z);
   };
   for(let j=-122;j<122;j+=4){
    for(const k of [-1,1]){
     detail.quad(deck(j,k,-2),deck(j+4,k,-2),deck(j+4,k,7),deck(j,k,7),'#baafa0',15);
     for(let y of [1.8,6.4])detail.rod(deck(j,k,y),deck(j+4,k,y),.36,'#efd9b5',3,4);
     if(Q>1)detail.rod(deck(j,k,7),deck(j,k,8.42),.087,'#9d9da0',15,4);
    }
    for(const h of [-2,7])detail.quad(deck(j,-1,h),deck(j+4,-1,h),deck(j+4,1,h),deck(j,1,h),'#878585',15);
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
  if(['NED','HUN','ESP','BRA','QAT'].includes(t.code)){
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
    const dune=t.code==='NED';
    for(let j=-16;j<16;j++){
     const node=(n,k)=>at(-k*20,k===0||k===4?-13:(dune?10:14)*(1+.25*Math.sin(.54*n)+.17*Math.cos(.61*n+k)),n*10);
     for(let k=0;k<4;k++){
      const quad=[node(j,k),node(j,k+1),node(j+1,k+1),node(j+1,k)];
      if(quad.every(p=>free(p,w+18)))detail.quad(...quad,grass,dune?30:2);
     }

    }
   }
  }
  const floor=path.reduce((bottom,p)=>Math.min(bottom,p.y-9),-9);
  // Survey-independent, close-fitting terrain floor. Previously a separate
  // horizon batch was uploaded but never submitted by the scene pass.
  mesh.sections.push({permanent:true,start:mesh.data.length/12});
  const lotSurface=desert||city?17:2;
  mesh.quad([-3000,floor,-3000],[-3000,floor,3000],[3000,floor,3000],[3000,floor,-3000],grass,lotSurface);
  const center=path.reduce(([x,z],p)=>[x+p.x/path.length,z+p.z/path.length],[0,0]);
  const diameter=path.reduce((d,p)=>Math.max(d,Math.hypot(p.x-center[0],p.z-center[1])),0);
  const far=seeded(8117+t.i*97);

  if(spa)ardennes11();
  const rings11=spa?0:city||desert?96:320;
  for(let i=0;i<rings11;i++){
   function ridge(j,k){
    const a=j*2*Math.PI/rings11;
    const r=diameter+138+234*k+66*Math.sin(5*a+k);

    const h=site.ridge*(.45+.14*Math.sin(a*7+k)+.113*Math.sin(15*a+2*k)+.04*Math.cos(36*a+k*4)+.015*Math.sin(71*a))*r;
    return [center[0]+r*Math.sin(a),floor+(k?k===1?.55:1:0)*h,center[1]+r*Math.cos(a)];
   }
   for(let k=0;k<2;k++)mesh.quad(ridge(i,k),ridge(i+1,k),ridge(i+1,k+1),ridge(i,k+1),k?(desert?'#ab8c70':'#4c6362'):grass,lotSurface);
   if(city||['BRA','MEX','UAE','CAN','MIA'].includes(t.code)){
    let p=ridge(i,0),h=23+far()*(city?128:58);
    const size=13+far()*21;
    // Distant office blocks use floor-scaled UVs, too. A unit-square
    // material would otherwise turn an entire tower into one lit window.
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
    const point=(j,y)=>[p[0]+corners[j%4][0]*size*.5,floor+y,p[2]+corners[j%4][1]*size*.5];
    for(let j=0;j<4;j++)
     mesh.quad(point(j,-2),point(j+1,-2),point(j+1,h),point(j,h),['#778593','#917e78','#5d7484','#8c929a'][i%4],10,0,0,Math.round(size/3),Math.round(h/3.6));
    mesh.quad(point(0,h),point(1,h),point(2,h),point(3,h),'#777981',17);
    if(quality>0&&i%3!==0){
     const cap=2.18+1.3*(i%4);
     mesh.box(p[0],floor+h+cap*.5,p[2],size*.79,cap,size*.74,'#515969',15);
     if(i%4===3)mesh.box(p[0],floor+h+.24,p[2],size+.12,.56,size+.12,night?'#eda394':'#f8dfba',3);
    }
   }
  }

  function district11(){
   // Each plot is cleared separately against the racing surface and paddock.
   // A straight boulevard parallel to the grid serves a series of palm gardens.
   const datum=t.sample(0),rng=seeded(761297),yaw=Math.atan2(datum.dx,datum.dz);
   const project=(u,h,v)=>[datum.x-datum.dz*u+datum.dx*v,h,datum.z+datum.dx*u+datum.dz*v];
   const road=(u,z,side,fn)=>{
    const p=project(side*u,-1.43,z);
    if(!free(p,w+24.6)||reserved(p[0],p[2],19))return;
    const point=(x,y,v)=>project(side*(u+x),p[1]+y,z+v);
    const pad=(x,y,z,dx,dy,dz,c,m=17)=>detail.box(...point(x,y,z),dx,dy,dz,c,m,yaw);
    const rect=(x,z,X,Z,y,c,m=17)=>detail.quad(point(x,y,z),point(X,y,z),point(X,y,Z),point(x,y,Z),c,m);
    const palmTree=(x,z)=>{
     const o=point(x,.205,z);
     vegetation.push([o[0],o[1],o[2],7+rng()*5,.88+.23*rng(),7,.91+.23*rng(),rng()]);
    };
    area('yas-parkway-11',p[0],p[2],37);
    pad(0,-5.35,0,30.1,10.62,30.1,'#ac9781');
    fn({point,pad,rect,palmTree});
   };
   for(let side of [-1,1])for(let j=-8;j<16;j++){
    const z=j*30;
    for(let band=0;band<8;band++){
     const u=127+30*band;
     road(u,z,side,({point,pad,rect,palmTree})=>{
      const val=side===1?band:band+1;
      rect(-15,-15,15,15,.0,'#b89c78');
      if(band===0||band===5||j%5===0){
       rect(-15,-15,15,15,.025,'#727754',2);
       if(band===0||band===5){
        rect(-9.36,-15,9.36,15,.044,'#e0d5c7');
        rect(-8.61,-15,8.61,15,.06,'#53555a',1);
        if(j%5!==0)for(let m of [-10,0,10]){
         rect(-.12,m-2,.12,m+2,.09,'#e2d6c6');
         palmTree(-12,m);palmTree(12,m);
        }
        if(j%5!==0){
         detail.rod(point(-9,.1,4),point(-9,8.02,4),.16,'#808483',15,5,.068);
         detail.rod(point(-9,8.02,4),point(-6,8.41,4),.093,'#ecdaaf',3,5);
        }
       }
       if(j%5===0){
        rect(-15,-7.24,15,7.24,.13,'#dfc7b2');
        rect(-15,-6.48,15,6.48,.15,'#63666b',1);
        if(band!==0&&band!==5)for(let m of [-10,0,10])rect(m-2,-.11,m+2,.11,.19,'#e5dfcf');
       }
      }else if((band+j+20)%4===0||val<3&&j<6){
       rect(-14.6,-14.6,14.6,14.6,.15,j%2?'#648140':'#708149',2);
       rect(-14.5,-3.12,14.5,2.84,.17,'#c9b59d');
       for(let dz of [-10,10])for(let dx of [-10,0,10])palmTree(dx,dz);
       if(j%2)rect(-9,4.1,9,12,.18,'#477f83',16);
      }else{
       const h=3.72+2.74*Math.floor(rng()*(band>5?7:3));
       pad(0,h*.5,1,22,h,19,'#bfb3a3');
       pad(0,h+.29,1,23,.63,20.12,'#dbd4c5',15);
       pad(0,h+1,1,7,1.66,4,'#8c8784',15);
       for(let k of [-1,1]){
        const x=k*11.03;
        detail.quad(point(x,.82,-7.22),point(x,.82,9.32),point(x,h-.28,9.32),point(x,h-.28,-7.22),'#617588',10,0,0,6,Math.round(h/3.2));
        pad(x,h-.27,1,.075,.13,18.44,'#edc38a',3);
       }
       if(j%2===1)palmTree(11.95,12.47);
      }
     });
    }
   }
}
  if(yas&&Q>0&&!compatibility){
   district11();
   // Fan terraces, service loop and hospitality paddock at the main straight.
   // Keep discrete lots so steep banking and other roads can veto each one.
   const rng=seeded(41127);
   for(let side of [-1,1])for(let lot=-6;lot<=5;lot++){
    const d=lot*30,pos=t.sample(d,side*78);
    const datum=Math.min(t.sample(d-14,side*46).y,t.sample(d+14,side*46).y)-.87;
    const at=(u,h,v=0)=>[pos.x-side*pos.dz*u+pos.dx*v,datum+h,pos.z+side*pos.dx*u+pos.dz*v];
    const yaw=Math.atan2(pos.dx,pos.dz);
    const box=(u,h,v,a,b,c,color,m)=>detail.box(...at(u,h,v),a,b,c,color,m,yaw);
    const lane=(x,z,y,v,h,c,m=17)=>detail.quad(at(x,h,z),at(y,h,z),at(y,h,v),at(x,h,v),c,m);
    if(reserved(pos.x,pos.z,34))continue;
    let clear=true;
    for(let u=-34;u<=34;u+=8.5)if(!free(at(u,0),w+25)){clear=false;break}
    if(!clear)continue;
    area('yas-paddock-11',pos.x,pos.z,58);
    box(0,-6.04,0,68,12,30.24,'#b0a290',17);
    lane(-34,-15.14,34,15.14,0,'#b8afa4');
    lane(-25,-15.14,-14,15.14,.024,'#57595b',1);
    lane(-19.62,-11,-19.42,-3,.052,'#e2ded3');lane(-19.62,2,-19.42,11,.052,'#e2ded3');
    for(const x of [-25.1,-14.3]){
     lane(x,-15.14,x+.25,15.14,.041,'#ededda');
    }
    lane(-12.6,-14.8,-8.5,14.8,.07,'#507340',2);
    lane(15,-14.7,33.6,14.7,.09,'#646563');
    for(let n=0;n<11;n++){
     const v=-14.3+n*2.77;
     lane(16,v,21.16,v+.11,.14,'#eee7d3');lane(27.5,v,32.64,v+.11,.14,'#eee7d3');
     if(n===10||!Q)continue;
     for(let u of [18.48,29.93])if(rng()<.68){
      const color=['#dfdfdb','#333c46','#84878a','#efefee','#942f33'][Math.floor(rng()*5)];
      box(u,.63,v+1.38,4.33,.77,1.84,color,15);
      box(u,1.13,v+1.38,2.43,.58,1.66,'#344251',16);
      box(u,1.46,v+1.38,1.87,.11,1.57,color,15);
     }
    }
    for(let n=-1;n<=1;n++){
     const root=at(-10.6,.065,10*n);
     if(Q>1)palm(root,8.7+rng()*3.8,rng);
     else vegetation.push([root[0],root[1],root[2],10,.9,7,.88,rng()]);
    }
    for(let n of [-7,7]){
     const height=side>0?7:4;
     box(4,height*.49,n,15.49,height,12.74,'#a59d8f',17);
     for(let j=0;j<height/4;j++){
      const h=1.1+j*3.3;
      detail.quad(at(-3.78,h,n-5.97),at(-3.78,h,n+5.97),at(-3.78,h+2.19,n+5.97),at(-3.78,h+2.19,n-5.97),'#698093',10,0,0,5,1);
     }
     box(3.4,height,n,17.3,.32,13.4,side>0?'#e8e9e0':'#e8dac2',15);
     box(-5.26,height-.19,n,.11,.17,12.47,'#fae3bf',3);
     for(let u of [2,6]){
      box(u,height+.65,n+3,2.86,1.16,2.3,'#b8bcbc',15);
      detail.rod(at(u,height+1.24,n+3),at(u,height+1.32,n+3),.72,'#4d5252',15,8);
     }
    }
   }
  }
  for(const yard of yards){
   const {x,z,y,dx,dz,k}=yard,yaw=Math.atan2(dx,dz);
   const type=['fan-village','support-vehicles','broadcast-compound'][k%3];
   area(type,x,z,32);
   const P=(u,h,v)=>[x-dz*u+dx*v,y-1.14+h,z+dx*u+dz*v];
   const block=(u,h,v,w,a,b,c,m=17)=>detail.box(...P(u,h,v),w,a,b,c,m,yaw);
   const deck=(x0,z0,x1,z1,h,col)=>detail.quad(P(x0,h,z0),P(x1,h,z0),P(x1,h,z1),P(x0,h,z1),col,17);
   const pole=(u,v,h,r,col,m=15)=>detail.rod(P(u,0,v),P(u,h,v),r,col,m,5);
   const base=floor-y+.95;
   block(0,base*.5,0,34,-base,40,'#87857b');
   deck(-17,-20,17,20,.016,'#66696b');
   deck(-4,-20,3,20,.03,'#484c51');
   for(let m=-18;m<20;m+=5)deck(-.55,m,-.42,m+2,.045,'#e0ded2');
   for(const u of [-4.25,3.25])deck(u,-20,u+.16,20,.053,'#d9d6c3');
   for(const v of [-18,18]){
    pole(4,v,9,.087,'#838685');
    detail.rod(P(4,9,v),P(1,9,v),.071,'#939398',15,4);
    block(1,8.91,v,1.64,.16,.35,'#fdf3d6',3);
   }
   if(k%3===0){
    for(let j=-2;j<=2;j++){
     const v=6*j;
     const tone=j%2?'#e7e5de':trim;
     for(const side of [-1,1])for(const sign of [-1,1]){
      const u=10+side*2.59,z=v+sign*2.59;
      pole(u,z,3.28,.054,'#e5e3db');
      detail.tri(P(10,5.7,v),P(u,3.28,z),P(10-sign*2.59,3.28,v+side*2.59),tone,17);
     }
     block(10,1.16,v,4.94,2.32,4.91,'#cbc8c3');
     block(7.46,1.81,v,.16,.96,4.47,'#243039',16);
     block(7.28,1.19,v,.65,.127,4.69,'#dfdcd6',15);
     block(7.48,2.65,v,.17,.54,5.07,tone);
     block(7.38,2.41,v,.08,.06,4.93,'#ffebc4',3);
    }
    for(let i=-2;i<=2;i++){
     const v=i*6;
     pole(-10,v,6,.048,'#a9acaa');
     flag(P(-10,6,v),P(-10,4.7,v),scale([dx,0,dz],2.11),i%2?site.paint:trim);
     if(quality>0)for(const s of [-1,1]){
      block(-10+s*2.6,.43,v,.69,.18,3.7,'#a99276');
      for(const off of [-1.44,1.44])pole(-10+s*2.6,v+off,.42,.09,'#52565b');
     }
    }
   }else if(k%3===1){
    for(const sign of [-1,1])for(let j=0;j<6;j++){
     const u=sign*9.71,v=-15+j*6;
     const van=j%3===0,shell=van?'#eae7de':['#343c43',trim,'#948583','#545d66','#bac1c4'][j%5];
     deck(sign*5.53,v-2.96,sign*14,v-2.84,.032,'#e3e3d6');
     block(u,.6,v,2.05,.78,4.83,shell);
     block(u,van?1.53:1.23,v-.27,1.92,van?1.14:.65,van?4:2.77,'#42535d',16);
     block(u,van?2.15:1.59,v-.27,1.96,.135,van?4.18:2.84,shell);
     if(van)block(u,1.56,v-1,1.99,1.13,2.8,shell);
     if(quality>0)for(let s of [-1,1]){
      for(const z of [-1.57,1.52])detail.rod(P(u+s*.88,.39,v+z),P(u+s*1.11,.39,v+z),.344,'#24282b',14,7);
      block(u+s*.72,.71,v+2.44,.42,.19,.085,'#dce1d9',16);
     }
    }
   }else{
    for(let i=-1;i<=1;i++){
     const v=i*11;
     block(-10,1.6,v,4.7,3.2,9.41,i===0?trim:'#d7d8cf');
     block(-7.62,1.4,v,.15,2.54,1.32,'#39414a');
     block(-10,3.31,v,4.85,.22,9.54,'#b7bdc3',15);
     for(let n=0;n<7;n++)block(-7.64,1.2+.18*n,v+2.7,.11,.067,1.48,'#303a41',15);
     const antenna=P(-10,4.25,v);
     pole(-10,v,4.25,.17,'#6e767a');
     detail.rod(antenna,P(-9.28,5.18,v),.18,'#d9d7d2',17,11,1.49);
     detail.rod(P(-9.28,5.18,v),P(-8.47,6.5,v),.073,'#505e68',15,4);
    }
    for(let i=0;i<3;i++){
     const z=-14+i*7;
     block(11,1.48,z,8.15,2.96,4.41,i===0?'#c04936':'#556e88',15);
     for(let j=-4;j<=4;j++)block(6.89,1.47,z+j*.47,.17,2.86,.16,'#71767b',15);
    }
    for(let i=0;i<9;i++)for(const k of [-1,1]){
     const y=i*2.7;
     const A=(u,h)=>P(10+u,h,10+k);
     detail.rod(A(k,y),A(k,y+2.7),.095,'#86888a',15,4);
     detail.rod(A(k,y),A(-k,y+2.7),.061,'#858888',15,4);
     detail.rod(A(-k,y),A(-k,y+2.7),.095,'#a6a8a8',15,4);
    }
    block(10,24.41,10,2.6,.23,2.58,'#acb2b0',15);
    block(10,24.73,10,.23,.43,.23,'#ff5143',3);
   }
  }
  pack11();
  return {mesh,detail,trees,line,horizon,fence};
 }
 function atlas(number=27,pixelScale=1){
  let canvas=document.createElement('canvas');canvas.width=1024*pixelScale;canvas.height=2048*pixelScale;
  const ctx=canvas.getContext('2d');if(pixelScale!==1)ctx.scale(pixelScale,pixelScale);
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
function botany11(kind,q){
 const out=new Mesh(),r=seeded(98146+kind*37);
 if(kind===2){
  const blades=[0,10,18,26,30,35][q],n=[0,1,0];
  for(let i=0;i<blades;i++){
   const az=2.4*i+.43*r(),u=Math.cos(az),v=Math.sin(az),radius=.42*Math.sqrt(r());
   const x=radius*u,z=radius*v,h=.076+.107*r(),w=.006+.009*r();
   const c=rgb(['#839746','#708c32','#8b984d','#667c2f','#627f44','#9d9d55'][i%6]);
   const top=[x+u*h*.45,h,z+v*h*.45];
   out.vert([x-v*w,-.018,z+u*w],n,scale(c,.51),42,0,0);
   out.vert([x+v*w,-.018,z-u*w],n,scale(c,.52),42,0,1);
   out.vert(top,n,scale(c,1.21),42,1,.5);
  }
  if(q>1){
   const y=.18;
   out.tri([-.014,0,0],[.006,0,0],[.022,y,0.],'#678646',43);
   for(let i=0;i<5;i++){
    const a=1.25664*i,u=.027*Math.cos(a),v=.027*Math.sin(a);
    out.tri([.022,y,0],[.022+u-v*.46,y+.008,v+u*.46],[.022+u+v*.46,y+.008,v-u*.46],i%2?'#fff1cd':'#f2d57a',43);
   }
   // Folded leaf litter. Only a sparse fraction of instances show these.
   for(const k of [-1,1])out.tri([-.06,.003,0],[0,.008,.032*k],[.047,.015,0],k<0?'#876535':'#a57c3d',45);
  }
  return out;
 }
 if(kind===3){
  for(let i=0;i<[0,3,5,7,9,12][q];i++){
   const a=2.4*i,d=.5*Math.sqrt(r()),x=d*Math.cos(a),z=d*Math.sin(a),s=.018+.047*r();
   const c=rgb(['#b3a28a','#8e7d69','#baac96','#706965','#c3a97b'][i%5]);
   const point=t=>[x+s*Math.cos(a+t*1.5708),-.009,z+.81*s*Math.sin(a+t*1.5708)];
   for(let k=0;k<4;k++)out.tri(point(k),[x+.24*s,s*.63,z],point(k+1),scale(c,.78+.28*r()),44);
  }
  return out;
 }
 const fir=kind===0;
 const pole=h=>[.016*Math.sin(4*h),h,.014*h*h];
 const base=rgb(fir?'#594933':'#665241');
 const tiers=[0,2,3,4,5,6][q],segments=q>2?7:5;
 for(let k=0;k<3;k++)out.rod(pole(k*.28),pole((k+1)*.28),.021-.005*k,base,40,segments,.016-.005*k);
 for(let k=0;k<tiers;k++){
  const f=k/(tiers-1),y=(fir?.27:.34)+(fir?.545:.42)*f;
  const branches=fir?5:4;
  for(let i=0;i<branches;i++){
   const a=2.39996*k+6.28319*i/branches+r()*.5,dx=Math.cos(a),dz=Math.sin(a);
   const span=(fir?.3-.181*f:.218+.084*Math.sin(3.64*f))*(.82+.24*r());
   const lift=fir?-.062+.09*f+r()*.05:.084+.026*f+r()*.08;
   const O=pole(y),K=add(O,[dx*span*.48,lift*.73+.022,dz*span*.48]),E=add(O,[dx*span,lift,dz*span]);
   out.rod(O,K,.0065-.003*f,base,40,3,.0042-.002*f);
   out.rod(K,E,.0042-.002*f,base,40,3,.0012);
   const col=[.86+f*.2,.95+f*.12,.77+f*.28];
   // Sweep an arch of intersecting sprays along the branch rather than
   // revolving the whole canopy to face the camera.
   for(const side of [-1,1]){
    const strut=(u,h)=>{
     const b=.22+.82*u;
     const cross=side*(.022*(1-u)+(1-h)*(fir?.081:.086)),along=span*b+h*.033;
     return add(O,[dx*along-dz*cross,b*lift+(h-.35)*(fir?.135:.194),dz*along+dx*cross]);
    };
    out.quad(strut(0,1),strut(1,1),strut(1,0),strut(0,0),col,46,.016,.035,.984,.81);
   }
  }
 }
 return out;
}
 return {makeTrack,atlas,botany11};
})();

