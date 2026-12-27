"use strict";
(()=>{
 const $=id=>document.getElementById(id),team=$('team'),round=$('round'),cv=$('preview'),lod=$('levels'),note=$('notice'),files=$('files'),go=$('build'),links=[];
 const poses=[[-.84,.24],[-1.57,.06],[2.31,.23],[-1.57,1.56],[1.57,-1.56]];
 let orbit=poses[0].slice(),zoom=1,renderer,busy=false;
 for(const [i,t]of Grid.teams.entries())team.add(new Option(t.en+' · '+Engineering.teams[i][0],i));
 for(const t of Grid.circuits)round.add(new Option(String(t.i+1).padStart(2,'0')+'　'+t.city,t.i));
 const params=new URLSearchParams(location.search);
 team.value=/^[0-9]$/.test(params.get('team'))?params.get('team'):'2';
 round.value=/^([0-9]|1[0-9]|2[01])$/.test(params.get('round'))?params.get('round'):'0';
 const opts={garage:true,t:Grid.circuits[0],opts:{paint:0,number:27},time:0,cars:[]};
 function draw(){
  if(busy)return;
  const k=+team.value,t=Grid.circuits[+round.value],cfg=Engineering.setup({}),design=Engineering.profile(k,t,cfg);
  $('name').textContent=design.name;
  const level=lod.value==='all'?0:+lod.value;
  try{
   renderer??=RaceView.init(cv,opts,2);
   if(renderer?.kind!=='3D')throw Error('WebGL 2 미지원');
   renderer.studio(k,0,...orbit,design,cfg,{team:k,tire:1,player:true,design,cfg,meshLevel:level},zoom);
   $('label').textContent=t.code+'　/　'+design.update+'　·　'+(level<0?'MASTER':'LOD '+level);
  }catch(e){$('label').textContent='미리보기 오류 · '+e.message}
 }
 function clear(){
  for(const url of links)URL.revokeObjectURL(url);
  files.replaceChildren();links.length=0;note.textContent='';
 }
 for(const el of [team,round,lod])el.onchange=()=>{clear();draw()};
 document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{orbit=poses[i].slice();zoom=1;draw()});
 cv.onpointerdown=e=>cv.setPointerCapture(e.pointerId);
 cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId)){orbit[0]+=e.movementX*.011;orbit[1]=Grid.clamp(orbit[1]+e.movementY*.01,-1.56,1.56);draw()}};
 cv.onwheel=e=>{e.preventDefault();zoom=Grid.clamp(zoom*Math.exp(-e.deltaY*.001),.56,3.7);draw()};
 go.onclick=async()=>{
  if(busy)return;
  clear();busy=true;
  const levels=lod.value==='all'?[0,1,2,3,4,5]:[+lod.value];
  go.disabled=team.disabled=round.disabled=lod.disabled=true;
  note.textContent='모델을 생성하고 있어…';
  try{
   await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)));
   await AssetWorkshop121(+team.value,1+Number(round.value),levels,(name,bytes)=>{
    const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));links.push(url);
    const a=document.createElement('a'),size=document.createElement('small');
    a.href=url;a.download=name;a.textContent=name+'　';size.textContent=(bytes.length/1048576).toFixed(2)+' MiB ↓';a.append(size);files.append(a);
    note.textContent=links.length+' / '+levels.length+' 준비됨';
   });
   note.textContent='아래 파일을 눌러 저장해 줘.';
  }catch(e){note.textContent='생성 중단 · '+e.message}
  finally{busy=false;go.disabled=team.disabled=round.disabled=lod.disabled=false}
 };
 window.addEventListener('resize',draw);draw();
})();