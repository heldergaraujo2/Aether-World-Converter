import {MAX,need,u32,utf,view,join,txt,resolveBytes,from64,b64,refPath,cleanPath,pixels,encodePNG} from './codec.mjs';

export const MAX_NODES=100000;
export const defaults=()=>({asset:{version:'2.0',generator:'Aether World Converter 1.1'},scene:0,scenes:[{nodes:[]}],
  nodes:[],materials:[],meshes:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]});
export const dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
export const types={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
export const align=n=>Math.ceil(n/4)*4;
export const rootNodes=g=>g.scenes[g.scene??0].nodes;
export const awc=n=>n.extras.awc;
export function normalize(g){
  need(g?.asset?.version==='2.0','Requer glTF 2.0');
  need(Array.isArray(g.nodes)&&Array.isArray(g.scenes)&&g.scenes.length===1&&Array.isArray(rootNodes(g)),'Selecione uma cena única');
  for(const key of ['materials','meshes','accessors','bufferViews'])g[key]??=[];
  g.nodes.forEach((n,i)=>{
    if(n.extras==null)n.extras={};
    need(typeof n.extras==='object'&&!Array.isArray(n.extras),'extras deve ser um objeto no nó '+i);
    n.extras.awc??={}; const m=awc(n);
    m.id??='n'+String(i+1).padStart(5,'0');m.visible??=true;m.collision??='inherit';m.navigation??='inherit';
    n.name??=m.id;
  });
  return g;
}
export class Builder {
  constructor(g=defaults()){this.g=g;this.chunks=[];this.size=0;}
  bytes(bytes) {
    const start=this.size;
    this.size+=align(bytes.length); need(this.size<=MAX,'Binário muito grande');
    this.chunks.push(bytes,new Uint8Array(align(bytes.length)-bytes.length));return start;
  }
  block(b,target){
    const v={buffer:0,byteOffset:this.bytes(b),byteLength:b.length};if(target)v.target=target;
    return this.g.bufferViews.push(v)-1;
  }
  accessor(data,type,componentType=5126,target=34962,range=false){
    const a=new types[componentType](data),size=dims[type];
    const desc={bufferView:this.block(new Uint8Array(a.buffer),target),componentType,type,count:a.length/size};
    if(range){
      desc.min=Array(size).fill(Infinity);desc.max=Array(size).fill(-Infinity);
      for(let j=0;j<a.length;j++){const c=j%size;desc.min[c]=Math.min(desc.min[c],a[j]);desc.max[c]=Math.max(desc.max[c],a[j]);}
    }
    return this.g.accessors.push(desc)-1;
  }
  image(name,b,mimeType='image/png'){
    const source=(this.g.images??=[]).push({name,bufferView:this.block(b),mimeType})-1;
    return (this.g.textures??=[]).push({source})-1;
  }
  primitive(geo,material) {
    const attrs={POSITION:this.accessor(geo.p,'VEC3',5126,34962,true)};
    for(const [k,semantic,typ] of [['n','NORMAL','VEC3'],['uv','TEXCOORD_0','VEC2'],['uv1','TEXCOORD_1','VEC2'],['t','TANGENT','VEC4'],['j','JOINTS_0','VEC4'],['w','WEIGHTS_0','VEC4']]){
      if(geo[k]?.length) attrs[semantic]=this.accessor(geo[k],typ,k==='j'?5123:5126);
    }
    const prim={attributes:attrs,indices:this.accessor(geo.i,'SCALAR',geo.p.length/3>=65535?5125:5123,34963)};
    if(material!==undefined)prim.material=material;
    return prim;
  }
  mesh(name,geo,mat){return this.g.meshes.push({name,primitives:[this.primitive(geo,mat)]})-1;}
  node(id,info={},parent=null,meta={}){
    const idx=this.g.nodes.push({name:id,...info,extras:{awc:{id,...meta}}})-1;
    if(parent===null)rootNodes(this.g).push(idx);else(this.g.nodes[parent].children??=[]).push(idx);
    return idx;
  }
  finish(){this.g.buffers=[{byteLength:this.size}];return {g:normalize(this.g),bin:join(this.chunks)};}
}
export function glb({g,bin}){
  const json=utf(JSON.stringify(g)),pad=new Uint8Array(align(json.length)-json.length).fill(32);
  const n=20+align(json.length)+8+align(bin.length);
  return join([utf('glTF'),u32(2),u32(n),u32(align(json.length)),utf('JSON'),json,pad,u32(align(bin.length)),u32(0x004e4942),bin,new Uint8Array(align(bin.length)-bin.length)]);
}
export function parseGLB(a){
  const v=view(a);need(a.length>=28&&v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===a.length,'GLB inválido ou truncado');
  const p=20+v.getUint32(12,true);
  need(p%4===0&&p+8<=a.length&&v.getUint32(16,true)===0x4e4f534a&&v.getUint32(p+4,true)===0x004e4942&&p+8+v.getUint32(p,true)===a.length,'Chunks GLB inválidos');
  return {g:JSON.parse(txt(a.subarray(20,p))),bin:a.subarray(p+8)};
}
export async function loadGLTF(name,a,read){
  const parsed=/\.glb$/i.test(name)?parseGLB(a):{g:JSON.parse(txt(a))};
  const g=normalize(parsed.g),b=new Builder(g),starts=[],lengths=[];
  need(g.buffers?.length,'Buffer ausente');
  for(const [i,buf]of g.buffers.entries()){
    const bytes=buf.uri===undefined&&i===0?parsed.bin:await resolveBytes(name,buf.uri,read);
    need(bytes&&Number.isSafeInteger(buf.byteLength)&&buf.byteLength>0&&bytes.length>=buf.byteLength&&
        (buf.uri!==undefined||bytes.length===align(buf.byteLength)),'Tamanho de buffer incorreto');
    starts.push(b.bytes(bytes.subarray(0,buf.byteLength)));lengths.push(buf.byteLength);
  }
  for(const v of g.bufferViews){
    const o=v.byteOffset??0;
    need(Number.isInteger(v.buffer)&&Number.isSafeInteger(o)&&o>=0&&Number.isSafeInteger(v.byteLength)&&v.byteLength>0&&o+v.byteLength<=lengths[v.buffer],'bufferView fora da origem');
    v.byteOffset=starts[v.buffer]+o;v.buffer=0;
  }
  for(const img of g.images??[]){
    if(img.uri!==undefined){
      need(img.bufferView===undefined,'Imagem com dupla origem');
      const bytes=await resolveBytes(name,img.uri,read);
      img.bufferView=b.block(bytes);img.mimeType??=bytes[0]===137?'image/png':'image/jpeg';delete img.uri;
    }
  }
  return b.finish();
}
export function workFile(scene) {
  return utf(JSON.stringify({format:'aether-scene',version:1,units:'m',basis:'RH_Y_UP',origin:[0,0,0],resource:{glbBase64:b64(glb(scene))}}));
}
export async function loadWork(name,a,read){
  const doc=JSON.parse(txt(a));
  need(doc.format==='aether-scene'&&doc.version===1&&doc.units==='m'&&doc.basis==='RH_Y_UP'&&JSON.stringify(doc.origin)==='[0,0,0]','Versão, base ou origem do projeto inválida');
  const {path,glbBase64}=doc.resource;
  need((path===undefined)!==(glbBase64===undefined),'Escolha uma origem GLB');
  if(path)need(/\.glb$/i.test(path),'resource.path requer .glb');
  const scene=await loadGLTF('scene.glb',path?await read(refPath(name,path)):from64(glbBase64),async()=>{throw Error('GLB do projeto deve ser autocontido');});
  need(!(doc.instancesFile&&doc.instances),'Escolha somente uma tabela de instâncias');
  const rows=doc.instancesFile?JSON.parse(txt(await read(refPath(name,doc.instancesFile)))):doc.instances??[];
  need(Array.isArray(rows)&&rows.length<=50000,'Tabela de instâncias inválida');
  const g=scene.g,ids=new Map(g.nodes.map((n,i)=>[awc(n).id,i]));
  for(const {id,parent,mesh,translation,rotation,scale,visible,collision,navigation} of rows){
    need(!ids.has(id)&&Number.isInteger(mesh),'Instância sem malha ou ID repetido');
    ids.set(id,g.nodes.push({name:id,mesh,translation,rotation,scale,extras:{awc:{id,visible,collision,navigation}}})-1);
  }
  for(const {parent,id} of rows){
    need(parent==null||ids.has(parent),'Pai desconhecido');
    (parent==null?rootNodes(g):(g.nodes[ids.get(parent)].children??=[])).push(ids.get(id));
  }
  normalize(g);return scene;
}
export function plane(sizeX,sizeZ,stepsX,stepsZ,height=()=>0){
  const p=[],n=[],uv=[],i=[];
  for(let z=0;z<=stepsZ;z++)for(let x=0;x<=stepsX;x++){
    const u=x/stepsX,v=z/stepsZ;
    p.push((u-.5)*sizeX,height(x,z),(v-.5)*sizeZ);uv.push(u,v);
    const dx=(height(Math.min(stepsX,x+1),z)-height(Math.max(0,x-1),z))*stepsX/sizeX/(x&&x<stepsX?2:1);
    const dz=(height(x,Math.min(stepsZ,z+1))-height(x,Math.max(0,z-1)))*stepsZ/sizeZ/(z&&z<stepsZ?2:1);
    const len=Math.hypot(dx,1,dz);n.push(-dx/len,1/len,-dz/len);
    if(x<stepsX&&z<stepsZ){const j=z*(stepsX+1)+x,k=j+stepsX+1;i.push(j,k,j+1,k,k+1,j+1);}
  }
  return {p,n,uv,i};
}
export async function heightmap(name,a,read){
  const {format,image,widthM,depthM,minM,maxM}=JSON.parse(txt(a));
  need(format==='aether-height/1'&&[widthM,depthM,minM,maxM].every(Number.isFinite)&&widthM>0&&depthM>0&&maxM>minM,'Escala do terreno inválida');
  const {w,h,data}=await pixels(await read(refPath(name,image)),'image/png');
  need(w>=2&&h>=2&&w*h<=262144,'Heightmap requer de 2×2 a 262144 pontos');
  const b=new Builder(),geo=plane(widthM,depthM,w-1,h-1,(x,z)=>minM+(maxM-minM)*(data[(z*w+x)*4]/255));
  b.node('terrain',{mesh:b.mesh('Elevation',geo)},null,{terrain:{type:'mesh',widthM,depthM,minM,maxM,w,h}});
  return b.finish();
}
export async function imageCard(name,a){
  const kind=/\.png$/i.test(name)?'image/png':/\.tga$/i.test(name)?'image/tga':'image/jpeg';
  const {w,h,data,minAlpha}=await pixels(a,kind);
  const b=new Builder(),index=b.image('Image',kind==='image/tga'?await encodePNG(w,h,data):a,kind==='image/tga'?'image/png':kind);
  b.g.materials.push({name:'Image',pbrMetallicRoughness:{baseColorTexture:{index},metallicFactor:0},alphaMode:minAlpha<255?'BLEND':'OPAQUE',doubleSided:true});
  b.node('image',{mesh:b.mesh('Card',plane(w/h,1,1,1),0)});return b.finish();
}

