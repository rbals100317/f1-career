'use strict';
// Same GLB exporter as export12, with the transfer handled in-process by Playwright.
// node tools/offline12.cjs ../cars 1 -1,0,1,2,3,4,5
process.env.APEX_EXPORT_OFFLINE='1';
const {read,rig,run,inspect,round,levels,out,pending,report}=require('./export12.cjs');
const fs=require('node:fs'),path=require('node:path'),{chromium}=require(require.resolve('playwright',{paths:[__dirname,path.dirname(process.execPath),path.resolve(path.dirname(process.execPath),'..')]}));
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu','--use-angle=d3d11']});
 try{
  const page=await browser.newPage();
  let errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const html='<!doctype html><meta charset="utf-8"><pre id="log"></pre><script>'+read+'\n;(async()=>{const states=new Float32Array(124),s={time:0},clamp=Grid.clamp,wrap=Grid.wrap,distance=()=>0;\n'+rig+'\nawait ('+run.toString()+')('+round+','+JSON.stringify(levels)+',states,rig)})().catch(e=>document.getElementById("log").textContent+="ERROR "+e.stack);</script>';
  await page.route('**/*',async route=>{
   const r=route.request(),name=r.url().split('/').pop();
   if(r.url()==='https://apex.test/')return route.fulfill({contentType:'text/html;charset=utf-8',body:html});
   if(r.method()!=='POST'||!pending.has(name))return route.abort();
   const bytes=r.postDataBuffer(),record=inspect(bytes,name);
   fs.writeFileSync(path.join(out,name),bytes,{flag:'wx'});report.push(record);pending.delete(name);
   console.log(name,bytes.length,record.triangles);
   await route.fulfill({status:200,body:'OK '+name});
  });
  await page.goto('https://apex.test/');
  await page.waitForFunction(()=>/ERROR|Complete/.test(document.querySelector('#log').innerText),null,{timeout:600000});
  if(pending.size||errors.length)throw Error(errors.join(';')+await page.locator('#log').innerText());
  fs.writeFileSync(path.join(out,'models.json'),JSON.stringify(report,null,2),{flag:'wx'});
  console.log('PASS',report.length,'GLB');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});