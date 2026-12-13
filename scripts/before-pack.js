// electron-builder beforePack: the Mac runner installs the speech engine for its own chip only, but we build both.
// Fetches the missing one at the exact version and checks it against package-lock.json before unpacking it.
const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto'),{execFileSync}=require('child_process');
module.exports=async function(ctx){
  if(ctx.electronPlatformName!=='darwin')return;
  const root=path.resolve(__dirname,'..'),lock=require(path.join(root,'package-lock.json'));
  for(const name of ['sherpa-onnx-darwin-x64','sherpa-onnx-darwin-arm64']){
    const dir=path.join(root,'node_modules',name);
    if(fs.existsSync(path.join(dir,'sherpa-onnx.node')))continue;
    const e=lock.packages['node_modules/'+name];
    if(!e)throw new Error(name+' is not in package-lock.json');
    const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ears-'));
    execFileSync('npm',['pack',name+'@'+e.version,'--pack-destination',tmp],{stdio:'ignore'});
    const tgz=path.join(tmp,fs.readdirSync(tmp).find(f=>f.endsWith('.tgz')));
    const got='sha512-'+crypto.createHash('sha512').update(fs.readFileSync(tgz)).digest('base64');
    if(got!==e.integrity)throw new Error(name+': download does not match package-lock.json');
    fs.mkdirSync(dir,{recursive:true});
    execFileSync('tar',['-xzf',tgz,'-C',dir,'--strip-components=1']);
    fs.rmSync(tmp,{recursive:true,force:true});
    console.log('added',name,e.version);
  }
};
