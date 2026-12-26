'use strict';
// A fresh browser profile and an in-memory test origin keep existing saves untouched.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
process.chdir(path.resolve(__dirname,'..'));
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11']});
 const page=await browser.newPage({viewport:{width:1680,height:945},locale:'ko-KR'});
 const report={errors:[],source:process.argv[2]||'dist'},url='https://apex.test/f1-career/';
 const screenshot=async id=>page.screenshot({path:'../captures/10-'+id+'.png'});
 const click=name=>page.locator('[data-act="'+name+'"]').first().click({timeout:15000});
 let ver=9;
 try{
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>{console.log(e.message);report.errors.push(e.message)});
  page.on('console',m=>{if(m.type()==='warning'&&/ERROR|failed|invalid|TypeError/i.test(m.text()))console.log(m.text().slice(0,220))});
  await page.route('**/*',r=>{
   if(!r.request().url().startsWith(url))return r.abort();
   const file=r.request().url().slice(url.length).split('?')[0]||'index.html';
   if(ver===9)return r.fulfill({path:'../../v9/dist/APEX-SHIFT-9.0.html',contentType:'text/html;charset=utf-8'});
   if(report.source==='dist')return r.fulfill({path:'../dist/APEX-SHIFT-10.0.html',contentType:'text/html;charset=utf-8'});
   if(!/^(art\/)?[\w.-]+$/.test(file)||!fs.existsSync(file))return r.abort();
   return r.fulfill({path:file});
  });
  await page.goto(url);
  await click('new');await page.fill('#name','Test Pilot');await page.fill('#number','58');await click('choose');
  await click('draft:team:2');await click('start');await click('bayApply');
  const before=await page.evaluate(()=>localStorage.getItem('apex-shift-v9-save0'));
  assert.equal(JSON.parse(before).number,58);ver=10;await page.reload();
  assert((await page.title()).includes('10.0'));
  await click('continue');await page.waitForTimeout(450);
  assert.equal(await page.evaluate(()=>localStorage.getItem('apex-shift-v9-save0')),before);
  report.career=JSON.parse(before).name+' 58 / 9.0 to 10.0 unchanged';
  console.log(report.career);await page.reload();
  await page.waitForTimeout(1100);await click('lab');await page.waitForSelector('#labCanvas');await page.selectOption('#carPick','2');
  console.log(await page.locator('#labRead').innerText());
  await page.click('#open10');await page.waitForTimeout(1200);await screenshot('assembly');
  await page.click('#join10');await page.waitForTimeout(900);
  await page.click('#local10 summary');
  await page.locator('#file10').setInputFiles('../models10/W14-L2.glb');
  await page.waitForFunction(()=>document.querySelector('#status10').textContent.includes('다른 팀'));
  report.wrongTeam='rejected';
  await page.locator('#file10').setInputFiles('../models10/RB19-L0.glb');
  await page.waitForFunction(()=>document.querySelector('#status10').textContent.includes('저장됨'));
  report.imported=await page.locator('#current10').innerText();
  await page.reload();
  await page.waitForFunction(()=>globalThis.Parts10?.get(2)?.name==='RB19-L0.glb');
  report.persisted=await page.evaluate(()=>Parts10.get(2).live);
  await click('lab');
  for(let i=0;i<6;i++){
   await page.click('#study10-'+i);await page.waitForTimeout(900);if(i===0||i===1||i===3)await screenshot('detail'+i);
  }
  await page.click('#join10');await page.selectOption('#tyrePick',{index:4});
  for(let i=0;i<10;i++)await page.selectOption('#hitPick',{index:i});
  await page.keyboard.press('Escape');await page.waitForTimeout(500);
  await click('instant');
  await page.waitForSelector('#speed',{timeout:35000});
  await page.waitForTimeout(340);await page.keyboard.down('w');await page.waitForTimeout(1500);
  report.speed=await page.locator('#speed').innerText();console.log('km/h',report.speed);assert(+report.speed>5);
  await screenshot('driving');await page.keyboard.press('c');await page.waitForTimeout(430);await screenshot('onboard');
  await page.keyboard.up('w');await page.keyboard.down('s');await page.waitForTimeout(470);await page.keyboard.up('s');
  report.braking=await page.locator('#speed').innerText();
  await page.reload();await click('lab');await page.click('#local10 summary');await page.click('#restore10');
  await page.waitForFunction(()=>!Parts10.get(2));await page.reload();
  report.original=await page.evaluate(async()=>{await Parts10.ready;return !Parts10.get(2)});
  assert(report.original);assert.equal(await page.evaluate(()=>localStorage.getItem('apex-shift-v9-save0')),before);
  assert.equal(report.errors.length,0);
  fs.writeFileSync('tests/runs10/play-'+report.source+'.json',JSON.stringify(report,null,2));console.log(report);
 }catch(e){await screenshot('qa-failure');console.log((await page.locator('body').innerText()).slice(-640));throw e}
 finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});