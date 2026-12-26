// Convert ambientCG's JPG maps to WebP pairs. RGB is diffuse or tangent X,Y + roughness.
// NODE_PATH must include sharp. Input is either original JPG or a base64 transfer.
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto');
const sharp=require(require.resolve('sharp',{paths:[__dirname,p.resolve(p.dirname(process.execPath),'..')]}));
const root=p.resolve(__dirname,'../../materials'),out=p.resolve(__dirname,'../art');
const ids=['Asphalt010','Grass004','Gravel004','Concrete008','Ground003','Metal006','Rock001'],manifest=[];
(async()=>{
 for(const id of ids){
  const item={id,license:'CC0-1.0',origin:'https://ambientcg.com/a/'+id,mirror:'https://github.com/zuujis-cc0/ambientcg-materials-'+id.slice(0,-3).toLowerCase(),inputs:{}};
  const read=async ch=>{
   let name=id+'_1K-JPG_'+ch+'.jpg',file=p.join(root,name),buf=fs.existsSync(file)?fs.readFileSync(file):Buffer.from(fs.readFileSync(p.join(root,id+ch+'.txt'),'utf8'),'base64');
   item.inputs[name]=crypto.createHash('sha256').update(buf).digest('hex');
   return sharp(buf).removeAlpha().toColourspace('srgb').resize(1024,1024).raw().toBuffer();
  };
  const [c,n,r]=await Promise.all(['Color','NormalGL','Roughness'].map(read));
  let sums=[0,0,0],mean=0;
  for(let i=0;i<c.length;i+=3){for(let j=0;j<3;j++)sums[j]+=c[i+j];n[i+2]=r[i];mean+=r[i]}
  item.mean=sums.map(x=>Math.round(x/1048576));item.rough=Math.round(mean/1048576);
  for(let [i,b] of [c,n].entries()){
   let info=await sharp(b,{raw:{width:1024,height:1024,channels:3}}).webp({quality:i?94:91,effort:5,smartSubsample:true}).toFile(p.join(out,id+(i?'-nr':'-c')+'.webp'));
   console.log(id,i,info.size,item.mean,item.rough);
  }manifest.push(item);
 }
 fs.writeFileSync(p.join(out,'materials11.json'),JSON.stringify(manifest,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
