'use strict';
// Validate included test results, screenshots, source package layout and optional GLB archive contents.
// Run from v10/src after the build. The optional argument is the folder with models.json.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
process.chdir(path.resolve(__dirname,'..'));
const load=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const files=folder=>fs.readdirSync(folder,{withFileTypes:true}).filter(d=>d.isFile()).map(d=>d.name);
const read=f=>fs.readFileSync(f,'utf8');
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function verifyGame(){
 const v9=load('tests/results/bench9.json'),v10=load('tests/results/bench10.json');
 assert.equal(v10.version,'10.0');
 for(const k of ['peaks','steering','brake','wetBrake','straight'])assert.deepStrictEqual(v10[k],v9[k],k);
 for(const mode of ['','-wet','-keys']){
  const {summary:s,rows}=load('tests/results/matrix10'+mode+'.json');
  for(const k of ['total','valid','noDamage','finished','noImpacts'])assert.equal(s[k],220,k+' '+mode);
  assert.equal(rows.length,220);
 }
 const output=read('tests/runs10/roundtrip.txt');
 assert.equal((output.match(/PASS live import /g)||[]).length,70);
 for(const type of ['src','dist']){
  const t=load('tests/runs10/play-'+type+'.json');
  assert.deepEqual(t.errors,[]);assert.equal(t.original,true);assert.equal(t.wrongTeam,'rejected');
  assert.match(t.career,/9\.0 to 10\.0 unchanged/);assert(+t.speed>+t.braking);
 }
 const changes=load('tests/runs10/edits.json');
 assert.equal(Object.keys(changes.changedPixels).length,6);
 for(const [name,[a,b]]of Object.entries(changes.changedPixels)){assert(a>30,name);assert.equal(b,0,name)}
 const laps=load('tests/results/sustained2.json');
 assert.equal(laps.at(-1).s,900);assert(laps.every(r=>r.active===20));
 const suite=read('tests/suite10.cjs').match(/suite\.length\?suite:\[([^\]]+)\]/)[1].replaceAll("'","").split(',');
 assert.equal(suite.length,26);
 for(const name of suite)assert.match(read('tests/runs10/'+name+'.txt').trim(),/Exit 0$/,name);
 console.log('OK · 26 suite reports, 660 laps, controls, 70 imports, 6 edit views, two browser runs, 900 s physics');
}
function verifyMedia(){
 const known=new Map(read('tests/runs10/SHA256SUMS.txt').trim().split(/\r?\n/).map(line=>[line.slice(66),line.slice(0,64)]));
 const game='APEX-SHIFT-10.0.html',view='APEX-SHIFT-10.0-Review.html';
 assert.equal(hash('../dist/'+game),known.get(game),'Standalone build has changed');
 if(fs.existsSync('../dist/'+view))assert.equal(hash('../dist/'+view),known.get(view),'Review has changed');
 assert.equal(hash('../captures/10-car2-20.webp'),known.get('APEX-SHIFT-10.0-RB19.webp'),'Preview has changed');
 const folder='../captures/',entries=files(folder),before=entries.filter(x=>x.startsWith('9-')&&x.endsWith('.webp'));
 assert.equal(before.length,234);
 for(const old of before){
  for(const name of [old,'10-'+old.slice(2)]){
   const buf=fs.readFileSync(folder+name);
   assert.equal(buf.toString('ascii',8,12),'WEBP',name);assert(buf.length>14000,name);
  }
 }
 for(const id of ['perf','pack','pit']){
  const data=load(folder+'10-'+id+'.json');assert.equal(data.rows.length,4);
  assert.deepEqual(data,load('tests/runs10/'+id+'.json'));
  for(const r of data.rows){
   assert.equal(r.grid,20);assert.equal(r.frames,360);assert(r.gpuFrames>0);
   assert.equal(r.width,1920);assert.equal(r.height,1080);
   assert(r.low1<=r.fps&&r.min<=r.low1);assert(r.worst>=r.p99);
  }
 }
 const soak='tests/runs10/soak.json';
 if(fs.existsSync(soak)){
  const data=load(soak);assert(data.rows[0].frames>8000);assert(!data.rows[0].webglLost);
  assert(data.windows.every(w=>!w.webglLost));console.log('OK · continuous run',data.rows[0].frames,'frames');
 }
 console.log('OK · 234 pairs, 12 performance samples');
 for(const file of ['../../v9/dist/APEX-SHIFT-9.0.html','../dist/APEX-SHIFT-10.0.html','../dist/APEX-SHIFT-10.0-Review.html']){
  if(file.endsWith('Review.html')&&!fs.existsSync(file))continue;
  console.log(hash(file),path.basename(file));
 }
}
function verifyModels(folder){
 const list=load(path.join(folder,'models.json'));
 assert.equal(list.length,70);assert.equal(new Set(list.map(m=>m.name)).size,70);
 assert.equal(files(folder).filter(n=>n.endsWith('.glb')).length,70);
 let bytes=0;
 for(const rec of list){
  assert.match(rec.name,/^[a-zA-Z0-9._-]+\.glb$/);assert.equal(rec.round,1);
  const f=path.join(folder,rec.name);
  assert.equal(fs.statSync(f).size,rec.bytes);assert.equal(hash(f),rec.sha256,rec.name);
  bytes+=rec.bytes;
 }
 console.log('OK · 70 GLBs, '+bytes+' bytes, SHA-256 verified');
}
verifyGame();
verifyMedia();
if(process.argv[2])verifyModels(process.argv[2]);
