'use strict';
// node tests/compare121.cjs /path/to/unpacked-12.0
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const modules=["venues.js","grid.js","engineering.js","works.js","road.js","power.js","suspension.js","tyres.js","controls.js","vehicle.js","collision.js","weekend.js","trackside.js","notebook.js","team.js","sport.js","race.js","body12.js","model.js","career.js"];
async function run(root){
 const context=vm.createContext({structuredClone,performance,console});
 for(const name of modules)vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name});
 return vm.runInContext('(async()=>{'+"const result=[];for(let t=0;t<22;t++){\n for(let sky of ['dry','wet']){\n  const g=Career.begin({seed:715+t,team:t%10,laps:3,ai:2});g.round=t;g.parts=[1,2,3,4];Career.weekend(g,sky);\n  const opts=Career.options(g,'race');opts.sky=sky;opts.tire=sky==='wet'?4:1;const s=Racing.create(opts);s.lights=0;\n  if(s.cars.length!==20)throw Error('grid');\n  for(let n=0;n<168;n++)Racing.step(s,1/120,{auto:true,pace:1});\n  if(!s.cars.every(c=>[c.v,c.x,c.d,c.tread,c.grip,c.fuel].every(Number.isFinite)))throw Error('nonfinite');\n  result.push(s.cars.map(c=>[c.v,c.x,c.d,c.tread,c.grip,c.fuel,c.steer,c.rank,c.damage,c.penalty]));\n }\n}return result"+'})()',context);
}
(async()=>{
 if(!process.argv[2])throw Error('Expected a source directory for 12.0');
 const before=await run(process.argv[2]),after=await run(path.join(__dirname,'..'));
 if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Vehicle state mismatch');
 console.log('Matched',after.length,'grids',after.flat().length,'cars at step 168');
})().catch(e=>{console.error(e);process.exitCode=1});
