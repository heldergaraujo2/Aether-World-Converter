// Optional offline smoke test. Needs Playwright and Chromium on the test host.
const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(base){
  const {numbered}=await import('./world-fixture.mjs');
  const root=path.join(base,'Data');
  await fs.cp(path.join(__dirname,'../samples/Data'),root,{recursive:true});
  const dense=process.argv.includes('--dense');
  for(let n=2;n<=5;n++){
    const big=dense&&n===4;
    const {world,objects,map,table}=await numbered(root,n,big?9399:n+2,big);
    if(n===2){
      await fs.copyFile(map,path.join(world,'Terrain2.map'));
      const more=Buffer.concat([await fs.readFile(table),(await fs.readFile(table)).subarray(3,33)]);
      more.writeUInt16LE(n+3,1);
      await fs.writeFile(path.join(world,'Terrain2.obj'),more);
    }
    if(n===3)await fs.unlink(path.join(objects,'tecido.OZT'));
    if(n===5)await fs.unlink(path.join(objects,'Object31.bmd'));
  }
  const compat=await numbered(root,34,8);
  for(const n of ['01','31']){
    const file=path.join(compat.objects,'Object'+n);
    await fs.rename(file+'.bmd',file+'.awc.bmd');
    await fs.writeFile(file+'.bmd',Buffer.from([66,77,68,12]));
  }
  const enc=path.join(compat.world,'EncTerrain34');
  await fs.copyFile(compat.map,enc+'.awc.map');
  await fs.copyFile(compat.table,enc+'.awc.obj');
  await fs.writeFile(enc+'.map',Buffer.alloc(196610,83));
  const broken=await numbered(root,11,4),obj=await fs.readFile(broken.table);
  obj.writeFloatLE(NaN,3+6);await fs.writeFile(broken.table,obj);
  const height=Buffer.alloc(66620);height.write('BM');height.write('BM',4);
  height.writeUInt32LE(196664,6);height.writeUInt32LE(54,14);height.writeUInt32LE(40,18);
  height.writeUInt32LE(256,22);height.writeUInt32LE(256,26);height.writeUInt16LE(1,30);
  height.writeUInt16LE(24,32);height.fill(190,58);
  await fs.writeFile(path.join(broken.world,'TerrainHeight.OZB'),height);
  const invalid=Buffer.from(await fs.readFile(path.join(root,'Item','Vela.bmd')));
  invalid[3]=12;await fs.writeFile(path.join(root,'Item','Incompativel.bmd'),invalid);
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1380,height:780}});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(process.env.AWC_HTML||path.join(__dirname,'../Aether.html'))).href);
    const el=id=>page.locator('#'+id);
    const status=async()=>el('status').textContent();
    const finish=async()=>page.waitForFunction(()=>document.getElementById('progress').hidden,null,{timeout:120000});
    await finish();
    assert.ok(await el('canvas').evaluate(c=>!!c.getContext('webgl2')));
    assert.doesNotMatch(await el('log').textContent(),/Sem WebGL/);
    await el('folder').setInputFiles(root);
    await el('quality').selectOption('4');
    const pick=async name=>{
      await el('entries').selectOption('Data/'+name);
      assert.equal(await el('export').isDisabled(),true);
      await el('loadEntry').click();
      await finish();
      const r=await page.evaluate(()=>Object.fromEntries(['filename','status','stats','count','log'].map(id=>[id,document.getElementById(id).textContent])));
      console.log(JSON.stringify({name,...r,log:r.log.split('\n').slice(0,3)}));
      return r;
    };
    for(const [name,n] of [['World1/Terrain.map',4],['World2/Terrain.map',5],['World2/Terrain2.map',6],
      ['World3/Terrain.map',6],['World4/Terrain.map',dense?9400:7],['World5/Terrain.map',3],['World11/Terrain.map',4],
      ['World34/EncTerrain34.map',9],['Item/AsasDeGeada.bmd',1]]){
      const r=await pick(name),partial=/^World(5|11)\//.test(name);
      assert.equal(r.status,partial?'Prévia parcial':'✓ Pronto');
      assert.equal(r.filename,name);
      assert.ok(r.stats.startsWith(n+' instâncias '));
      assert.equal(await el('export').isDisabled(),false);
      if(name.startsWith('World3/'))assert.match(r.log,/pasta Item/);
      if(name.startsWith('World11'))assert.match(await el('notice').textContent(),/Posições inválidas ignoradas • 1/);
      if(name.startsWith('World34'))assert.match(r.log,/par aberto/);
      if(name.startsWith('World5'))assert.match(r.log,/Object31/);
      if(name==='World2/Terrain2.map'){
        const wait=page.waitForEvent('download');
        await el('export').click();
        const file=await wait;
        assert.equal(file.suggestedFilename(),'Aether-Unreal.zip');
        const zip=await fs.readFile(await file.path());
        assert.ok(['scene.glb','manifest.json','report.json'].every(s=>zip.includes(s)));
        console.log(JSON.stringify({package:file.suggestedFilename(),bytes:zip.length}));
      }
    }
    const bad=await pick('Item/Incompativel.bmd');
    assert.equal(bad.status,'Falha');assert.match(bad.log,/BMD 12/);
    assert.equal(bad.filename,'Item/AsasDeGeada.bmd');
    assert.ok(await el('export').isDisabled());
    await el('resume').click();assert.ok(await el('export').isEnabled());
    assert.deepEqual(errors,[]);
    console.log('PASS • Chromium '+browser.version()+' WebGL2 via SwiftShader');
  }finally{await browser.close();}
}
fs.mkdtemp(path.join(os.tmpdir(),'awc-ui-')).then(async base=>{
  try{await run(base);}finally{await fs.rm(base,{recursive:true,force:true});}
}).catch(e=>{console.error(e);process.exitCode=1;});
