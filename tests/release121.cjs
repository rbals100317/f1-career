'use strict';
// Run with node tests/release121.cjs from the Pages source root. No net, DOM, WebGL or local saves.
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
for(const file of ["venues.js","grid.js","engineering.js","works.js","road.js","power.js","suspension.js","tyres.js","controls.js","vehicle.js","collision.js","weekend.js","trackside.js","notebook.js","team.js","sport.js","race.js","body12.js","model.js","assets.js","career.js"])require('../'+file);
const view=read('view.js'),cut=(a,b)=>{const i=view.indexOf(a),j=view.indexOf(b,i);if(i<0||j<0)throw Error(a);return view.slice(i,j)};
const exporter=read('tools/export12.cjs');
const encodeSource=exporter.slice(exporter.lastIndexOf('function encode('),exporter.trimEnd().lastIndexOf('}'));
const drawSource=cut('function rig(v,row)','function updateRig()')+cut('function record(data,n','function particle(');
const poolSource=cut('function useCar(team,','const shadeMesh=');
async function test(){
 let checks=0;
 const ok=(value,msg)=>{if(!value)throw Error(msg);checks++};
 const near=(a,b)=>Math.abs(a-b)<1e-6;
 const rejects=async(fn,msg)=>{let error;try{await fn()}catch(e){error=e}ok(error?.message.includes(msg),'missing rejection '+msg+' '+error)};
 const draw=new Function('s','Grid','Model','Engineering','globalThis','PitLane',
  'const {clamp,wrap}=Grid,states=new Float32Array(124*24),shadeData=null,distance=v=>v.d||0;'+drawSource+';return v=>{const d=new Float32Array(32);record(d,0,v,[0,0,0],[1,0,0],[0,1,0],[0,0,1],0,0);return {row:states.slice((v.start||1)*124,((v.start||1)+1)*124),d}}');
 const g=Career.begin({seed:715,team:2,laps:3,ai:2});g.round=21;g.parts=[3,4,2,1];Career.weekend(g,'dry');
 const opts=Career.options(g,'race'),s=Racing.create(opts);s.lights=0;
 const c=s.me,send=draw(s,Grid,Model,Engineering,globalThis,PitLane);
 const before=JSON.stringify(c.design.sections),a=send(c),b=send(c);
 ok(a.row.every((x,i)=>x===b.row[i]),'render accumulation');
 ok(before===JSON.stringify(c.design.sections),'render changed model');
 for(const [i,d]of [.009,.0144,-.0036,.0016].entries())ok(near(a.row[80+i]-c.design.sections[4+i],d),'part '+i);
 const skill=g.stats[3];g.stats[3]=94;
 const driver=Career.roster(g).find(x=>x.id==='me');
 ok(driver.fittedParts[2]===2&&driver.parts[2]!==2,'skill changes shape');g.stats[3]=skill;
 const kit=g.week.kit;g.week.kit={owner:'me'};
 const both=Career.roster(g).filter(x=>x.team===g.team);
 ok(both.find(x=>x.id==='me').fittedParts[1]===4&&both.find(x=>x.id!=='me').fittedParts[1]===3,'single kit');
 g.week.kit=kit;
 Object.assign(c,{tire:1,pitTire:2,pit:2,pitClock:2.45,job:{time:2.45,hold:0,previousTyre:1},tread:.53,boxD:c.d,pitEnd:c.d+190});
 c.rack=[[1,2],[1,1],[6,2],[3,5],[0]];c.tyreLog=[];
 for(const w of c.wheels)Object.assign(w,{wear:.47,flat:.23,grain:.61,pickup:.48,blister:.38,puncture:true,pressure:0,disc:588});
 const old=send(c);ok(near(old.row[34],.53)&&old.d[3]===1&&old.row[18]>.08,'old tyre');
 c.pitClock=1.39;ok(send(c).row[97]===1,'wheels off');
 c.pitClock=.68;const newState=send(c),t=PitLane.nextSet(s,c,2);
 ok(t.index===1&&t.age===2&&t.tread<1,'used set');
 ok(newState.d[3]===2&&near(newState.d[23],t.tread),'new compound');
 for(let j=0;j<4;j++){
  ok(near(newState.row[18+j*4],c.wheels[j].flex),'puncture carried');
  ok(near(newState.row[34+j*4],t.tread)&&newState.row[33+j*4]===588,'tread and disc');
 }
 ok(newState.row.slice(104,120).every(v=>v===0),'wear carried');
 ok(c.tyreLog.length===0&&c.wheels[0].puncture,'preview wrote back');
 const frame=Notebook.frame(s).cars.find(v=>v.id==='me');
 ok(frame.servicePose.pitClock===.68&&near(frame.servicePose.refitTread,t.tread)&&frame.corners[0][16]===588,'replay');
 c.pitClock=0;ok(near(send(c).row[34],t.tread),'release queue');
 c.job.sg=true;ok(send(c).d[3]===1,'stop go');c.job.sg=false;
 const d=Racing.create(opts);
 ok(Racing.restore(d,Racing.capture(s))&&near(send(d.me).row[34],t.tread),'restore');
 c.tire=2;PitLane.mount(s,c);ok(near(c.tread,t.tread)&&c.setIndex===t.index,'mounted tread');
 // Generate glTF using the real exporter with neutral CPU positions, no GPU readback.
 function asset(level,team,round){
  const raw=IndexedCar(new Float32Array(Model.formula(2,1,level>0,0,false,level,false,{team,round:round-1}).data));
  const out=new Float32Array(raw.data.length/12*10);
  for(let i=0;i<out.length/10;i++){out.set(raw.data.subarray(i*12,i*12+9),i*10);out[i*10+9]=1}
  const encode=new Function('round','TextEncoder',encodeSource+';return encode')(round,TextEncoder);
  const blob=encode(raw,out,'test',level,team);return {name:'test-L'+level+'.glb',size:blob.length,arrayBuffer:async()=>blob.buffer};
 }
 if(typeof process!=='undefined'&&process.argv.includes('--team')){
  const team=Number(process.argv[process.argv.indexOf('--team')+1]);
  ok(Number.isInteger(team)&&team>=0&&team<=9,'team 0..9');
  const files=[0,1,2,3,4,5].map(i=>asset(i,team,1));
  const set=await Parts10.parseSelection(files,team);
  for(const [i,m]of Parts10.choices(set).entries())ok(m.lod===i&&m.vertices===m.live&&m.maxDelta===0,'bound LOD '+i);
  return {checks,team,levels:Parts10.choices(set).map(m=>[m.lod,m.live,m.maxDelta])};
 }
 const lo=asset(5,2,1),hi=asset(3,2,1),pack=await Parts10.parseSelection([lo,hi],2);
 ok(pack.lod===3&&pack.variants.length===1&&pack.live===pack.vertices&&pack.maxDelta===0,'round trip');
 await Parts10.apply(2,pack);
 ok(Parts10.get(2,0)===pack&&Parts10.get(2,4).lod===5,'nearest selection');
 await rejects(()=>Parts10.parseSelection([lo,lo],2),'두 번');
 await rejects(()=>Parts10.parseSelection([lo,asset(4,2,2)],2),'같은 팀');
 await rejects(()=>Parts10.parseSelection([lo,hi],0),'다른 팀');
 ok(Parts10.get(2,5).lod===5,'invalid set replaced active');
 const pool=new Function('globalThis','const stats={},models=[],custom=new Map(),base=new Map(),home=2,event=0,studioOnly=false,nearEnabled=false,release=g=>models.splice(models.indexOf(g),1),group=(raw,level)=>({level,n:0}),key12=()=>0,buildCar=()=>null;let gpuBytes=0;'+poolSource+';return {useCar,models,stats}')(globalThis);
 const first=pool.useCar(2,3);first.n=1;const second=pool.useCar(2,5);
 ok(first!==second&&pool.useCar(2,1)===first&&pool.models.length===2,'two teammate batches');
 await Parts10.apply(2,null);pool.useCar(2,3);ok(pool.models.length===0&&pool.stats.vehicleMiB===0,'restore cleanup');
 return {checks,parts:4,grid:s.cars.length,usedTread:t.tread,live:pack.live,levels:Parts10.choices(pack).map(x=>x.lod)};
}
test().then(console.log).catch(e=>{console.error(e);process.exitCode=1});
