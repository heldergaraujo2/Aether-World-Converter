import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {numbered} from './world-fixture.mjs';
import {pennant,authorData} from './legacy-fixture.mjs';
import {readScene,convert,verifyPackage} from '../app/cli/io.mjs';
import {validate} from '../app/core/validation.mjs';
import {glb,awc} from '../app/core/scene.mjs';
import {heightRaster,textureCoverage} from '../app/core/compat.mjs';
import {pixels,encodePNG} from '../app/core/codec.mjs';
import {entries,floorFilter} from '../app/core/world.mjs';

process.env.AWC_TILE_QUALITY='4';
const partial={allowPartial:true},v12=Buffer.from([66,77,68,12]);
async function tmp(t){
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'awc-compat-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  return dir;
}
function height(bits,short=false){
  const b=Buffer.alloc(short?66620:58+65536*(bits/8));
  b.write('BM');b.write('BM',4);b.writeUInt32LE(short?196664:b.length-4,6);
  b.writeUInt32LE(54,14);b.writeUInt32LE(40,18);
  b.writeInt32LE(256,22);b.writeInt32LE(short?256:-256,26);
  b.writeUInt16LE(1,30);b.writeUInt16LE(bits,32);b.fill(190,58);
  return b;
}
async function embedded(scene,id){
  const m=scene.g.images[id],bv=scene.g.bufferViews[m.bufferView];
  return pixels(scene.bin.subarray(bv.byteOffset,bv.byteOffset+bv.byteLength),m.mimeType);
}

test('OZB • índice, RGB555, RGB, RGBA, constante de 66.620 bytes e truncamentos',()=>{
  for(const bits of [8,16,24,32]){
    const b=height(bits);if(bits===16)b.writeUInt16LE(32767,58);
    const raster=heightRaster(b);
    assert.equal(raster.values[0],bits===16?255:190);
    assert.equal(raster.values.length,65536);
    assert.throws(()=>heightRaster(b.subarray(0,-1)),/truncado/);
  }
  const b=height(24,true);
  assert.equal(heightRaster(b).encoding,'constant-rgb24');
  b[12345]=99;assert.throws(()=>heightRaster(b),/truncado/);
  b.fill(190,58);b.writeUInt32LE(1,34);assert.throws(()=>heightRaster(b),/OZB/);
});
test('World11 • altura constante, EncTerrain aberto e par autorizado explícito com conferência de índice',async t=>{
  const root=await tmp(t),{world,map,table}=await numbered(root,11);
  const stem=path.join(world,'EncTerrain11'),input=stem+'.map',out=path.join(root,'pkg');
  await fs.writeFile(path.join(world,'TerrainHeight.OZB'),height(24,true));
  await fs.copyFile(map,input);await fs.copyFile(table,stem+'.obj');
  const open=await validate(await readScene(input));
  assert.equal(open.source.terrain.heightEncoding,'constant-rgb24');assert.equal(open.instances,4);
  await fs.writeFile(input,Buffer.alloc(196610,88));
  await assert.rejects(readScene(input,undefined,partial),/Nenhum outro mapa/);
  await fs.copyFile(map,stem+'.awc.map');
  await assert.rejects(readScene(input),/par aberto completo/);
  const obj=Buffer.concat([Buffer.from([0,0]),(await fs.readFile(table)).subarray(1)]);
  await fs.writeFile(stem+'.awc.obj',obj);
  await assert.rejects(readScene(input),/OBJ indica World1/);
  obj[1]=10;await fs.writeFile(stem+'.awc.obj',obj);
  await convert(input,out);const r=await verifyPackage(out);
  assert.equal(r.instances,4);assert.equal(r.status,'substituted');
  assert.equal((await fs.readFile(input))[0],88);
});
test('World3 • NaN, infinito, escala nula e tipos inválidos só isolam os registros afetados',async t=>{
  const root=await tmp(t),{table,map}=await numbered(root,3,6),out=path.join(root,'partial');
  const data=await fs.readFile(table);
  data.writeFloatLE(NaN,3+30+6);data.writeFloatLE(Infinity,3+60+2);
  data.writeFloatLE(0,3+90+26);data.writeUInt16LE(65535,3+120);
  await fs.writeFile(table,data);
  await assert.rejects(readScene(map),/obj_00002/);
  assert.throws(()=>entries(data.subarray(0,-1),2,true),/Tabela/);
  await convert(map,out,undefined,false,false,partial);
  const r=await verifyPackage(out);assert.equal(r.instances,3);assert.equal(r.status,'partial');
  const d=JSON.parse(await fs.readFile(path.join(out,'pendencias.json')));
  assert.deepEqual(d.invalidPlacements.map(p=>p.fields),[['y'],['x'],['scale'],['type']]);
  assert.equal(d.invalidPlacements[0].values[1],null);
  const manifest=JSON.parse(await fs.readFile(path.join(out,'manifest.json')));
  assert.deepEqual(manifest.nodes.filter(n=>n.mesh!==null).map(n=>n.id),['terrain','obj_00001','obj_00006']);
});
test('BMD 12 • item e mapa só com referências v12, dois GLBs autônomos, v10 e rastreio',async t=>{
  const root=await tmp(t),{map,objects}=await numbered(root,34,7);
  const at=n=>path.join(objects,'Object'+n);
  for(const n of ['01','31']){
    const bytes=glb(await readScene(at(n)+'.bmd'));
    await fs.writeFile(at(n)+'.bmd',v12);
    await fs.writeFile(at(n)+'.awc.glb',bytes);
  }
  const item=await readScene(at('01')+'.bmd');
  assert.equal(item.g.extras.awcImport.replacements[0].version,12);
  const dst=path.join(root,'repaired');
  await convert(map,dst);const r=await verifyPackage(dst);
  assert.equal(r.status,'substituted');assert.equal(r.instances,8);assert.equal(r.skins,7);
  assert.equal(r.clips.length,2);
  const d=JSON.parse(await fs.readFile(path.join(dst,'pendencias.json')));
  assert.deepEqual(d.replacements.map(m=>m.count),[2,5]);assert.equal(d.missing.length,0);
  await fs.writeFile(at('01')+'.awc.bmd',pennant());
  const report=await validate(await readScene(map));
  assert.equal(report.instances,8);assert.equal(report.source.replacements[0].version,12);
  assert.equal((await validate(await readScene(at('01')+'.bmd'))).clips.length,2);
  assert.deepEqual(await fs.readFile(at('01')+'.bmd'),v12);
  await fs.writeFile(at('31')+'.awc.glb',Buffer.alloc(20));
  await assert.rejects(readScene(map),/Object31.awc.glb/);
  const broken=await validate(await readScene(map,undefined,partial));
  assert.equal(broken.instances,3);
  assert.equal(broken.source.missing[0].code,'invalid');assert.equal(broken.source.unresolvedPlacements,5);
});
test('World9 • luz bilinear contínua, preservação de alfa e fundo preto com controle por arquivo',async t=>{
  const root=await tmp(t),{world,objects,map}=await numbered(root,9);
  const stripe=new Uint8Array(64*64*4);
  for(let i=0;i<stripe.length;i+=8)stripe.fill(255,i,i+4);
  for(const quality of [4,8,16]){
    const tile=floorFilter({w:64,h:64,data:stripe},quality);
    assert.equal(tile.w,quality);
    assert.ok(tile.data.every((value,i)=>value===(i%4===3?255:128)));
  }
  const light=new Uint8Array(256*256*4).fill(255);
  for(let p=0;p<light.length;p+=8)light.fill(0,p,p+3);
  const white=await encodePNG(1,1,Uint8Array.of(255,255,255,255));
  await fs.unlink(path.join(world,'TerrainLight.ozj'));
  await fs.writeFile(path.join(world,'TerrainLight.png'),await encodePNG(256,256,light));
  await fs.unlink(path.join(world,'TileGrass01.OZJ'));await fs.writeFile(path.join(world,'TileGrass01.png'),white);
  await fs.writeFile(map,Buffer.alloc(196609));
  const matte=new Uint8Array(16*16*4);
  for(let i=0;i<256;i++){
    matte[i*4+3]=255;
    if((i%16)>4&&(i%16)<11&&(i>>4)>4&&(i>>4)<11)matte[i*4]=255;
  }
  await fs.unlink(path.join(objects,'tecido.OZT'));
  await fs.writeFile(path.join(objects,'Tecido.png'),await encodePNG(16,16,matte));
  const scene=await readScene(map),image=await embedded(scene,0);
  assert.deepEqual([0,1,2,3,4,5].map(i=>image.data[i*4]),[32,96,159,223,223,159]);
  const mat=scene.g.materials.find(m=>m.name==='Tecido');
  assert.equal(mat.extras.blackKey,'estimated');assert.equal(mat.alphaMode,'MASK');
  assert.equal((await embedded(scene,1)).minAlpha,0);
  const prof={format:'awc-world/1',textureAlpha:{'Tecido.png':'keep'}};
  await fs.writeFile(path.join(world,'Terrain.awc.json'),JSON.stringify(prof));
  assert.equal((await readScene(map)).g.materials.find(m=>m.name==='Tecido').alphaMode,'OPAQUE');
  assert.equal(textureCoverage({data:matte,minAlpha:0,w:16,h:16},'black'),false);
  assert.equal(textureCoverage({data:new Uint8Array(16*16*4),minAlpha:255,w:16,h:16}),false);
});
test('TGA • RLE com origem invertida, alfa, cinza e pacote excessivo',async()=>{
  const a=Buffer.alloc(28);a[2]=10;a[12]=3;a[14]=1;a[16]=32;a[17]=48;
  a.set([129,0,0,255,60,0,255,0,0,255],18);
  const img=await pixels(a,'image/tga');
  assert.deepEqual([...img.data],[0,0,255,255,255,0,0,60,255,0,0,60]);
  a[18]=131;await assert.rejects(pixels(a,'image/tga'),/excessivo/);
  a[2]=11;a[16]=8;a[18]=130;a[19]=90;
  assert.deepEqual([...(await pixels(a,'image/tga')).data.slice(0,4)],[90,90,90,255]);
});
test('World8 • projeção acima do teto preserva posições, peles e ações após compactação',async t=>{
  const root=await tmp(t),{map,objects,table}=await numbered(root,8,1024);
  const flag=Buffer.concat([pennant(),Buffer.alloc(98,1)]);flag.writeUInt16LE(100,38);
  await fs.writeFile(path.join(objects,'Object01.bmd'),flag);
  const data=await fs.readFile(table);
  for(let i=0;i<1024;i++)data.writeUInt16LE(0,3+i*30);
  await fs.writeFile(table,data);
  const dst=path.join(root,'ok');
  await convert(map,dst);const r=await verifyPackage(dst);
  assert.deepEqual([r.status,r.instances,r.skins,r.nodes],['complete',1025,1024,4097]);
  const m=JSON.parse(await fs.readFile(path.join(dst,'manifest.json')));
  assert.deepEqual(m.source.rigBudget,{limit:100000,projected:104449,pruned:100352,rest:0});
  assert.deepEqual(r.clips.map(c=>c.tracks.length),[1024,1024]);
});
test('Orçamento esgotado • reserva malha por ID e identifica poses sem movimento',{skip:!process.env.AWC_DENSE_TEST},async t=>{
  const root=await tmp(t);await authorData(root,25005);
  const table=path.join(root,'World1','Terrain.obj'),map=path.join(root,'World1','Terrain.map');
  const data=await fs.readFile(table);
  for(let i=0;i<25005;i++)data.writeUInt16LE(0,3+i*30);
  await fs.writeFile(table,data);
  await assert.rejects(readScene(map),/modo parcial/);
  const scene=await readScene(map,undefined,partial);
  const s=scene.g.extras.awcImport;
  assert.equal(s.rigBudget.projected,100021);assert.equal(s.rigBudget.rest,7);
  assert.equal(scene.g.nodes.length,100000);assert.equal(scene.g.skins.length,24998);
  assert.equal(scene.g.nodes.filter(n=>n.mesh!==undefined).length,25006);
  assert.equal(scene.g.nodes.filter(n=>awc(n).restPose).length,7);
  assert.equal(s.missing[0].kind,'rigBudget');assert.equal(s.incomplete,true);
  const mesh=scene.g.meshes[scene.g.nodes.at(-1).mesh];
  assert.equal(mesh.primitives[0].attributes.JOINTS_0,undefined);
  const r=await validate(scene);
  assert.deepEqual(r.clips.map(c=>c.tracks.length),[24998,24998]);
});
