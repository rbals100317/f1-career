"use strict";
// The race-result worker owns its copy of the session. Only complete checkpoints return to the UI.
importScripts(...['venues','grid','engineering','works','road','power','suspension','tyres','controls','vehicle','collision','weekend','trackside','notebook','team','sport','race'].map(n=>n+'.js?v=2023-10a'));
self.onmessage=e=>{
 const {opts,state}=e.data,s=Racing.create(opts);
 if(!Racing.restore(s,state))throw Error('Invalid starting checkpoint');
 s.closing=true;s.done=s.cars.every(c=>c.finish||c.out);
 let next=0;
 while(!s.done){
  Racing.block(s,8);
  if(performance.now()>next){
   self.postMessage({time:s.time,lap:s.sorted[0].lap});next=performance.now()+180;
  }
 }
 Racing.settle(s);
 self.postMessage({result:Racing.capture(s)});
 self.close();
};


