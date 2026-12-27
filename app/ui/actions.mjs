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
  $('filename').textContent=name;$('count').textContent=info.nodes;
  $('stats').textContent=info.instances+' instâncias  ·  '+info.uniqueMeshes+' malhas  ·  '+info.materials.length+' materiais';
  const clips=$('clips'),old=clips.value;clips.replaceChildren(new Option(info.clips.length?'Todos os clipes':'Sem clipes',-1));
  $('motion').replaceChildren();
  info.clips.forEach((c,i)=>{
    clips.add(new Option(c.name,i));const row=document.createElement('div');row.className='sub';
    row.textContent=c.name+' · '+[...new Set(c.tracks.map(t=>t.kind))].join(', ')+' · '+c.duration.toFixed(2)+' s';$('motion').append(row);
  });
  if(!reset&&old)clips.value=old;
  setClip();if(reset){past=[];future=[];dirty=false;$('filter').value='';}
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
    past.push(old);if(past.length>25)past.shift();future=[];dirty=true;$('undo').disabled=false;$('redo').disabled=true;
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
async function openFiles(files){
  if(!files.length||!replaceAllowed())return;
  perform(async step=>{
    const map=new Map();let bytes=0;
    for(const f of files){
      const n=f.webkitRelativePath||f.name;need(!map.has(n),'Arquivo ambíguo • '+n);map.set(n,f);
    }
    const candidates=[...map.keys()].filter(n=>importers.some(([re])=>re.test(n)));
    const primary=candidates.filter(n=>!/\.(png|jpe?g|tga)$/i.test(n));
    const names=primary.length?primary:candidates;
    need(names.length,'Nenhum formato habilitado nesta seleção');
    const choice=names.length===1?1:Number(prompt('Escolha o arquivo de cena pelo número\n'+names.slice(0,80).map((n,i)=>(i+1)+' · '+n).join('\n'),'1'));
    const main=names[choice-1];need(main,'Seleção inválida');
    const s=await openScene(main,async path=>{
      const f=map.get(path);need(f,'Referência ausente • '+path);bytes+=f.size;need(bytes<=MAX,'Seleção acima de 128 MiB');
      return new Uint8Array(await f.arrayBuffer());
    });
    await show(s,main.split('/').at(-1),step);
  });
}
const replaceAllowed=()=>!dirty||confirm('Abrir outra cena e descartar alterações não salvas?');
$('lab').onclick=()=>{if(replaceAllowed())perform(async step=>show(await laboratory(),'Portão das Marés',step,true,4));};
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
  const files=await exportPackage(scene,step);await step('Finalizando',99);
  if($('format').value==='zip')download('Aether-Unreal.zip',zipFiles(files),'application/zip');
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

