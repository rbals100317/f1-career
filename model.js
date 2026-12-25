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
 function formula(teamId,tire=1,simple=false,paint=0,open=false){
  const mesh=new Mesh(),t=teams[teamId],dark='#10131b',black='#080b11',graphite='#262934',alum='#a6aeb8',
   red='#e82414',main=teamId===2?'#172b60':teamId===7?'#e3ebf6':t.color,accent=t.accent;
  const stripe=paint===1?'#fafaff':paint===2?'#10131a':accent;
  const tube=(...a)=>mesh.rod(...a),box=(...a)=>mesh.box(...a),loft=(...a)=>mesh.loft(...a);
  // Underfloor, keel, nose and crash structure
  box(0,.096,-.4,1.68,.09,3.1,black);
  box(0,.165+Grid.spec.throatRaise/1000,-1.9,1.34,.12,.61,dark);
  for(const k of [-1,1]){
   const rim=.112+Grid.spec.floorRaise/1000;
   mesh.quad([k*.36,.057,1.09],[k*.82,rim,1.09],[k*.82,rim,-1.8],[k*.36,.057,-1.8],graphite);
   for(let j=0;j<3;j++)box(k*(.45+.14*j),rim,.88,.019,.14,.56,dark);
  }
  loft([[-2.44,0,.34,.115,.085],[-1.86,0,.32,.32,.19],[-.7,0,.39,.49,.28],[.36,0,.37,.392,.29],[1.44,0,.374,.235,.17],[2.15,0,.292,.158,.12],[2.56,0,.203,.126,.064],[2.63,0,.204,.022,.03]],main);
  loft([[-1.97,0,.43,.12,.06],[-1.42,0,.53,.26,.18],[-.68,0,.65,.315,.32],[-.405,0,.727,.228,.404],[-.276,0,.69,.193,.38],[-.24,0,.62,.14,.09]],main);
  mesh.tri([0,1.1,-.5],[0,.58,-1.93],[0,.505,-.54],stripe,4);
  mesh.ball(0,.971,-.294,.126,.125,.09,black);
  mesh.ball(0,.667,.012,.31,.091,.525,black);
  mesh.ball(0,.75,.015,.169,.193,.21,paint===2?'#f22637':paint===1?'#25d2d7':'#ffbf29');
  mesh.ball(0,.792,.083,.171,.073,.172,'#172238',4);
  tube([0,.81,.51],[0,.57,.525],.024,black);
  for(const k of [-1,1]){
   tube([0,.81,.51],[.24*k,.82,.27],.023,black);
   tube([.24*k,.82,.27],[.25*k,.78,-.14],.024,dark);
   tube([.25*k,.78,-.14],[.27*k,.61,-.36],.028,dark);
   loft([[-1.8,.42*k,.24,.14,.09],[-1.47,.44*k,.31,.21,.16],[-.86,.48*k,.343,.302,.2],[-.25,.52*k,.391,.336,.245],[.22,.56*k,.42,.30,.20],[.4,.56*k,.45,.245,.14]],main,4,simple?7:14);
   loft([[-1.58,.53*k,.342,.044,.025],[-.82,.68*k,.484,.07,.032],[.1,.73*k,.57,.066,.038],[.36,.71*k,.54,.038,.03]],stripe,4,7);
   box(k*.554,.45,.4,.49,.195,.013,black);
   box(k*.83,.166+Grid.spec.floorRaise/1000,-.45,.07,.065,2.48,dark);
   box(k*.722,.254,2.381,.522,.034,.326,main,4);
   box(k*.94,.195,2.397,.065,.31,.62,main,4);
   for(let b=0;b<3;b++)box(k*.48,.117+.063*b,2.61-.14*b,.93,.039,.176,b===2?stripe:graphite,4);
   box(k*.563,.642,.37,.196,.09,.093,main,4);
   tube([k*.265,.556,.38],[k*.539,.642,.37],.016,black);
   for(let z of [-1.685,1.647]){
    const rear=z<0,w=rear?.43:.35,x=k*(rear?.812:.84),rr=rear?.369:.353;
    const n=simple?10:28;
    for(let sign of [-1,1]){
     tube([k*.179,.433,z+sign*.436],[x,.362,z],.032,dark,0,5);
     if(!simple)tube([k*.155,.155,z+sign*.3],[x,.287,z],.026,black);
    }
    if(!simple)tube([k*.2,.486,z+.081],[x,.225,z],.021,alum);
    const profile=[[-.501,.012],[-.501,.216],[-.5,.302],[-.47,.343],[-.37,rr],[.37,rr],[.47,.344],[.5,.31],[.501,.275],[.503,.262],[.503,.215],[.507,.174],[.509,.07],[.51,.043],[.52,.001]];
    const wheel=(j,i)=>[x+k*profile[j][0]*w,rr+profile[j][1]*Math.cos(i*2*PI/n),z+profile[j][1]*Math.sin(i*2*PI/n)];
    for(let j=0;j<profile.length-1;j++){
     if(simple&&j>7)break;
     let col=j===8?tires[tire][2]:j===4?'#242326':j===10?graphite:j===13?accent:'#0f1014';
     if(col==='#eee')col='#e8e8ed';
     for(let i=0;i<n;i++)mesh.quad(wheel(j,i),wheel(j+1,i),wheel(j+1,i+1),wheel(j,i+1),col,j===4?5:0);
    }
    if(simple)tube([x,.36,z],[x+k*w*.5,.36,z],.29,black,0,8,.001);
    if(!simple&&rear)box(x,.209,z,.37,.008,.52,black);
   }
   // Rear supports and diffuser fins
   tube([k*.13,.192,-1.96],[k*.167,.756,-2.25],.032,graphite);
   box(k*.555,.72,-2.289,.053,.51,.50,main,4);
   box(k*.555,.966,-2.292,.06,.034,.51,stripe,4);
   box(k*.57,.244,-2.192,.037,.147,.047,'#fd352d',3);
   if(!simple)for(let i=1;i<=4;i++)box(k*i*.156,.133,-2.121,.026,.194,.473,black);
  }
  box(0,.533,-2.217,1.06,.048,.263,graphite);
  box(0,.75,-2.256,1.132,.085,.39,dark,4);
  if(open){
   box(0,.948,-2.335,1.126,.035,.206,main,4);
   box(0,.955,-2.438,1.13,.029,.03,stripe,4);
  }else{
  box(0,.851,-2.394,1.126,.168,.074,main,4);
  box(0,.959,-2.416,1.13,.025,.092,stripe,4);
  mesh.label([-.494,.92,-2.433],[.494,.92,-2.433],[.494,.776,-2.433],[-.494,.776,-2.433],8);
  }
  box(0,.382,-2.234,.194,.192,.35,graphite);
  tube([0,.474,-2.31],[0,.474,-2.459],.07,alum,4,12);
  tube([0,.474,-2.463],[0,.474,-2.47],.06,black,0,12,.0001);
  box(0,.249,-2.426,.127,.169,.067,black);
  for(let i=0;i<4;i++)box(0,.198+i*.034,-2.468,.095,.023,.014,red,7);
  box(0,1.167,-.436,.225,.046,.039,stripe,4);
  box(0,1.122,-.436,.046,.08,.048,black);
  return mesh;
 }
 return {Mesh,formula,rgb,add,sub,scale,unit,cross};
})();

