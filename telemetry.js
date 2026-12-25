// No timers while the inspector is hidden. Times are CPU wall time, not a GPU query.
"use strict";
globalThis.TelemetrySystem=(()=>{
 const n=(x,d=0)=>Number(x).toFixed(d);
 const wheels=['FL','FR','RL','RR'];
 const names={wingL:'전익 L',wingR:'전익 R',rear:'후익',floor:'플로어',diffuser:'디퓨저',beam:'빔윙',body:'차체',wheels:'휠',drs:'DRS',steering:'조향',cooling:'냉각',ice:'ICE',gearbox:'기어박스',turbo:'터보',k:'MGU-K',h:'MGU-H'};
 const row=a=>'<tr>'+a.map(x=>'<td>'+x+'</td>').join('')+'</tr>';
 const table=(head,rows)=>'<table><thead>'+row(head)+'</thead><tbody>'+rows.join('')+'</tbody></table>';
 function draw(s,tab,physics,render){
  const c=s.me,p=c.powertrain,b=c.body;
  const metric=(k,v)=>'<span>'+k+' <b>'+v+'</b></span>';
  let out='<header><b>AS &nbsp; / &nbsp; '+['','WHEELS','AERO','POWER UNIT'][tab]+'</b> H &nbsp; '+tab+' / 3</header>';
  if(tab===1){
   out+=table(['휠','하중 N','α °','κ %','압축 mm','psi','마모 %','디스크 °C'],c.wheels.map((w,i)=>row([wheels[i],n(w.load),n(w.angle*57.296,1),n(w.slip*100,1),n(w.travel*1000,1),n(w.pressure,1),n(w.wear*100,1),n(w.disc)])));
   out+=table(['휠','내·중·외 °C','코어','수막 mm','μ','암 %','노면 °C'],c.wheels.map((w,i)=>row([wheels[i],n(w.inner)+' / '+n(w.middle)+' / '+n(w.outer),n(w.core),n(w.water,2),n(w.mu,2),n(w.arm*100),n(w.trackTemp,1)])));
   out+='<div>'+metric('종 G',n(b.ax/9.81,2))+metric('횡 G',n(b.ay/9.81,2))+metric('바닥 접촉',n(b.bottom)+' N')+'</div>';
  }else if(tab===2){
   out+=table(['부품','하중 N','항력 N','내구 %'],c.aero.map(a=>row([names[a.id],n(a.load),n(a.drag),n(100*c.health[a.id],1)])));
   out+='<div>'+metric('전륜 하중 비율',n(b.balance*100,1)+'%')+metric('차고 mm',n(1000*b.front,1)+' / '+n(1000*b.rear,1))+
    metric('롤·피치·요 °',[b.roll,b.pitch,b.yaw].map(x=>n(x*57.296,2)).join(' / '))+metric('CP',n(b.cop,2)+' m')+metric('후류',n(c.wake*100)+'%')+'</div>';
  }else{
   out+='<div>'+metric('ICE',n(p.power/1000)+' kW · '+n(p.torque)+' Nm')+metric('터보',n(p.turbo)+' rpm')+
    metric('부스트',n(p.boost/1e5,2)+' bar')+metric('회전수',n(p.rpm)+' rpm')+metric('연료',n(c.fuel,2)+' kg')+metric('유량',n(p.flow*3600,1)+' kg/h')+
    metric('냉각수·오일 °C',n(p.coolant)+' / '+n(p.oil))+metric('ES',n(c.ers*.04,2)+' MJ')+metric('K / H kW',n((p.mguk-p.regen)/1000)+' / '+n(p.mguh/1000))+
    metric('방출 MJ',n(c.dispensed,2)+' / 4')+metric('회수 MJ',n(c.harvested,2)+' / 2')+'</div><div>'+
    Object.entries(c.health).slice(8).map(([k,v])=>metric(names[k],n(v*100,1)+'%')).join('')+'</div>';
  }
  return out+'<footer>120 Hz &nbsp; · &nbsp; CPU / 프레임 &nbsp; 물리 '+n(physics,2)+' ms &nbsp; 렌더 제출 '+n(render,2)+' ms</footer>';
 }
 return {draw};
})();
