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
 // Visual fits of the public photographs, in metres. These are NOT team measurements.
 // wheelbase, half-track F/R, inlet height/width, shoulder, nose tip z, bridges, louvres, floor lips, diffuser rake, wheel cut
 const forms=[
 [3.57,.837,.796,.155,.30,.68,2.61,2,7,3,.08,.75],
 [3.59,.841,.794,.160,.34,.69,2.74,1,9,4,.06,.91],
 [3.58,.842,.795,.118,.36,.675,2.66,2,5,4,.10,.84],
 [3.60,.839,.795,.268,.18,.71,2.70,1,11,3,.07,.79],
 [3.58,.84,.797,.165,.32,.64,2.64,2,6,2,.06,.85],
 [3.57,.841,.794,.132,.35,.70,2.62,2,8,4,.09,.78],
 [3.58,.84,.795,.18,.33,.68,2.73,1,8,3,.065,.9],
 [3.56,.841,.796,.176,.31,.655,2.68,1,6,3,.086,.82],
 [3.58,.839,.796,.142,.34,.675,2.64,2,7,4,.09,.88],
 [3.57,.837,.794,.156,.33,.665,2.60,2,5,3,.08,.76]];
 // Total section widths (F/R) of 355/450 mm at the widest sidewall, within the Art. 10.8 envelope.
 for(const form of forms){form[1]-=.023;form[2]-=.022}
 // Shape stations for each car. Values are visual estimates in metres, arranged in Grid.teams order.
 // waist taper, shoulder fall, trough centre, lip reach, cover flare, front-wing rise, nose rake, sidepod shoulder bulge.
 const bodySections=[
 [.081,.057,.551,.048,.025,.012,.013,.016], [.023,-.031,.59,.009,.045,-.014,.002,.031],
 [.102,.064,.492,.102,-.006,.016,-.014,.004],[-.038,-.024,.445,-.064,.065,-.011,.009,-.03],
 [.094,.043,.525,.023,.009,.021,-.004,.012],[.037,.029,.518,.072,.033,.005,-.022,.026],
 [.015,-.014,.585,.015,.041,-.009,.021,.012],[.069,.04,.541,.033,.017,.008,-.009,.015],
 [.078,.034,.525,.082,.021,.019,-.016,.028],[.107,.06,.463,.044,-.011,.025,.017,.006]];
 const packNames=['저다운포스','중간 다운포스','고다운포스'];
 // Installed career parts are applied to the draw buffer only, preventing
 // repeated studio redraws or saved designs from accumulating the offset.
 function fitted(target,offset,parts,aero=parts?.[1]){
  if(!parts)return;
  const value=i=>clamp(Number.isFinite(parts[i])?parts[i]:0,0,5);
  target[offset+4]+=.003*value(0);
  target[offset+5]+=.0036*clamp(Number.isFinite(aero)?aero:0,0,5);
  target[offset+6]-=.0018*value(2);
  target[offset+7]+=.0016*value(3);
 }
 function profile(id,t,cfg,force){
  const a=teams[id].slice(),f=forms[id].slice(),i=t.i??0,sections=bodySections[id].slice();
  let update='기본 사양';
  if(id===0&&i>=3){f[9]=4;f[10]=.092;update='AZE · 플로어'}
  if(id===2&&i>=3){a[4]=.097;f.splice(3,2,.109,.369);update='AZE · 인렛'}
  if(id===3&&i>=5){a.splice(3,3,1.01,.073,.076);f.splice(3,2,.157,.307);f[8]=7;update='MON · 와이드 포드'}
  if(id===1&&i>=6){a.splice(3,3,1.10,.057,.09);f[8]=6;update='ESP · 다운워시'}
  if(id===0&&i>=8){a.splice(3,3,1.112,.099,.122);f.splice(3,2,.123,.36);update='AUT · 인렛 / 플로어'}
  if(id===0&&i>=9){sections[5]=-.003;sections[6]=-.001;update='GBR · 프런트윙'}
  if(id===0&&i>=14){a.splice(3,3,1.08,.11,.141);f.splice(3,3,.111,.362,.709);sections.splice(0,4,.094,.047,.513,.082);f[8]=6;update='SGP · 냉각 채널'}
  if(id===2&&i>=10){f.splice(3,2,.101,.373);a[4]=.109;update='HUN · 슬림 인렛'}
  if(id===5&&i>=7){a[4]=.119;a[5]=.184;f[8]=6;update='CAN · 상단 채널'}
  if(id===4&&i>=7){a[3]=1.03;a[4]=.073;f[9]=3;update='CAN · 입구와 플로어'}
  if(id===8&&i>=12){a[4]=.095;f[8]=6;update='NED · 냉각 출구'}
  if(id===8&&i>=14){f[5]=.689;f[9]=5;sections[3]=.098;update='SGP · 플로어 입구'}
  if(id===7&&i>=14){a[3]=1.055;a[5]=.092;f[9]=4;update='SGP · 플로어'}
  if(id===9&&i>=14){a[4]=.082;f[9]=4;update='SGP · 플로어 엣지'}
  if(id===6&&i>=17){a.splice(3,3,1.07,.083,.094);f[8]=5;update='USA · 사이드포드'}
  if(id===3&&i>=11){f.splice(3,2,.179,.334);sections[7]=.015;f[9]=4;update='BEL · 냉각 입구'}
  if(update!=='기본 사양'){
   sections[0]+=.012;sections[1]+=.012;sections[3]+=.011;
   if(id===3)sections.splice(0,4,.063,.042,.51,.035);
   if(id===1||id===6)sections.splice(0,4,.083,.052,.531,.046);
  }
  if(id===0&&i===21)update='UAE · 빔윙 추정';
  if(id===2&&i>=10)f[8]+=2;
  const cooling=(cfg.duct??65)>=80||['BHR','MIA','SGP','QAT','MEX'].includes(t.code);
  if(cooling)f[8]=Math.min(11,f[8]+2);
  if((cfg.duct??65)<45)f[8]=Math.max(3,f[8]-1);
  const pack=force??(cfg.rw<19?-1:cfg.rw>25?1:0);
  const [wb,tf,tr,ih,iw,shoulder,tip,posts,vents,lips,rake,cut]=f;
  return {a,sections,round12:i,wb,tf,tr,ih,iw,shoulder,tip,posts,vents,lips,rake,cut,pack,update,cooling,name:a[0]};
 }
 const circuitPack=t=>['AZE','KSA','BEL','ITA','LVG','CAN'].includes(t.code)?-1:['MON','HUN','NED','SGP','MEX','ESP'].includes(t.code)?1:0;
 return {ranges,bodySections,teams,setup,forms,profile,circuitPack,packNames,fitted};
})();

if(typeof require==='function'&&!globalThis.Works)require('./works');
