import {authorData} from './legacy-fixture.mjs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {runInThisContext,Script} from 'node:vm';
import {pixels} from '../app/core/codec.mjs';

// Offline logic test using the actual bundled Three.js loader, without a GPU or a browser.
test('bundle • Three.js, 4 canais, hierarquia, undo/redo e visibilidade (renderer simulado)',async t=>{
  const html=await fs.readFile(new URL('../Aether.html',import.meta.url),'utf8');
  const [vendor,code]=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(r=>r[1]);
  class Element{
    constructor(){this.children=[];this.classList={add(){},remove(){},toggle(){}};this.style={};this.value='';this.clientWidth=900;this.clientHeight=600;}
    add(e){this.children.push(e);}
    append(...v){this.children.push(...v);}
    replaceChildren(...v){this.children=v;}
    setAttribute(){}
    addEventListener(){}
    scrollIntoView(){}
    click(){this.onclick?.();}
  }
  const elems=new Map(),get=id=>{if(!elems.has(id))elems.set(id,new Element());return elems.get(id);};
  Object.assign(globalThis,{confirm:()=>true,window:globalThis,self:globalThis,devicePixelRatio:1,addEventListener(){},
    document:{getElementById:get,createElement:()=>new Element(),createTextNode:String,createDocumentFragment:()=>new Element()},
    requestAnimationFrame(){},ResizeObserver:class{observe(){}},Option:class{constructor(name,value){this.name=name;this.value=value;}},
    createImageBitmap:async blob=>{const p=await pixels(new Uint8Array(await blob.arrayBuffer()));return {width:p.w,height:p.h};}});
  const cleanCode=new Script(vendor);cleanCode.runInThisContext();
  globalThis.THREE.WebGLRenderer=class{setPixelRatio(){} setSize(){} render(){}};
  get('clips').value='-1';
  const api=runInThisContext('(()=>{'+code+'\nreturn {get current(){return {job,scene,model,report,objects,materialTracks,skeletonView}},openFiles,select:choose,seek,capture:fn=>{download=fn;}};})()');
  const ready=async()=>{
    for(let i=0;i<200&&api.current.job;i++)await new Promise(res=>setTimeout(res,10));
    assert.equal(get('status').textContent,'✓ Pronto',get('log').textContent);
  };
  await ready();
  const {model,objects,materialTracks,scene}=api.current;
  assert.equal(objects.filter(Boolean).length,120);assert.equal(materialTracks.length,1);
  assert.equal(model.animations.length,4);
  const obj=id=>objects[scene.g.nodes.findIndex(n=>n.extras.awc.id===id)];
  const lights=[];model.scene.traverse(o=>{if(o.material?.name==='Âmbar')lights.push(o.material);});
  api.seek(.5);
  assert.ok(Math.abs(obj('tip').quaternion.y)>.29);
  assert.ok(Math.abs(obj('prism').position.y-1.39)<1e-5);
  assert.ok(Math.abs(obj('reed_18').morphTargetInfluences[0]-.5)<.001);
  assert.ok(lights.length&&Math.abs(lights[0].emissive.r-.68)<.001);
  api.seek(0);assert.ok(Math.abs(obj('tip').quaternion.y)<1e-6);
  api.select(0);get('clone').click();await ready();assert.equal(api.current.report.instances,113);
  get('undo').click();await ready();assert.equal(api.current.report.instances,112);
  get('redo').click();await ready();assert.equal(api.current.report.instances,113);
  get('visible').checked=false;get('visible').onchange();await ready();
  assert.equal(api.current.objects.at(-1).visible,false);

  const base=await fs.mkdtemp(path.join(os.tmpdir(),'AWC UI '));
  t.after(()=>fs.rm(base,{recursive:true,force:true}));
  await authorData(base);
  const {frost}=await import('./wing-fixture.mjs');await frost(path.join(base,'Item'));
  const files=[];
  for(const dir of ['Item','World1','Object1']){
    for(const name of await fs.readdir(path.join(base,dir))){
      const file=new File([await fs.readFile(path.join(base,dir,name))],name);
      Object.defineProperty(file,'webkitRelativePath',{value:'Data/'+dir+'/'+name});
      files.push(file);
    }
  }
  await api.openFiles(files);
  get('quality').value='4';get('entries').value='Data/Item/Vela.bmd';
  get('loadEntry').click();await ready();
  assert.equal(api.current.model.animations.length,2);
  get('bones').checked=true;get('bones').onchange();
  assert.equal(api.current.skeletonView.bones.length,2);
  const bone=id=>api.current.objects[api.current.scene.g.nodes.findIndex(n=>n.extras.awc.id===id)];
  api.seek(1/24);assert.ok(bone('item_j1').quaternion.x>.33);
  get('clips').value='1';get('clips').onchange();api.seek(1/24);
  assert.ok(bone('item_j1').quaternion.x<-.09);
  get('entries').value='Data/Item/AsasDeGeada.bmd';get('loadEntry').click();await ready();
  assert.equal(api.current.report.materials.length,2);
  assert.equal(api.current.skeletonView.bones.length,5);
  for(const [index,quarter] of [[0,.5],[1,.25],[2,.375]]){
    get('clips').value=String(index);get('clips').onchange();api.seek(quarter);
    assert.ok(Math.abs(bone('item_j1').quaternion.y)>.07);
  }
  get('entries').value='Data/World1/Terrain.map';get('loadEntry').click();await ready();
  assert.equal(api.current.report.instances,4);assert.equal(api.current.skeletonView.bones.length,4);
  api.seek(1/24);
  for(const id of ['obj_00001_j1','obj_00002_j1'])assert.ok(bone(id).quaternion.x>.33);
  api.select(api.current.scene.g.nodes.findIndex(n=>n.extras.awc.id==='obj_00002'));
  const box=get('fields').children[0].children[0].children[0].children[1];
  assert.equal(box.value,127.5);box.valueAsNumber=129;box.onchange();await ready();
  assert.equal(bone('obj_00002_rig').position.x,129);
  assert.equal(bone('obj_00001_rig').position.x,126);
  const expected=api.current.report;
  function folderFiles(dir,as=dir){
    return files.filter(f=>f.webkitRelativePath.startsWith('Data/'+dir+'/')).map(f=>{
      const copy=new File([f],f.name);
      Object.defineProperty(copy,'webkitRelativePath',{value:as+'/'+f.name});return copy;
    });
  }
  const world=folderFiles('World1'),paired=folderFiles('Object1');
  const extra=files=>get('extraFolder').onchange({target:{files,value:'picker'}});
  const terrain=world.find(f=>f.name==='Terrain.map');
  const single=new File([terrain],terrain.name);
  const previous=api.current.scene;
  await api.openFiles(world);
  assert.equal(get('status').textContent,'Aguardando Object1');
  assert.equal(get('chooseExtra').textContent,'Selecionar Object1');
  assert.equal(get('mapHelp').hidden,false);assert.equal(get('export').disabled,true);assert.equal(api.current.scene,previous);
  await extra(folderFiles('Object1','Object2'));
  assert.match(get('log').textContent,/Pasta incorreta/);
  assert.equal(api.current.scene,previous);
  await extra(paired);await ready();
  assert.equal(get('mapHelp').hidden,true);assert.equal(get('export').disabled,false);
  assert.equal(api.current.report.instances,4);
  assert.deepEqual(api.current.report.clips,expected.clips);
  assert.equal(bone('obj_00002_rig').position.x,127.5);
  const loaded=api.current.scene;
  await api.openFiles([single]);
  assert.equal(get('status').textContent,'Aguardando Data');
  get('stopPair').click();assert.equal(get('mapHelp').hidden,true);
  await extra(files);assert.equal(api.current.scene,loaded);
  await api.openFiles([single]);await extra(files);await ready();
  assert.equal(get('entries').value,'Data/World1/Terrain.map');
  assert.equal(api.current.report.source.placements,3);
  const beforeError=api.current.scene;
  await api.openFiles([new File([new Uint8Array(196610).fill(93)],'EncTerrain1.map')]);
  assert.equal(get('status').textContent,'Falha');
  assert.match(get('log').textContent,/EncTerrain1\.map.*perfil 0/);
  assert.equal(get('mapHelp').hidden,true);assert.equal(api.current.scene,beforeError);
  const other=new File([new Uint8Array(196610).fill(13)],'EncTerrain1.map');
  Object.defineProperty(other,'webkitRelativePath',{value:'World1/EncTerrain1.map'});
  await api.openFiles([...world,other]);
  assert.equal(get('library').hidden,false);
  get('entries').value='World1/EncTerrain1.map';await get('loadEntry').onclick();
  assert.equal(get('status').textContent,'Falha');assert.equal(api.current.scene,beforeError);
  get('entries').value='World1/Terrain.map';await get('loadEntry').onclick();
  assert.equal(get('status').textContent,'Aguardando Object1');
  await extra(paired);await ready();assert.equal(api.current.report.instances,4);
  await api.openFiles([single]);await extra(world);
  assert.equal(get('status').textContent,'Aguardando Object1');
  await extra(paired);await ready();
  assert.equal(api.current.report.instances,4);

  // Same file names under different worlds. Exercise the actual select → load path.
  const {numbered}=await import('./world-fixture.mjs');
  const dense=process.env.AWC_DENSE_TEST==='1';
  for(let number=2;number<=5;number++){
    const big=dense&&number===4;
    const {world,objects,table,map}=await numbered(base,number,big?9399:number+2,big);
    if(number===2){
      await fs.copyFile(map,path.join(world,'Terrain2.map'));
      const data=Buffer.from(await fs.readFile(table)).subarray(0,63);
      data.writeUInt16LE(2,1);
      await fs.writeFile(path.join(world,'Terrain2.obj'),data);
    }
    if(number===3)await fs.unlink(path.join(objects,'tecido.OZT'));
    if(number===5)await fs.unlink(path.join(objects,'Object31.bmd'));
    for(const dir of [world,objects])for(const name of await fs.readdir(dir)){
      const f=new File([await fs.readFile(path.join(dir,name))],name);
      Object.defineProperty(f,'webkitRelativePath',{value:'Data/'+path.basename(dir)+'/'+name});files.push(f);
    }
  }
  await api.openFiles(files);
  const pick=async name=>{
    get('entries').value='Data/'+name;get('entries').onchange();
    assert.equal(get('export').disabled,true);
    await get('loadEntry').onclick();
    assert.equal(get('filename').textContent,name,get('log').textContent);
    assert.equal(get('export').disabled,false);
  };
  for(const [name,count] of [['World1/Terrain.map',4],['World2/Terrain.map',5],['World2/Terrain2.map',3],
    ['World3/Terrain.map',6],['World4/Terrain.map',dense?9400:7]]){
    const previousFind=THREE.PropertyBinding.findNode;
    await pick(name);await ready();
    assert.equal(THREE.PropertyBinding.findNode,previousFind);
    assert.equal(api.current.report.instances,count);
    assert.equal(api.current.report.source.world,Number(name[5]));
    assert.equal(api.current.report.source.table,name.slice(7,-3)+'obj');
    if(name.startsWith('World3'))assert.deepEqual([...api.current.report.source.sharedItemTextures],['tecido.OZT']);
    if(name.startsWith('World4')&&dense){
      assert.equal(api.current.report.nodes,76320);
      assert.equal(api.current.report.skins,6692);
      assert.equal(api.current.model.animations[0].tracks.length,6692);
      api.seek(1/24);
      assert.ok(bone('obj_06692_j1').quaternion.x>.33);
    }
  }
  await pick('World5/Terrain.map');
  assert.equal(get('status').textContent,'Prévia parcial');assert.equal(get('partialGLB').hidden,false);
  assert.match(get('log').textContent,/Object31\.bmd/);
  assert.equal(api.current.report.source.unresolvedPlacements,5);
  assert.equal(api.current.report.instances,3);
  assert.equal(get('save').disabled,false);
  const downloads=[];
  api.capture((name,buffer)=>downloads.push({name,bytes:Buffer.from(buffer)}));
  get('format').value='zip';
  globalThis.confirm=()=>false;
  await get('export').onclick();assert.equal(downloads.length,0);
  globalThis.confirm=()=>true;
  await get('export').onclick();
  assert.equal(downloads[0]?.name,'Aether-Unreal-PARCIAL.zip',get('log').textContent);
  for(const key of ['scene.glb','manifest.json','report.json','pendencias.json'])assert.ok(downloads[0].bytes.includes(key));
  get('issues').click();assert.equal(JSON.parse(downloads[1].bytes).positions.length,5);
  assert.equal(get('fixType').value,'30');
  const fixes=files.filter(f=>['Vela.bmd','tecido.OZT'].includes(f.name)&&f.webkitRelativePath.includes('/Item/'));
  await get('fixFiles').onchange({target:{files:fixes,value:'selected'}});
  assert.equal(get('status').textContent,'Modelo vinculado',get('log').textContent);
  assert.equal(api.current.report.skins,7);assert.equal(api.current.report.clips.length,4);
  api.seek(1/24);assert.ok(bone('sub_30_4_2').quaternion.x>.33);
  assert.equal(get('fixPanel').hidden,true);
  get('undo').click();await ready();assert.ok(api.current.report.source.incomplete);
  get('redo').click();await ready();assert.ok(!api.current.report.source.incomplete);
  await get('export').onclick();assert.equal(downloads[2].name,'Aether-Unreal.zip');
  const lone=new File([files.find(f=>f.name==='Vela.bmd')],'Vela.bmd');
  await api.openFiles([lone]);assert.equal(get('status').textContent,'Aguardando Item');
  await extra(files);await ready();
  assert.equal(get('filename').textContent,'Item/Vela.bmd');assert.equal(api.current.report.skins,1);
  assert.equal(get('export').disabled,false);
  const bad=new Uint8Array(await lone.arrayBuffer());bad[3]=12;
  await api.openFiles([new File([bad],'Teste.bmd')]);
  assert.match(get('log').textContent,/Teste\.bmd.*BMD 12/);
  assert.equal(get('filename').textContent,'Item/Vela.bmd');
  assert.equal(get('export').disabled,true);assert.equal(get('resume').hidden,false);
  get('resume').click();assert.equal(get('export').disabled,false);
  await api.openFiles([single]);await extra(files);await ready();assert.equal(api.current.report.source.world,1);
  const loose2=new File([files.find(f=>f.webkitRelativePath==='Data/World2/Terrain.map')],'Terrain.map');
  await api.openFiles([loose2]);await extra(files);await ready();assert.equal(api.current.report.source.world,2);
  const profile=new File([JSON.stringify({format:'awc-world/1',effects:[{tile:0,seconds:4,glow:.5}]})],'Terrain.awc.json');
  Object.defineProperty(profile,'webkitRelativePath',{value:'Data/World1/Terrain.awc.json'});
  await api.openFiles([...files,profile]);await pick('World1/Terrain.map');await ready();
  const surface=bone('flow_0').material;
  api.seek(2);assert.ok(Math.abs(surface.map.offset.x-.5)<1e-4);assert.ok(Math.abs(surface.emissive.r-.5)<1e-4);
});
