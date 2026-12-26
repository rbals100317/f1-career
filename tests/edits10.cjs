'use strict';
// Read a production GLB; change its rear assembly in memory without changing the source.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
process.chdir(path.join(__dirname,'..'));
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11']});
 try{
  const page=await b.newPage({viewport:{width:1280,height:800}});
  const body=fs.readFileSync('../dist/APEX-SHIFT-10.0.html','utf8');
  await page.route('**/*',r=>r.fulfill({body:body.slice(0,body.lastIndexOf('<script>'))+'<input type=file></body></html>',contentType:'text/html;charset=utf-8'}));
  await page.goto('https://apex.test/');
  await page.locator('input').setInputFiles('../models10/RB19-L0.glb');
  const output=await page.evaluate(async()=>{
   let raw=document.querySelector('input').files[0],bytes=await raw.arrayBuffer(),size=new DataView(bytes).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)));
   let motion=0;
   for(const node of doc.nodes)if(['Rear aero','Rear support','DRS','DRS actuator'].includes(node.name)){node.translation=[0,.107,0];motion++}
   if(!motion)throw Error('Missing wing');
   doc.buffers[0].uri='wing.bin';
   let files=[new File([JSON.stringify(doc)],'edit.gltf'),new File([bytes.slice(28+size)],'wing.bin')];
   const base=await Parts10.parse([raw],2),edit=await Parts10.parse(files,2);
   if(Math.abs(edit.maxDelta-.107)>.00001||base.maxDelta!==0)throw Error('bad position');
   const g=Career.begin({team:2,seed:715,number:27,ai:2,laps:3});g.round=21;Career.weekend(g,'dry');
   const s=Racing.create({...Career.options(g,'time'),tire:1,sky:'dry',number:27});s.time=25;s.lights=0;s.me.v=0;
   const canvas=()=>{const c=document.createElement('canvas');c.style='display:block;width:800px;height:450px';document.body.append(c);return c};
   const ca=canvas(),cb=canvas(),bay=RaceView.init(ca,{garage:true,t:{scene:'park'},opts:{number:27,paint:0},cars:[],time:0},2),race=RaceView.init(cb,s,2);
   const d=Works.defaults(2);d.pit.fill(5);Object.assign(d,{team:2,no:27,driver:'Test',car:1});
   function pixels(cv){
    const gl=cv.getContext('webgl2'),a=new Uint8Array(cv.width*cv.height*4);
    gl.readPixels(0,0,cv.width,cv.height,gl.RGBA,gl.UNSIGNED_BYTE,a);if(gl.getError())throw Error('GL');
    return a;
   }
   const runs={
    studio:()=>bay.studio(2,0,-.83,.25,s.me.design,s.me.cfg,s.me,1),
    selection:()=>bay.studio(2,0,1.02,.22,s.me.design,s.me.cfg),
    garage:()=>bay.workshop(d,[-.86,1.42,5.62,0,.1,.72,1.245],.4),
    driving:()=>race.render(0,false),
    review:()=>{s.review=1;race.render(0,false)},
    photo:()=>{s.review=0;s.photo9={width:1024,heightPx:576,radius:634,angle:146,height:92,target:55,lens:38,tilt:0};race.render(0,false)}
   };
   const result={nodes:motion,metres:edit.maxDelta,changedPixels:{}};
   for(const [name,draw]of Object.entries(runs)){
    const c=['studio','selection','garage'].includes(name)?ca:cb;
    const frame=async m=>{await Parts10.apply(2,m);draw();draw();return pixels(c)};
    const a=await frame(base),b=await frame(edit),r=await frame(base);
    function diff(x,y){let n=0;for(let j=0;j<x.length;j+=4)if(Math.abs(x[j]-y[j])+Math.abs(x[j+1]-y[j+1])+Math.abs(x[j+2]-y[j+2])>30)n++;return n}
    result.changedPixels[name]=[diff(a,b),diff(a,r)];
   }
   bay.destroy();race.destroy();return result;
  });
  console.log(output);for(const [name,[edited,restored]]of Object.entries(output.changedPixels))assert(edited>restored+30,name);
  fs.writeFileSync('tests/runs10/edits.json',JSON.stringify(output,null,2));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});