import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {numbered} from './world-fixture.mjs';
import {authorData} from './legacy-fixture.mjs';
import {readScene,convert,verifyPackage} from '../app/cli/io.mjs';
import {openScene} from '../app/core/importers.mjs';
import {exportPackage} from '../app/core/export.mjs';
import {validate} from '../app/core/validation.mjs';
import {glb,parseGLB} from '../app/core/scene.mjs';
import {completeMapSelection,selectionFiles} from '../app/ui/map-selection.mjs';

process.env.AWC_TILE_QUALITY='4';
async function temp(t){
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'awc-worlds-'));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  return root;
}
async function viewer(root,name){
  const read=async key=>new Uint8Array(await fs.readFile(path.join(root,key)));
  read.names=(await fs.readdir(root,{recursive:true})).map(s=>s.split(path.sep).join('/'));
  read.allowPartial=true;read.tileQuality=4;
  return openScene(name,read);
}
test('World2 a 5 • MAP de 196609 bytes, OBJ de 3 bytes + registros, exportação com reabertura',async t=>{
  const root=await temp(t);
  await authorData(root);
  for(const n of [2,3,4,5]){
    const {map}=await numbered(root,n,n+2);
    const out=path.join(root,'package'+n);
    const created=await convert(map,out);
    const checked=await verifyPackage(out);
    assert.equal(created.sha256,checked.sha256);
    assert.equal(checked.instances,n+3);assert.equal(checked.skins,2);
    assert.deepEqual(checked.clips.map(a=>a.tracks.length),[2,2]);
    const {source}=JSON.parse(await fs.readFile(path.join(out,'manifest.json')));
    assert.equal(source.world,n);assert.equal(source.table,'Terrain.obj');
    assert.deepEqual(source.headers,{map:1,obj:3});
    assert.deepEqual(source.models.map(m=>m.model),['Object01','Object31']);
  }
});
test('World3 • índices explícitos continuam obrigatórios no MAP e OBJ mesmo com cabeçalhos mistos',async t=>{
  const root=await temp(t);
  const {map,table}=await numbered(root,3);
  const a=await fs.readFile(map),b=await fs.readFile(table);
  const indexed=(bytes,value)=>Buffer.concat([Buffer.of(0,value),bytes.subarray(1)]);
  await fs.writeFile(table,indexed(b,2));
  assert.deepEqual((await readScene(map)).g.extras.awcImport.headers,{map:1,obj:4});
  await fs.writeFile(table,indexed(b,1));
  await assert.rejects(viewer(root,'World3/Terrain.map'),/OBJ indica World2.*World3/);
  await fs.writeFile(table,b);await fs.writeFile(map,indexed(a,2));
  assert.deepEqual((await readScene(map)).g.extras.awcImport.headers,{map:2,obj:3});
  await fs.writeFile(map,indexed(a,0));
  await assert.rejects(viewer(root,'World3/Terrain.map'),/MAP indica World1.*World3/);
  await fs.writeFile(map,a);b[0]=2;await fs.writeFile(table,b);
  await assert.rejects(readScene(map),/Tabela/);
});
test('MAP avulso sem índice e BMD • desambiguação exata e duplicatas recusadas',async()=>{
  function file(key,data){
    const f=new File([data],key.split('/').at(-1));
    Object.defineProperty(f,'webkitRelativePath',{value:key});return f;
  }
  for(const [directory,leaf,dir]of [['Data','Terrain.map','World4'],['Item','Vela.bmd','Item']]){
    const pending={request:{directory,world:null},main:leaf,source:selectionFiles([file(leaf,'abc')])};
    const path='Data/'+dir+'/'+leaf,chosen=file(path,'abc'),other=file('Data/World1/'+leaf,'def');
    const match=await completeMapSelection(pending,[other,chosen]);
    assert.equal(match.main,path);
    await assert.rejects(completeMapSelection(pending,[chosen,file('Outro/'+dir+'/'+leaf,'abc')]),/mais de um/);
    await assert.rejects(completeMapSelection(pending,[other]),/difere/);
  }
});
test('World4 • prévia com BMD, textura e piso ausentes mantém posição, sem gerar pacote final',async t=>{
  const root=await temp(t);
  const {world,objects,map}=await numbered(root,4);
  await fs.unlink(path.join(objects,'Object01.bmd'));
  await fs.unlink(path.join(objects,'PEDRA.ozj'));
  await fs.unlink(path.join(world,'TileGrass02.ozt'));
  await assert.rejects(readScene(map),/Object4\/Object01.bmd/);
  const s=await viewer(root,'World4/Terrain.map');
  const r=await validate(s);
  assert.equal(r.instances,2);assert.equal(r.source.unresolvedPlacements,2);
  assert.deepEqual(r.source.missing.map(x=>x.kind),['model','tile','texture']);
  assert.deepEqual(r.source.missing[2].affectedTypes,[{type:30,count:1}]);
  const markers=s.g.nodes.filter(n=>n.extras.awc.missingModel);
  assert.equal(markers.length,2);assert.equal(markers[0].mesh,undefined);
  assert.deepEqual(markers[0].translation,[126,.25,-128]);
  await assert.rejects(exportPackage(parseGLB(glb(s))),/Prévia parcial/);
});
test('World3 • Item do mesmo projeto só é usado quando falta a textura local',async t=>{
  const root=await temp(t);await authorData(root);
  const {objects,map}=await numbered(root,3);
  assert.equal((await readScene(map)).g.extras.awcImport.sharedItemTextures,undefined);
  await fs.unlink(path.join(objects,'tecido.OZT'));
  const r=await validate(await readScene(map));
  assert.deepEqual(r.source.sharedItemTextures,['tecido.OZT']);
  assert.equal(r.source.incomplete,undefined);assert.equal(r.clips.length,2);
  await fs.unlink(path.join(root,'Item','tecido.OZT'));
  await assert.rejects(readScene(map),/Dependência ausente/);
});
test('Item • somente a falta de textura admite prévia. Esqueleto e clipes ficam intactos',async t=>{
  const root=await temp(t);await authorData(root);
  const item='Item/Vela.bmd';
  await fs.unlink(path.join(root,'Item','tecido.OZT'));
  const r=await validate(await viewer(root,item));
  assert.ok(r.source.incomplete);assert.equal(r.skins,1);assert.equal(r.clips.length,2);
  assert.equal(r.source.missing[0].kind,'texture');
  await fs.writeFile(path.join(root,'Item','tecido.OZT'),new Uint8Array(22));
  await assert.rejects(viewer(root,item),/Tecido.tga/);
  await fs.truncate(path.join(root,item),26);
  await assert.rejects(viewer(root,item),/truncado/);
});
test('Piso • uma camada ausente só deixa de ser exigida quando os quatro cantos a ocultam',async t=>{
  const root=await temp(t);
  const {map}=await numbered(root,4);
  const bytes=await fs.readFile(map),i=600;
  bytes[1+i]=9;
  for(const k of [i,i+1,i+256,i+257])bytes[131073+k]=255;
  await fs.writeFile(map,bytes);
  const first=await readScene(map);
  assert.equal(first.g.extras.awcImport.terrain.tiles,2);
  bytes[1+i]=0;await fs.writeFile(map,bytes);
  const ref=await readScene(map);
  assert.equal(Buffer.compare(first.bin,ref.bin),0);
  bytes[1+i]=9;bytes[131073+i+257]=254;await fs.writeFile(map,bytes);
  await assert.rejects(readScene(map),/TileRock03/);
  bytes[131073+i+257]=255;bytes[65537+i]=255;await fs.writeFile(map,bytes);
  await assert.rejects(readScene(map),/TileRock03/);
});
