import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createInterface} from 'node:readline';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('MCP stdio • sessão, 8 ferramentas, piloto, saída, reabertura, recusa segura e encerramento',{timeout:20000},async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'AWC MCP Á '));
  const file=fileURLToPath(new URL('../awc.mjs',import.meta.url));
  const child=spawn(process.execPath,[file,'mcp',root],{env:{...process.env,AWC_UE_EDITOR:'',AWC_UE_LAB:''},stdio:['pipe','pipe','inherit']});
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

