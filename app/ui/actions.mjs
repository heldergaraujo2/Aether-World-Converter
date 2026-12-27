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
    model.scene.traverse(obj=>{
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
  say([!render?'Sem WebGL. Visor indisponível.':'Cena validada',...info.warnings].join('\n'),!render);
}
const snapshot=()=>({g:scene.g,index:selected});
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
    await show({g:target.g,bin:scene.bin},$('filename').textContent,step,false,target.index);
    source.pop();dest.push(old);dirty=true;$('undo').disabled=!past.length;$('redo').disabled=!future.length;
  });
}
let localFiles=new Map(),pendingMap;
function stopLink(){
  pendingMap=null;$('mapHelp').hidden=true;$('export').disabled=false;
}
function askFolder(request,main,source){
  pendingMap={request,main,source};
  $('export').disabled=true;
  const folder=request.directory,name=main.split('/').at(-1);
  $('needTitle').textContent='Falta a pasta '+folder;
  $('needInfo').textContent=folder==='Data'?
    'Para abrir '+name+', escolha Data, um nível acima de World'+request.world+'. A janela mostra só pastas. Confirme em “Fazer upload”.':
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
  menu.replaceChildren(new Option('Escolha o mapa ou item',''));
  $('library').hidden=names.length<=1;
  if(names.length>1){
    const rank=n=>/\.map$/i.test(n)?0:/\/item\//i.test(n)?1:2;
    names.sort((a,b)=>rank(a)-rank(b)||a.localeCompare(b,'pt-BR',{numeric:true}));
    for(const n of names)menu.add(new Option(n.split('/').slice(-2).join('/'),n));
  }
  return names;
}
async function loadSelected(main,files){
  if(!main||job)return;
  stopLink();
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
    let next;
    const leaf=main.split('/').at(-1);
    try{next=await openScene(main,read);}
    catch(e){
      if(e instanceof MapFolderRequest)return askFolder(e,main,files);
      if(/\.map$/i.test(main))throw Error(leaf+' • '+e.message);
      throw e;
    }
    if(!replaceAllowed())return {status:'Abertura cancelada'};
    await show(next,leaf,step);
  });
}
async function openFiles(files){
  if(!files.length||job)return;
  stopLink();
  try{
    const map=selectionFiles(files);
    const names=listEntries(map);
    need(names.length,'Nenhum formato habilitado nesta seleção');
    if(names.length===1&&files.length===1&&/\.bmd$/i.test(names[0])){
      $('status').textContent='Aguardando pasta do item';
      say('Clique em Data / Pasta e escolha a pasta que contém o BMD e as texturas do item.');
      return;
    }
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
    if(pending.request.directory==='Data'){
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
$('stopPair').onclick=()=>{
  stopLink();$('status').textContent='Abertura cancelada';say('A cena atual foi mantida.');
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
  const r=await validate(scene,step);say(['✓ '+r.nodes+' nós · '+r.textures.length+' imagens · '+r.clips.length+' clipes',...r.warnings].join('\n'));
});
$('grid').onclick=()=>{grid.visible=!grid.visible;$('grid').classList.toggle('on',grid.visible);};
$('view').onchange=()=>setView($('view').selectedIndex);$('free').onclick=()=>setFree(!free);
$('shot').onclick=()=>{if(render){render.render(world,camera);canvas.toBlob(b=>download('Aether.png',b,'image/png'));}};
$('clips').onchange=setClip;
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'Pausar':'Reproduzir';};
$('scrub').oninput=()=>{if(playing)$('play').click();seek(Number($('scrub').value));};
$('save').onclick=()=>perform(async step=>{
  await validate(scene,step);const out=workFile(scene);need(out.length<=MAX,'Projeto acima de 128 MiB');await step('Salvando',98);
  download('mapa.aether-scene.json',out,'application/json');dirty=false;
});
$('export').onclick=()=>perform(async step=>{
  const files=await exportPackage(scene,step,$('format').value==='both');await step('Finalizando',99);
  if($('format').value!=='glb')download('Aether-Unreal.zip',zipFiles(files),'application/zip');
  else download('scene.glb',files['scene.glb'],'model/gltf-binary');
  say('Pacote gerado · '+report.clips.length+' clipes preservados no GLB. Validar na Unreal.');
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

