'use strict';
// Runtime vector artwork. The sheet is keyed by constructor, never by the car's grid slot.
globalThis.Detail12=(()=>{
 const plates=[
 ['McLaren','PAPAYA','MCL60','NOR','PIA'],['Ferrari','MARANELLO','SF-23','LEC','SAI'],
 ['ORACLE','Red Bull','RB19','VER','PER'],['PETRONAS','AMG','W14','RUS','HAM'],
 ['WILLIAMS','RACING','FW45','ALB','SAR'],['cognizant','aramco','AMR23','ALO','STR'],
 ['HAAS','HAAS','VF-23','HUL','MAG'],['ALPHATAURI','SCUDERIA','AT04','TSU','DEV'],
 ['BWT','ALPINE','A523','GAS','OCO'],['Alfa Romeo','MILANO','C43','BOT','ZHO']];
 // One shared distance-filtered atlas. Each row uses different type widths and weights.
 const families=['Arial','Georgia','Arial','Arial','Arial','Arial','Arial','Arial','Arial','Georgia'];
 function print(quality,opts){
  const atlas=document.createElement('canvas');
  atlas.width=atlas.height=quality>=3?4096:quality===2?2048:1024;
  const c=atlas.getContext('2d'),k=atlas.width/4096;
  c.scale(k,k);c.textAlign='center';c.textBaseline='middle';c.fillStyle='black';c.fillRect(0,0,4096,4096);
  function label(str,x,y,w,h,typ='bold',font='Arial',color='white'){
   c.save();c.translate(x,y);c.fillStyle=color;c.font=typ+' '+h+'px '+font;
   c.scale(Math.min(w/(c.measureText(str).width||1),2.45),1);c.fillText(str,0,h*.045);c.restore();
  }
  for(let i=0;i<10;i++){
   const [main,back,code,one,two]=plates[i],italic=[0,6,8,9].includes(i)?'italic 900':'900';
   const y=i*352;
   label(main,1080,y+173,2040,336,italic,families[i]);
   label(back,3136,y+119,1800,258,italic,families[i]);
   label('APX    /    '+code+'     ·     2 0 2 3',3110,y+292,1190,72,'bold','Consolas');
   label(one,162+i*408,3918,240,100,'bold');label(two,162+i*408,4028,240,100,'bold');
  }
  for(let i=0;i<10;i++)label(''+i,120+238*i,3683,195,330,'italic 900');
  // Service labels have actual transparent surroundings: black is unprinted in the shader.
  c.lineWidth=10;c.strokeStyle='#fff';c.beginPath();c.moveTo(2420,3750);c.lineTo(2528,3550);c.lineTo(2636,3750);c.closePath();c.stroke();
  c.fillStyle='white';c.fill(new Path2D('M2530 3600 L2495 3675 L2522 3675 L2510 3720 L2564 3652 L2537 3652 L2555 3600 Z'));
  label('HV     ISOLATE',2930,3628,490,74);label('PULL   ▸',2920,3710,454,74);
  label((opts?.code||opts?.name||'YOU').toString().slice(0,3).toUpperCase(),3626,3673,273,107,'bold');
  label('RIC',3853,3570,208,83);label('LAW',3853,3774,208,83);
  return atlas;
 }
 // Calculate a periodic heightfield from independent angular grains. The high tier
 // has 4x more samples and 4x more aggregates than the 2K tier.
 function bake(){
  self.onmessage=e=>{
   const n=e.data,m=n-1,pixels=new Uint8Array(n*n);
   let seed=448793;
   const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)/16777216;
   for(let i=0;i<pixels.length;i++)pixels[i]=56+r()*64;
   for(let i=0;i<n*n/17;i++){
    const x=r()*n|0,y=r()*n|0,size=1+r()**3*4,ratio=.42+r()*.52,rot=r()*6.283,cs=Math.cos(rot),sn=Math.sin(rot),v=44+r()*121;
    for(let j=-Math.floor(size);j<=size;j++)for(let k=-Math.floor(size);k<=size;k++){
     const a=(cs*k+sn*j),b=(sn*k-cs*j)/ratio,fall=1-(a*a+b*b)/(size*size);
     if(fall>0){const l=((j+y)&m)*n+((x+k)&m);pixels[l]=Math.min(254,pixels[l]*.62+fall*v)}
    }
   }
   self.postMessage(pixels,[pixels.buffer]);
  };
 }
 let job=null,top=0,source=null;
 function get(n){
  if(source&&top>=n)return Promise.resolve(source);
  if(job)return job.then(a=>top>=n||!a?a:get(n));
  if(typeof Worker==='undefined')return Promise.resolve(null);
  return job=new Promise(done=>{
   let worker,url;
   function finish(arr){if(worker)worker.terminate();if(url)URL.revokeObjectURL(url);if(arr){source=arr;top=n}done(arr)}
   try{url=URL.createObjectURL(new Blob(['('+bake.toString()+')()'],{type:'text/javascript'}));
    worker=new Worker(url);worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish(null);worker.postMessage(n)
   }catch(e){finish(null)}
  }).finally(()=>{job=null});
 }
 function surfaces(g,quality,studio,alloc,stats){
  const T=g.TEXTURE_2D,tex=alloc('Texture');g.activeTexture(g.TEXTURE0+12);g.bindTexture(T,tex);
  let n=studio||quality<2?1:quality===2?2048:4096;
  if(n>g.getParameter(g.MAX_TEXTURE_SIZE)||!g.texStorage2D)n=1;
  g.texStorage2D(T,1+Math.log2(n),g.R8,n,n);
  g.texParameteri(T,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(T,g.TEXTURE_MAG_FILTER,g.LINEAR);
  let data,row=0,strength=0;
  if(n>1)get(n).then(a=>{if(a)data=a});
  stats.textureMiB+=n*n/786432;
  // A frame uploads at most 512 KiB, switched in only once all rows have arrived.
  return function pump(){
   if(row===n){strength=Math.min(1,strength+.064);return strength}
   if(!data)return 0;
   g.activeTexture(g.TEXTURE0+12);g.bindTexture(T,tex);
   const stride=524288/n,lines=Math.min(stride,n-row);
   if(data.length===n*n)g.texSubImage2D(T,0,0,row,n,lines,g.RED,g.UNSIGNED_BYTE,data,row*n);
   else {const sub=new Uint8Array(lines*n);
    for(let i=0;i<lines;i++)sub.set(data.subarray(2*n*(i+row),2*n*(i+row)+n),i*n);
    g.texSubImage2D(T,0,0,row,n,lines,g.RED,g.UNSIGNED_BYTE,sub)}
   row+=lines;
   if(row===n){g.generateMipmap(T);stats.grain12=n;data=null}
   return 0;
  }
 }
 return {print,surfaces};
})();
