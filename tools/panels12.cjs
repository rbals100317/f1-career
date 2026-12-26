'use strict';
// Round trip ten independent design nets without rewriting any existing file.
// node tools/panels12.cjs extract ./edits
// node tools/panels12.cjs compile ./edits ./body12.next.js
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [cmd,root,output]=process.argv.slice(2);
if(!root||!['extract','compile'].includes(cmd))throw Error('Use extract <folder> or compile <folder> <unused-file.js>');
require('../body12.js');
const {names,designs}=Bodies12,dir=path.resolve(root);
const id='AS12.SURFACE.1';
if(cmd==='extract'){
 fs.mkdirSync(dir,{recursive:true});
 for(const name of names){
  const file=path.join(dir,name+'.json');
  const o={format:id,model:name,unit:'mm',calendar:'0..21',exterior:designs[name]};
  fs.writeFileSync(file,JSON.stringify(o,null,2)+'\n',{flag:'wx'});
  console.log(name,Object.keys(designs[name].stages).length+1,'versions');
 }
}else{
 const widths={nose:4,tub:4,cover:4,pod:7,inlet:9,floor:6,wing:6,perimeter:5};
 const raw=n=>Number.isFinite(n)&&Math.abs(n)<4000;
 function check(d,stage){
  assert(d&&Object.getPrototypeOf(d)===Object.prototype);
  const ok=Object.keys(widths);
  if(!stage)assert.ok(ok.every(k=>Object.hasOwn(d,k)));
  for(const [key,value] of Object.entries(d)){
   if(!stage&&key==='stages'){
    for(const [r,changes] of Object.entries(value)){
     assert(Number.isInteger(+r)&&+r>=1&&+r<=21&&String(+r)===r);check(changes,true);
    }
    continue;
   }
   if(key==='gills'){assert.equal(typeof value,'boolean');continue}
   assert(ok.includes(key),'Unknown key '+key);
   const multi=['nose','tub','cover','pod'].includes(key),rows=multi?value:[value];
   assert(Array.isArray(rows)&&rows.length>=(multi?2:1)&&rows.length<=24);
   for(const [j,row] of rows.entries()){
    assert(Array.isArray(row)&&row.length===widths[key]&&row.every(raw),key+' dimensions');
    if(j>0)assert(key==='pod'?row[0]<rows[j-1][0]:row[0]>rows[j-1][0],key+' station order');
    if(key==='perimeter')assert(row.every(n=>n>0&&n<=1));
    if(key==='floor')assert(Number.isInteger(row[5])&&row[5]>0&&row[5]<7);
    if(key==='inlet')assert(row[2]>0&&row[3]>0&&row[7]>.1&&row[7]<1.1);
    if(key==='pod')assert(row[1]>280&&row[2]>row[3]);
   }
  }
 }
 const lines=[];
 for(const name of names){
  const o=JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
  assert(o.model===name&&o.unit==='mm'&&o.format===id&&o.calendar==='0..21');
  check(o.exterior,false);lines.push('designs['+JSON.stringify(name)+']='+JSON.stringify(o.exterior)+';');
 }
 const src=fs.readFileSync(path.join(__dirname,'../body12.js'),'utf8');
 const start=src.search(/^designs[.\[]/m),end=src.indexOf(' const names=');
 assert(start>0&&end>start);
 const text=src.slice(0,start)+lines.join('\n')+'\n'+src.slice(end);
 new Function(text);
 fs.writeFileSync(path.resolve(output),text,{flag:'wx'});console.log('OK',names.length,'control nets');
}

