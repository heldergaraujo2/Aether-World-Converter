import {scan,readScene,convert,verifyPackage,importUE} from './app/cli/io.mjs';
import {validate} from './app/core/validation.mjs';
import {serve} from './app/cli/mcp.mjs';
import {need} from './app/core/codec.mjs';
const [cmd,...argv]=process.argv.slice(2);
const options={allowPartial:argv.includes('--allow-partial'),water:argv.includes('--water'),replacements:{}};
const [input,output,...rest]=argv.filter(a=>a!=='--allow-partial'&&a!=='--water'&&!a.startsWith('--replace='));
const help=`Aether World Converter 1.2.1 • Node 22+
  node awc.mjs scan <Data>
  node awc.mjs validate <cena | @lab>
  node awc.mjs export <cena | @lab> <nova pasta>
  node awc.mjs gltf <cena | @lab> <nova pasta> (GLB + glTF e BIN)
  node awc.mjs preview <cena | @lab> <nova pasta>
  node awc.mjs verify <pacote>
  node awc.mjs unreal <pacote>
  node awc.mjs mcp <raiz>
  --allow-partial  permite cena incompleta, com relatório
  --replace=43=arquivo.glb  substitui o tipo 43 por um modelo próprio
  --water  adiciona animação de superfície no tile 5
Formatos: MAP aberto v0 em WorldN, BMD v10, GLB/glTF, OBJ Wavefront, PNG/JPEG/TGA, .height.json, .aether-scene.json
WorldN e ObjectN: resolução de pares e dependências. Use o guia para configurar a Unreal.`;
const ctl=new AbortController();
async function main(){
  if(!cmd||['help','--help','-h'].includes(cmd)){console.log(help);return;}
  need(Number(process.versions.node.split('.')[0])>=22,'Requer Node.js 22+');
  need(input&&!rest.length&&Boolean(output)===['export','preview','gltf'].includes(cmd),'Argumentos inválidos. Use --help');
  for(const a of argv.filter(a=>a.startsWith('--replace='))){
    const m=/^--replace=(0|[1-9][0-9]{0,3})=(.+)$/.exec(a);
    need(m&&!Object.hasOwn(options.replacements,m[1]),'Use --replace=tipo=caminho, um por tipo.');
    options.replacements[m[1]]=m[2];
  }
  const read=['export','preview','gltf','validate'].includes(cmd);
  need(read||(!options.water&&!Object.keys(options.replacements).length&&(!options.allowPartial||cmd==='unreal')),'Opção incompatível com o comando');
  if(cmd==='mcp')return serve(input);
  process.once('SIGINT',()=>ctl.abort());
  const result=cmd==='scan'?await scan(input):cmd==='validate'?await validate(await readScene(input,undefined,options)):
    ['export','preview','gltf'].includes(cmd)?await convert(input,output,ctl.signal,cmd==='preview',cmd==='gltf',options):
    cmd==='verify'?await verifyPackage(input):cmd==='unreal'?await importUE(input,ctl.signal,options.allowPartial):null;
  need(result,'Comando desconhecido. Use --help');console.log(JSON.stringify(result,null,2));
}
main().catch(err=>{console.error(JSON.stringify({error:err.message}));process.exitCode=ctl.signal.aborted?130:2;});

