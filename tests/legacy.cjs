// node tests/legacy.cjs <original 5.0 src directory> <finale json>
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const deps=['venues','grid','engineering','road','power','suspension','tyres','vehicle','collision','race','career'];
const data=require('node:child_process').execFileSync(process.execPath,['-e',
 'for (let n of '+JSON.stringify(deps)+')require("./"+n);'+
 "let g=Career.begin({team:2,seed:556,laps:3});g.phase='hub';Career.timeTrial(g,'qual');let s=Racing.create(Career.options(g,'race'));Racing.block(s,42);g.checkpoint={...Racing.capture(s),auto:true,lap:s.me.lap,rewinds:3};process.stdout.write(JSON.stringify(g))"
],{cwd:process.argv[2],maxBuffer:6000000,encoding:'utf8'});
assert(!JSON.parse(data).checkpoint.extension);
for(const n of deps.concat(['ui','paddock','telemetry','console']))require('../'+n);
for(const raw of [data,fs.readFileSync(process.argv[3],'utf8')]){
 const g=SaveCodec.decode(raw),r=Racing.create({...Career.options(g,'race'),record:true});
 assert(Racing.restore(r,g.checkpoint));const start=r.time,pre=g.results.length;if(!pre)assert.equal(r.me.launch,null);
 assert.equal(r.me.d,g.checkpoint.cars.find(a=>a.id==='me').d);
 const middle=SaveCodec.decode(SaveCodec.encode(g));
 assert.equal(middle.checkpoint.time,start);
 Racing.simulate(r);
 const rep=Career.raceResult(g,r),ex=SaveCodec.encode(g),b=SaveCodec.decode(ex);
 assert.deepEqual(JSON.parse(JSON.stringify(b.results)),JSON.parse(JSON.stringify(g.results)));
 assert.equal(b.results.length,pre+1);assert(!b.checkpoint);
 console.log(JSON.stringify({version:pre?'Yas fixture':'5.0',original:raw.length,track:r.t.code,start,lap:r.me.completed,rank:rep.rank,time:r.me.finish,results:b.results.length,reexport:ex.length,score:Career.board(b).me.score}));
}
assert.throws(()=>SaveCodec.decode('{"__proto__":{}}'));assert.throws(()=>SaveCodec.decode(data.slice(0,-10)));

