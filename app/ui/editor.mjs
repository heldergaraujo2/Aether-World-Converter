import {openScene,importers} from '../core/importers.mjs';
import {laboratory} from '../core/lab.mjs';
import {glb,rootNodes,awc,workFile,loadGLTF} from '../core/scene.mjs';
import {validate,getData} from '../core/validation.mjs';
import {removeNode,duplicate,exportPackage} from '../core/export.mjs';
import {need,zipFiles,MAX,from64} from '../core/codec.mjs';

const $=key=>document.getElementById(key);
const startBytes=/*AWC_START*/null;
const T=window.THREE,stage=$('stage'),canvas=$('canvas');
let scene,report,model,render,controls,selected=0,outline,mixer,actionTime=0,playing=true,free=false,job,stamp=0;
let skeletonView;
let past=[],future=[],objects=[],materialTracks=[],dirty=false;
const camera=new T.PerspectiveCamera(41,1,.01,2000),world=new T.Scene(),keys=new Set();
const grid=new T.GridHelper(64,64,0x496276,0x485765);
grid.material.transparent=true;grid.material.opacity=.32;grid.position.y=-1.27;
const sun=new T.DirectionalLight(0xffebc7,2.7);sun.position.set(-5,9,6);
const rim=new T.DirectionalLight(0x9fdfff,1.7);rim.position.set(4,5,-6);
world.add(grid,sun,rim,new T.HemisphereLight(0xe3f4ff,0x75634c,1.62));
const say=(msg,error=false)=>{$('log').textContent=msg;$('log').className=error?'error':'';};
function download(name,content,type='application/octet-stream'){
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([content],{type}));link.download=name;
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
async function perform(fn){
  if(job)return;
  job=new AbortController();$('entries').disabled=true;
  $('progress').hidden=$('cancel').hidden=false;
  const step=async(label,p)=>{
    $('status').textContent=label;$('progress').value=p;
    await new Promise(resolve=>setTimeout(resolve,8));job.signal.throwIfAborted();
  };
  try{await step('Preparando',5);const result=await fn(step);$('status').textContent=result?.status??'✓ Pronto';}
  catch(e){$('status').textContent=job.signal.aborted?'Cancelado':'Falha';say(job.signal.aborted?'Operação cancelada':e.message,true);}
  finally{job=null;$('entries').disabled=false;$('progress').hidden=$('cancel').hidden=true;}
}
function dispose(o){
  o?.traverse(c=>{
    c.geometry?.dispose();
    for(const m of [c.material].flat().filter(Boolean)){
      for(const t of Object.values(m))if(t?.isTexture){t.source?.data?.close?.();t.dispose();}
      m.dispose();
    }
    c.skeleton?.dispose();
  });
}
function showSkeleton(){
  if(skeletonView){world.remove(skeletonView);dispose(skeletonView);skeletonView=null;}
  if(!model||!$('bones').checked||!report?.skins)return;
  skeletonView=new T.SkeletonHelper(model.scene);
  skeletonView.renderOrder=3;
  skeletonView.material.depthTest=false;
  world.add(skeletonView);
}
function setView(mode){
  if(!model||!render)return;
  setFree(false);
  const target=mode===4?objects[selected]:model.scene;
  if(!target)return;
  model.scene.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(target);
  if(bounds.isEmpty())return;
  const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  const dir=[[.55,.48,1],[0,.06,1],[0,.06,-1],[0,1,.0001],[.28,.18,1]][mode];
  const extent=Math.max(size.y,mode===3?size.z:0,Math.max(size.x,size.z)/camera.aspect,.2);
  const d=extent*1.41+Math.max(size.x,size.z)*.55;
  camera.near=Math.max(.001,d/5000);camera.far=Math.max(500,d*120);camera.updateProjectionMatrix();
  camera.position.copy(center).addScaledVector(new T.Vector3(...dir).normalize(),d);
  controls.target.copy(center);camera.lookAt(center);controls.update();
}
function setFree(value){
  if(!controls)return;free=value;
  if(!free){const d=camera.position.distanceTo(controls.target);camera.getWorldDirection(controls.target).multiplyScalar(d).add(camera.position);}
  controls.enabled=!free;$('free').classList.toggle('on',free);
  $('hint').textContent=free?'Arraste para olhar · WASD para voar · Q/E para altura':'Arraste para orbitar · Botão direito para mover · Roda para zoom';
}
function setClip(){
  if(!model)return;
  if(!model.nodeNames)return bindClips();
  // Three.js searches the tree for every binding. Keep its first-match
  // order but index the names once per large map. Only bind synchronously.
  const original=T.PropertyBinding.findNode;
  try{
    T.PropertyBinding.findNode=(root,name)=>{
      if(root===model.scene&&model.nodeNames.has(name))return model.nodeNames.get(name);
      return original(root,name);
    };
    bindClips();
  }finally{T.PropertyBinding.findNode=original;}
}
function bindClips(){
  mixer.stopAllAction();actionTime=0;materialTracks=[];
  let duration=0;
  const value=Number($('clips').value);
  for(const [i,clip] of model.animations.entries()){
    const selectedClip=value===-1?(scene.g.animations[i].extras?.action??0)===0:i===value;
    const info=report.clips[i];
    for(const [j,track]of info.tracks.entries()){
      if(track.kind!=='material')continue;
      const mi=Number(track.pointer.split('/')[2]),property=track.pointer.split('/').at(-1);
      const anim=scene.g.animations[i],s=anim.samplers[anim.channels[j].sampler];
      const times=getData(scene,s.input),vals=getData(scene,s.output);
      const source=scene.g.materials[mi],defaultVal=property==='offset'?source.pbrMetallicRoughness.baseColorTexture.extensions.KHR_texture_transform.offset:source[property]??source.pbrMetallicRoughness?.[property]??(property==='emissiveFactor'?[0,0,0]:property==='baseColorFactor'?[1,1,1,1]:1);
      const refs=[];
      model.scene.traverse(n=>{for(const mat of [n.material].flat())if(mat&&model.parser.associations.get(mat)?.materials===mi&&!refs.includes(mat))refs.push(mat);});
      const apply=v=>{for(const mat of refs){
        if(property==='offset')mat.map?.offset.fromArray(v);
        if(property==='emissiveFactor')mat.emissive?.fromArray(v);
        if(property==='baseColorFactor'){mat.color.fromArray(v);mat.opacity=v[3];}
        if(property==='metallicFactor')mat.metalness=v[0];
        if(property==='roughnessFactor')mat.roughness=v[0];
      }};
      apply([defaultVal].flat());
      if(!selectedClip)continue;
      materialTracks.push(seconds=>{
        const t=info.loop===false?Math.min(seconds,info.duration):seconds%(info.duration||1);
        let k=0;while(k<times.count-1&&t>=times.get(k+1))k++;
        const next=Math.min(k+1,times.count-1),dt=times.get(next)-times.get(k);
        const u=dt&&s.interpolation!=='STEP'?Math.max(0,(t-times.get(k))/dt):0;
        apply(Array.from({length:vals.dim},(_,c)=>{
          if(s.interpolation!=='CUBICSPLINE')return (1-u)*vals.get(k,c)+u*vals.get(next,c);
          const w=1-u;
          return w*w*(1+2*u)*vals.get(k*3+1,c)+u*w*w*dt*vals.get(k*3+2,c)+u*u*(3-2*u)*vals.get(next*3+1,c)-u*u*w*dt*vals.get(next*3,c);
        }));
      });
    }
    if(!selectedClip)continue;
    duration=Math.max(duration,info.duration);
    if(clip.tracks.length){
      clip.duration=info.duration;
      const act=mixer.clipAction(clip).reset();
      if(info.loop===false){act.setLoop(T.LoopOnce,1);act.clampWhenFinished=true;}
      act.play();
    }
  }
  $('scrub').max=duration||1;$('play').disabled=$('scrub').disabled=!duration;
  seek(0);
}
function seek(t){
  actionTime=t;mixer?.setTime(t);for(const fn of materialTracks)fn(t);$('scrub').value=t%Number($('scrub').max);
  $('time').textContent=(+$('scrub').value).toFixed(2)+' s';
}
function initViewport(){
  try{render=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});}
  catch{say('WebGL indisponível. Ative aceleração 3D. Edição de dados e exportação continuam ativas.',true);return;}
  render.setPixelRatio(Math.min(window.devicePixelRatio,2));render.outputColorSpace=T.SRGBColorSpace;
  render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.08;
  controls=new window.OrbitControls(camera,canvas);
  const resize=()=>{const w=stage.clientWidth,h=Math.max(1,stage.clientHeight);render.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
  resize();new ResizeObserver(resize).observe(stage);
  const ray=new T.Raycaster();let point;
  canvas.onpointerdown=e=>{point=[e.clientX,e.clientY];canvas.focus();};
  canvas.onpointermove=e=>{if(free&&e.buttons===1){camera.rotation.order='YXZ';camera.rotation.y-=e.movementX*.005;camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-e.movementY*.005,-1.53,1.53);}};
  canvas.onpointerup=e=>{
    if(!point||!model||e.button||Math.hypot(e.clientX-point[0],e.clientY-point[1])>4)return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera({x:(e.clientX-rect.x)/rect.width*2-1,y:1-(e.clientY-rect.y)/rect.height*2},camera);
    for(const hit of ray.intersectObject(model.scene,true)){
      let obj=hit.object;
      while(obj&&!Number.isInteger(obj.userData.nodeIndex))obj=obj.parent;
      if(obj?.visible){choose(obj.userData.nodeIndex,true);break;}
    }
  };
  const clock=new T.Clock();
  function draw(){
    requestAnimationFrame(draw);
    const dt=Math.min(.1,clock.getDelta());
    if(free){
      const distance=dt*(keys.has('ShiftLeft')?22:6);
      for(const [code,axis,sign] of [['KeyW','Z',-1],['KeyS','Z',1],['KeyA','X',-1],['KeyD','X',1],['KeyQ','Y',-1],['KeyE','Y',1]])if(keys.has(code))camera['translate'+axis](distance*sign);
    }
    if(playing&&mixer&&!$('scrub').disabled){
      actionTime+=dt;mixer.update(dt);for(const fn of materialTracks)fn(actionTime);
      const val=actionTime%Number($('scrub').max);$('scrub').value=val;$('time').textContent=val.toFixed(2)+' s';
    }
    if(outline)outline.update();render.render(world,camera);
  }
  draw();
}
function tree(){
  const g=scene.g,q=$('filter').value.trim().toLowerCase(),frag=document.createDocumentFragment();
  function row(i,depth){
    const n=g.nodes[i],m=awc(n);
    if(m.helper&&!q&&!$('bones').checked)return;
    if(!q||(n.name+' '+(m.displayName??'')+' '+m.id).toLowerCase().includes(q)){
      const el=document.createElement('button');el.className='row'+(selected===i?' on':'');el.id='node'+i;el.title=n.name;
      el.style.paddingLeft=6+Math.min(5,depth)*13+'px';const icon=document.createElement('span');icon.textContent=!m.visible?'○':n.children?'⌄':n.skin!==undefined?'◇':n.mesh!==undefined?'⬡':'·';
      el.append(icon,document.createTextNode(n.extras.awc.displayName??n.name));el.onclick=()=>choose(i);el.ondblclick=()=>setView(4);frag.append(el);
    }
    for(const j of n.children??[])row(j,depth+1);
  }
  for(const i of rootNodes(g))row(i,0);$('tree').replaceChildren(frag);
}
function choose(i,scroll=false){
  if(!scene||!scene.g.nodes[i])return;
  $('node'+selected)?.classList.remove('on');selected=i;$('node'+i)?.classList.add('on');
  if(scroll)$('node'+i)?.scrollIntoView({block:'nearest'});
  const n=scene.g.nodes[i],m=awc(n);
  if(outline){world.remove(outline);dispose(outline);outline=null;}
  if(objects[i]&&n.mesh!==undefined){
    outline=new T.BoxHelper(objects[i],0x83ffe3);outline.material.transparent=true;outline.material.opacity=.75;world.add(outline);
  }
  $('name').textContent=m.displayName??n.name;$('nodeId').textContent=m.id;
  $('visible').checked=m.visible;$('collision').value=m.collision;$('navigation').value=m.navigation;
  $('fields').replaceChildren();
  const target=m.transformOwner?scene.g.nodes.findIndex(node=>awc(node).id===m.transformOwner):i;
  const local=scene.g.nodes[target]??n;
  const euler=new T.Euler().setFromQuaternion(new T.Quaternion(...(local.rotation??[0,0,0,1])));
  const fields=[['Posição · m','translation',local.translation??[0,0,0]],['Rotação · graus','rotation',[euler.x,euler.y,euler.z].map(T.MathUtils.radToDeg)],['Escala','scale',local.scale??[1,1,1]]];
  if(local.matrix)$('fields').textContent='Matriz 4×4 preservada. Edição TRS indisponível.';
  else for(const [label,key,values] of fields){
    const box=document.createElement('div'),line=document.createElement('div');line.className='triple';box.textContent=label;
    values.forEach((v,k)=>{
      const input=document.createElement('input'),wrap=document.createElement('label'),span=document.createElement('span');
      span.textContent='XYZ'[k];input.type='number';input.step=key==='rotation'?1:.1;input.value=Number(v.toFixed(5));input.setAttribute('aria-label',label+' '+span.textContent);
      input.onchange=()=>edit(g=>{
        const arr=[...values];arr[k]=input.valueAsNumber;
        g.nodes[target][key]=key==='rotation'?new T.Quaternion().setFromEuler(new T.Euler(...arr.map(T.MathUtils.degToRad))).toArray():arr;
      });
      wrap.append(span,input);line.append(wrap);
    });box.append(line);$('fields').append(box);
  }
  $('materials').replaceChildren();
  for(const p of report.meshes[n.mesh]??[]){
    const mat=report.materials[p.material],row=document.createElement('div');
    if(!mat){row.textContent='Material padrão';$('materials').append(row);continue;}
    const c=document.createElement('i'),note=document.createElement('small');c.className='swatch';
    c.style.background='#'+new T.Color(...mat.color.slice(0,3)).getHexString();
    note.textContent=[mat.mode,...Object.entries(mat.channels).map(([k,v])=>k+' '+v.space+' UV'+v.uv)].join(' · ');
    row.append(c,document.createTextNode(mat.name),document.createElement('br'),note);$('materials').append(row);
  }
  if(!$('materials').children.length)$('materials').textContent='Sem malha neste nó';
  $('remove').disabled=n.skin!==undefined||!!m.missingModel||!!m.helper||!!n.children;
  $('clone').disabled=n.mesh===undefined||!!n.children||n.skin!==undefined;
}

