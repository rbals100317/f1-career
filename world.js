// APEX SHIFT  •  world.js
"use strict";
globalThis.World=(()=>{
 const {Mesh,add,scale,rgb}=Model,{clamp,seeded}=Grid;
 const pick=(a,b,r)=>a+(b-a)*r();
 function makeTrack(t){
  const {path,step,width:w,scene,length:L}=t,mesh=new Mesh(),detail=new Mesh(),trees=new Mesh(),line=new Mesh(),horizon=new Mesh(),r=seeded(4520+t.i*340);
  const night=scene==='night',desert=scene==='desert'||scene==='dusk',city=scene==='city'||night,park=!desert&&!city;
  const verge=city?4.1:6.7,barrier=w+verge;
  const grass=desert?'#b79b72':city?'#626571':scene==='field'?'#859646':'#587c45';
  const trim=t.code==='UAE'?'#05bad3':t.code==='JPN'?'#3d996a':night?'#8247ed':t.code==='BHR'?'#d2b174':'#249b7b';
  const simple=(p,x=0,y=0,z=0)=>[p.x-p.dz*x+p.dx*z,p.y+y+p.slope*z,p.z+p.dx*x+p.dz*z];
  function booth(p,side,type){
   const factor=side>0?0:1;
   let u=barrier+(city?1:3),v=u+11;
   if(!free(simple(p,side*(u+5)),w+9)||Math.abs(p.bend)>.009)return;
   const loc=(x,y,z)=>simple(p,x*side,y,z);
   function plane(x1,y1,x2,y2,color,m=0,l=12){
    detail.quad(loc(x1,y1,-l),loc(x1,y1,l),loc(x2,y2,l),loc(x2,y2,-l),color,m);
   }
   if(type==='garage'){
    plane(u,-.5,u,8.3,'#b2b7b9');plane(u,4,u,7,'#173348');plane(u-.07,4,u-.07,7,'#21374a',10);
    plane(u-.08,3.5,u-.08,3.84,trim,0);
    plane(u-1.2,7.8,v,8.6,'#bec9d3');plane(u-1.2,7.57,u-1.2,7.91,'#efefef',3);
    for(let i=-10;i<12;i+=4){
     detail.quad(loc(u-.09,.36,i-1.65),loc(u-.09,.36,i+1.65),loc(u-.09,3.23,i+1.65),loc(u-.09,3.23,i-1.65),'#19232e');
     detail.quad(loc(u-.13,3.07,i-1.64),loc(u-.13,3.07,i+1.64),loc(u-.13,3.21,i+1.64),loc(u-.13,3.21,i-1.64),'#feede0',3);
    }
   }else{
    plane(u,-1,u,2.55,'#777b85');plane(u,2.55,v,8.45,'#343b4f',9);
    plane(v,8.45,v,10.54,'#919798');plane(v,0,v,8.54,'#5f6774');
    plane(u-1,11.5,v+1,10.3,'#e6e7ee');plane(u-1,11.5,u-1,11.19,'#e6e7ee',3);
    for(let z of [-11.6,0,11.6])detail.rod(loc(v-1,6,z),loc(v-1,10.7,z),.155,'#a4a8af',0,5);
    for(let h of [-12,12])detail.tri(loc(u,2.54,h),loc(v,8.46,h),loc(v,2.54,h),'#515461');
   }
  }
  function tower(x,z,y,size,height,index){
   const c=['#89868d','#6f818b','#b4afa8','#595963','#82909d'][index%5];
   const a=[x-size,y-18,z-size],b=[x+size,y-18,z-size],d=[x-size,y-18,z+size],e=[x+size,y-18,z+size];
   const top=q=>[q[0],y+height,q[2]];
   for(const [from,to]of [[a,b],[b,e],[e,d],[d,a]])trees.quad(from,to,top(to),top(from),c,10,0,0,size*.45,(height+18)*.29);
   trees.quad(top(a),top(b),top(e),top(d),'#8a8592');
   if(night||desert)trees.box(x,y+height+.25,z,size*2.04,.41,size*2.04,['#e99c71','#f995d5','#68e0ff','#fff2dc'][index%4],3);
  }
  function tree(pos,size){
   if(!free(pos,w+5))return;
   let [x,y,z]=pos;
   trees.rod([x,y-1,z],[x,y+size*.935,z],size*.044,'#624936',0,4,size*.025);
   if(desert){
    for(let i=0;i<7;i++){
     let a=i*.897,m=size*.38;
     trees.tri([x,y+size*.9,z],[x+m*Math.sin(a),y+size*(.81+r()*.22),z+m*Math.cos(a)],[x+.95*Math.cos(a),y+size*.97,z-.95*Math.sin(a)],['#45563a','#607543','#486336'][i%3]);
    }
   }else{
    let color=['#35593d','#2e5138','#4c6943','#597943','#405b34'][Math.floor(r()*5)];
    for(let i=0;i<2;i++)trees.rod([x,y+size*(.22+.23*i),z],[x,y+size*(.94+.22*i),z],size*(.39-.11*i),color,0,6,.045);
   }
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
  const radius=Math.max(...path.map(a=>Math.hypot(a.x,a.z)))+480;

  const batches=[mesh,detail,trees,line];
  for(const b of batches)b.sections=[];
  const group=28;
  for(let i=0;i<path.length;i++){
   const p=path[i],q=path[(i+1)%path.length],d=i*step,dist=d>L/2?d-L:d;
   if(i%group===0){
    const mid=path[Math.min(path.length-1,i+group/2)];
    for(const b of batches)b.sections.push({x:mid.x,z:mid.z,start:b.data.length/12,pad:b===trees?146:82});
   }
   const a=(x,y=0)=>simple(p,x,y),b=(x,y=0)=>simple(q,x,y);
   const strip=(x1,x2,col,h=0,h2=h,m=0,obj=mesh)=>obj.quad(a(x1,h),a(x2,h2),b(x2,h2),b(x1,h),col,m);
   const pit=dist>-215&&dist<170;
   const grid=Grid.wrap(t.offset-d+L/2,L)-L/2;
   strip(-w,w,'#49494d',0,0,1);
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
    const curbed=Math.abs(p.bend)>.004&&!pit,wall=barrier*k;
    const apron=pit&&k===1;
    strip(k*w,k*(w+.208),'#e9e6dd',.005);
    strip(k*(w+.208),k*(w+1.19),curbed?Math.floor(i/1)%2?'#eeeeeb':'#db3027':apron?'#696971':trim,.004,curbed?.065:.004);
    strip(k*(w+1.19),k*(w+1.5),curbed?'#fcfcf6':apron?'#696971':trim,.003);
    strip(k*(w+1.5),wall,apron?'#5d5c63':city?'#666771':curbed?'#63656a':grass,.002,0,apron?1:2);
    strip(wall,k*(barrier+26),grass,-.13,-1.9,2);
    if(p.zone>=0)strip(k*(w+.26),k*(w+.48),'#36e5b2',.081,.081,3);
    let railHeight=city?1.45:1.08;
    strip(wall,wall,city?'#b8bfca':'#9ea4a8',-.11,railHeight);
    strip(wall-k*.035,wall-k*.035,'#424856',.18,.356);strip(wall-k*.04,wall-k*.04,'#e5e6dc',railHeight-.105,railHeight);
    if(Math.floor(i/9)%3===1||pit){
     const id=1+(Math.floor(i/9)+t.i)%4;
     const part=(i%3)/3;
     const uv=id/16;
     mesh.quad(a(wall-k*.09,railHeight),b(wall-k*.09,railHeight),b(wall-k*.09,.041),a(wall-k*.09,.041),'#ffffff',6,k<0?part:1-part,uv+.0002,k<0?part+1/3:1-part-1/3,uv+.0622);
    }
    if(city||pit||i%90<36){
     mesh.quad(a(wall,railHeight),b(wall,railHeight),b(wall,3.35),a(wall,3.35),'#525662',13);
     if(i%2===0)detail.rod(a(wall,1),a(wall,3.65),.055,'#555864',0,4);
    }
    if(i%8===0&&(pit||i%192>=128&&i%192<=156&&k===-1))booth(p,k,pit&&k>0?'garage':'stands');
    else if(!pit&&i%3===0&&park){
     for(let h=0;h<2;h++)tree(simple(p,k*(barrier+5+r()*20),-1,r()*7),4+r()*9);
    }else if(!pit&&desert&&i%8===0)tree(a(k*(barrier+4+r()*6),-1),6+r()*5);
    if(!pit&&(city||desert)&&i%16===0&&r()<(city?.89:.23)){
     const [x,y,z]=a(k*(barrier+32+r()*43));
     if(free([x,y,z],w+19))tower(x,z,y,pick(4,12,r),pick(10,city?77:41,r),i%7);
    }
    if(i%(night||desert?11:42)===0&&free(a(wall+k*.48),w+2)&&!(t.code==='JPN'&&Math.abs(d-2418)<58)){
     const x=wall+k*.48,y=12+r()*2;
     detail.rod(a(x,-.15),a(x,y),.148,'#595963',0,6,.089);
     detail.rod(a(x,y),a(x-k*3,y+.32),.078,'#424957',0,5);
     for(let j=0;j<2;j++){
      const z=y+j*.36;
      detail.quad(a(x-k*.7,z+.26),a(x-k*3.22,z+.26),a(x-k*3.22,z),a(x-k*.7,z),'#fff5de',3);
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
  if(t.code==='JPN'){
   for(let i=-9;i<10;i++){
    const a=t.at(4788+i*step),b=t.at(4788+(i+1)*step);
    detail.quad(simple(a,-barrier,-.45),simple(a,barrier,-.45),simple(b,barrier,-.45),simple(b,-barrier,-.45),'#424853');
   }
  }
  const colors=desert?['#aa8271','#987463']:['#647479','#465d59'];
  for(let i=0;i<96;i++){
   const a=i*Math.PI/48;
   let x=Math.cos(a)*radius,z=Math.sin(a)*radius;
   horizon.rod([x,-78,z],[x,33+r()*(scene==='forest'?228:83),z],65+r()*104,colors[i%2],0,6,4);
  }
  horizon.quad([-2800,-24,-2800],[-2800,-24,2800],[2800,-24,2800],[2800,-24,-2800],grass,2);
  return {mesh,detail,trees,line,horizon};
 }
 function atlas(){
  let canvas=document.createElement('canvas');canvas.width=1024;canvas.height=2048;
  const ctx=canvas.getContext('2d');
  const words=['A P E X    /    S H I F T','///  APEX   SHIFT','VELOCITY','P U L S E    +','VERTEX    MOTORSPORT','50','100','150','A P E X   S H I F T','D R S'];
  for(let i=0;i<words.length;i++){
   const col=['#141620','#e5331e','#f5f5f6','#113d39','#242766','#fff','#fff','#fff','#101019'];
   ctx.fillStyle=col[i]||'#00785f';ctx.fillRect(0,i*128,1024,128);
   ctx.fillStyle=i===2||(i>=5&&i<=7)?'#12131a':'#fff';
   ctx.font='italic 1000 96px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.save();ctx.translate(512,i*128+68);ctx.scale((i===0?680:820)/ctx.measureText(words[i]).width,1);ctx.fillText(words[i],0,0);ctx.restore();
  }
  return canvas;
 }
 return {makeTrack,atlas};
})();

