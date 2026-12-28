import {checkImports} from './check-imports.mjs';
import {createInterface} from 'node:readline';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {project} from '../app/cli/io.mjs';
import {frost} from '../tests/wing-fixture.mjs';
import {authorData} from '../tests/legacy-fixture.mjs';
import {numbered} from '../tests/world-fixture.mjs';
import {need} from '../app/core/codec.mjs';

const [location,mode]=process.argv.slice(2);
need(location&&(!mode||['--unreal','--unreal-full'].includes(mode)),'node tools/agent-check.mjs <pasta do agente> [--unreal | --unreal-full]');
const root=await fs.realpath(location);
const work=path.join(root,'work');
const cfg=JSON.parse(await fs.readFile(path.join(root,'mcp.json'),'utf8')).mcpServers.aether;
const env={...process.env};
for(const key of ['AWC_UE_EDITOR','AWC_DATA','AWC_UE_LAB'])env[key]=cfg.env[key]??'';
if(env.AWC_UE_LAB)need(path.resolve(env.AWC_UE_LAB)===path.join(root,'AWCLab','AWCLab.uproject'),'Laboratório incorreto');
if(mode==='--unreal-full'){
  need(env.AWC_UE_LAB&&env.AWC_UE_EDITOR&&process.platform==='win32','A prova completa requer Windows e AWCLab 5.9');
  const content=path.join(root,'AWCLab','Content');
  need((await fs.readdir(content)).length===0,'Use um laboratório novo com Content vazio, sem apagar o anterior');
}
const id='pilot-'+Date.now();
const output=path.join(root,'resultado-'+id+'.json');
const result={id,stage:'START',unreal:'NOT RUN',PIE:'NOT RUN',visual:'NOT RUN',windowsLaunch:'NOT RUN'};
const child=spawn(process.execPath,[path.join(project,'awc.mjs'),'mcp',work],{env,stdio:['pipe','pipe','inherit'],shell:false});
const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
let sequence=0;
async function rpc(method,params={},notify=false){
  const uid=notify?undefined:++sequence;
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:uid,method,params})+'\n');
  if(notify)return;
  const response=await lines.next();
  need(!response.done,'O MCP encerrou a conexão');
  const message=JSON.parse(response.value);
  need(message.id===uid&&!message.error,message.error?.message??'ID diferente');
  return message.result;
}
async function call(name,args={}){
  result.stage=name;
  const reply=await rpc('tools/call',{name,arguments:args});
  need(!reply.isError,reply.content[0].text);return JSON.parse(reply.content[0].text);
}
try{
  result.session=await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'awc-agent-check',version:'1.2.1'}});
  await rpc('notifications/initialized',{},true);
  result.tools=(await rpc('tools/list')).tools.map(t=>t.name);
  result.status=await call('awc_status');
  if(env.AWC_DATA)result.pairs=await call('awc_scan',{data:'@data'});
  result.before=await call('awc_animations',{input:'@lab'});
  result.source=await call('awc_validate',{input:'@lab'});
  result.package=await call('awc_preview',{input:'@lab',output:id});
  result.check=await call('awc_verify',{folder:id});
  result.after=await call('awc_animations',{input:id+'/scene.glb'});
  need(JSON.stringify(result.before.clips)===JSON.stringify(result.after.clips)&&result.after.clips.length===4,'Divergência nas animações');
  need(result.check.nodes===120&&result.check.instances===112&&result.check.sha256===result.package.sha256,'Piloto divergente');
  result.glb='PASS';
  // Use only the bundled original data, even when an inventory directory is configured.
  const sample=id+'-Data';
  await fs.mkdir(path.join(work,sample));
  await authorData(path.join(work,sample));
  await frost(path.join(work,sample,'Item'));
  const worlds=[];
  for(const n of [2,3,4,5]){
    await numbered(path.join(work,sample),n,n+2);
    worlds.push(['world'+n,'World'+n+'/Terrain.map',n+3,2,2]);
  }
  result.examples={};
  for(const [kind,file,instances,skins,count]of [['item','Item/Vela.bmd',1,1,2],['wings','Item/AsasDeGeada.bmd',1,1,3],['map','World1/Terrain.map',4,2,2],...worlds]){
    const input=sample+'/'+file,folder=id+'-'+kind;
    const proof=result.examples[kind]={input,folder};
    proof.source=await call('awc_validate',{input});
    proof.output=await call('awc_export',{input,output:folder,format:'both'});
    proof.check=await call('awc_verify',{folder});
    const clips=await call('awc_animations',{input:folder+'/scene.gltf'});
    need(proof.check.instances===instances&&proof.check.skins===skins&&proof.check.gltf&&proof.check.clips.length===count&&
      proof.check.sha256===proof.output.sha256&&JSON.stringify(proof.check.clips)===JSON.stringify(clips.clips)&&
      JSON.stringify(clips.clips)===JSON.stringify(proof.source.clips),'Resultado divergente no exemplo '+kind);
    proof.result='PASS';
  }
  // Synthetic incomplete world. One missing type and one unsupported version
  // signature, with two working animated flags and a static board.
  const trial=await numbered(path.join(work,sample),6,5);
  const table=await fs.readFile(trial.table);
  table.writeUInt16LE(43,3+2*30);table.writeUInt16LE(11,3+3*30);
  await fs.writeFile(trial.table,table);
  await fs.writeFile(path.join(trial.objects,'Object12.bmd'),Uint8Array.of(66,77,68,12),{flag:'wx'});
  result.variants={};
  for(const key of ['partial','repaired']){
    const args=key==='partial'?{allowPartial:true}:{replacements:{11:result.examples.item.folder+'/scene.glb',43:sample+'/Item/Vela.bmd'}};
    const folder=id+'-'+key;
    const proof=result.variants[key]={folder};
    proof.output=await call('awc_export',{input:sample+'/World6/Terrain.map',output:folder,...args});
    proof.check=await call('awc_verify',{folder});
    const issues=JSON.parse(await fs.readFile(path.join(work,folder,'pendencias.json'),'utf8'));
    const partial=key==='partial';
    need(proof.output.sha256===proof.check.sha256&&proof.check.incomplete===partial&&
         issues.positions.length===(partial?2:0)&&issues.replacements.length===(partial?0:2)&&
         proof.check.instances===(partial?4:6)&&proof.check.skins===(partial?2:4)&&
         proof.check.clips.length===(partial?2:6),'Falha na exportação '+key);
    proof.result='PASS';
  }
  if(mode==='--unreal-full'){
    // Only the generated, synthetic World6 fixture may opt into partial import here.
    result.unreal='INCOMPLETE';
    const plate=id+'-plate';
    result.plate={folder:plate};
    result.plate.output=await call('awc_export',{input:sample+'/Item/Placa.bmd',output:plate});
    result.plate.check=await call('awc_verify',{folder:plate});
    const cases={pilot:{folder:id,check:result.check},...result.examples,plate:result.plate,...result.variants};
    await checkImports(work,cases,call,result);
    result.unreal='IMPORT_RECEIPT_ONLY';
  }else if(mode){
    result.unreal='INCOMPLETE';
    result.first=await call('awc_import_unreal',{folder:id});
    result.again=await call('awc_import_unreal',{folder:id});
    need(result.again.reused&&result.again.level===result.first.level&&Object.keys(result.first.inventory.found).length===Object.keys(result.again.inventory.found).length,'Reabertura divergente');
    for(const proof of Object.values(result.examples)){
      proof.unreal=await call('awc_import_unreal',{folder:proof.folder});
    }
    result.unreal='IMPORT_RECEIPT_ONLY';
  }
  result.stage='DONE';
}catch(e){result.error=e.message;process.exitCode=2;}
finally{
  child.stdin.end();
  await fs.writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log('Relatório MCP • '+output);
  console.log('GLB • '+(result.glb??'INCOMPLETE')+' | Unreal • '+result.unreal+' | PIE • '+result.PIE);
  if(result.error)console.error(result.error);
}

