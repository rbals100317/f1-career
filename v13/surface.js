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

// Independent, periodic material sources. The master exporter, WebGPU uploader
// and WebGL streamer use exactly this function. No image resizing or network IO.
Surface.names13='asphalt concrete kerb soil grass gravel sand rock bark foliage metal paint brick glass rubber plastic fabric cladding pitlane roadmark barrier'.split(' ');
Surface.bake13=function bake13(id,n){
 if(!Number.isInteger(id)||id<0||id>=21||n<64||n>4096||n&(n-1))throw RangeError('material');
 const k=n/4096,mask=n-1,len=n*n,PI=Math.PI,TAU=PI*2,abs=Math.abs,min=Math.min,max=Math.max,sqrt=Math.sqrt;
 let seed=(93313*(id+1)+207934)>>>0;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)/16777216;
 const byte=t=>t>255?255:t<0?0:(t+.5)|0, sat=x=>max(0,min(x,1));
 const edge=(a,b,v)=>{let u=sat((v-a)/(b-a));return u*u*(3-2*u)};
 const frac=u=>u-Math.floor(u),fold=u=>abs(frac(u)-.5);
 // sRGB, perceptual roughness, metal, gradient (metres scaled into samples).
 const [r,g,b,rough,metal,slope]=[
  [79,80,83,193,0,2.1],[168,164,157,190,0,1.5],[211,206,196,151,0,1.9],
  [126,99,71,219,0,2.7],[92,112,54,211,0,2.2],[155,146,130,200,0,3.7],
  [201,174,133,212,0,1.4],[126,124,114,219,0,3.8],[92,68,49,209,0,3.3],
  [68,110,48,151,0,2.4],[168,171,173,75,247,1.1],[186,191,197,66,46,.66],
  [155,82,60,207,0,2.65],[172,199,207,24,0,.44],[49,48,48,159,0,1.8],
  [77,82,88,133,0,.87],[153,156,165,180,0,1.52],[181,185,182,107,88,1.4],
  [145,145,143,147,0,1.48],[229,226,206,155,0,1.62],[195,192,184,133,0,1.81]
 ][id];
 const base=new Uint8Array(len*4),packed=new Uint8Array(len*4),height=new Uint8Array(len);
 // Each lattice wraps in both directions. Ridges, fibres, grains, marks and
 // joins below are generated independently of these broad colour variations.
 function lattice(cols,rows=cols){
  const m=cols-1,p=rows-1,table=new Float32Array(cols*rows);
  for(let i=0;i<table.length;i++)table[i]=rng()-.5;
  return (u,v)=>{
   let x=u*cols,y=v*rows,i=Math.floor(x),j=Math.floor(y),a=(j&p)*cols,b=((j+1)&p)*cols,h=i&m,l=(i+1)&m;
   x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y);
   return (table[a+h]*(1-x)+table[a+l]*x)*(1-y)+(table[b+h]*(1-x)+table[b+l]*x)*y;
  };
 }
 const cloud=lattice(8),patch=lattice(id===8?64:32,id===8?8:32),
       gran=lattice(id===8?256:128,id===8?32:128),micro=lattice(min(n,512),min(n,id===8?64:512));
 const streak=lattice(128,8),brush=lattice(8,min(n,2048));
 const scratch=new Uint8Array(len),hue=new Uint8Array(len);
 // Rasterise overlapping, anisotropic ellipses in a torus. Each mote has
 // individual orientation, elongation, value and a nonuniform edge profile.
 function deposits(count,size,spread,squeeze,style){
  for(let i=0;i<count;i++){
   const x=Math.floor(rng()*n),y=Math.floor(rng()*n),theta=rng()*TAU,cs=Math.cos(theta),sn=Math.sin(theta);
   const rx=max(1.1,k*(size+spread*rng()**2)),ry=max(.76,rx*squeeze*(.63+.58*rng()));
   const a=1/rx,b=1/ry,dx=Math.ceil(abs(cs)*rx+abs(sn)*ry),dy=Math.ceil(abs(sn)*rx+abs(cs)*ry);
   const pigment=rng()*192+32,top=117+138*rng(),curvature=((pigment%23)/23-.5)*.56;
   for(let j=-dy;j<=dy;j++)for(let t=-dx;t<=dx;t++){
    const u=(cs*t+sn*j)*a,v=(sn*t-cs*j)*b+curvature*(1-u*u);
    let d=1-u*u-v*v,s;
    if(d<-.21)continue;
    const q=((y+j)&mask)*n+((x+t)&mask);
    if(style===1){
     // The cross-section follows a bowed midrib. Fine veins turn towards
     // the tip; the layered pigment at the margins is darker than the midrib.
     const leaf=id===9,contour=1-abs(u)**(leaf?1.57:1.11)-abs(v)**(leaf?1.48:1.23);
     if(contour<=0)continue;
     const vein=leaf?.052*Math.cos(49*(u-.36*abs(v))):0;
     s=min(1,contour*5)*(.68+.14*u+.19*(1-abs(v))+vein);
    }else{
     if(style===2||id===3||id===19||id===2){
      // Crop against several differently oriented fracture planes.
      const bevel=abs(u*.93+v*(.58+curvature))+.14*abs(v);
      const facet=abs(v-u*.44)+.21*abs(u);
      d=min(d,1.02-bevel,.948-facet,.86+curvature*.46-u);
     }
     if(d<=0)continue;
     s=style===2?min(1,d*4)*(.71+.22*abs(v)+.069*u):sqrt(d);
    }
    if(style===1||scratch[q]<top*s){scratch[q]=top*s;hue[q]=pigment}
   }
  }
 }
 function scores(count,l,angle){
  for(let i=0;i<count;i++){
   let x=rng()*n,y=rng()*n,th=angle*(rng()-.5),a=Math.cos(th),b=Math.sin(th),m=max(1,l*k*(.18+rng()**2));
   let c=34+221*rng();
   for(let j=0;j<m;j++){
    let t=(Math.floor(y)&mask)*n+(Math.floor(x)&mask);
    scratch[t]=max(scratch[t],c*Math.sin(PI*j/m));x+=a;y+=b;
   }
  }
 }
 if(id===0){deposits(min(365000,len/5),1.4,5.84,.77,2);deposits(min(570000,len/3),.6,1.55,.97,0)}
 if(id===1||id===18)deposits(min(60000,len/34),.73,4.2,.71,0);
 if(id===2||id===19){deposits(min(21000,len/63),.72,17.8,.42,0);scores(910,185,.55)}
 if(id===3){deposits(min(120000,len/10),1.9,14,.62,0);scores(1200,48,TAU)}
 if(id===4)deposits(min(232000,len/4),10,52,.087,1);
 if(id===6)deposits(min(290000,len/4),.48,1.8,.96,0);
 if(id===9)deposits(min(37000,len/25),13,49,.43,1);
 if(id===10||id===11||id===13||id===14||id===15||id===17||id===20)scores(id===10?2500:600,310,id===14?.36:id===10?.073:TAU);
 const cx=new Float32Array(65536),cy=new Float32Array(65536),cz=new Float32Array(65536);
 for(let i=0;i<65536;i++){cx[i]=.105+.79*rng();cy[i]=.105+.79*rng();cz[i]=rng()-.5}
 const idx=(x,y,m)=>((x&m)<<8)+(y&m);
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
  let u=(x+.5)/n,v=(y+.5)/n,l=cloud(u,v),a=patch(u,v),p=gran(u,v),d=micro(u,v),f=rng()-.5;
  const s=scratch[i]/255,t=hue[i]/255-.5,e=f*.64+d*.36;
  let gain=1,red=0,green=0,blue=0,h=.52,rr=rough,mm=metal;
  switch(id){
   case 0:{ // Bound aggregate, exposed facets and tar-filled cavities.
    const stone=max(0,s*(.93+.31*p+.21*d)-.081*abs(f)),pit=max(0,-d-.19+f*.34);
    h=.394+stone*.391+e*.186+.067*p-.44*pit;
    gain=.892+l*.15+a*.092+p*.15+e*.32+stone*(.53+t*1.23)-pit*.54;
    red=t*stone*19;blue=-red*.74;rr+=18*e+31*pit-stone*(34+t*43);
    break;
   }
   case 1:case 18:{
    const dust=l*.081+a*.075+p*.086+d*.051;
    const wiped=brush(u,v)*.048, stain=id===18?edge(.19,.46,streak(u,v)+d*.17)*.083:0;
    gain=1+dust+wiped+e*.084-s*.44-stain;
    h+=d*.091+e*.106+wiped-s*.316+p*.09;rr+=dust*66+e*44+23*s-stain*310;
    break;
   }
   case 2:case 19:{
    const chip=edge(.19,.51,s+d*.57+a*.26+e*.26),bead=edge(.33,.44,e+d*.21);
    h+=.082*e+.083*d+bead*.088-chip*.293;
    gain=1-.35*chip+l*.081+a*.064+.10*e+.057*bead;
    red-=chip*8;blue+=chip*11;rr+=chip*54-bead*71+d*32;
    break;
   }
   case 3:{
    const mound=a*.33+p*.28+d*.23;
    gain=1+l*.27+mound+.31*e+s*(.44+t);
    h+=mound*.69+d*.093+e*.127+s*.31;
    green+=5*(p+t);blue+=8*t*s;rr+=f*24-s*32;
    break;
   }
   case 4:case 9:{
    let plant=id===9;
    const blade=s*(.68+t*.55),stalk=edge(.68,.98,s)*.073;
    h=.31+blade*.57+.132*p+.096*e+stalk;
    gain=.58+.72*s+.48*t*s+stalk+l*.376+a*.31+e*.26;
    red+=(plant?11:28)*t*s+19*l;green+=a*21;blue-=t*s*14;
    rr+=e*37+18*p-57*s;
    break;
   }
   case 5:case 7:{ // Fractured stones: first and second nearest sites in periodic Voronoi cells.
    const large=id===7,cells=large?8:128;
    let X=u*cells+(large?a*.39+p*.168+d*.049:p*.34+d*.171+f*.024),
        Y=v*cells+(large?l*.59+a*.239+p*.107-d*.056:l*.31+d*.23-f*.037);
    let m=Math.floor(X),q=Math.floor(Y),first=1e4,next=1e4,key=0;
    for(let j=q-1;j<=q+1;j++)for(let w=m-1;w<=m+1;w++){
     let pt=idx(w,j,cells-1),dx=X-w-cx[pt],dy=Y-j-cy[pt],dd=dx*dx+dy*dy;
     if(dd<first){next=first;first=dd;key=pt}else if(dd<next)next=dd;
    }
    let face=cz[key],gap=sqrt(next)-sqrt(first),crack=1-edge(0,large?.034:.134,gap);
    let relief=edge(.0,large?.14:.39,gap)*(.257+.181*face)-.3*crack;
    if(!large)relief-=edge(.39,.91,first)*.167+max(0,d-.23)*.32;
    else relief+=.075*Math.sin(TAU*(v*53+3.19*l+.28*a))+.061*d;
    gain=.919+.41*face+relief*.58+.17*l+.17*a+.12*p+.17*e-.15*crack;
    red=12*face;blue=-16*face;h=.347+relief+.092*face+.125*p+.113*d+.104*e+(large?.22:.088)*a;
    rr+=f*22-36*relief+21*crack;
    break;
   }
   case 6:{
    const drift=Math.sin(TAU*(v*23+2.06*l+.37*a+.086*p)),peak=drift*.097;
    h+=peak+p*.091+e*.207+s*.136;gain=1+l*.09+peak*.57+e*.25+s*t*.57;
    rr+=e*33+s*21;
    break;
   }
   case 8:{
    const ridge=abs(gran(u+.008*l+.004*a+.0013*d+.00048*f,v)),cut=1-edge(.0,.128,ridge+d*.097);
    const fibre=micro(u+.002*a+.001*l,v+.022*p);
    h+=a*.36+ridge*.34-.29*cut+d*.25+.137*e+fibre*.19;
    gain=1+.45*a+.24*l+.39*d-.38*cut+.25*e+fibre*.32;
    red+=l*16;green+=a*12;rr+=e*33+27*cut;
    break;
   }
   case 10:{
    const stria=brush(u,v)+Math.sin(v*TAU*min(1371,n/4))*.23;
    gain=1+.131*stria+.077*e+.064*l+s*.16;
    h+=.041*stria+.041*e-s*.105;
    rr+=52*stria+21*a+s*71;
    break;
   }
   case 11:case 13:case 15:{
    const glass=id===13,plastic=id===15;
    const dust=.29*d+.32*p+.23*a+.18*e;
    const peel=(glass?.0042:plastic?.109:.036)*(d+e);
    h+=peel-(glass?.029:.064)*s+.029*l;
    gain=1+.056*dust+.042*l+(glass?.008:.039)*e+s*.16;
    rr+=27*dust+54*s+11*l;
    break;
   }
   case 12:{
    const row=Math.floor(v*16),jx=u*8+(row%2)*.5,jy=v*16;
    const edgeDist=min((.5-fold(jx))*2,.5-fold(jy))+.023*d+.013*p+.009*f;
    const clay=edge(.023,.061,edgeDist),color=cz[idx(Math.floor(jx),row,7)];
    const value=clay*(.18*color+.23*p+.14*e+.18*a+.12*l);
    gain=1+value+.11*e;
    red+=(1-clay)*4;green+=(1-clay)*69;blue+=(1-clay)*76;
    h=.182+clay*.414+.081*e+.103*p+.098*d;rr+=29*e-17*clay;
    break;
   }
   case 14:{
    const grain=brush(u,v+.0011*d),smear=streak(v,u);
    gain=1+.27*grain+.094*smear+.12*l+.18*e+.35*s;
    h+=grain*.064+d*.063+e*.084-s*.162;
    rr+=38*grain+19*l-41*s;
    break;
   }
   case 16:{
    const periods=min(256,n/8),U=u*periods+.493,V=v*periods+.493;
    const pick=((Math.floor(U)+Math.floor(V))&3)<2;
    const main=pick?U:V,aux=pick?V:U,thread=Math.sin(PI*frac(main));
    const hair=Math.sin(TAU*(main*5+aux))*.032;
    h=.265+.322*thread+.063*f+hair+.044*Math.cos(PI*(aux+main));
    gain=.841+.302*thread+.11*e+hair+(pick?.059:-.059)+l*.09;
    rr+=21*f-35*thread;
    break;
   }
   case 17:case 20:{
    const barrier=id===20,panel=barrier?4:2,xx=fold(u*panel),yy=fold(v*2);
    const seam=edge(.485,.498,barrier?xx:max(xx,yy));
    const fastener=1-edge(.006,.012,sqrt((xx-.446)**2+(yy-.433)**2));
    const dirt=streak(u,v),scuff=barrier?edge(.14,.377,brush(u,v)+a*.31)*edge(.5,.26,fold(v))*.16:0;
    h+=.053*e-.166*seam+.107*fastener-.11*s;
    gain=1+.05*l+.034*d+.054*dirt-.55*seam-.26*fastener-scuff-.13*s;
    rr+=23*e+31*seam+27*s+41*scuff;mm+=165*fastener;
    break;
   }
  }
  let out=i*4;
  base[out]=byte(r*gain+red);base[out+1]=byte(g*gain+green);base[out+2]=byte(b*gain+blue);
  packed[out+2]=byte(rr);packed[out+3]=byte(mm);
  height[i]=max(1,byte(h*255));
 }
 // Central differences use wrapped neighbours. A wider stencil catches
 // occlusion in the recesses even when the immediate slope is small.
 const rad=max(1,Math.round(6*k));
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
  const row=y*n,L=height[row+((x-1)&mask)],R=height[row+((x+1)&mask)],
   U=height[((y-1)&mask)*n+x],D=height[((y+1)&mask)*n+x];
  const scale=slope/255,dx=(L-R)*scale,dy=(D-U)*scale,inv=127.5/sqrt(1+dx*dx+dy*dy);
  const out=4*i;
  packed[out]=byte(127.5+dx*inv);packed[out+1]=byte(127.5+dy*inv);
  const ring=height[row+((x-rad)&mask)]+height[row+((x+rad)&mask)]+height[((y-rad)&mask)*n+x]+height[((y+rad)&mask)*n+x];
  base[out+3]=byte(255-max(0,(ring+L+R+U+D)/8-height[i])*slope*.55);
 }
 return {id,n,base,packed,height};
};

// Generate and downsample off the main thread. Only one upload job may be
// outstanding, with ownership transferred via postMessage (no copy).
Surface.batch13=function batch13(size,ids,consume,withMips=false){
 let worker=null,resolve,url,ended=false,index=0;
 const done=new Promise(r=>resolve=r);
 const stop=(ok=false)=>{
  if(ended)return;ended=true;
  worker?.terminate();worker=null;
  if(url)URL.revokeObjectURL(url);
  resolve(!!ok);
 };
 const next=()=>{
  if(ended)return;
  if(index===ids.length)return stop(true);
  const arg=ids[index++],[id,n]=Array.isArray(arg)?arg:[arg,size];
  worker.postMessage({id,n,withMips});
 };
 function run({data:{id,n,withMips}}){
  const {base,packed}=bake13(id,n);
  const response={id,n,base,packed},transfer=[base.buffer,packed.buffer];
  if(withMips){
   response.mips=[];
   for(const src of [base,packed]){
    const chain=[src];
    for(let m=n;m>1;m>>=1){
     const from=chain[chain.length-1],to=new Uint8Array(m*m);
     for(let y=0,o=0;y<m;y+=2)for(let x=0;x<m;x+=2){
      const j=(y*m+x)*4,stride=4*m;
      for(let c=j;c<j+4;c++)to[o++]=(from[c]+from[c+4]+from[c+stride]+from[c+stride+4]+2)>>2;
     }
     chain.push(to);transfer.push(to.buffer);
    }
    response.mips.push(chain);
   }
  }
  self.postMessage(response,transfer);
 }
 try{
  const code="'use strict';const bake13="+Surface.bake13.toString()+";onmessage="+run.toString();
  url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  worker=new Worker(url);
  worker.onmessage=({data})=>{if(!ended)Promise.resolve().then(()=>consume(data)).then(next,()=>stop(false))};
  worker.onerror=()=>stop(false);next();
 }catch(e){stop(false)}
 return {stop:()=>stop(false),done};
};
Surface.stream13=function stream13(g,quality,s,alloc,stats){
 const A=g.TEXTURE_2D_ARRAY,studio=!!s.garage,enabled=quality>=2&&typeof Worker!=='undefined';
 const size=enabled?(quality>=3?512:256):1;
 const hero=enabled&&(!studio||quality>=4&&s.photo9)?Math.min(quality>=3?4096:2048,g.getParameter(g.MAX_TEXTURE_SIZE)):1;
 const ground=[0,2,1,4,6,19,4,5];
 function target(){
  if(studio)return 11;
  if(s.photo9&&s.photo9.radius<455)return 11;
  if(s.me?.pit)return 18;
  // Match the physical footprint under both axles. Transient single-wheel
  // kerb contact must not redirect a running upload to another material.
  const wheels=s.me?.wheels;
  if(wheels&&wheels.length===4){
   const id=wheels[0].ground;
   if(id>0&&wheels[1].ground===id&&wheels[2].ground===id&&wheels[3].ground===id)return ground[id]??0;
  }
  return 0;
 }
 // The two arrays are always complete. Slot 15 in the film pass is a 2D
 // sampler, so it does not evict this slot's 2D_ARRAY binding.
 const ext=g.getExtension('EXT_texture_filter_anisotropic');
 function make(slot,n,layers){
  const texture=alloc('Texture');
  g.activeTexture(g.TEXTURE0+slot);g.bindTexture(A,texture);
  g.texStorage3D(A,Math.log2(n)+1,g.RGBA8,n,n,layers);
  g.texParameteri(A,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(A,g.TEXTURE_MAG_FILTER,g.LINEAR);
  if(ext&&n>1)g.texParameterf(A,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(n>512?8:2,g.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  const mem=((4*n*n-1)/3)*layers*4/1048576;
  stats.textureMiB+=mem;
  return {texture,slot,n,mem};
 }
 const bank=make(13,size,enabled?42:1),near=make(15,hero,hero>1?2:1);
 const metrics=stats.materials13={bank:size,near:hero,MiB:bank.mem+near.mem,ready:0,worker:0,bytes:0,peakUpload:0,peakMs:0,focus:-1};
 let ready=0,stopped=false,focus=-1,progress=0,pending=null,active=null;
 const queue=studio?[11,14,10,16,13,15]:[0,2,19,14,4,5,18,1,20,6,11,10,16,3,8,9,7,17,12,13,15];
 const send=data=>new Promise(resolve=>{
  if(stopped)return resolve();
  pending={data,resolve,plane:0,level:0,row:0};
 });
 function run(list){
  const job=active=Surface.batch13(size,list,send,true);
  metrics.worker=1;
  job.done.then(ok=>{if(job===active){metrics.worker=0;active=null;if(!ok&&!stopped)metrics.failed=true}});
 }
 if(enabled){
  if(hero>1)queue.push([target(),hero]);
  run(queue);
 }
 function stop(){
  stopped=true;active?.stop();active=null;metrics.worker=0;pending?.resolve();pending=null;
 }
 let wanted=0,changed=0,lastJob=0;
 function pump(){
  if(stopped||!enabled)return;
  const now=performance.now();
  if(hero>1){
   // The focal material is stable for at least two seconds. A single high
   // resolution slot is reused instead of allocating 21 full 4K arrays.
   const view=target();
   if(view!==wanted){changed=now;wanted=view}
   if(!active&&wanted!==focus&&!metrics.failed&&now-changed>2000&&now-lastJob>11500){
    lastJob=now;run([[wanted,hero]]);
   }
  }
  if(focus>=0)progress=Math.min(1,progress+.027);
  if(!pending)return;
  const item=pending,{n,id,mips}=item.data,hi=n===hero,slot=hi?near:bank;
  if(hi&&focus!==-1){focus=-1;progress=0;metrics.focus=-1}
  g.activeTexture(g.TEXTURE0+slot.slot);g.bindTexture(A,slot.texture);
  const limit=1048576;let bytes=0;
  while(bytes<limit&&item.plane<2){
   const w=n>>item.level,layer=item.plane+(hi?0:id*2),stride=w*4;
   const rows=Math.min(w-item.row,Math.floor((limit-bytes)/stride));
   if(!rows)break;
   const arr=mips[item.plane][item.level];
   g.texSubImage3D(A,item.level,0,item.row,layer,w,rows,1,g.RGBA,g.UNSIGNED_BYTE,arr,item.row*stride);
   bytes+=rows*stride;item.row+=rows;
   if(item.row>=w){item.row=0;item.level++;if(w===1){item.plane++;item.level=0}}
  }
  metrics.bytes+=bytes;metrics.peakUpload=Math.max(metrics.peakUpload,bytes);
  metrics.peakMs=Math.max(metrics.peakMs,performance.now()-now);
  if(item.plane===2){
   if(hi){focus=id;progress=0;metrics.focus=id}
   else{ready|=1<<id;metrics.ready++}
   pending=null;item.resolve();
  }
 }
 function bind(u){
  if(u.bankMask13)g.uniform1i(u.bankMask13,ready);
  if(u.focus13)g.uniform2f(u.focus13,focus,progress);
 }
 return {stop,pump,bind};
};
