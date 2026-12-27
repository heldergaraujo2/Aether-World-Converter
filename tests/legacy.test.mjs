import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {authorData,pennant} from './legacy-fixture.mjs';
import {parseBmd} from '../app/core/bmd.mjs';
import {objectFiles,openLayers,entries,heights} from '../app/core/world.mjs';
import {readScene,convert,verifyPackage} from '../app/cli/io.mjs';
import {validate,getData} from '../app/core/validation.mjs';
import {awc} from '../app/core/scene.mjs';

const temp=async t=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'AWC projeto próprio '));
  t.after(()=>fs.rm(root,{recursive:true,force:true}));
  await authorData(root);return (...args)=>path.join(root,...args);
};
process.env.AWC_TILE_QUALITY='4';
process.env.AWC_BMD_FPS='24';
test('Item • textura TGA encapsulada, dois ossos, dois clipes e reabertura independente da origem',async t=>{
  const f=await temp(t),file=f('Item/Vela.bmd'),s=await readScene(file),r=await validate(s);
  assert.equal(r.materials[0].mode,'BLEND');assert.equal(r.textures[0].minAlpha,96);
  assert.equal(s.g.skins[0].joints.length,2);assert.equal(r.skins,1);
  assert.deepEqual(r.clips.map(c=>c.tracks[0].keys),[4,5]);
  assert.equal(r.clips[0].tracks[0].kind,'skeletal');
  const p=s.g.meshes[0].primitives[0],pos=getData(s,p.attributes.POSITION),j=getData(s,p.attributes.JOINTS_0);
  assert.equal(pos.get(2,1),1);assert.equal(j.get(2,0),1);assert.equal(j.get(0,0),0);
  const out=await convert(file,f('Exportado'),undefined,false,true);
  await fs.rename(f('Item'),f('Movido'));
  const after=await verifyPackage(f('Exportado'));
  assert.equal(after.sha256,out.sha256);assert.deepEqual(after.clips,r.clips);
  const external=await validate(await readScene(f('Exportado/scene.gltf')));
  assert.deepEqual(external.clips,r.clips);assert.deepEqual(external.textures,r.textures);
  await fs.appendFile(f('Exportado/scene.bin'),'!');
  await assert.rejects(verifyPackage(f('Exportado')),/BIN divergente/);
});
test('Pose fixa • mantém o esqueleto no BMD avulso e respeita ausência de ação',async t=>{
  const f=await temp(t),r=await validate(await readScene(f('Item/Placa.bmd')));
  assert.equal(r.skins,1);assert.deepEqual(r.clips,[]);assert.equal(r.textures[0].mime,'image/jpeg');
  assert.ok(r.warnings.some(w=>w.includes('repouso')));
});
test('Terreno autoral • camadas, altura, luz, dois tipos e poses de três instâncias',async t=>{
  const f=await temp(t),s=await readScene(f('World1/Terrain.map')),report=await validate(s);
  assert.equal(report.source.placements,3);assert.equal(report.instances,4);
  assert.deepEqual(report.source.terrain,{type:'mesh',grid:[256,256],layers:2,tiles:2,lightmap:true,bakedPixels:1024,texelsPerTile:4});
  assert.equal(report.meshes[0][0].triangles,131072);
  assert.equal(report.uniqueMeshes,3);assert.equal(report.skins,2);
  assert.deepEqual(report.clips.map(c=>c.tracks.length),[2,2]);
  const get=id=>s.g.nodes.find(n=>awc(n).id===id);
  assert.deepEqual(get('obj_00001_rig').translation,[126,.25,-128]);
  assert.deepEqual(get('obj_00002_rig').scale,[1.5,1.5,1.5]);
  assert.ok(Math.abs(get('obj_00002_rig').rotation[1]-Math.sin(Math.PI/12))<1e-6);
  assert.equal(get('obj_00001').mesh,get('obj_00002').mesh);
  assert.notEqual(get('obj_00001').skin,get('obj_00002').skin);
  assert.equal(get('obj_00003').skin,undefined);
});
test('World2 • índice de mundo, prefixo numérico e resolução de Object2 em outra caixa',async t=>{
  const f=await temp(t);
  await fs.rename(f('World1'),f('World2'));await fs.rename(f('Object1'),f('OBJECT2'));
  await fs.rename(f('OBJECT2/Tree01.bmd'),f('OBJECT2/Object01.bmd'));
  await fs.rename(f('OBJECT2/Stone01.bmd'),f('OBJECT2/Object31.bmd'));
  for(const ext of ['map','obj']){
    const file=f('World2/Terrain.'+ext),b=await fs.readFile(file);b[0]=1;
    await fs.writeFile(file,Buffer.concat([Buffer.of(0),b]));
  }
  const s=await readScene(f('World2/Terrain.map'));
  assert.equal(s.g.extras.awcImport.world,2);
  assert.deepEqual(s.g.extras.awcImport.models.map(m=>m.model),['Object01','Object31']);
  assert.ok(objectFiles(1,95).includes('Curtain01.bmd'));
});
test('Recusa arquivo desconhecido sem trocar para vizinho, dependência ausente e item truncado',async t=>{
  const f=await temp(t),dest=f('Recusado');
  await fs.writeFile(f('World1/EncTerrain1.map'),Buffer.alloc(196610,91));
  await assert.rejects(convert(f('World1/EncTerrain1.map'),dest),/Nenhum outro mapa/);
  await assert.rejects(fs.stat(dest),{code:'ENOENT'});
  await fs.unlink(f('Item/tecido.OZT'));
  await assert.rejects(readScene(f('Item/Vela.bmd')),/Dependência ausente/);
  await fs.unlink(f('Object1/Tree01.bmd'));
  await assert.rejects(readScene(f('World1/Terrain.map')),/Object1/);
  assert.throws(()=>parseBmd(pennant().subarray(0,-1)),/truncado/);
  const b=pennant();b[3]=99;assert.throws(()=>parseBmd(b),/fora do perfil/);
  assert.throws(()=>openLayers(new Uint8Array(19)),/perfil/);
  assert.throws(()=>entries(new Uint8Array([0,1,0]),0),/Tabela/);
  assert.throws(()=>heights(new Uint8Array(4)),/OZB/);
});


test('Asas de Geada • pacote original reproduzível, 2 seções, 5 ossos e 3 ações',async t=>{
  const f=await temp(t),{frost}=await import('./wing-fixture.mjs');
  await frost(f('Item'));
  const sample=new URL('../samples/Data/',import.meta.url);
  for(const rel of await fs.readdir(f(),{recursive:true})){
    if(!(await fs.stat(f(rel))).isFile())continue;
    assert.deepEqual(await fs.readFile(f(rel)),await fs.readFile(new URL(rel.split(path.sep).join('/'),sample)));
  }
  const r=await validate(await readScene(f('Item/AsasDeGeada.bmd')));
  assert.equal(r.source.models[0].bones,5);assert.equal(r.meshes[0].length,2);
  assert.equal(r.materials.length,2);assert.equal(r.textures.length,2);
  assert.deepEqual(r.clips.map(c=>c.duration),[2,1,1.5]);
  assert.deepEqual(r.clips.map(c=>c.tracks[0].keys),[49,25,37]);
});
