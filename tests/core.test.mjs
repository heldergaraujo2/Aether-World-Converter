import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {laboratory} from '../app/core/lab.mjs';
import {openScene} from '../app/core/importers.mjs';
import {glb,workFile,parseGLB,awc} from '../app/core/scene.mjs';
import {validate,getData} from '../app/core/validation.mjs';
import {exportPackage,duplicate,removeNode} from '../app/core/export.mjs';
import {pixels,encodePNG,utf,txt,cleanPath,zipFiles} from '../app/core/codec.mjs';
import {readScene,scan,convert,importUE,verifyPackage,confined} from '../app/cli/io.mjs';
const original=await laboratory();
const copy=()=>structuredClone(original);
const bundle=await exportPackage(original);
const info=JSON.parse(txt(bundle['report.json']));
const memory=files=>async name=>{assert.ok(files[name],'arquivo ausente '+name);return files[name];};
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'AWC ação '));
test.after(async()=>fs.rm(dir,{recursive:true,force:true}));
test('piloto • IDs, texturas, malhas e materiais',()=>{
  assert.deepEqual([info.nodes,info.instances,info.uniqueMeshes,info.textures.length,info.materials.length],[120,112,16,3,10]);
  assert.equal(new Set(original.g.nodes.map(n=>awc(n).id)).size,120);
  assert.equal(info.textures[2].minAlpha,0);assert.equal(info.textures[2].maxAlpha,255);
  assert.deepEqual(info.textures.map(t=>t.pixels),[4096,4096,4096]);
  assert.equal(info.materials[0].channels.normal.space,'linear');
  assert.equal(info.materials[0].channels.base.space,'sRGB');
  assert.equal(info.materials[7].mode,'MASK');assert.equal(info.materials[6].mode,'BLEND');
  assert.equal(info.lights[0].type,'point');
});
test('GLB conserva clipes, tempos, juntas, atributos, UV e transformações locais',async()=>{
  const back=await openScene('pilot.glb',memory({'pilot.glb':bundle['scene.glb']}));
  const result=await validate(back);
  assert.deepEqual(back.bin,original.bin);
  for(const key of ['skins','animations','meshes','materials','textures','accessors','images'])assert.deepEqual(back.g[key],original.g[key]);
  assert.deepEqual(result.clips.map(c=>c.tracks[0].kind),['skeletal','transform','morph','material']);
  for(const c of result.clips)assert.deepEqual([c.duration,c.fps,c.tracks[0].keys,c.loop],[2,24,49,true]);
  const q=getData(back,back.g.animations[0].samplers[0].output);
  assert.ok(q.get(12,1)>.3&&q.get(36,1)<-.3);assert.ok(Math.abs(q.get(48,1)-q.get(0,1))<.00001);
  for(const [i,node] of back.g.nodes.entries()){
    const old=original.g.nodes[i];
    for(const k of ['mesh','translation','rotation','scale','matrix','children','skin'])assert.deepEqual(node[k],old[k]);
    assert.equal(awc(node).id,awc(old).id);
  }
  assert.deepEqual(result.parents,info.parents);assert.deepEqual(result.meshes,info.meshes);
  assert.deepEqual(result.textures,info.textures);
  assert.equal(info.animationRoundtrip.binaryExact,true);
});
test('GLB truncado, OBJ binário e formato não registrado falham',async()=>{
  for(const [name,data] of [['x.glb',bundle['scene.glb'].slice(0,-1)],['x.obj',Uint8Array.of(0,12,13)],['x.bmd',utf('BMD')]])
    await assert.rejects(openScene(name,memory({[name]:data})));
});
test('glTF externo, buffer compartilhado e projeto com tabela de instâncias',async()=>{
  const {g,bin}=copy();g.buffers[0].uri='pasta%20com%20espa%C3%A7os/dados.bin';
  const local=await openScene('a.gltf',memory({'a.gltf':utf(JSON.stringify(g)),'pasta com espaços/dados.bin':bin}));
  assert.equal((await validate(local)).instances,112);
  const doc={format:'aether-scene',version:1,basis:'RH_Y_UP',units:'m',origin:[0,0,0],resource:{path:'base.glb'},instancesFile:'itens.json'};
  const map=await openScene('a.aether-scene.json',memory({'a.aether-scene.json':utf(JSON.stringify(doc)),'base.glb':glb(local),'itens.json':utf('[{"id":"extra","mesh":0,"parent":"portico"}]')}));
  assert.equal((await validate(map)).instances,113);
  assert.equal(map.g.meshes.length,original.g.meshes.length);
});
test('OBJ Wavefront • duas seções, MTL, índices negativos e textura TGA',async()=>{
  const tga=Uint8Array.of(0,0,2,0,0,0,0,0,0,0,0,0,1,0,1,0,32,40,19,21,33,96);
  const files={'a.obj':utf('mtllib a.mtl\nv 0 0 0\nv 1 0 0\nv 1 1 0\nvt 0 0\nvt 1 0\nvt 1 1\nusemtl red\nf 1/1 2/2 3/3\nusemtl nome\nf -1 -2 -3'),
    'a.mtl':utf('newmtl red\nKd 1 0 0\nmap_Kd folha.tga\nnewmtl nome\nKd 0 1 0'),'folha.tga':tga};
  const map=await openScene('a.obj',memory(files)),r=await validate(map);
  assert.equal(r.meshes[0].length,2);assert.equal(r.materials[0].mode,'BLEND');assert.equal(r.textures[0].minAlpha,96);
  assert.deepEqual([...(await pixels(tga,'image/tga')).data],[33,21,19,96]);
  delete files['folha.tga'];await assert.rejects(openScene('a.obj',memory(files)));
});
test('heightmap com escala métrica e PNG corrompido',async()=>{
  const img=await encodePNG(2,2,new Uint8Array([0,0,0,255,255,0,0,255,128,0,0,255,0,0,0,255]));
  const map=await openScene('x.height.json',memory({'x.height.json':utf('{"format":"aether-height/1","image":"x.png","widthM":6,"depthM":4,"minM":-1,"maxM":3}'),'x.png':img}));
  const prim=(await validate(map)).meshes[0][0];
  assert.deepEqual(prim.min,[-3,-1,-2]);assert.deepEqual(prim.max,[3,3,2]);
  img[img.length-6]^=1;await assert.rejects(pixels(img),/CRC/);
});
test('JPEG autoral • decodificação completa e truncamento',async()=>{
  const sample=new Uint8Array(await fs.readFile(new URL('fixtures_original/color.jpg',import.meta.url)));
  const img=await pixels(sample,'image/jpeg');
  assert.equal(img.w*img.h*4,1024);assert.equal(img.data.length,1024);assert.equal(img.minAlpha,255);
  await assert.rejects(pixels(sample.slice(0,-2),'image/jpeg'));
});
test('duplicar, editar, persistir, excluir e proteger junta animada',async()=>{
  const scene=copy(),idx=duplicate(scene.g,0,'copy_1');scene.g.nodes[idx].scale=[1,1.5,1];
  const back=await openScene('a.aether-scene.json',memory({'a.aether-scene.json':workFile(scene)}));
  assert.equal(back.g.nodes[idx].scale[1],1.5);
  assert.throws(()=>removeNode(back.g,back.g.skins[0].joints[1]));
  removeNode(back.g,idx);assert.deepEqual((await validate(back)).clips,info.clips);
});
for(const [label,damage] of Object.entries({
  'ID repetido':g=>awc(g.nodes[1]).id=awc(g.nodes[0]).id,
  'ciclo':g=>g.nodes[0].children=[0],
  'escala zero':g=>g.nodes[0].scale=[1,0,1],
  'valor não finito':g=>g.nodes[1].translation=[0,NaN,0],
  'referência quebrada':g=>g.materials[0].normalTexture.index=77,
  'ação desconhecida':g=>g.animations[0].channels[0].target.path='magic',
  'skin incompleta':g=>g.skins[0].joints.pop(),
  'extensão obrigatória ausente':g=>g.extensionsRequired=['UNKNOWN_TEST'],
  'índice fora da malha':g=>g.meshes[0].primitives[0].indices=99999
})){
  test('rejeita '+label,async()=>{const s=copy();damage(s.g);await assert.rejects(exportPackage(s));});
}
test('bloqueio de paths, links e referências externas',async()=>{
  for(const k of ['../x','a/../b','/x','C:\\x','a/.','http://sample','NUL.txt','%2e%2e/x'])assert.throws(()=>cleanPath(k));
  const s=copy();s.g.buffers[0].uri='%2e%2e%2fdata';
  await assert.rejects(openScene('t.gltf',memory({'t.gltf':utf(JSON.stringify(s.g))})),/inseguro/);
  if(process.platform!=='win32'){await fs.symlink(os.tmpdir(),path.join(dir,'link'));await assert.rejects(confined(dir,'link'));}
});
test('inventário • World1, Object 01, World6, Object12 e ZIP separado',async()=>{
  for(const name of ['World1','Object 01','World6','Object12'])await fs.mkdir(path.join(dir,name));
  await fs.writeFile(path.join(dir,'World1.zip'),'fake');await fs.writeFile(path.join(dir,'World1/x.map'),'abc');
  const inv=await scan(dir);assert.equal(inv.pairs,1);assert.equal(inv.maps[0].world.bytes,3);
  assert.deepEqual(inv.maps.map(m=>m.status),['par','sem Object','sem World']);assert.equal(inv.archives.length,1);
});
test('exportação atômica, acentos, cancelamento, destino existente, alteração de bytes',async()=>{
  const dest=path.join(dir,'São João');
  const ctl=new AbortController();ctl.abort();await assert.rejects(convert('@lab',dest,ctl.signal));await assert.rejects(fs.stat(dest));
  const out=await convert('@lab',dest);assert.equal((await verifyPackage(dest)).sha256,out.sha256);
  await assert.rejects(convert('@lab',dest),/existe/);
  const corrupted=await fs.readFile(path.join(dest,'scene.glb'));corrupted[80]^=3;await fs.writeFile(path.join(dest,'scene.glb'),corrupted);
  await assert.rejects(verifyPackage(dest),/SHA/);
  assert.equal(zipFiles(bundle)[0],80);
});
test('sem motor configurado a integração não simula sucesso',async()=>{
  const old=process.env.AWC_UE_EDITOR;delete process.env.AWC_UE_EDITOR;
  try{await assert.rejects(importUE(dir),/NOT RUN/);}finally{if(old)process.env.AWC_UE_EDITOR=old;}
});

