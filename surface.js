// APEX SHIFT · Procedural, seamless material library and cutout atlases
"use strict";
globalThis.Surface=(()=>{
 const {seeded,clamp,mix}=Grid;
 let stack=null,grove=null,grandstand=null;
 // RGB is a linear albedo multiplier and A is ambient occlusion.
 // Second texture carries tangent XY, perceptual roughness and metallic.
 const dim=256,layers=7;
 function materials(){
  if(stack)return stack;
  const N=dim*dim,rand=seeded(904),albedo=new Uint8Array(N*layers*4),packed=new Uint8Array(N*layers*4);
  const low=new Float32Array(N),mid=new Float32Array(N),fine=new Float32Array(N),grit=new Float32Array(N);
  function valueNoise(out,cells){
   let grid=Float32Array.from({length:cells**2},rand);
   for(let j=0;j<dim;j++)for(let i=0;i<dim;i++){
    const x=i*cells/dim,y=j*cells/dim,X=x|0,Y=y|0;
    let u=x-X,v=y-Y;u=u*u*(3-2*u);v=v*v*(3-2*v);
    const a=Y*cells,b=(Y+1)%cells*cells,t=(X+1)%cells;
    out[j*dim+i]=mix(mix(grid[a+X],grid[a+t],u),mix(grid[b+X],grid[b+t],u),v);
   }
  }
  valueNoise(low,8);valueNoise(mid,32);valueNoise(fine,128);valueNoise(grit,64);
  const H=new Float32Array(N),scratch=new Float32Array(N),byte=x=>clamp(Math.floor(x*255+.5),0,255);
  for(let j=0;j<22;j++){
   let x=rand()*dim,y=rand()*dim,tilt=(rand()-.5)*1.2,n=5+rand()*44;
   for(let i=0;i<n;i++)scratch[((Math.floor(y+i*tilt)&255)<<8)+(Math.floor(x+i)&255)]=Math.sin(i*Math.PI/n);
  }
  for(let layer=0;layer<layers;layer++){
   for(let i=0;i<N;i++){
    const x=i&255,y=i>>8,o=4*(N*layer+i);
    let a=low[i]-.5,b=mid[i]-.5,c=fine[i]-.5,d=rand()-.5,e=grit[i]-.5,s=scratch[i];
    let v=.7,rough=.7,ao=1,metal=0,height=.5,green=1,blue=1;
    if(layer===0){ // crushed aggregate, tar and embedded grains
     let stone=Math.max(0,e*.62+c*.59+d*.64-.14);
     height=.5+c*.38+e*.32+d*.22+stone*.32;
     ao=.92+Math.min(.08,(height-.46)*.7);
     v=.61+a*.09+b*.10+d*.22+c*.32+stone*.64+e*.09;
     rough=.735-c*.19-d*.17-stone*.24;blue=1.025+d*.11;
    }else if(layer===1){
     let holes=Math.min(0,c*.5+d*.32+e*.63+.38);
     v=.716+b*.071+c*.10+a*.071+d*.11+holes;rough=.8+c*.2;ao=1+holes*1.8;
     height=c*.105+d*.175+holes*.83+a*.1;
    }else if(layer===2){
     let flip=(((x>>3)+(y>>3))&3)<2,u=(flip?x:y)&7,w=(flip?y:x)&7;
     let ridge=Math.sin((u+.5)*Math.PI/8);
     v=.32+ridge*.33+(flip?.14:0)+d*.104+(u%2)*.075;ao=.76+.22*ridge;
     rough=.23+.06*ridge+.08*Number(flip)+.068*d;metal=.24;
     height=.123*ridge+.023*Math.sin(w*.68)+.016*d;
    }else if(layer===3){
     v=.535+.08*c+.119*d+.109*e+.082*b+.093*a-.086*s;
     height=.093*d+.086*c+.084*e-.21*s;rough=.631+.11*e+.09*d;
    }else if(layer===4){
     height=d*.24+c*.3+e*.23;v=.62+c*.29+d*.23+a*.21+e*.27+b*.16;
     ao=.85+height*.34;green=1.03+c*.11;blue=.87+e*.21;rough=.91;
    }else if(layer===5){
     let brush=Math.sin(y*3.14159265*.5)*.029;
     v=.73+.087*c+.055*b+.052*d+brush+.195*s;
     height=.021*d+brush*.19-.124*s;rough=.325+.061*c+.092*b+brush+.15*s;metal=.944;
    }else{
     v=.734+.029*d+.023*c-.097*s;rough=.244+.022*a+.044*b+.033*d+.17*s;metal=.275;
     height=.018*d+.022*e-.085*s;
    }
    albedo[o]=byte(v);albedo[o+1]=byte(v*green);albedo[o+2]=byte(v*blue);albedo[o+3]=byte(ao);
    packed[o+2]=byte(rough);packed[o+3]=byte(metal);H[i]=height;
   }
   for(let i=0;i<N;i++){
    const o=4*(N*layer+i),row=i&65280;
    packed[o]=byte(.5+.47*(H[row+((i-1)&255)]-H[row+((i+1)&255)]));
    packed[o+1]=byte(.5+.47*(H[(i-256)&65535]-H[(i+256)&65535]));
   }
  }
  return stack={albedo,packed,dim,layers};
 }
 function canvas(w,h){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv;
 }
 // A handful of silhouettes are instanced with varying scale, hue and bearing.
 function foliage(){
  if(grove)return grove;
  const cv=canvas(2048,1024),ctx=cv.getContext('2d'),r=seeded(87113);
  const line=(x,y,u,v,w,c)=>{ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()};
  for(let k=0;k<8;k++){
   ctx.save();ctx.translate((k%4)*512,Math.floor(k/4)*512);ctx.beginPath();ctx.rect(4,2,504,509);ctx.clip();
   let pine=k<3,palm=k===7;
   for(let i=0;i<4;i++)line(246+i*4,512,255+i*2,palm?106:56,6,['#372e27','#443726','#584734','#776754'][i]);
   if(palm){
    for(let j=0;j<29;j++){
     let theta=j*2.4,l=95+r()*178,dx=Math.sin(theta)*l,h=70+r()*106,dy=130+r()*135;
     let px=255,py=107;
     for(let a=1;a<45;a++){
      let t=a/45,x=255+dx*t,y=108-2*h*t+dy*t*t+Math.cos(theta)*35*t;
      line(px,py,x,y,5-3*t,'#526038');
      for(let m of [-1,1])line(x,y,x+dx*.089+m*(8+r()*12),y+Math.sin(t*Math.PI)*(18+r()*24)+m*6,2.5,['#58612c','#34462a','#4d592e','#707437'][j%4]);
      px=x;py=y;
     }
    }
   }else{

    const branches=[],cx=255,variant=k%4;
    const count=pine?194:145;
    for(let i=0;i<count;i++){
     const az=i*2.39996+2*r(),t=(i+r())/count,side=Math.sin(az);
     const span=pine?(26+Math.pow(t,.83)*(k===1?119:175)):Math.sqrt(Math.max(0,1-(2*t-1)**2))*(k===5?147:190);
     const dx=side*span*(.62+.42*r()),x=cx+dx+14*Math.sin(t*10+variant);
     const y=(pine?24+361*t:43+306*t)+(pine?Math.abs(dx)*.19:dx*.09)+(r()-.5)*28;
     const h=pine?y-.04*Math.abs(dx):y+55+.19*Math.abs(dx);
     const baseX=cx+dx*.44,baseY=h*.42+y*.58+(pine?12:9);
     line(cx,h,baseX,baseY,1.86+2.1*r(),'#534331');line(baseX,baseY,x,y,1.1+r(),'#433b29');
     const radius=(pine?14+19*r():24+30*r())*(.77+.25*Math.sin(t*3.14));
     branches.push({x,y,radius,depth:.27*Math.cos(az)+r()*.4+.57,side});
    }
    branches.sort((a,b)=>a.depth-b.depth);
    const paint=new Array(48);
    for(let j=0;j<paint.length;j++){
     const v=.32+j*.035;
     paint[j]='rgb('+Math.floor((pine?57:69)*v)+','+Math.floor((pine?82:92)*v)+','+Math.floor((pine?59:46)*v)+')';
    }
    for(const {x,y,radius,depth,side} of branches){
     const lum=.49+.35*depth+(1-y/490)*.25+(x/512)*.11;
     for(let m=0;m<8;m++){
      const angle=2.4*m+.55*r(),dx=radius*.72*Math.cos(angle),dy=radius*.63*Math.sin(angle);
      const x0=x+dx,y0=y+dy+(pine?dx*side*.28:0);
      line(x,y,x0,y0,.82,pine?'#344135':'#3f4a2c');
      const light=lum*(.81+.38*r()-.21*dy/radius);
      for(let j=0;j<(pine?15:26);j++){
       const theta=r()*6.283,d=radius*(.05+.41*Math.sqrt(r())),u=Math.cos(theta)*d,v=Math.sin(theta)*d;
       const c=light*(.66+.62*r()-.41*v/radius),sz=(pine?3.2:2.24)+r()*(pine?5.8:3.81);
       ctx.fillStyle=paint[clamp(Math.round((c-.32)/.035),0,47)];
       ctx.beginPath();ctx.ellipse(x0+u,y0+v,sz*(pine?.273:.63),sz,pine?1.5+side*.43+r()*.8:angle+r(),0,6.283);ctx.fill();
      }
     }
    }
   }
   ctx.restore();
  }
  return grove=cv;
 }
 function crowd(){
  if(grandstand)return grandstand;
  const cv=canvas(1536,512),ctx=cv.getContext('2d'),r=seeded(321);
  const colors=['#121827','#404d6c','#c02d18','#efe5da','#262932','#a49590','#313645','#b43024','#bd8b32','#2b485c','#101420','#d2d5c9'];
  for(let j=0;j<16;j++){
   ctx.save();ctx.beginPath();ctx.rect(0,j*32,1536,32);ctx.clip();
   for(let i=0;i<64;i++){
    const x=i*24+2+r()*3,y=32*j+r()*5+3,b=14+r()*5;
    if(r()<.079)continue;
    const skin=['#c49b7e','#915c43','#e8c0a3','#b28169','#745340'][Math.floor(r()*5)];
    const shirt=colors[Math.floor(r()*colors.length)],pose=r();
    ctx.fillStyle=shirt;ctx.beginPath();ctx.roundRect(x,y+9,b,21,6);ctx.fill();
    ctx.fillStyle=skin;ctx.beginPath();ctx.ellipse(x+b*.5,y+6.8,4.4,5.5,0,0,6.29);ctx.fill();
    ctx.fillStyle=r()<.57?'#312b25':colors[Math.floor(r()*colors.length)];ctx.fillRect(x+b*.5-5,y+1,10,4);
    ctx.fillStyle='#10131b75';ctx.fillRect(x+1,y+12,4,17);
    if(pose>.61){
     ctx.fillStyle=skin;
     ctx.fillRect(x+b-2,y-3,3.4,18);
     if(pose>.81)ctx.fillRect(x-1,y-1,3.4,16);
     if(pose>.88){
      ctx.fillStyle='#232832';ctx.fillRect(x+b-3,y-3,5,7);
      ctx.fillStyle='#a2b0b4';ctx.fillRect(x+b-1,y-2,2,2);
     }
    }
   }
   ctx.restore();
  }
  return grandstand=cv;
 }
 return {materials,foliage,crowd};
})();
