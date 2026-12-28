import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {openScene} from '../core/importers.mjs';
import {validate} from '../core/validation.mjs';
import {exportPackage,pendingReport} from '../core/export.mjs';
import {replaceModel} from '../core/replacement.mjs';
import {laboratory} from '../core/lab.mjs';
import {MAX,need,cleanPath,digest,txt,b64} from '../core/codec.mjs';
import {glb,parseGLB} from '../core/scene.mjs';

export const project=path.resolve(fileURLToPath(new URL('../..',import.meta.url)));
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const inside=(base,file)=>{const rel=path.relative(base,file);return !path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep);};
export async function confined(base,relative){
  const root=await fs.realpath(base);
  let target=root;
  for(const part of cleanPath(relative).split('/')){
    target=path.join(target,part);
    const st=await fs.lstat(target);
    need(!st.isSymbolicLink()&&inside(root,await fs.realpath(target)),'Referência fora da raiz ou link');
  }
  return target;
}
async function fileBytes(base,rel){
  const file=await confined(base,rel);
  const st=await fs.stat(file);
  need(st.isFile()&&st.size>0&&st.size<=MAX,'Arquivo vazio ou maior que 128 MiB');
  return new Uint8Array(await fs.readFile(file));
}
export async function readScene(input,step,options={}){
  const {allowPartial=false,replacements={},water=false}=options;
  const pairs=Object.entries(replacements);
  let scene=await readSource(input,step,allowPartial===true||pairs.length>0,water);
  for(const [type,resource] of pairs){
    need(/^(0|[1-9][0-9]{0,3})$/.test(type)&&/\.(glb|gltf|bmd|obj)$/i.test(resource),'Tipo ou arquivo de substituição inválido');
    const replacement=await readSource(resource,step,false,false);
    scene=await replaceModel(scene,Number(type),replacement,path.basename(resource),step);
  }
  if(pairs.length)need(allowPartial===true||!scene.g.extras.awcImport.incomplete,'Ainda há pendências. Complete os recursos ou autorize o modo parcial.');
  return scene;
}
async function readSource(input,step,allowPartial,water){
  if(input==='@lab')return laboratory();
  const pathFile=path.resolve(input),folder=path.dirname(pathFile),filename=path.basename(pathFile);
  const map=/\.map$/i.test(filename),item=/\.bmd$/i.test(filename);
  const root=map?path.dirname(folder):folder;
  let total=0;
  const cache=new Map();
  async function read(name){
    if(!cache.has(name)){
      const bytes=await fileBytes(root,name);total+=bytes.length;
      need(total<=MAX&&cache.size<2048,'Orçamento de entrada excedido');
      cache.set(name,bytes);
    }
    return cache.get(name);
  }
  if(item||map){
    read.names=[];read.step=step;read.allowPartial=allowPartial;read.water=water;
    read.tileQuality=Number(process.env.AWC_TILE_QUALITY||16);
    read.fps=Number(process.env.AWC_BMD_FPS||24);
    async function list(dir){
      const absolute=dir?await confined(root,dir):root;
      for(const f of await fs.readdir(absolute,{withFileTypes:true})){
        if(f.isFile()&&!f.isSymbolicLink()&&/\.(bmd|ozj|ozt|ozb|bmp|png|jpg|jpeg|tga|map|obj|awc\.glb|awc\.json)$/i.test(f.name))read.names.push((dir?dir+'/':'')+f.name);
      }
    }
    if(map){
      const dir=path.basename(folder),match=/^World\s*(\d+)$/i.exec(dir);
      need(match,'O MAP precisa estar dentro da pasta WorldN');
      await list(dir);
      for(const f of await fs.readdir(root,{withFileTypes:true})){
        if(f.isDirectory()&&['object'+Number(match[1]),'item'].includes(f.name.toLowerCase()))await list(f.name);
      }
      return openScene(dir+'/'+filename,read);
    }
    await list('');
  }
  return openScene(filename,read);
}
export async function scan(root){
  const base=await fs.realpath(root),entries=await fs.readdir(base,{withFileTypes:true});
  const rows=new Map(),archives=[];
  for(const e of entries){
    const match=/^(world|object)\s*([0-9]{1,8})(\.zip)?$/i.exec(e.name);
    if(!match||e.isSymbolicLink())continue;
    const kind=match[1].toLowerCase(),id=Number(match[2]);
    if(match[3]&&e.isFile()){archives.push(e.name);continue;}
    if(!e.isDirectory())continue;
    const r=rows.get(id)??{id,world:null,object:null};
    need(!r[kind],'Número de pasta ambíguo • '+id);
    const summary={name:e.name,count:0,bytes:0,extensions:Object.create(null)};
    for(const f of await fs.readdir(path.join(base,e.name),{withFileTypes:true})){
      if(!f.isFile()||f.isSymbolicLink())continue;
      const s=await fs.stat(path.join(base,e.name,f.name)),ext=path.extname(f.name).toLowerCase();
      summary.count++;summary.bytes+=s.size;summary.extensions[ext]=(summary.extensions[ext]??0)+1;
    }
    r[kind]=summary;rows.set(id,r);
  }
  const maps=[...rows.values()].sort((a,b)=>a.id-b.id).map(row=>({...row,status:!row.object?'sem Object':!row.world?'sem World':'par'}));
  return {mode:'inventory-only',pairs:maps.filter(r=>r.status==='par').length,maps,archives};
}
export async function outputDir(folder,files,signal){
  const dest=path.resolve(folder),parent=path.dirname(dest);
  need((await fs.stat(parent)).isDirectory(),'Crie primeiro a pasta pai');
  const stat=await fs.statfs(parent),bytes=Object.values(files).reduce((t,f)=>t+f.length,0);
  need(stat.bavail*stat.bsize>bytes+16*1024*1024,'Espaço insuficiente para saída');
  signal?.throwIfAborted();
  const temp=await fs.mkdtemp(path.join(parent,'.awc-'));
  try{
    for(const [key,buf] of Object.entries(files)){
      signal?.throwIfAborted();
      await fs.writeFile(path.join(temp,cleanPath(key)),buf,{flag:'wx',signal});
    }
    signal?.throwIfAborted();
    const exists=await fs.lstat(dest).then(()=>true,e=>{if(e.code!=='ENOENT')throw e;return false;});
    need(!exists,'Destino já existe. Escolha uma nova pasta.');
    await fs.rename(temp,dest);
  }catch(err){await fs.rm(temp,{recursive:true,force:true});throw err;}
  return {directory:path.basename(dest),files:Object.keys(files),bytes};
}
export async function convert(input,out,signal,preview=false,split=false,options={}){
  const start=performance.now();
  const step=async()=>{await tick();signal?.throwIfAborted();};
  await step();const scene=await readScene(input,step,options);
  const files=await exportPackage(scene,step,split,options.allowPartial);
  if(preview){
    const template=await fs.readFile(path.join(project,'Aether.html'),'utf8');
    need(template.includes('/*AWC_START*/null'),'Use a versão empacotada ou gere Aether.html');
    files['preview.html']=Buffer.from(template.replace('/*AWC_START*/null',JSON.stringify(b64(glb(scene)))));
  }
  const result=await outputDir(out,files,signal);
  return {...result,status:scene.g.extras?.awcImport?.incomplete?'partial':scene.g.extras?.awcImport?.replacements?.length?'substituted':'complete',
    incomplete:!!scene.g.extras?.awcImport?.incomplete,missing:scene.g.extras?.awcImport?.missing??[],elapsedMs:Math.round(performance.now()-start),peakRSSKiB:process.resourceUsage().maxRSS,sha256:await digest(files['scene.glb']),unreal:'NOT RUN'};
}
export async function verifyPackage(folder){
  const manifest=JSON.parse(txt(await fileBytes(folder,'manifest.json')));
  const bytes=await fileBytes(folder,'scene.glb');
  need(manifest.format==='aether-export'&&manifest.version===1&&manifest.file==='scene.glb'&&await digest(bytes)===manifest.sha256,'Pacote inconsistente • SHA-256');
  const {g:raw,bin}=parseGLB(bytes);
  if(manifest.gltf){
    const doc=await fileBytes(folder,'scene.gltf'),external=await fileBytes(folder,'scene.bin');
    const meta=manifest.gltf;
    need(meta.file==='scene.gltf'&&meta.buffer==='scene.bin'&&await digest(doc)===meta.sha256&&
      await digest(external)===meta.bufferSHA256&&meta.bufferSHA256===await digest(bin),'glTF ou BIN divergente');
    const split=JSON.parse(txt(doc));
    need(split.buffers[0].uri==='scene.bin','Referência glTF divergente');delete split.buffers[0].uri;
    need(JSON.stringify(raw)===JSON.stringify(split),'Conteúdo GLB e glTF divergente');
  }
  need(![...raw.buffers,...(raw.images??[])].some(item=>'uri' in item),'O pacote exige GLB autocontido');
  const scene=await readScene(path.join(folder,'scene.glb')),report=await validate(scene);
  const incomplete=!!report.source?.incomplete;
  need(JSON.stringify(report.source)===JSON.stringify(manifest.source)&&!!manifest.incomplete===incomplete,'Origem ou estado parcial divergente');
  const status=incomplete?'partial':report.source?.replacements?.length?'substituted':'complete';
  need((manifest.status??'complete')===status,'Estado divergente no manifesto');
  if(incomplete||report.source?.replacements?.length){
    need(manifest.dependencies?.file==='pendencias.json','Relatório de pendências obrigatório');
    const issues=await fileBytes(folder,'pendencias.json');
    need(await digest(issues)===manifest.dependencies.sha256&&JSON.stringify(JSON.parse(txt(issues)))===JSON.stringify(pendingReport(scene.g)),'Pendências divergentes');
    const diagnostic=JSON.parse(txt(await fileBytes(folder,'report.json')));
    need(diagnostic.status===status&&diagnostic.incomplete===incomplete&&JSON.stringify(diagnostic.source)===JSON.stringify(report.source),'Relatório divergente');
  }
  need(manifest.nodes.length===scene.g.nodes.length&&manifest.nodes.every((n,i)=>n.id===scene.g.nodes[i].extras.awc.id&&n.label===scene.g.nodes[i].name),'IDs divergentes');
  need(JSON.stringify(report.clips)===JSON.stringify(manifest.animations),'Lista de animações divergente');
  return {status,incomplete,missing:report.source?.missing??[],sha256:manifest.sha256,gltf:!!manifest.gltf,skins:report.skins,nodes:report.nodes,meshes:report.uniqueMeshes,instances:report.instances,materials:report.materials.length,textures:report.textures.length,clips:report.clips,unreal:'NOT RUN'};
}
export async function importUE(folder,signal,allowPartial=false){
  const editor=process.env.AWC_UE_EDITOR,lab=process.env.AWC_UE_LAB;
  need(process.platform==='win32'&&editor&&lab&&path.isAbsolute(editor)&&path.isAbsolute(lab),'NOT RUN • Windows, AWC_UE_EDITOR e AWC_UE_LAB necessários');
  const exe=await fs.realpath(editor),uproject=await fs.realpath(lab);
  need(/^UnrealEditor(-Cmd)?\.exe$/i.test(path.basename(exe))&&path.basename(uproject)==='AWCLab.uproject','Somente editor Unreal e AWCLab.uproject');
  need((await fs.readFile(path.join(path.dirname(uproject),'.awc-lab'),'utf8')).trim()==='AWC-ISOLATED-1','Laboratório sem marcador');
  const info=await verifyPackage(folder);
  need(!info.incomplete||allowPartial===true,'Pacote parcial. Confirme allowPartial para importar no AWCLab.');
  const script=path.join(project,'integrations','unreal','import_awc.py');
  const result=path.join(path.resolve(folder),'ue-'+crypto.randomUUID()+'.json');
  const code=await new Promise((resolve,reject)=>{
    const child=spawn(exe,[uproject,'-ExecutePythonScript='+script,'-unattended','-nosplash','-nop4'],{
      shell:false,stdio:'ignore',windowsHide:true,env:{...process.env,AWC_PACKAGE:path.resolve(folder),AWC_RECEIPT:result,AWC_UE_LAB:uproject,AWC_ALLOW_PARTIAL:allowPartial===true?'1':'0'}});
    child.once('error',reject);child.once('close',resolve);
    // Never terminate an editor in the middle of an asset save.
  });
  const receipt=await fs.readFile(result,'utf8').then(JSON.parse).catch(()=>null);
  need(code===0&&receipt?.ok===true&&receipt.sha256===info.sha256&&receipt.incomplete===info.incomplete,'Importação não confirmada • '+path.basename(result)+' • '+(receipt?.error??'sem recibo válido')+' • exit '+code);
  return {...receipt,receipt:path.basename(result),PIE:'NOT RUN'};
}

