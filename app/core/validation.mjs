import {need,pixels,digest,view} from './codec.mjs';
import {dims,types,awc,rootNodes,MAX_NODES} from './scene.mjs';

const finite=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
const index=(v,arr)=>Number.isInteger(v)&&v>=0&&v<(arr?.length??0);
function checkTree(value,depth=0){
  need(depth<=80,'JSON profundo demais');
  if(typeof value==='number')need(Number.isFinite(value),'Valor não finito');
  if(typeof value==='object'&&value){
    for(const k of Object.keys(value)){
      need(!['__proto__','prototype','constructor'].includes(k),'Chave inválida');
      checkTree(value[k],depth+1);
    }
  }
}
export function getData(scene,i){
  const {g,bin}=scene,a=g.accessors[i];
  need(index(i,g.accessors)&&a&&!a.sparse&&index(a.bufferView,g.bufferViews),'Accessor ausente ou sparse • '+i);
  const bv=g.bufferViews[a.bufferView],dim=dims[a.type],T=types[a.componentType],size=T?.BYTES_PER_ELEMENT;
  const stride=bv.byteStride??dim*size,off=a.byteOffset??0,base=(bv.byteOffset??0)+off;
  need(dim&&size&&Number.isInteger(a.count)&&a.count>=1&&a.count<=8000000&&Number.isInteger(off)&&off>=0&&base%size===0
    &&Number.isInteger(stride)&&stride>=size*dim&&stride%size===0&&stride<=252&&off+stride*(a.count-1)+size*dim<=bv.byteLength,'Accessor fora dos limites • '+i);
  const raw=new T(bin.buffer,bin.byteOffset+base,((a.count-1)*stride/size)+dim);
  const get=(j,c=0)=>raw[j*(stride/size)+c];
  return {...a,dim,get};
}
export async function validate(scene,step=async()=>{}){
  const {g,bin}=scene;checkTree(g);
  const warnings=new Set(Array.isArray(g.extras?.warnings)?g.extras.warnings.filter(x=>typeof x==='string'):[]);
  need(g.nodes.length&&g.nodes.length<=MAX_NODES&&g.meshes.length,'Cena vazia ou acima do limite de '+MAX_NODES+' nós');
  const known=['KHR_lights_punctual','KHR_materials_unlit','KHR_materials_emissive_strength','KHR_texture_transform','KHR_animation_pointer'];
  for(const ext of g.extensionsRequired??[])need(known.includes(ext),'Extensão obrigatória não suportada • '+ext);
  for(const ext of g.extensionsUsed??[])if(!known.includes(ext))warnings.add('Extensão opcional preservada sem garantia no visor • '+ext);
  for(const v of g.bufferViews)need(v.buffer===0&&v.byteOffset>=0&&v.byteOffset+v.byteLength<=bin.length,'Vista de buffer inválida');
  const parents=[],seen=new Set(),ids=new Set(),bones=new Set((g.skins??[]).flatMap(s=>s.joints));
  function visit(i,parent=null,depth=0){
    need(index(i,g.nodes)&&depth<=256&&!seen.has(i),'Ciclo, pai duplo ou filho inválido');
    const n=g.nodes[i],m=awc(n);seen.add(i);parents[i]=parent;
    need(typeof m.id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(m.id)&&!ids.has(m.id),'ID inválido ou repetido • '+m.id);ids.add(m.id);
    need(typeof m.visible==='boolean'&&['inherit','none','simple','complex'].includes(m.collision)&&['inherit','block','ignore'].includes(m.navigation),'Metadados inválidos • '+m.id);
    need(typeof n.name==='string'&&n.name.length<=1024,'Nome de nó inválido');
    if(n.mesh!==undefined)need(index(n.mesh,g.meshes),'Malha ausente • '+m.id);
    if(n.skin!==undefined)need(index(n.skin,g.skins)&&n.mesh!==undefined,'Skin inválida • '+m.id);
    if(n.matrix!==undefined){
      const a=n.matrix;
      need(finite(a,16)&&!n.translation&&!n.rotation&&!n.scale&&Math.abs(a[0]*(a[5]*a[10]-a[9]*a[6])-a[4]*(a[1]*a[10]-a[2]*a[9])+a[8]*(a[1]*a[6]-a[2]*a[5]))>1e-12,'Matriz degenerada • '+m.id);
    }else{
      const scale=n.scale??[1,1,1],r=n.rotation??[0,0,0,1];
      need(finite(n.translation??[0,0,0],3)&&finite(scale,3)&&scale.every(x=>Math.abs(x)>1e-8)&&finite(r,4)&&Math.abs(Math.hypot(...r)-1)<1e-4,'Transformação inválida • '+m.id);
      if(scale.some(x=>x<0))warnings.add('Conferir espelhamento • '+m.id);
    }
    if(n.extensions?.KHR_lights_punctual)need(index(n.extensions.KHR_lights_punctual.light,g.extensions?.KHR_lights_punctual?.lights),'Luz ausente');
    for(const ch of n.children??[])visit(ch,i,depth+1);
  }
  for(const i of rootNodes(g))visit(i);
  need(seen.size===g.nodes.length,'Nó fora da cena ou ciclo');
  await step('Geometria',30);
  const data=g.accessors.map((_,i)=>getData(scene,i));
  for(const a of data)if(a.componentType===5126)for(let j=0;j<a.count;j++)for(let c=0;c<a.dim;c++)need(Number.isFinite(a.get(j,c)),'Float não finito');
  for(const s of g.skins??[]){
    need(s.joints?.length&&s.joints.every(j=>seen.has(j))&&new Set(s.joints).size===s.joints.length,'Juntas ausentes ou repetidas');
    if(s.skeleton!==undefined)need(seen.has(s.skeleton),'Raiz do esqueleto ausente');
    if(s.inverseBindMatrices!==undefined){
      const a=data[s.inverseBindMatrices];need(a?.type==='MAT4'&&a.count===s.joints.length&&a.componentType===5126,'Bind pose inválida');
    }
  }
  const textures=[],uses=(g.images??[]).map(()=>[]);
  for(const t of g.textures??[]){
    need(index(t.source,g.images),'Imagem de textura ausente');
    if(t.sampler!==undefined)need(index(t.sampler,g.samplers),'Sampler ausente');
  }
  const mats=g.materials.map((m,i)=>{
    const p=m.pbrMetallicRoughness??{},mode=m.alphaMode??'OPAQUE',channels={};
    need(['OPAQUE','MASK','BLEND'].includes(mode),'Alpha inválido em material '+i);
    for(const [sem,ref,space] of [['base',p.baseColorTexture,'sRGB'],['emissive',m.emissiveTexture,'sRGB'],['normal',m.normalTexture,'linear'],['occlusion',m.occlusionTexture,'linear'],['metalRough',p.metallicRoughnessTexture,'linear']]){
      if(!ref)continue;
      need(index(ref.index,g.textures),'Textura ausente • '+i+'/'+sem);
      const image=g.textures[ref.index].source;
      channels[sem]={image,space,uv:ref.extensions?.KHR_texture_transform?.texCoord??ref.texCoord??0};
      uses[image].push({material:i,sem,space});
    }
    const color=p.baseColorFactor??[1,1,1,1];
    need(finite(color,4)&&color.every(x=>x>=0&&x<=1),'Cor inválida • '+i);
    return {name:m.name??'Material '+i,mode,channels,doubleSided:m.doubleSided??false,emissive:m.emissiveFactor??[0,0,0],color};
  });
  const meshes=g.meshes.map((mesh,mi)=>{
    need(mesh.primitives?.length,'Malha vazia • '+mi);
    return mesh.primitives.map(p=>{
      const attrs=p.attributes,a=data[attrs.POSITION],idx=data[p.indices];
      need((p.mode??4)===4&&a?.type==='VEC3'&&a.componentType===5126&&finite(a.min,3)&&finite(a.max,3),'Requer triângulos com POSITION e bounds');
      for(const [key,id] of Object.entries(attrs))need(index(id,data)&&data[id].count===a.count,'Atributo inválido • '+key);
      if(p.indices!==undefined){
        need(idx?.type==='SCALAR'&&[5121,5123,5125].includes(idx.componentType),'Tipo de índice inválido');
        for(let j=0;j<idx.count;j++)need(idx.get(j)<a.count,'Índice fora dos limites');
      }
      need((idx??a).count%3===0,'Triângulo incompleto');
      if(p.material!==undefined){
        need(index(p.material,mats),'Material ausente');
        for(const ch of Object.values(mats[p.material].channels))need(data[attrs['TEXCOORD_'+ch.uv]]?.type==='VEC2','UV ausente • '+mi);
      }
      for(const t of p.targets??[])for(const id of Object.values(t))need(data[id]?.count===a.count,'Morph inválido');
      for(let c=0;c<3;c++){
        let lo=Infinity,hi=-Infinity;
        for(let j=0;j<a.count;j++){const v=a.get(j,c);lo=Math.min(lo,v);hi=Math.max(hi,v);}
        need(Math.abs(lo-a.min[c])<1e-4&&Math.abs(hi-a.max[c])<1e-4,'Bounds incorretos');
      }
      if(attrs.NORMAL===undefined)warnings.add('Sem normais • malha '+mi);
      else need(data[attrs.NORMAL].type==='VEC3','Normal inválida');
      if(attrs.TANGENT!==undefined)need(data[attrs.TANGENT].type==='VEC4','Tangente inválida');
      return {material:p.material??null,attributes:attrs,vertices:a.count,triangles:(idx??a).count/3,min:a.min,max:a.max};
    });
  });
  const checked=new Set();
  for(const n of g.nodes)if(n.skin!==undefined&&!checked.has(n.mesh+'/'+g.skins[n.skin].joints.length)){
    checked.add(n.mesh+'/'+g.skins[n.skin].joints.length);
    for(const p of g.meshes[n.mesh].primitives){
      const a=data[p.attributes.JOINTS_0],w=data[p.attributes.WEIGHTS_0];
      need(a?.type==='VEC4'&&[5121,5123].includes(a.componentType)&&w?.type==='VEC4'&&w.componentType===5126&&!('WEIGHTS_1' in p.attributes),'Skin requer 4 pesos float e índices de ossos por vértice');
      for(let j=0;j<w.count;j++){
        let sum=0;
        for(let c=0;c<4;c++){need(a.get(j,c)<g.skins[n.skin].joints.length&&w.get(j,c)>=0,'Influência inválida');sum+=w.get(j,c);}
        need(Math.abs(sum-1)<1e-4,'Pesos sem normalização');
      }
    }
  }
  const clips=(g.animations??[]).map((a,i)=>{
    let duration=0;
    need(a.channels?.length,'Clipe vazio');
    const targets=new Set();
    const tracks=a.channels.map(ch=>{
      const s=a.samplers[ch.sampler],path=ch.target.path,node=ch.target.node,t=data[s?.input],v=data[s?.output];
      const pointer=ch.target.extensions?.KHR_animation_pointer?.pointer;
      const prop=path==='pointer'&&/^\/materials\/(\d+)\/(emissiveFactor|pbrMetallicRoughness\/(baseColorFactor|metallicFactor|roughnessFactor|baseColorTexture\/extensions\/KHR_texture_transform\/offset))$/.exec(pointer);
      if(path==='pointer'){
        need(prop&&node===undefined&&g.materials[+prop[1]]&&g.extensionsUsed?.includes('KHR_animation_pointer'),'Canal não suportado no clipe '+i+' • '+pointer);
        if(prop[3]?.endsWith('/offset'))need(finite(g.materials[+prop[1]].pbrMetallicRoughness?.baseColorTexture?.extensions?.KHR_texture_transform?.offset,2),'Transformação UV ausente');
        warnings.add('Animação de material preservada no GLB. Conferir Interchange ou criar curva no destino • '+pointer);
      }else need(seen.has(node)&&!g.nodes[node].matrix&&['rotation','translation','scale','weights'].includes(path),'Alvo de animação não suportado no clipe '+i+' • '+path);
      const key=prop?pointer:node+'/'+path;
      need(!targets.has(key),'Canal de animação repetido • '+key);targets.add(key);
      need(t?.type==='SCALAR'&&t.componentType===5126&&v&&['LINEAR','STEP','CUBICSPLINE'].includes(s.interpolation??'LINEAR'),'Amostragem inválida');
      const morph=path==='weights'?(g.meshes[g.nodes[node].mesh]?.primitives[0]?.targets?.length??0):1;
      need(v.componentType===5126,'Canal exige valores float • '+key);
      need(v.count===t.count*morph*(s.interpolation==='CUBICSPLINE'?3:1)&&v.type===(prop?(prop[2]==='emissiveFactor'?'VEC3':prop[3]==='baseColorFactor'?'VEC4':prop[3]?.endsWith('/offset')?'VEC2':'SCALAR'):path==='rotation'?'VEC4':path==='weights'?'SCALAR':'VEC3'),'Canal incompatível');
      for(let j=0;j<t.count;j++){
        need(t.get(j)>=0&&(!j||t.get(j)>t.get(j-1)),'Tempo de animação inválido');
        if(path==='rotation'){
          const k=s.interpolation==='CUBICSPLINE'?j*3+1:j;
          need(Math.abs(Math.hypot(...[0,1,2,3].map(c=>v.get(k,c)))-1)<1e-4,'Rotação de animação não normalizada');
        }
      }
      const end=t.get(t.count-1);duration=Math.max(duration,end);
      const spacing=t.count>1?(end-t.get(0))/(t.count-1):0;
      let uniform=spacing>0;
      for(let j=1;j<t.count&&uniform;j++)uniform=Math.abs(t.get(j)-t.get(j-1)-spacing)<1e-5;
      return {id:prop?'material_'+prop[1]:awc(g.nodes[node]).id,path,...(pointer?{pointer}:{}),kind:prop?'material':path==='weights'?'morph':bones.has(node)?'skeletal':'transform',keys:t.count,start:t.get(0),end,uniformHz:uniform?Number((1/spacing).toFixed(4)):null,interpolation:s.interpolation??'LINEAR'};
    });
    return {name:a.name??'Clip '+i,duration,fps:a.extras?.fps??null,loop:a.extras?.loop??null,tracks};
  });
  for(const [i,img]of (g.images??[]).entries()){
    await step('Textura '+(i+1),50+Math.floor(i*37/g.images.length));
    need(index(img.bufferView,g.bufferViews)&&!('uri' in img)&&['image/png','image/jpeg'].includes(img.mimeType),'Imagem GLB incompatível • '+i);
    const v=g.bufferViews[img.bufferView];
    try{
      const {data,...info}=await pixels(bin.subarray(v.byteOffset,v.byteOffset+v.byteLength),img.mimeType);
      textures.push({...info,name:img.name??'Image '+i,pixels:data.length/4,rgbaSHA256:await digest(data),uses:uses[i]});
    }catch(e){throw Error('Imagem '+i+' • '+e.message);}
  }
  return {source:g.extras?.awcImport,nodes:g.nodes.length,instances:g.nodes.filter(n=>n.mesh!==undefined).length,uniqueMeshes:meshes.length,
    materials:mats,textures,meshes,clips,skins:g.skins?.length??0,lights:g.extensions?.KHR_lights_punctual?.lights??[],
    parents,warnings:[...warnings],unreal:'NOT RUN'};
}

