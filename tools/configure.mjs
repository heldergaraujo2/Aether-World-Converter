import fs from 'node:fs/promises';
import path from 'node:path';
import {project} from '../app/cli/io.mjs';
import {need} from '../app/core/codec.mjs';

// Writes new configurations only. Never reads or replaces global agent settings.
const location=process.argv[2];
need(location,'node tools/configure.mjs <pasta nova>');
const root=path.resolve(location);
const executable=path.join(project,'awc.mjs');
await fs.access(executable);
const env={};
if(process.env.AWC_DATA)env.AWC_DATA=await fs.realpath(process.env.AWC_DATA);
if(process.env.AWC_UE_EDITOR){
  env.AWC_UE_EDITOR=await fs.realpath(process.env.AWC_UE_EDITOR);
  need(/^UnrealEditor(-Cmd)?\.exe$/i.test(path.basename(env.AWC_UE_EDITOR)),'Editor Unreal inválido');
  env.AWC_UE_LAB=path.join(root,'AWCLab','AWCLab.uproject');
}
const work=path.join(root,'work');
const args=[executable,'mcp',work];
async function save(rel,obj){await fs.writeFile(path.join(root,rel),JSON.stringify(obj,null,2)+'\n',{flag:'wx'});}
await fs.mkdir(root);
await fs.mkdir(work);
if(env.AWC_UE_LAB){
  await fs.mkdir(path.join(root,'AWCLab'));
  await fs.mkdir(path.join(root,'AWCLab','Content'));
  await save('AWCLab/AWCLab.uproject',{FileVersion:3,EngineAssociation:'5.9',Category:'Tests',Description:'Aether World Converter - isolated import',
    Plugins:['PythonScriptPlugin','EditorScriptingUtilities'].map(Name=>({Name,Enabled:true}))});
  await fs.writeFile(path.join(root,'AWCLab','.awc-lab'),'AWC-ISOLATED-1\n',{flag:'wx'});
}
await save('opencode.json',{mcp:{aether:{type:'local',command:[process.execPath,...args],enabled:true,timeout:600000,environment:env}}});
await save('mcp.json',{mcpServers:{aether:{command:process.execPath,args,env}}});
console.log('Pasta do agente criada em '+root);
console.log('Configuração local • opencode.json | mcp.json');
console.log('Unreal • '+(env.AWC_UE_LAB?'AWCLab configurado, execução pendente':'NOT RUN'));

