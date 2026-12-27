import {scan,readScene,convert,verifyPackage,importUE} from './app/cli/io.mjs';
import {validate} from './app/core/validation.mjs';
import {serve} from './app/cli/mcp.mjs';
import {need} from './app/core/codec.mjs';
const [cmd,input,output,...rest]=process.argv.slice(2);
const help=`Aether World Converter 1.0 • Node 22+
  node awc.mjs scan <Data>
  node awc.mjs validate <cena | @lab>
  node awc.mjs export <cena | @lab> <nova pasta>
  node awc.mjs preview <cena | @lab> <nova pasta>
  node awc.mjs verify <pacote>
  node awc.mjs unreal <pacote>
  node awc.mjs mcp <raiz>
Formatos: GLB/glTF, OBJ Wavefront, PNG/JPEG/TGA, .height.json, .aether-scene.json
WorldN e ObjectN: inventário de pares. Use o guia para configurar a Unreal.`;
const ctl=new AbortController();
async function main(){
  if(!cmd||['help','--help','-h'].includes(cmd)){console.log(help);return;}
  need(Number(process.versions.node.split('.')[0])>=22,'Requer Node.js 22+');
  need(input&&!rest.length&&Boolean(output)===['export','preview'].includes(cmd),'Argumentos inválidos. Use --help');
  if(cmd==='mcp')return serve(input);
  process.once('SIGINT',()=>ctl.abort());
  const result=cmd==='scan'?await scan(input):cmd==='validate'?await validate(await readScene(input)):
    cmd==='export'||cmd==='preview'?await convert(input,output,ctl.signal,cmd==='preview'):
    cmd==='verify'?await verifyPackage(input):cmd==='unreal'?await importUE(input,ctl.signal):null;
  need(result,'Comando desconhecido. Use --help');console.log(JSON.stringify(result,null,2));
}
main().catch(err=>{console.error(JSON.stringify({error:err.message}));process.exitCode=ctl.signal.aborted?130:2;});

