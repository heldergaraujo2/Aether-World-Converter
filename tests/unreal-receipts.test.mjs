import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {checkImports} from '../tools/check-imports.mjs';

async function matrix(t,mutate=()=>{}){
  const work=await fs.mkdtemp(path.join(os.tmpdir(),'awc-receipts-'));
  t.after(()=>fs.rm(work,{force:true,recursive:true}));
  const cases={},result={},seen=new Set();
  for(const folder of ['item','partial']){
    const incomplete=folder==='partial';
    const nodes=[{id:'a',mesh:0,light:null},{id:'b',mesh:0,light:null},{id:'rig',mesh:null,light:null}];
    const missing=incomplete?[{type:43}]:[];
    await fs.mkdir(path.join(work,folder));
    await fs.writeFile(path.join(work,folder,'manifest.json'),JSON.stringify({nodes,source:{missing}}));
    cases[folder]={folder,check:{incomplete,sha256:folder}};
  }
  async function call(method,{folder,allowPartial}){
    assert.equal(method,'awc_import_unreal');
    if(folder==='partial'&&!allowPartial)throw Error('Confirme allowPartial');
    const reused=seen.has(folder);
    seen.add(folder);
    const actor=actor_path=>({actor_path,actor_type:'SkeletalMeshActor',meshes:['/same'],lights:[],
      parent:null,materials:['/texture'],pose:{cm:[0,0,0],scale:[1,1,1],quat:[0,0,0,reused?-1:1]}});
    const inventory={duplicates:[],missing:[],conflicts:[],found:{a:actor('A'),b:actor('B')}};
    const receipt={ok:true,inventory,sha256:folder,incomplete:!!allowPartial,reused,level:'/test',assets:2,
      missing_materials:[],pending:allowPartial?[{type:43}]:[]};
    if(folder==='item')mutate(receipt);
    return receipt;
  }
  return {result,run:()=>checkImports(work,cases,call,result)};
}

test('AWCLab simulado • dois atores, sinais de quat equivalentes e autorização parcial',async t=>{
  const {run,result}=await matrix(t);
  await run();
  assert.equal(result.imports.item.stage,'PASS');
  assert.equal(result.imports.partial.strictRejected,true);
  assert.equal(result.imports.partial.stage,'PASS');
});
for(const [kind,mutate] of [
  ['mesmo caminho',r=>{r.inventory.found.b.actor_path='A';}],
  ['posição alterada',r=>{if(r.reused)r.inventory.found.b.pose.cm[0]+=1;}],
  ['reutilização indevida',r=>{r.reused=true;}],
  ['falha no editor',()=>{throw Error('simulada');}]
]){
  test('AWCLab simulado • rejeita '+kind+' e segue para a próxima cena',async t=>{
    const {run,result}=await matrix(t,mutate);
    await assert.rejects(run,/Falhas no AWCLab: item/);
    assert.ok(result.imports.item.error);
    assert.equal(result.imports.partial.stage,'PASS');
  });
}
