"use strict";
// Hub dimensions in metres. Design controls describe shapes, not proprietary measurements.
globalThis.Engineering=(()=>{
 const {clamp}=Grid;
 const rb=['RB19',1,0,1.13,.088,.13,.83,.91,1.03,1.014];
 const teams=[
  ['MCL60',1,1,1.02,.078,.074,.96,.82,1.008,1.003],
  ['SF-23',0,1,1.15,.022,.165,1.07,.87,1.005,1.002],
  rb,
  ['W14',0,1,.56,.046,.028,1.06,1.10,1.015,.997],
  ['FW45',0,1,.92,.044,.047,.87,.99,.975,1.018],
  ['AMR23',0,1,1.09,.104,.168,.9,1.07,1.014,.986],
  ['VF-23',0,1,1.16,.043,.125,1.09,.75,.968,.992],
  ['AT04',0,0,.94,.083,.064,1.03,.9,.984,.996],
  ['A523',0,0,1.06,.076,.119,.9,.74,.994,1.003],
  ['C43',0,0,.96,.058,.043,.81,.93,.983,1.005]
 ];
 // front/rear pull rod, pod width, undercut, channel depth, nose width, fin height, floor and wake efficiency.
 const ranges=[
 ['fw','프론트윙','°',10,34,1,22],['rw','리어윙','°',10,34,1,22],
 ['front','전륜 차고','mm',24,55,1,38],['rear','후륜 차고','mm',32,75,1,53],
 ['spring','스프링','N/mm',150,390,5,255],['bump','압축 감쇠','N·s/m',1500,6000,50,3350],
 ['release','신장 감쇠','N·s/m',1900,7600,100,4600],['arb','안티롤바','N/mm',0,130,5,45],
 ['camber','캠버','°',-4,-1,.1,-2.8],['toe','토인','°',-.2,.35,.01,.06],
 ['psiF','전륜 압력','psi',20,27,.1,23],['psiR','후륜 압력','psi',18,25,.1,21],
 ['bias','전륜 제동 배분','%',50,65,1,55],['brake','제동 압력','%',70,110,1,100],
 ['diff','차동 잠금','%',15,100,1,62],['coast','엔진 브레이크','%',0,100,1,46],
 ['duct','냉각구 개도','%',20,100,1,65],['strategy','ERS 전략','',0,2,1,1],
 ['fuel','출발 연료','kg',0,110,.5,0]];
 function setup(opts,base=0){
  const a={};
  for(const [k,,,l,h,,v]of ranges)a[k]=clamp(Number.isFinite(opts?.[k])?opts[k]:v+(k==='fw'||k==='rw'?base*6:0),l,h);
  return a;
 }
 return {ranges,teams,setup};
})();
