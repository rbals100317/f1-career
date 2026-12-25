'use strict';
// Manual inspection using the actual showroom renderer. All assets are local.
const http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..');
function gallery(){
 const cv=document.getElementById('car'),nav=document.querySelector('nav'),heading=document.querySelector('h2');
 const view=RaceView.init(cv,{garage:true,t:Grid.circuits[0],opts:{paint:0,number:27},time:0,cars:[]},2);
 if(!view?.studio)throw Error('WebGL 2 unavailable');
 const cfg=Engineering.setup({});
 const poses=[['Front',0,.03,1.4],['Rear',-Math.PI,.036,1.3],['Port',-Math.PI/2,.11,1],['Starboard',Math.PI/2,.11,1],['Front 45',-.79,.252,1.04],['Rear 45',-2.27,.242,1.05],['Overhead',Math.PI/2,1.567,1],['Floor',Math.PI/2,-1.566,1],['Detail',.86,.38,1.97]];
 let team=2,angle=4,i=0,drs=false,clay=false,turn=0;
 const draw=()=>{
  const design=Engineering.profile(team,{i},cfg),vehicle={team,tire:1,player:true,design,cfg,d:0,tread:1,clay,drs,roadAngle:turn};
  const [pose,yaw,el,zoom]=poses[angle];
  view.studio(team,0,yaw,el,design,cfg,vehicle,zoom);
  heading.textContent=[design.name,pose,design.update,drs?'DRS':'Closed',clay?'Clay':'Paint',turn].join('  /  ');
 };
 for(const [name,cb] of [...Engineering.teams.map(([name],id)=>[name,()=>team=id]),...poses.map(([name],id)=>[name,()=>angle=id]),['Round 1 / 22',()=>i=21-i],['Toggle DRS',()=>drs=!drs],['Toggle clay',()=>clay=!clay],['Lock',()=>turn=turn===0?.35:turn===.35?-.35:0]]){
  const button=nav.appendChild(document.createElement('button'));button.textContent=name;button.onclick=()=>{cb();draw()};
 }
 draw();
}
const server=http.createServer((req,res)=>{
 if(req.url!=='/'||req.method!=='GET'||req.headers.host!=='127.0.0.1:'+server.address().port){res.writeHead(404);res.end();return}
 res.setHeader('content-type','text/html;charset=utf-8');res.setHeader('cache-control','no-store');
 const js=['venues','grid','engineering','works','model','world','surface','lighting','view'].map(f=>fs.readFileSync(path.join(root,f+'.js'),'utf8')).join('\n');
 res.end('<!doctype html><meta charset="utf-8"><title>APEX SHIFT / Studio</title><style>body{background:#15181e;color:#ddd;font:14px system-ui;margin:0}button{padding:6px;color:white;background:#303540;border:1px solid #555}nav{padding:8px}h2{padding:0 16px}canvas{display:block;width:100%;height:calc(100vh - 160px);background:linear-gradient(#455162,#87939d 56%,#596571 68%,#20232b)}</style><nav></nav><h2>Vehicle inspector</h2><canvas id="car"></canvas><script>window.onerror=e=>document.querySelector("h2").textContent=String(e);</script><script>'+js+'\n('+gallery.toString()+')();</script>');
});
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
setTimeout(()=>server.close(),900000);
