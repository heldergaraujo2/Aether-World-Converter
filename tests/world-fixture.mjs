/** Original alternate-layout worlds and a dense set of animated pennants. */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {authorData,pennant} from './legacy-fixture.mjs';
import {convert,verifyPackage} from '../app/cli/io.mjs';

export async function numbered(root,number,count=3,dense=false){
  const world=path.join(root,'World'+number),objects=path.join(root,'Object'+number);
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'awc-origin-'));
  try{
    await authorData(temp,count);
    await fs.cp(path.join(temp,'World1'),world,{recursive:true,errorOnExist:true,force:false});
    await fs.cp(path.join(temp,'Object1'),objects,{recursive:true,errorOnExist:true,force:false});
  }finally{await fs.rm(temp,{recursive:true,force:true});}
  await fs.rename(path.join(objects,'Tree01.bmd'),path.join(objects,'Object01.bmd'));
  await fs.rename(path.join(objects,'Stone01.bmd'),path.join(objects,'Object31.bmd'));
  const map=path.join(world,'Terrain.map'),table=path.join(world,'Terrain.obj');
  const layers=await fs.readFile(map);
  layers[131073]=number;await fs.writeFile(map,layers);
  if(dense){
    // Nine joints per rig, seven auxiliary joints. 6,692 animated placements.
    const flag=Buffer.concat([pennant(),Buffer.alloc(7,1)]);flag.writeUInt16LE(9,38);
    await fs.writeFile(path.join(objects,'Object01.bmd'),flag);
    const objectsData=await fs.readFile(table);
    for(let i=0;i<count;i++)objectsData.writeUInt16LE(i<6692?0:30,3+30*i);
    await fs.writeFile(table,objectsData);
  }
  return {world,objects,map,table};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const base=path.resolve(process.argv[2]);
  await fs.mkdir(base);
  const {map}=await numbered(base,4,9399,true);
  const out=path.join(base,'Export');
  const result=await convert(map,out);
  const {clips,...report}=await verifyPackage(out);
  assert.equal(report.instances,9400);assert.equal(report.nodes,76320);assert.equal(report.skins,6692);
  assert.deepEqual(clips.map(c=>c.tracks.length),[6692,6692]);
  assert.equal(result.sha256,report.sha256);
  console.log(JSON.stringify({...result,...report,channels:clips.map(c=>c.tracks.length)},null,2));
}
