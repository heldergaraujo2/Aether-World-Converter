import {authorData} from './legacy-fixture.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createInterface} from 'node:readline';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('MCP stdio • sessão, 8 ferramentas, piloto, saída, reabertura, recusa segura e encerramento',{timeout:45000},async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'AWC MCP Á '));
  const file=fileURLToPath(new URL('../awc.mjs',import.meta.url));
  const child=spawn(process.execPath,[file,'mcp',root],{env:{...process.env,AWC_DATA:path.join(root,'Exemplos'),AWC_TILE_QUALITY:'4',AWC_UE_EDITOR:'',AWC_UE_LAB:''},stdio:['pipe','pipe','inherit']});
  try{
    const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();let seq=0;
    async function rpc(method,params={},notification=false){
      const id=notification?undefined:++seq;
      child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
      if(notification)return;
      const msg=JSON.parse((await lines.next()).value);
      assert.equal(msg.id,id);assert.equal(msg.jsonrpc,'2.0');return msg;
    }
    const call=async(name,args={})=>{
      const {result}=await rpc('tools/call',{name,arguments:args});
      assert.ok(!result.isError,result.content[0].text);
      return JSON.parse(result.content[0].text);
    };
    assert.equal((await rpc('tools/list')).error.code,-32002);
    assert.equal((await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'pilot',version:'1'}})).result.protocolVersion,'2025-11-25');
    await rpc('notifications/initialized',{},true);
    assert.equal((await rpc('tools/list')).result.tools.length,8);
    assert.equal((await call('awc_status')).unrealConfigured,false);
    for(const d of ['World1','Object1','World6'])await fs.mkdir(path.join(root,'Data',d),{recursive:true});
    assert.equal((await call('awc_scan',{data:'Data'})).pairs,1);
    assert.equal((await call('awc_validate',{input:'@lab'})).instances,112);
    await authorData(path.join(root,'Exemplos'));
    const item=await call('awc_animations',{input:'@data/Item/Vela.bmd'});
    assert.equal(item.clips.length,2);assert.equal(item.skins,1);
    const mapResult=await call('awc_export',{input:'@data/World1/Terrain.map',output:'Terreno',format:'both'});
    const mapCheck=await call('awc_verify',{folder:'Terreno'});
    assert.equal(mapCheck.gltf,true);
    assert.deepEqual((await call('awc_animations',{input:'Terreno/scene.gltf'})).clips,mapCheck.clips);
    assert.equal(mapCheck.sha256,mapResult.sha256);assert.equal(mapCheck.instances,4);
    assert.equal(mapCheck.clips[0].tracks.length,2);
    for(const input of ['@data/World1/../Item/Vela.bmd','@data/Outro/Vela.bmd','@data/Item/tecido.OZT']){
      assert.equal((await rpc('tools/call',{name:'awc_validate',arguments:{input}})).result.isError,true);
    }
    const src='@data/World1/Terrain.map';
    await fs.writeFile(path.join(root,'Exemplos/Object1/Tree01.bmd'),Uint8Array.of(66,77,68,12));
    for(const args of [{input:src,output:'Blocked'},{input:src,output:'Blocked',allowPartial:'true'},
        {input:src,output:'Blocked',replacements:{0:'../bad.glb'}}])
      assert.equal((await rpc('tools/call',{name:'awc_export',arguments:args})).result.isError,true);
    const partial=await call('awc_export',{input:src,output:'Parcial',allowPartial:true});
    assert.ok(partial.incomplete);assert.equal(partial.missing[0].version,12);
    assert.ok((await call('awc_verify',{folder:'Parcial'})).incomplete);
    assert.ok((await call('awc_validate',{input:src,allowPartial:true})).source.incomplete);
    const repaired=await call('awc_export',{input:src,output:'Reparado',replacements:{0:'Exemplos/Item/Vela.bmd'}});
    assert.equal(repaired.incomplete,false);
    assert.equal((await call('awc_verify',{folder:'Reparado'})).status,'substituted');
    const advertised=await call('awc_status');
    assert.equal(advertised.version,'1.3.0');assert.equal(advertised.compatibility.nativeProtected,false);
    const data=path.join(root,'Exemplos');
    await fs.copyFile(path.join(data,'Item/Vela.bmd'),path.join(data,'Object1/Tree01.awc.bmd'));
    await fs.writeFile(path.join(data,'World1/EncTerrain1.map'),Buffer.alloc(196610,82));
    for(const ext of ['map','obj'])await fs.copyFile(path.join(data,'World1/Terrain.'+ext),path.join(data,'World1/EncTerrain1.awc.'+ext));
    const enc='@data/World1/EncTerrain1.map';
    const auto=await call('awc_validate',{input:enc});
    assert.equal(auto.instances,4);assert.equal(auto.source.replacements.length,2);
    assert.equal((await call('awc_export',{input:enc,output:'Associado'})).status,'substituted');
    assert.equal((await call('awc_verify',{folder:'Associado'})).instances,4);
    const a=await call('awc_animations',{input:'@lab'});
    assert.equal(a.clips.length,4);
    const first=await call('awc_export',{input:'@lab',output:'Portão 1'});
    const second=await call('awc_preview',{input:'@lab',output:'Portão 2'});
    assert.equal(first.sha256,second.sha256);
    const check=await call('awc_verify',{folder:'Portão 2'});
    assert.deepEqual(check.clips,a.clips);
    assert.deepEqual((await call('awc_animations',{input:'Portão 1/scene.glb'})).clips,a.clips);
    assert.ok((await fs.readFile(path.join(root,'Portão 2','preview.html'),'utf8')).includes('const startBytes="Z2xURg'));
    for(const [name,args] of [['awc_import_unreal',{folder:'Portão 1'}],['awc_validate',{input:'../secret.glb'}],
      ['awc_export',{input:'@lab',output:'../out'}],['awc_export',{input:'@lab',output:'Portão 1'}]]){
      assert.equal((await rpc('tools/call',{name,arguments:args})).result.isError,true);
    }
    assert.equal((await rpc('tools/call',{name:'execute'})).error.code,-32602);
    const done=new Promise(resolve=>child.on('close',resolve));child.stdin.end();assert.equal(await done,0);
  }finally{child.kill();await fs.rm(root,{recursive:true,force:true});}
});

