import {Builder,awc,rootNodes,MAX_NODES} from './scene.mjs';
import {need} from './codec.mjs';
import {validate} from './validation.mjs';
import {issueLabel,partialLabel} from './compat.mjs';

export async function checkSubstitute(asset,step){
  const info=await validate(asset,step);
  need(info.instances>0&&!info.source?.incomplete&&info.source?.format!=='world0','Escolha um modelo completo, não um mapa ou prévia parcial.');
  const src=asset.g;
  const supported=['KHR_lights_punctual','KHR_materials_unlit','KHR_materials_emissive_strength','KHR_texture_transform','KHR_animation_pointer'];
  need([...(src.extensionsRequired??[]),...(src.extensionsUsed??[])].every(e=>supported.includes(e)),'Extensão não suportada no substituto');
  need(!src.nodes.some(n=>n.camera!==undefined),'Remova as câmeras do modelo de substituição.');
  return info;
}

// Append shared glTF data once. The replacement's hierarchy, skins and animation
// targets are private to each anchor, so different placements can keep their TRS.
export async function replaceModel(scene,type,asset,name,step,batch=null){
  const before=scene.g.extras?.awcImport;
  const issue=before?.missing?.find(x=>x.kind==='model'&&x.type===type);
  need(issue&&Number.isSafeInteger(type),'O tipo escolhido não tem modelo pendente • '+type);
  const info=batch?.info??await checkSubstitute(asset,step);
  const src=asset.g;
  const match=n=>awc(n).missingModel===true&&awc(n).objectType===type;
  const count=scene.g.nodes.filter(match).length;
  need(count===issue.count&&count>0,'Os marcadores mudaram. Desfaça a exclusão ou reabra o mapa.');
  need(scene.g.nodes.length+src.nodes.length*count<=MAX_NODES,'Substituição excede o limite de nós.');
  // A new map may contain many companions. Append to its private builder
  // before publication. Manual edits always clone the user's current scene.
  const oldIssues=new Set(before.missing.map(issueLabel));
  const g=batch?scene.g:structuredClone(scene.g),meta=g.extras.awcImport,b=batch?scene:new Builder(g);
  if(!batch)b.bytes(scene.bin);
  const start=b.bytes(asset.bin);
  const offsets={};
  for(const key of ['bufferViews','accessors','images','textures','samplers','materials','meshes']){
    offsets[key]=g[key]?.length??0;
    if(src[key]?.length)g[key]=(g[key]??[]).concat(structuredClone(src[key]));
  }
  const added=key=>(g[key]??[]).slice(offsets[key]);
  for(const view of added('bufferViews'))view.byteOffset=(view.byteOffset??0)+start;
  for(const a of added('accessors'))a.bufferView+=offsets.bufferViews;
  for(const image of added('images'))image.bufferView+=offsets.bufferViews;
  for(const t of added('textures')){
    t.source+=offsets.images;
    if(t.sampler!==undefined)t.sampler+=offsets.samplers;
  }
  for(const mat of added('materials')){
    const p=mat.pbrMetallicRoughness??{};
    for(const ref of [p.baseColorTexture,p.metallicRoughnessTexture,mat.normalTexture,mat.occlusionTexture,mat.emissiveTexture])
      if(ref)ref.index+=offsets.textures;
  }
  for(const mesh of added('meshes'))for(const prim of mesh.primitives){
    if(prim.indices!==undefined)prim.indices+=offsets.accessors;
    if(prim.material!==undefined)prim.material+=offsets.materials;
    for(const attrs of [prim.attributes,...(prim.targets??[])])for(const key of Object.keys(attrs))attrs[key]+=offsets.accessors;
  }
  for(const key of ['extensionsRequired','extensionsUsed'])if(src[key]?.length)g[key]=[...new Set([...(g[key]??[]),...src[key]])];
  const lights=src.extensions?.KHR_lights_punctual?.lights??[];
  const lightStart=g.extensions?.KHR_lights_punctual?.lights?.length??0;
  if(lights.length){
    g.extensions??={};
    const ext=g.extensions.KHR_lights_punctual??={lights:[]};
    ext.lights=ext.lights.concat(structuredClone(lights));
  }
  const clips=(src.animations??[]).map((clip,i)=>{
    const copy=structuredClone(clip);
    copy.name='Tipo'+type+'_'+(clip.name||'Ação_'+i);
    copy.extras??={};copy.extras.action??=i;
    if(Number.isInteger(copy.extras.sourceMesh))copy.extras.sourceMesh+=offsets.meshes;
    for(const s of copy.samplers){s.input+=offsets.accessors;s.output+=offsets.accessors;}
    copy.channels=[];
    (g.animations??=[]).push(copy);
    return copy;
  });
  const anchors=g.nodes.filter(match);
  const ids=new Map(src.nodes.map((n,i)=>[awc(n).id,i]));
  for(const [k,anchor] of anchors.entries()){
    if(step&&k%256===0)await step('Vinculando tipo '+type,Math.floor(85*k/count));
    const n0=g.nodes.length,s0=g.skins?.length??0,owner=awc(anchor);
    const id=i=>'sub_'+type+'_'+k+'_'+i;
    delete owner.missingModel;owner.replacement=name;
    anchor.name='Tipo '+type+' • '+name+' • '+owner.id;
    delete owner.displayName;
    for(const [i,n] of src.nodes.entries()){
      const child=structuredClone(n),m=awc(child);
      m.id=id(i);m.objectType=type;
      m.displayName??=n.name;child.name=m.id+'_'+n.name.slice(0,160);
      if(m.transformOwner)m.transformOwner=id(ids.get(m.transformOwner));
      if(m.owner)m.owner=owner.id;
      if(child.children)child.children=child.children.map(j=>n0+j);
      if(child.mesh!==undefined)child.mesh+=offsets.meshes;
      if(child.skin!==undefined)child.skin+=s0;
      if(child.extensions?.KHR_lights_punctual)child.extensions.KHR_lights_punctual.light+=lightStart;
      g.nodes.push(child);
    }
    for(const i of rootNodes(src)){
      // glTF applies a skinned mesh's transform through its joint hierarchy.
      if(src.nodes[i].skin!==undefined)rootNodes(g).push(n0+i);
      else (anchor.children??=[]).push(n0+i);
    }
    for(const skin of src.skins??[]){
      const copy=structuredClone(skin);
      copy.joints=skin.joints.map(j=>n0+j);
      if(copy.skeleton!==undefined)copy.skeleton+=n0;
      if(copy.inverseBindMatrices!==undefined)copy.inverseBindMatrices+=offsets.accessors;
      (g.skins??=[]).push(copy);
    }
    for(const [i,clip] of clips.entries())for(const ch of src.animations[i].channels){
      const copy=structuredClone(ch),target=copy.target;
      if(target.path==='pointer'){
        if(k)continue; // Shared material needs one curve, independent of instance count.
        const ptr=target.extensions.KHR_animation_pointer;
        ptr.pointer=ptr.pointer.replace(/^\/materials\/(\d+)/,(_,idx)=>'/materials/'+(+idx+offsets.materials));
      }else target.node+=n0;
      clip.channels.push(copy);
    }
  }
  const remaining=meta.missing.filter(x=>x.kind!=='model'||x.type!==type);
  meta.missing=remaining;meta.incomplete=remaining.length>0;
  meta.unresolvedPlacements=remaining.filter(x=>x.kind==='model'||x.kind==='placement').reduce((n,x)=>n+x.count,0);
  (meta.replacements??=[]).push({type,count,resource:name,original:issue,instancesPerPlacement:info.instances,clips:clips.map(c=>c.name)});
  g.extras.warnings=g.extras.warnings.filter(w=>!w.startsWith('Prévia parcial •')&&!oldIssues.has(w));
  g.extras.warnings.unshift((batch?'GLB associado':'Substituição manual')+' • tipo '+type+' • '+name+' • '+count+' ocorrência(s). Confira escala, origem e animações.');
  if(remaining.length)g.extras.warnings.unshift(partialLabel(remaining.length),...remaining.map(issueLabel));
  g.extras.warnings=[...new Set([...g.extras.warnings,...info.warnings])];
  if(batch)return;
  const result=b.finish();
  await validate(result,step);
  return result;
}
