import {createInterface} from 'node:readline';
import path from 'node:path';
import fs from 'node:fs/promises';
import {need,cleanPath} from '../core/codec.mjs';
import {validate} from '../core/validation.mjs';
import {readScene,confined,scan,convert,verifyPackage,importUE} from './io.mjs';

const desc={
  input:'Cena relativa à raiz, @lab, @data/World1/Terrain.map ou @data/Item/Modelo.bmd',
  output:'Nome simples de uma pasta nova na raiz de trabalho',
  folder:'Subpasta relativa com o pacote exportado',
  data:'Pasta Data relativa à raiz de trabalho ou @data para a raiz de inventário configurada'
};
function tool(name,description,required,readOnlyHint=true){
  const properties=Object.fromEntries(required.map(k=>[k,{type:'string',minLength:1,maxLength:1023,description:desc[k]}]));
  if(name==='awc_export')properties.format={type:'string',enum:['glb','both'],description:'both inclui também scene.gltf e scene.bin'};
  if(!['awc_status','awc_scan','awc_verify'].includes(name))
    properties.allowPartial={type:'boolean',description:'true autoriza processar uma cena incompleta, com relatório de pendências'};
  if(required.includes('input')){
    properties.water={type:'boolean',description:'Animação opcional aproximada da água no tile 5'};
    properties.replacements={type:'object',description:'Tipo do objeto → arquivo próprio relativo à raiz de trabalho',
      maxProperties:64,propertyNames:{pattern:'^(0|[1-9][0-9]{0,3})$'},additionalProperties:{type:'string',maxLength:1023}};
  }
  return {name,description,inputSchema:{type:'object',properties,required,additionalProperties:false},
    annotations:{readOnlyHint,destructiveHint:false,idempotentHint:readOnlyHint,openWorldHint:false}};
}
export const toolList=[
  tool('awc_status','Ambiente, formatos e situação da integração',[]),
  tool('awc_scan','Parear WorldN com ObjectN. Somente inventário de nomes, extensões e tamanhos.',['data']),
  tool('awc_validate','Verificar geometria, nós, materiais, pixels e clipes.',['input']),
  tool('awc_animations','Listar todos os clipes, alvos, chaves, tempo, interpolação e canais que exigem conferência.',['input']),
  tool('awc_export','Produzir scene.glb, manifest.json e report.json.',['input','output'],false),
  tool('awc_preview','Exportar e incluir visualizador offline com a cena carregada.',['input','output'],false),
  tool('awc_verify','Reabrir pacote, verificar SHA-256 e conferir os IDs.',['folder']),
  tool('awc_import_unreal','Executar Interchange no projeto AWCLab isolado configurado pelo operador. Grava assets e nível.',['folder'],false)
];
export async function callTool(base,name,args,signal){
  const spec=toolList.find(t=>t.name===name);
  need(spec&&args&&typeof args==='object'&&!Array.isArray(args),'Ferramenta ou argumentos inválidos');
  const fields=spec.inputSchema.required;
  if(Object.hasOwn(args,'format'))need(name==='awc_export'&&['glb','both'].includes(args.format),'Formato de saída inválido');
  need(Object.keys(args).every(k=>Object.hasOwn(spec.inputSchema.properties,k))&&fields.every(k=>Object.hasOwn(args,k)&&typeof args[k]==='string'&&args[k].length>0&&args[k].length<=1023),'Parâmetros inválidos');
  for(const k of ['allowPartial','water'])if(Object.hasOwn(args,k))need(typeof args[k]==='boolean',k+' requer booleano');
  const options={allowPartial:args.allowPartial===true,water:args.water===true,replacements:{}};
  if(Object.hasOwn(args,'replacements')){
    const map=args.replacements;
    need(map&&typeof map==='object'&&!Array.isArray(map)&&Object.keys(map).length<=64,'Tabela de substituições inválida');
    for(const [type,file] of Object.entries(map)){
      need(/^(0|[1-9][0-9]{0,3})$/.test(type)&&typeof file==='string'&&/\.(bmd|obj|glb|gltf)$/i.test(file),'Substituição inválida');
      options.replacements[type]=await confined(base,file);
    }
  }
  if(name==='awc_status')return {version:'1.3.0',platform:process.platform,node:process.version,formats:['map-open-v0','bmd10','glb','gltf','obj-wavefront','aether-scene.json','height.json','png','jpeg','tga'],worldObject:'open-v0',compatibility:{bmd12:'open-companion',encTerrain:'open-v0-or-companion-pair',nativeProtected:false,ozbBits:[8,16,24,32],invalidPlacements:'partial-only',rigBudget:100000},partialExport:true,replacements:['glb','gltf','bmd10','obj'],unrealConfigured:Boolean(process.env.AWC_UE_EDITOR&&process.env.AWC_UE_LAB),dataConfigured:Boolean(process.env.AWC_DATA),unreal:'NOT RUN'};
  if(name==='awc_scan'){
    const data=args.data==='@data'?process.env.AWC_DATA:await confined(base,args.data);
    need(data,'Configure AWC_DATA');return scan(data);
  }
  if(args.folder){
    const dir=await confined(base,args.folder);
    return name==='awc_verify'?verifyPackage(dir):importUE(dir,signal,options.allowPartial);
  }
  let input=args.input;
  if(input.startsWith('@data/')){
    const rel=cleanPath(input.slice(6));
    need(process.env.AWC_DATA&&/^(?:World\d+\/[^/]+\.map|(?:Item|Object\d+)\/[^/]+\.bmd)$/i.test(rel),'Escopo de Data não autorizado ou não configurado');
    input=await confined(process.env.AWC_DATA,rel);
  }else if(input!=='@lab'){
    if(/\.map$/i.test(input))need(cleanPath(input).includes('/'),'WorldN deve ficar dentro da raiz de trabalho');
    input=await confined(base,input);
  }
  if(name==='awc_animations'){
    const {clips,skins,warnings,source}=await validate(await readScene(input,undefined,options));
    return {clips,skins,warnings,incomplete:!!source?.incomplete,playbackInUE:'NOT RUN',scope:'Apenas canais declarados na fonte'};
  }
  if(name==='awc_validate'){
    const {meshes,parents,...summary}=await validate(await readScene(input,undefined,options),async()=>{signal?.throwIfAborted();});
    return summary;
  }
  need(!cleanPath(args.output).includes('/')&&/^[\p{L}\d_-][\p{L}\d _-]{0,79}$/u.test(args.output),'Use nome simples para a saída');
  return convert(input,path.join(base,args.output),signal,name==='awc_preview',args.format==='both',options);
}
export async function serve(folder){
  need(folder,'Indique a raiz de trabalho do MCP');
  const base=await fs.realpath(folder);
  need((await fs.stat(base)).isDirectory()&&base!==path.parse(base).root,'Use uma pasta dedicada ao MCP');
  const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05'];
  const active=new Map();
  let state=0;
  const send=payload=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...payload})+'\n');
  async function message(line){
    let msg;
    try{need(line.length<=65536,'Mensagem grande');msg=JSON.parse(line);}catch{send({id:null,error:{code:-32700,message:'Parse error'}});return;}
    const {id,method,params={}}=msg??{};
    const fail=(code,message)=>send({id:id??null,error:{code,message}});
    if(msg?.jsonrpc!=='2.0'||typeof method!=='string')return fail(-32600,'Invalid request');
    if(id===undefined){
      if(method==='notifications/initialized'&&state===1)state=2;
      if(method==='notifications/cancelled')active.get(params?.requestId)?.abort();
      return;
    }
    const ok=result=>send({id,result});
    if(method==='ping')return ok({});
    if(method==='initialize'){
      const version=params?.protocolVersion;
      if(state||!version)return fail(-32602,'Invalid initialize');
      state=1;return ok({protocolVersion:versions.includes(version)?version:versions[0],capabilities:{tools:{listChanged:false}},serverInfo:{name:'aether-world-converter',version:'1.3.0'}});
    }
    if(state!==2)return fail(-32002,'Initialize first');
    if(method==='tools/list')return ok({tools:toolList});
    if(method!=='tools/call')return fail(-32601,'Method not found');
    if(!toolList.some(t=>t.name===params?.name))return fail(-32602,'Unknown tool');
    if(active.size)return fail(-32000,'Aguarde a operação corrente');
    const ctl=new AbortController();active.set(id,ctl);
    try{
      const result=await callTool(base,params.name,params.arguments??{},ctl.signal);
      if(!ctl.signal.aborted)ok({content:[{type:'text',text:JSON.stringify(result)}]});
    }catch(e){
      if(!ctl.signal.aborted)ok({isError:true,content:[{type:'text',text:e.code&&e.path?'Arquivo inacessível • '+e.code:String(e.message).slice(0,600)}]});
    }finally{active.delete(id);}
  }
  const reader=createInterface({input:process.stdin,crlfDelay:Infinity});
  reader.on('line',line=>message(line).catch(()=>send({id:null,error:{code:-32603,message:'Internal error'}})));
}

