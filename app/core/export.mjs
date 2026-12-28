import {awc,rootNodes,glb,parseGLB} from './scene.mjs';
import {validate} from './validation.mjs';
import {need,digest,utf} from './codec.mjs';

export const json=data=>utf(JSON.stringify(data,null,2)+'\n');
export function pendingReport(g){
  const source=g.extras?.awcImport??{};
  const positions=[];
  for(const node of g.nodes){
    const m=awc(node);
    if(!m.missingModel)continue;
    positions.push({id:m.id,type:m.objectType,...(node.matrix?{matrix:node.matrix}:
      {translation:node.translation??[0,0,0],rotation:node.rotation??[0,0,0,1],scale:node.scale??[1,1,1]})});
  }
  return {format:'aether-pending/1',incomplete:!!source.incomplete,world:source.world,entry:source.entry,
    units:'m',basis:'RH_Y_UP',placements:source.placements,missing:source.missing??[],positions,
    ...(source.invalidPlacements?{invalidPlacements:source.invalidPlacements}:{}),
    replacements:source.replacements??[]};
}
export async function exportPackage(scene,step,split=false,allowPartial=false){
  const report=await validate(scene,step);
  const incomplete=!!report.source?.incomplete;
  need(!incomplete||allowPartial===true,'Prévia parcial. Confirme a exportação parcial ou complete os recursos.');
  const status=incomplete?'partial':report.source?.replacements?.length?'substituted':'complete';
  const g=structuredClone(scene.g);
  const nodes=g.nodes.map((n,i)=>{
    const id=awc(n).id,label='AWC_'+id.replaceAll('-','_')+'__'+i;
    const entry={...awc(n),label,name:n.name,parent:report.parents[i]===null?null:awc(g.nodes[report.parents[i]]).id,
      mesh:n.mesh??null,skin:n.skin??null,light:n.extensions?.KHR_lights_punctual?.light??null,
      ...(n.matrix?{matrix:n.matrix}:{translation:n.translation??[0,0,0],rotation:n.rotation??[0,0,0,1],scale:n.scale??[1,1,1]})};
    n.extras.awc.displayName??=n.name;n.name=label;return entry;
  });
  if(step)await step('Pacote GLB',92);
  const bytes=glb({g,bin:scene.bin});
  const back=parseGLB(bytes);
  const signatures=doc=>JSON.stringify([doc.skins,doc.animations,doc.accessors,doc.bufferViews,doc.meshes,doc.nodes.map(n=>[n.children,n.translation,n.rotation,n.scale,n.matrix,n.skin,n.weights,n.mesh])]);
  need(signatures(back.g)===signatures(scene.g)&&await digest(back.bin)===await digest(scene.bin),'Perda de geometria, pose ou animação no GLB');
  report.animationRoundtrip={clips:report.clips.length,channels:report.clips.reduce((n,c)=>n+c.tracks.length,0),binaryExact:true,verified:'GLB',enginePlayback:'NOT RUN'};
  const manifest={format:'aether-export',version:1,units:'m',basis:'RH_Y_UP',origin:[0,0,0],file:'scene.glb',sha256:await digest(bytes),
    status,incomplete,source:report.source,nodes,meshes:report.meshes,materials:report.materials,textures:report.textures,lights:report.lights,animations:report.clips};
  const diagnostics={...report,status,incomplete,bytes:bytes.length,limitations:['Terreno exportado como malha.','Colisão, navegação e visibilidade são metadados.','Verificar luz, transparência, sombras, materiais, clipes e PIE na Unreal.','Shaders específicos, VFX e retarget fora do perfil. Validar KHR_animation_pointer no destino.']};
  const files={'scene.glb':bytes};
  if(incomplete||report.source?.replacements?.length){
    const issues=json(pendingReport(g));
    manifest.dependencies={file:'pendencias.json',sha256:await digest(issues)};
    files['pendencias.json']=issues;
    if(incomplete)diagnostics.limitations.unshift('PACOTE PARCIAL. Consulte pendencias.json para posições sem malha e recursos indisponíveis.');
  }
  if(split){
    // Same data and labels in both containers. No second pass through the importer.
    const doc=back.g;
    doc.buffers[0].uri='scene.bin';
    files['scene.gltf']=json(doc);files['scene.bin']=back.bin;
    manifest.gltf={file:'scene.gltf',sha256:await digest(files['scene.gltf']),buffer:'scene.bin',bufferSHA256:await digest(back.bin)};
  }
  return {...files,'manifest.json':json(manifest),'report.json':json(diagnostics)};
}
export function duplicate(g,index,id){
  const n=g.nodes[index];
  need(n?.mesh!==undefined&&n.skin===undefined&&!n.children?.length&&!g.skins?.some(s=>s.joints.includes(index)),'Selecione uma malha estática sem filhos');
  const copy=structuredClone(n);awc(copy).id=id;copy.name=(awc(n).displayName??n.name)+' +';awc(copy).displayName=copy.name;
  const siblings=g.nodes.find(p=>p.children?.includes(index))?.children??rootNodes(g);
  if(copy.matrix)copy.matrix[12]+=1;else(copy.translation??=[0,0,0])[0]+=1;
  const next=g.nodes.push(copy)-1;siblings.push(next);return next;
}
export function removeNode(g,index){
  need(g.nodes.length>1&&g.nodes[index].skin===undefined&&!awc(g.nodes[index]).missingModel&&!awc(g.nodes[index]).helper&&!g.nodes[index].children?.length&&!g.skins?.some(s=>s.joints.includes(index)||s.skeleton===index)
    &&!g.animations?.some(a=>a.channels.some(c=>c.target.node===index)),'Protegido por hierarquia, skin ou animação');
  const remap=i=>i>index?i-1:i, list=a=>a.filter(v=>v!==index).map(remap);
  g.nodes.splice(index,1);g.scenes[0].nodes=list(rootNodes(g));
  for(const n of g.nodes)if(n.children){n.children=list(n.children);if(!n.children.length)delete n.children;}
  for(const s of g.skins??[]){s.joints=s.joints.map(remap);if(s.skeleton!==undefined)s.skeleton=remap(s.skeleton);}
  for(const a of g.animations??[])for(const c of a.channels)c.target.node=remap(c.target.node);
}

