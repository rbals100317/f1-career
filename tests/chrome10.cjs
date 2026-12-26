'use strict';
// Run the local release10.cjs fixtures with Playwright and installed Chrome.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),out=path.join(__dirname,'../../captures');
const origin='https://apex.test';
const args=process.argv.slice(2);
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 const errors=[];
 try{
  const ctx=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,locale:'ko-KR'});
  for(const arg of args){
   const page=await ctx.newPage();
   page.on('pageerror',e=>{console.log('ERROR',e.message);errors.push(e.message)});
   page.on('console',msg=>{if(['error','warning'].includes(msg.type())&&!/favicon|ReadPixels/.test(msg.text()))console.log(msg.text().slice(0,550))});
   if(!/^(?:9|10)\/[a-z]+$|^review$/.test(arg))throw Error('Unknown test');
   const link=origin+'/'+arg;
   console.log('Opening',arg);
   {
    const [v,route]=arg.split('/');
    const {fixture}=require('./release10.cjs');
    let file=arg==='review'?'../dist/APEX-SHIFT-10.0-Review.html':v==='9'?'../../v9/dist/APEX-SHIFT-9.0.html':'../dist/APEX-SHIFT-10.0.html';
    let body=fs.readFileSync(file,'utf8');
    if(route&&route!=='play'){
     if(v==='9')body=body.replace('forward=unit(sub([0,.44,0],eye));','let target=vehicle?.target10||[0,.44,0];eye=add(eye,sub(target,[0,.44,0]));forward=unit(sub(target,eye));');
     body=body.slice(0,body.lastIndexOf('<script>'))+'<script>('+fixture.toString()+')('+v+',"'+route+'")</script></body></html>';
     let sample=[],job;
     if(['perf','pack','pit','soak'].includes(route))await page.exposeFunction('sample10',(mode,q,open)=>{
      if(open){
       sample=[];
       job=require('child_process').spawn('nvidia-smi',['--query-gpu=memory.used','--format=csv,noheader,nounits','-lms','350'],{windowsHide:true});
       job.on('error',()=>{});
       job.stdout.on('data',chunk=>sample.push(...String(chunk).trim().split(/\s+/).map(Number).filter(x=>x>0)));
       return;
      }
      job?.kill();return sample.length?{min:Math.min(...sample),max:Math.max(...sample),count:sample.length}:null;
     });
     page.once('close',()=>job?.kill());
     await page.exposeFunction('writeQA',(name,data)=>{
      assert(/^(9|10)-[a-zA-Z0-9-]+\.(webp|json)$/.test(name));
      fs.writeFileSync(path.join(out,name),name.endsWith('.webp')?Buffer.from(data,'base64'):data);
     });
     await page.addInitScript(()=>{window.capture10=async(name,data)=>{
      if(data instanceof Blob)data=await new Promise((ok,no)=>{let f=new FileReader();f.onload=()=>ok(f.result.split(',')[1]);f.onerror=no;f.readAsDataURL(data)});
      return window.writeQA(name,data);
     }});
    }
    await page.route('**/*',rt=>rt.request().url()===link?rt.fulfill({contentType:'text/html;charset=utf-8',body}):rt.abort());
   }
   await page.goto(link,{timeout:90000});
   if(arg.endsWith('play')||arg==='review'){
    await page.waitForTimeout(3200);
    console.log((await page.locator('body').innerText()).slice(0,680));
    await page.screenshot({path:path.join(out,arg.replace('/','-')+'.png')});
   }else{
    await page.waitForFunction(()=>/DONE|ERROR/.test(document.querySelector('#qa')?.innerText),null,{timeout:arg==='10/soak'?780000:180000}).catch(()=>{});
    let log=await page.locator('body').innerText();console.log(log.slice(-660));assert(log.includes('DONE')&&!log.includes('ERROR'));
   }
   await page.close();
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});