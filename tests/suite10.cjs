'use strict';
const {spawnSync}=require('node:child_process'),fs=require('node:fs');
process.chdir(__dirname+'/..');
const root='tests/runs10/';fs.mkdirSync(root,{recursive:true});
const suite=process.argv.slice(2);
let failed=0;
for(const name of suite.length?suite:['integration','works','graphics','physics','handling','officials','rules','defence','handover','parity','inputs','systems','timed','scenarios','season','car10','garage10','places10','grip10','matrix10','circuits9','academy9','bends9','events9','rates','distance']){
 const args=name==='legacy'?['../../src','../../v6/dist/APEX-SHIFT-6.0-Yas-Finale.json']:name==='distance'?['21','16']:name==='rates'?['.',root+'rates.json']:[];
 const res=spawnSync(process.execPath,['tests/'+name+'.cjs',...args],{encoding:'utf8',maxBuffer:3e6});
 fs.writeFileSync(root+name+'.txt',res.stdout+'\n'+res.stderr+'\nExit '+res.status+'\n');
 console.log(name,res.status,res.status?res.stderr.slice(0,340):'OK');if(res.status)failed++
}
process.exitCode=failed?1:0;
