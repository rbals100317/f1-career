'use strict';
// node tests/people12-browser.cjs [2 4 ...] — isolated current source, no career storage.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,path.dirname(process.execPath),path.resolve(path.dirname(process.execPath),'..')]}));
const src=path.join(__dirname,'..'),out=path.join(src,'../qa/people'),url='https://driver-apex.test/';
const options=process.argv.slice(2).map(Number);
const teams=options.length?options:[2,4,1,0,3,5,6,7,8,9];
const errors=[];
fs.mkdirSync(out,{recursive:true});
let pageBody=fs.readFileSync(path.join(src,'index.html'),'utf8').replace(/<script src="app\.js[^"]*"><\/script>/,'');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1,serviceWorkers:'block'});
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,320))});
  await page.route('**/*',rt=>{
   const req=rt.request().url();
   if(req===url)return rt.fulfill({contentType:'text/html;charset=utf-8',body:pageBody});
   if(!req.startsWith(url))return rt.abort();
   const f=path.resolve(src,req.slice(url.length).split('?')[0]);
   if(!f.startsWith(src+path.sep)||!fs.existsSync(f))return rt.abort();
   return rt.fulfill({path:f});
  });
  await page.exposeFunction('record12',(name,img)=>{
   const bytes=Buffer.from(img.split(',')[1],'base64');assert(bytes.length>6000);
   fs.writeFileSync(path.join(out,name+'.png'),bytes);console.log(name,bytes.length);
  });
  await page.goto(url);
  await page.evaluate(async targets=>{
   const frame=()=>new Promise(requestAnimationFrame);
   await Scan11.ready;
   const canvas=document.createElement('canvas');
   canvas.style='display:block;width:1440px;height:810px';
   document.getElementById('app').replaceChildren(canvas);
   async function capture(name){
    const gl=canvas.getContext('webgl2'),e=gl.getError();
    if(e)throw Error('GL '+e+' '+name);
    await record12(name,canvas.toDataURL('image/png'));
   }
   let v=RaceView.init(canvas,{garage:true,t:{scene:'park'},opts:{paint:0,number:27},time:0,cars:[],photo9:{width:1440,heightPx:810}},3);
   if(v.kind!=='3D')throw Error('WebGL 2 required');
   const d=Works.defaults(2);d.pit.fill(5);Object.assign(d,{team:2,no:27,driver:'APEX',crew:true,car:true});
   for(const [name,pose,t] of [['garage',[-.84,1.17,5.55,0,.12,.57,1.6],.4],['mechanic',[-1.21,1.49,1.12,3.29,-1.187,1.473,1.93],.6],['mechanicB',[-1.21,1.49,1.12,3.29,-1.187,1.473,1.93],2.2],['tools',[-1.05,.81,1.77,1.313,2.45,.69,1.76],1.8]]){
    v.workshop(d,pose,t);v.workshop(d,pose,t);await capture(name);
   }
   v.destroy();await frame();
   for(const team of targets){
    const cv=document.createElement('canvas');cv.style=canvas.style.cssText;document.getElementById('app').replaceChildren(cv);
    const career=Career.begin({seed:715,team,laps:3,ai:2});career.round=Grid.circuits.findIndex(t=>t.code==='UAE');
    Career.weekend(career,'dry');
    const s=Racing.create({...Career.options(career,'time'),record:true,sky:'dry',tire:1});
    if(s.me.team!==team)throw Error('Wrong team');
    s.lights=0;s.vision={density9:3};
    for(let i=0;s.me.d<78&&i<5000;i++)Racing.step(s,1/120,{auto:true,pace:1});
    v=RaceView.init(cv,s,3);
    if(v.kind!=='3D')throw Error('WebGL 2 required');
    for(let i=0;i<4;i++)v.render(2,false,false,1/120);
    const gl=cv.getContext('webgl2'),err=gl.getError();
    if(err)throw Error('GL '+err+' team '+team);
    await record12('cockpit-'+team,cv.toDataURL('image/png'));
    if(team===2||team===4){
     for(let i=0;i<2800;i++){
      Racing.step(s,1/120,{auto:true,pace:1});
      if(Math.abs(s.me.roadAngle)>.091)break;
     }
     v.render(2,false,false,1/120);await record12('turn-'+team,cv.toDataURL('image/png'));
    }
    v.destroy();await frame();
   }
  },teams);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

