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

globalThis.MFD=(()=>{
 const {clamp,tires}=Grid,fix=(v,n=1)=>Number.isFinite(v)?v.toFixed(n):'—',pct=v=>fix(v*100,0)+'%';
 const titles=['차량 상태','연료 관리','타이어 · 브레이크','파워유닛','레이스 전략'];
 const color=v=>v<=.13?'#747e90':v<.37?'#ff5364':v<.69?'#ff994d':v<.94?'#ffda56':'#60ebc6';
 const row=(l,v,c='')=>'<div class="mfRow"><span>'+l+'</span><b style="color:'+c+'">'+v+'</b></div>';
 const box=(x,y,w,h)=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'z';
 function map(c){
  const h=c.health,d=c.design,list=[],links=[];
  const add=(id,title,v,path,side=0)=>{
   const mark=v<=.13?'×':v<.37?'!!':v<.69?'!':v<.94?'△':'';
   list.push({id,title,v,mark});
   links.push('<path data-zone="'+id+'" data-health="'+fix(v,3)+'" transform="scale('+(side||1)+' 1)" fill="'+color(v)+'" d="'+path+'"><title>'+title+' '+pct(v)+'</title></path>');
  };
  const shoulder=10+17*d.a[3],lip=4+34*d.ih;
  for(const sign of [-1,1]){
   const k=sign===1?'R':'L',l=k==='L'?'좌':'우';
   add('wing'+k,'앞날개 '+l,h['wing'+k],'M6 4L32 1L34 12L6 15Z',sign);
   add('floor'+k,'플로어 '+l,h['floor'+k],'M8 61L31 64L30 127L11 144Z',sign);
   add('pod'+k,'사이드포드 '+l,h['pod'+k],'M10 74Q'+shoulder+' '+(64-lip)+' '+shoulder+' 78Q'+shoulder+' 111 12 121L8 98Z',sign);
   add('rad'+k,'라디에이터 '+l,h['rad'+k],box(11,78,shoulder-13,5),sign);
   links.push('<path transform="scale('+sign+' 1)" d="M12 73 L'+(shoulder-3)+' 70" stroke="#132e3c" stroke-width="'+(lip*.4)+'"/>');
  }
  add('wingC','앞날개 중앙',h.wingC,box(-6,3,12,12));
  add('nose','노즈',h.nose,'M-4 12L4 12L10 63L-10 63Z');
  links.push('<path d="M-9 63H9L11 95L-11 95Z" fill="#243044" stroke="#8aa9bc"/><ellipse cx="0" cy="77" rx="7" ry="12" fill="#0b121b" stroke="#aec6dc"/>');
  add('halo','헤일로',h.halo,'M-8 82 Q-12 64 0 65 Q12 64 8 82 L6 82 Q10 67 1 68 V75 H-1 V68 Q-10 67 -6 82Z');
  add('ice','파워유닛',Math.min(h.ice,h.k,h.h,h.turbo),'M-10 94H10L7 125H-7Z');
  add('gearbox','기어박스',h.gearbox,box(-6,125,12,21));
  add('diffuser','디퓨저',h.diffuser,'M-11 145H11L19 158H-19Z');
  add('rear','뒷날개',h.rear,box(-22,158,44,9));
  add('drs','DRS',h.drs,box(-20,167,40,6));
  c.wheels.forEach((w,i)=>{
   const s=i%2?1:-1,y=i<2?34:34+30*d.wb,x=33*Math.abs(w.x),label=['FL','FR','RL','RR'][i];
   add('arm'+i,label+' 서스펜션',w.arm,'M6 '+(y-10)+'L24 '+(y-3)+'V'+(y+3)+'L6 '+(y+11)+'V'+(y+7)+'L19 '+y+'L6 '+(y-6)+'Z',s);
   add('tyre'+i,label+' 타이어',w.puncture?0:1-w.wear,box(x-5.5,y-11,11,22),s);
   add('brake'+i,label+' 브레이크',1-w.pad,box(x-9.5,y-6,4,12),s);
  });
  const svg='<svg aria-label="'+d.name+' 부품 상태" viewBox="-39 -2 78 178" stroke="#0a1822" stroke-width="1.05">'+links.join('')+'</svg>';
  return {svg,list};
 }
 function status(c){
  const a=map(c),h=c.health;
  a.list.push({title:'냉각 회로',v:h.cooling,mark:'!'});
  const bad=a.list.filter(x=>x.v<.94).sort((a,b)=>a.v-b.v);
  return '<div class="mfBody">'+a.svg+'<div><strong>'+c.design.name+'</strong><small>'+Engineering.packNames[c.design.pack+1]+'</small>'+
   (bad.length?bad.slice(0,4).map(x=>row(x.mark+' '+x.title,pct(x.v),color(x.v))).join('')+(bad.length>4?'<small>외 '+(bad.length-4)+'개 부위</small>':''):row('연결 부품','정상',color(1))+row('앞 공력 배분',pct(c.body.balance))+row('바닥 기류',pct(c.body.flow)))+
   row('플랭크',fix(c.plank,2)+' mm',c.plank<9?'#ff5364':'')+
   '<small>잔존 성능 · <em>△</em> 경미　! 손상　× 상실</small></div></div>';
 }
 function draw(s,page,mini){
  const c=s.me,p=c.powertrain,h=c.health,flag=Officials.labels[s.flag==='red'?'red':c.local]||'GREEN';
  let content='',tail='M 페이지　 N 접기',name=titles[page];
  if(mini)return '<div class="mfTop"><b>MFD　'+tires[c.tire][0]+'　'+fix(c.fuel)+' kg</b><span>'+flag+'　 N 열기</span></div>';
  if(!page)content=status(c);
  if(page===1){
   const f=Officials.fuel(s,c);
   content=row('현재 연료',fix(c.fuel,2)+' kg')+row('직전 / 평균',fix(f.last,2)+' / '+fix(c.fuelAvg||null,2)+' kg')+
    row('순간 유량',fix(3600*p.flow)+' kg/h')+row('주행 가능',fix(f.range)+' LAPS')+row('완주 필요',fix(f.needed,2)+' kg')+
    row('결승선 예상',fix(f.finish,2)+' kg')+row('1 L 검사 후 여유',(f.margin>=0?'+':'')+fix(f.margin,2)+' kg',color(f.margin<0?.2:1))+
    row('전략',f.margin<0?'연료 절약 필요':c.fuelMap<.97?'리프트 앤 코스트':'유지');
  }
  if(page===2){
   const age=(c.tyreLog?.at(-1)?.age||0)+Math.max(0,c.d-c.tyreD)/s.t.length;
   content=row(tires[c.tire][1]+' · '+fix(age)+'랩 사용','잔여 '+(age<.1?'—':fix(c.tread*age/Math.max(.001,1-c.tread)))+' 랩')+
    '<table><thead><tr><th>휠</th><th>마모</th><th>표면/코어</th><th>psi</th><th>디스크</th><th>패드↓</th></tr></thead><tbody>'+
    c.wheels.map((w,i)=>'<tr><td>'+['FL','FR','RL','RR'][i]+'</td><td style="color:'+color(w.puncture?0:1-w.wear)+'">'+(w.puncture?'PUN':pct(w.wear))+'</td><td>'+fix(w.surface,0)+'/'+fix(w.core,0)+'</td><td>'+fix(w.pressure)+'</td><td>'+fix(w.disc,0)+'°</td><td>'+pct(w.pad)+'</td></tr>').join('')+
    '</tbody></table>'+row('최대 내·외측 마모 차',pct(Math.max(...c.wheels.map(w=>Math.abs((w.edgeIn||0)-(w.edgeOut||0))))))+'<small>온도 °C　·　PUN 펑크　·　패드↓ 누적 마모</small>';
  }
  if(page===3){
   content=row('엔진 블록 / 냉각수',fix(p.block)+' / '+fix(p.coolant)+' °C')+row('오일 / 배터리',fix(p.oil)+' / '+fix(p.battery)+' °C')+
    row('터보 / 변속기',fix(p.turbo/1000)+'k rpm · '+p.gear+'단')+row('ERS',pct(c.ers/100)+'　'+fix(.04*c.ers,2)+' MJ')+row('랩 회수 / 사용',fix(c.harvested,2)+' / '+fix(c.dispensed,2)+' MJ')+
    '<div class="mfWear">'+Object.entries({ICE:'ice',TC:'turbo',H:'h',K:'k',ES:'es',CE:'ce',EX:'ex',G:'gearbox'}).map(([id,k])=>'<span>'+id+' <b>'+fix(100*clamp((c.puWear?.[id]||0)*.78+1-(h[k]??1),0,1),1)+'%</b></span>').join('')+'</div>'+
    row('부품 마모 · 출력',p.oil>144||p.coolant>115?'과열 · 출력 제한':c.out?'고장':fix((p.power+p.mguk)/1000,0)+' kW');
  }
  if(page===4){
   const index=s.sorted.indexOf(c),gap=a=>a?fix((a.d-c.d)/Math.max(15,(a.v+c.v)*.5),2)+' s':'—';
   const {options,best}=Strategy.compare(s),v=options[0],k=v.split,t=v.rain;
   content=row('P'+c.rank+'　앞 / 뒤',gap(s.sorted[index-1])+' / '+gap(s.sorted[index+1]))+
    '<small>복귀 → 상대 +1랩 대응 / +4랩 연장</small>'+
    options.map(a=>row((a===best?'▸ ':'')+(a.wait?'+'+a.wait+'L':'지금')+' '+fix(a.loss)+'s',c.lap+a.wait>=s.laps?'종료':'P'+a.rank+' → '+a.early.rank+' / '+a.late.rank+'　'+a.near.length+'대')).join('')+
    row('복귀 앞 / 뒤', (v.ahead?fix(v.ahead.gap):'—')+' / '+(v.behind?fix(-v.behind.gap):'—')+' s')+
    row('감속 · 제한 · 가속',[k.entry,k.lane,k.exit].map(x=>fix(x)).join(' / '))+
    row('작업 · 벌칙 · 대기 · 예열',[k.work,k.pen,k.stack,k.warm].map(x=>fix(x)).join(' / '))+
    row('추천 / 예보',tires[c.pitTire<0?s.pitTarget:c.pitTire][1]+' · '+t.eta)+
    row('페널티 / 이탈',c.penalty+'s '+c.service.map(p=>p.kind).join(' ')+' · '+c.warnings+'회')+
    row('J 윙 / K 각도',['유지','자동','교체'][c.wingJob+1]+'　'+(c.flapDelta||0)+'°')+row('피트',c.pit?c.jobText||'진입':c.pitTire>=0?'요청 완료':'P 요청 · T 타이어');
  }
  return '<div class="mfTop"><b><i>0'+(page+1)+'</i>　'+name+'</b><span>'+flag+'</span></div>'+content+
   '<div class="mfFoot"><span>'+tail+'</span><b>'+Array.from({length:5},(_,i)=>'<i class="'+(i===page?'picked':'')+'"></i>').join('')+'</b></div>';
 }
 return {draw,map,color};
})();



