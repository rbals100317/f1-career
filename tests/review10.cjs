'use strict';
const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict');
process.chdir(path.resolve(__dirname,'../..'));
(async()=>{
 const b=await chromium.launch({headless:true,channel:'chrome'}),page=await b.newPage({viewport:{width:1512,height:900}}),errors=[];
 try{
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.goto(require('url').pathToFileURL(path.resolve('dist/APEX-SHIFT-10.0-Review.html')).href,{timeout:90000});
 await page.waitForSelector('#stage img',{timeout:12000});
 await page.screenshot({path:'captures/review-check.png'});
 const rows=await page.evaluate(async()=>{
  const report=[];
  for(let i=0;i<5;i++){
   selectGroup(i);
   for(const val of Array.from($('target').options,o=>o.value)){
    $('target').value=val;changeTarget();
    for(const opt of $('angle').options){
     $('angle').value=opt.value;show();
     await Promise.all([$('old').decode(),$('new').decode()]);
     const dimensions=['old','new'].map(id=>[$(id).naturalWidth,$(id).naturalHeight].join('x'));
     if(dimensions[0]!==dimensions[1])throw Error('comparison dimensions '+current.b);
     report.push(current.b);
    }
   }
  }
  return {count:new Set(report).size,bench:document.querySelectorAll('tbody tr').length};
 });
 assert.equal(rows.count,275);assert.equal(rows.bench,12);
 await page.setViewportSize({width:390,height:844});
 await page.locator('nav button').first().click();await page.click('#only10');await page.click('#next');await page.click('#compare');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert(!errors.length);
 console.log(rows);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});