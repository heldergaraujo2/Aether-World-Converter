import {pendingReport} from '../core/export.mjs';
import {replaceModel} from '../core/replacement.mjs';
import {MapFolderRequest} from '../core/world.mjs';
import {selectionFiles,completeMapSelection} from './map-selection.mjs';
async function show(s,name,step,reset=true,index=0){
  const info=await validate(s,step);
  let parsed;
  await step('Abrindo cena',89);
  if(render){
    const manager=new T.LoadingManager();
    manager.setURLModifier(url=>{need(url.startsWith('blob:')||url.startsWith('data:'),'Recurso externo bloqueado');return url;});
    parsed=await new window.GLTFLoader(manager).parseAsync(glb(s).buffer,'');
  }
  await step('Montando objetos',98);
  if(model){mixer.stopAllAction();world.remove(model.scene);dispose(model.scene);}
  model=parsed;objects=[];scene=s;report=info;
  if(model){
    world.add(model.scene);mixer=new T.AnimationMixer(model.scene);
    const ids=new Map(s.g.nodes.map((n,i)=>[awc(n).id,i]));
    if(info.source?.format==='world0'&&info.nodes>2000)model.nodeNames=new Map();
    model.scene.traverse(obj=>{
      if(model.nodeNames&&obj.name&&!model.nodeNames.has(obj.name))model.nodeNames.set(obj.name,obj);
      const i=ids.get(obj.userData.awc?.id)??model.parser.associations.get(obj)?.nodes;
      if(Number.isInteger(i)){obj.userData.nodeIndex=i;objects[i]=obj;obj.visible=awc(s.g.nodes[i]).visible;}
    });
    if(reset){$('view').selectedIndex=0;setView(0);}
  }
  showSkeleton();
  $('filename').textContent=name;$('count').textContent=info.nodes;
  $('stats').textContent=info.instances+' instâncias  ·  '+info.uniqueMeshes+' malhas  ·  '+info.materials.length+' materiais';
  const clips=$('clips'),old=clips.value;clips.replaceChildren(new Option(info.clips.length?(info.source?.models?'Cena · primeira ação por modelo':'Todos os clipes'):'Sem clipes',-1));
  $('motion').replaceChildren();
  info.clips.forEach((c,i)=>{
    clips.add(new Option(c.name,i));const row=document.createElement('div');row.className='sub';
    row.textContent=c.name+' · '+[...new Set(c.tracks.map(t=>t.kind))].join(', ')+' · '+c.duration.toFixed(2)+' s';$('motion').append(row);
  });
  clips.value=(!reset&&old)?old:'-1';
  setClip();if(reset){past=[];future=[];dirty=false;$('filter').value='';}
  if(reset&&info.source?.format==='bmd10')index=s.g.nodes.findIndex(n=>n.mesh!==undefined);
  tree();choose(Math.min(s.g.nodes.length-1,index),true);
  $('undo').disabled=!past.length;$('redo').disabled=!future.length;
  if(reset)opening=null;
  syncOutput();
  say([!render?'Sem WebGL. Visor indisponível.':info.source?.incomplete?'Cena incompleta':'Cena validada',...info.warnings].join('\n'),!render||info.source?.incomplete);
}
const snapshot=()=>({g:scene.g,bin:scene.bin,index:selected});
function edit(fn){
  if(!scene)return;
  perform(async step=>{
    const old=snapshot(),g=structuredClone(scene.g),next=fn(g);
    await show({g,bin:scene.bin},$('filename').textContent,step,false,Number.isInteger(next)?next:selected);
    past.push(old);if(past.length>(g.nodes.length>2000?4:25))past.shift();future=[];dirty=true;$('undo').disabled=false;$('redo').disabled=true;
  });
}
function historyMove(source,dest){
  if(!source.length)return;
  perform(async step=>{
    const old=snapshot(),target=source.at(-1);
    await show({g:target.g,bin:target.bin},$('filename').textContent,step,false,target.index);
    source.pop();dest.push(old);dirty=true;$('undo').disabled=!past.length;$('redo').disabled=!future.length;
  });
}
let localFiles=new Map(),pendingMap,opening=null;
function syncOutput(){
  const partial=report?.source?.incomplete,notice=$('notice');
  $('export').disabled=!scene||!!opening;
  $('export').classList.toggle('partial',!!partial&&!opening);
  $('export').textContent=partial&&!opening?'Exportar parcial ↓':'Exportar ↓';
  $('save').disabled=!scene||!!opening;
  const missingList=Array.isArray(report?.source?.missing)?report.source.missing:[];
  const models=missingList.filter(m=>m?.kind==='model'&&typeof m.path==='string');
  $('fixPanel').hidden=!partial||!!opening;
  $('issueCount').textContent=missingList.length+' pendência(s)';
  for(const id of ['fixType','fixModel','fixHint'])$(id).hidden=!models.length;
  $('fixType').replaceChildren(...models.map(m=>new Option('Tipo '+m.type+' · '+m.path.split('/').at(-1)+' × '+m.count,m.type)));
  if(models.length)$('fixType').value=String(models[0].type);
  $('partialGLB').hidden=!partial||!!opening;
  $('resume').hidden=!opening||!scene||!!pendingMap;
  notice.hidden=!opening&&!partial;
  const missing=report?.source?.unresolvedPlacements??0;
  const v12=models.filter(m=>m.version===12).reduce((n,m)=>n+m.count,0);
  const invalid=report?.source?.invalidPlacements?.length??0;
  const details=(v12?'BMD 12 sem .awc.bmd ou .awc.glb • '+v12+'. ':'')+
    (invalid?'Posições inválidas ignoradas • '+invalid+'. ':'')+
    (report?.source?.rigBudget?.rest?'Em repouso • '+report.source.rigBudget.rest+'. ':'');
  notice.textContent=opening?'A cena exibida é a anterior. Abertura pendente • '+opening:
    partial?'Prévia parcial • '+(missing?missing+' de '+report.source.placements+' objetos sem malha. ':'')+details+'Exportação parcial disponível. Confira as pendências.':'';
}
function holdOutput(name){opening=name;syncOutput();}
function stopLink(){
  pendingMap=null;$('mapHelp').hidden=true;syncOutput();
}
function askFolder(request,main,source){
  pendingMap={request,main,source};
  syncOutput();
  const folder=request.directory,name=main.split('/').at(-1);
  $('needTitle').textContent=folder==='Item'?'Localizar texturas do item':'Falta a pasta '+folder;
  $('needInfo').textContent=folder==='Item'?'Selecione a pasta do BMD ou Data para localizar o item e suas texturas.':
    folder==='Data'?'Para abrir '+name+', escolha Data ou World'+(request.world??'N')+' de origem. A janela mostra só pastas. Confirme em “Fazer upload”.':
    'Para completar '+name+', volte a Data e escolha '+folder+' ao lado de World'+request.world+', no mesmo projeto. Confirme em “Fazer upload”.';
  $('chooseExtra').textContent='Selecionar '+folder;
  $('mapHelp').hidden=false;$('mapHelp').scrollIntoView({block:'nearest'});
  say(request.message);
  return {status:'Aguardando '+folder};
}
function listEntries(files){
  const candidates=[...files.keys()].filter(n=>importers.some(([re])=>re.test(n)));
  const paths=new Set(candidates.map(n=>n.toLowerCase()));
  const primary=candidates.filter(n=>!/(?:\.(png|jpe?g|tga)|(?:^|\/)(?:enc)?terrain\d*\.obj)$/i.test(n)&&
    !(/\.obj$/i.test(n)&&paths.has(n.toLowerCase().slice(0,-4)+'.map')));
  const names=primary.length?primary:candidates;
  localFiles=files;
  const menu=$('entries');
  menu.replaceChildren(new Option('Escolha o mapa ou item',''));menu.value='';
  $('library').hidden=names.length<=1;
  if(names.length>1){
    const rank=n=>/\.map$/i.test(n)?0:/\/item\//i.test(n)?1:2;
    const collator=new Intl.Collator('pt-BR',{numeric:true});
    names.sort((a,b)=>rank(a)-rank(b)||collator.compare(a,b));
    for(const n of names)menu.add(new Option(n.split('/').slice(-2).join('/'),n));
  }
  return names;
}
async function loadSelected(main,files){
  if(!main||job)return;
  const label=main.split('/').slice(-2).join('/');
  stopLink();holdOutput(label);
  return perform(async step=>{
    const cache=new Map();let bytes=0;
    async function read(path){
      const file=files.get(path);
      need(file,'Referência ausente • '+path);
      if(!cache.has(path)){
        bytes+=file.size;need(bytes<=MAX,'Seleção acima de 128 MiB');
        cache.set(path,new Uint8Array(await file.arrayBuffer()));
      }
      return cache.get(path);
    }
    read.names=files.keys();read.step=step;
    read.fps=Number($('fps').value||24);read.tileQuality=Number($('quality').value||16);
    read.allowPartial=true;read.matte=$('matte').value||'auto';read.water=!!$('water').checked;
    try{
      if(files.size===1&&!main.includes('/')&&/\.bmd$/i.test(main)){
        const header=await read(main);
        if(header[0]===66&&header[1]===77&&header[2]===68&&header[3]===10)
          return askFolder({directory:'Item',message:'Selecione a pasta de origem de '+label+' com as texturas.'},main,files);
      }
      const next=await openScene(main,read);
      if(!replaceAllowed()){resumeScene();return {status:'Abertura cancelada'};}
      await show(next,label,step);
      if(report.source?.incomplete)return {status:'Prévia parcial'};
    }catch(e){
      if(e instanceof MapFolderRequest)return askFolder(e,main,files);
      throw Error(label+' • '+e.message+(scene?'\nCena em exibição • '+$('filename').textContent:''));
    }
  });
}
async function openFiles(files){
  if(!files.length||job)return;
  stopLink();holdOutput('seleção de arquivo');
  try{
    const map=selectionFiles(files);
    const names=listEntries(map);
    need(names.length,'Nenhum formato habilitado nesta seleção');
    if(names.length===1)return loadSelected(names[0],map);
    $('status').textContent='Escolha um arquivo';
    say('Pasta autorizada. Escolha um arquivo na lista e clique em Carregar.');
  }catch(e){$('status').textContent='Falha';say(e.message,true);}
}
async function attachFolder(files){
  const pending=pendingMap;
  if(!pending||!files.length||job)return;
  try{
    const {main,source}=await completeMapSelection(pending,files);
    if(pending!==pendingMap||job)return;
    if(['Data','Item'].includes(pending.request.directory)){
      listEntries(source);$('entries').value=main;
    }else localFiles=source;
    await loadSelected(main,source);
  }catch(e){
    if(pending===pendingMap){
      $('status').textContent='Aguardando '+pending.request.directory;
      $('needInfo').textContent=e.message;say(e.message,true);
    }
  }
}
$('chooseExtra').onclick=()=>$('extraFolder').click();
$('extraFolder').onchange=e=>{const files=[...e.target.files];e.target.value='';return attachFolder(files);};
function resumeScene(){
  opening=null;stopLink();$('entries').value='';
  $('status').textContent=report?.source?.incomplete?'Prévia parcial':'Abertura cancelada';
  say(['Cena mantida • '+$('filename').textContent,...(report?.warnings??[])].join('\n'));
}
$('resume').onclick=$('stopPair').onclick=()=>{if(!job)resumeScene();};
$('entries').onchange=()=>{
  if(!job){stopLink();holdOutput($('entries').value.split('/').slice(-2).join('/')||'seleção de arquivo');}
};

$('loadEntry').onclick=()=>loadSelected($('entries').value,localFiles);
$('bones').onchange=()=>{if(scene){tree();showSkeleton();}};
const replaceAllowed=()=>!dirty||confirm('Abrir outra cena e descartar alterações não salvas?');
$('lab').onclick=()=>{if(!job&&replaceAllowed()){stopLink();perform(async step=>show(await laboratory(),'Portão das Marés',step,true,4));}};
$('open').onclick=()=>$('files').click();$('dir').onclick=()=>$('folder').click();
for(const id of ['files','folder'])$(id).onchange=e=>{openFiles([...e.target.files]);e.target.value='';};
document.ondragover=e=>{e.preventDefault();stage.classList.add('over');};
document.ondragleave=()=>stage.classList.remove('over');
document.ondrop=e=>{e.preventDefault();stage.classList.remove('over');openFiles([...e.dataTransfer.files]);};
$('filter').oninput=()=>{if(scene)tree();};
$('undo').onclick=()=>historyMove(past,future);$('redo').onclick=()=>historyMove(future,past);
$('clone').onclick=()=>edit(g=>duplicate(g,selected,'copy_'+crypto.randomUUID().replaceAll('-','')));
$('remove').onclick=()=>edit(g=>{removeNode(g,selected);return 0;});
for(const key of ['collision','navigation','visible'])$(key).onchange=()=>edit(g=>{awc(g.nodes[selected])[key]=key==='visible'?$(key).checked:$(key).value;});
$('verify').onclick=()=>perform(async step=>{
  const r=await validate(scene,step);say([(r.source?.incomplete?'Prévia parcial • ':'✓ ')+r.nodes+' nós · '+r.textures.length+' imagens · '+r.clips.length+' clipes',...r.warnings].join('\n'));
});
$('grid').onclick=()=>{grid.visible=!grid.visible;$('grid').classList.toggle('on',grid.visible);};
$('view').onchange=()=>setView($('view').selectedIndex);$('free').onclick=()=>setFree(!free);
$('shot').onclick=()=>{if(render){render.render(world,camera);canvas.toBlob(b=>download('Aether.png',b,'image/png'));}};
$('clips').onchange=setClip;
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'Pausar':'Reproduzir';};
$('scrub').oninput=()=>{if(playing)$('play').click();seek(Number($('scrub').value));};
$('save').onclick=()=>perform(async step=>{
  await validate(scene,step);const out=workFile(scene);need(out.length<=MAX,'Projeto acima de 128 MiB');await step('Salvando',98);
  download(report.source?.incomplete?'mapa-PARCIAL.aether-scene.json':'mapa.aether-scene.json',out,'application/json');dirty=false;
});
$('issues').onclick=()=>{
  if(scene&&!opening)download('pendencias.json',new TextEncoder().encode(JSON.stringify(pendingReport(scene.g),null,2)),'application/json');
};
$('fixModel').onclick=()=>{if(!job&&!opening)$('fixFiles').click();};
$('fixFiles').onchange=e=>{
  const files=[...e.target.files];e.target.value='';
  if(!files.length||job||opening)return;
  return perform(async step=>{
    const type=Number($('fixType').value),picked=selectionFiles(files);
    const models=[...picked.keys()].filter(p=>/\.(glb|gltf|bmd|obj)$/i.test(p));
    need(models.length===1,'Escolha um único modelo GLB, glTF, BMD v10 ou OBJ, junto das suas texturas e arquivos auxiliares.');
    const name=models[0],cache=new Map();
    let size=0;
    const read=async path=>{
      const f=picked.get(path);
      need(f,'Também selecione o arquivo '+path);
      if(!cache.has(path)){
        size+=f.size;need(size<=MAX,'Modelo acima de 128 MiB');
        cache.set(path,new Uint8Array(await f.arrayBuffer()));
      }
      return cache.get(path);
    };
    read.names=picked.keys();read.step=step;read.fps=Number($('fps').value||24);
    const asset=await openScene(name,read);
    const count=report.source.missing.find(m=>m.kind==='model'&&m.type===type)?.count;
    need(count,'Tipo indisponível');
    if(!confirm('Aplicar '+name+' às '+count+' ocorrência(s) do tipo '+type+'? A cena original em disco será preservada.'))return {status:'Substituição cancelada'};
    const old=snapshot();
    const next=await replaceModel(scene,type,asset,name.split('/').at(-1),step);
    await show(next,$('filename').textContent,step,false,selected);
    past.push(old);if(past.length>4)past.shift();future=[];dirty=true;
    $('undo').disabled=false;$('redo').disabled=true;
    return {status:report.source.incomplete?'Prévia parcial':'Modelo vinculado'};
  });
};
$('partialGLB').onclick=()=>perform(async step=>{
  need(!opening&&report?.source?.incomplete,'Esta cena não é uma prévia parcial.');
  if(!confirm('Este GLB ficará incompleto. Pode conter objetos sem malha e texturas em magenta. Baixar somente para inspeção?'))return {status:'Prévia parcial'};
  await validate(scene,step);
  download('AWC-PARCIAL.glb',glb(scene),'model/gltf-binary');
  return {status:'Prévia parcial'};
});
$('export').onclick=()=>perform(async step=>{
  need(!opening,'Volte à cena exibida ou carregue o novo arquivo antes de exportar.');
  const partial=!!report.source?.incomplete,format=$('format').value;
  if(partial){
    const type=format==='glb'?'GLB parcial':'pacote parcial para a Unreal';
    const msg='Exportar '+type+' de '+$('filename').textContent+'?\n'+(report.source.missing?.length??0)+' pendência(s), '+(report.source.unresolvedPlacements??0)+' objeto(s) sem malha. Texturas indisponíveis aparecem em magenta.\nOs recursos disponíveis e suas animações serão mantidos.';
    if(!confirm(msg))return {status:'Exportação cancelada'};
  }
  const files=await exportPackage(scene,step,format==='both',partial);await step('Finalizando',99);
  if(format!=='glb')download(partial?'Aether-Unreal-PARCIAL.zip':'Aether-Unreal.zip',zipFiles(files),'application/zip');
  else download(partial?'AWC-PARCIAL.glb':'scene.glb',files['scene.glb'],'model/gltf-binary');
  say([(partial?'Saída PARCIAL':'Saída gerada')+' · '+report.clips.length+' clipes no GLB. Validar na Unreal.',...report.warnings].join('\n'),partial);
  return {status:partial?'Exportação parcial concluída':'✓ Pronto'};
});
$('cancel').onclick=()=>job?.abort();
window.addEventListener('keydown',e=>{
  if(['INPUT','SELECT'].includes(e.target.tagName))return;
  keys.add(e.code);if(e.ctrlKey&&e.code==='KeyZ')$('undo').click();if(e.ctrlKey&&e.code==='KeyY')$('redo').click();
});
window.addEventListener('keyup',e=>keys.delete(e.code));window.onblur=()=>keys.clear();
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
initViewport();
if(startBytes)perform(async step=>show(await loadGLTF('preview.glb',from64(startBytes),async()=>{throw Error('Origem externa');}),'Cena exportada',step));
else $('lab').click();

