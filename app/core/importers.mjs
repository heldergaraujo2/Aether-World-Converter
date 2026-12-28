import {legacy} from './world.mjs';
import {txt,need,pixels,encodePNG,refPath,cleanPath} from './codec.mjs';
import {Builder,loadGLTF,loadWork,heightmap,imageCard} from './scene.mjs';

const lines=a=>txt(a).split(/\r?\n/).map(l=>l.replace(/#.*/,'').trim().split(/\s+/));
function numbers(args,count){
  const v=args.map(Number);
  need(v.length===count&&v.every(Number.isFinite),'Vetor inválido em OBJ/MTL');return v;
}
async function wavefront(name,a,read){
  need(!a.includes(0),'OBJ binário não é Wavefront');
  const b=new Builder(),mats=new Map(),maps=new Map(),groups=new Map();
  let active='',part='Mesh',positions=[],normals=[],coords=[];
  async function library(file){
    let m;
    for(const [tag,...args] of lines(await read(file))){
      if(!tag)continue;
      const val=args.join(' ');
      if(tag==='newmtl'){
        need(val&&!mats.has(val),'Material repetido ou ausente');
        m={name:val,pbrMetallicRoughness:{metallicFactor:0,baseColorFactor:[1,1,1,1]}};
        mats.set(val,b.g.materials.push(m)-1);continue;
      }
      need(m,'MTL sem newmtl');
      const p=m.pbrMetallicRoughness;
      if(tag==='Kd')p.baseColorFactor.splice(0,3,...numbers(args,3));
      else if(tag==='Ke')m.emissiveFactor=numbers(args,3);
      else if(tag==='d'||tag==='Tr'){
        const f=numbers(args,1)[0];p.baseColorFactor[3]=tag==='Tr'?1-f:f;
        if(p.baseColorFactor[3]<1)m.alphaMode='BLEND';
      }else if(tag==='map_Kd'){
        need(!val.startsWith('-'),'Opções map_Kd não suportadas');
        const path=refPath(file,val);
        if(!maps.has(path)){
          const src=await read(path),img=await pixels(src,/\.tga$/i.test(path)?'image/tga':'');
          const tga=img.mime==='image/tga';
          maps.set(path,{index:b.image(path.split('/').at(-1),tga?await encodePNG(img.w,img.h,img.data):src,tga?'image/png':img.mime),alpha:img.minAlpha<255});
        }
        const map=maps.get(path);
        p.baseColorTexture={index:map.index};if(map.alpha)m.alphaMode='BLEND';
      }else (b.g.extras??={warnings:[]}).warnings.push('MTL '+m.name+' • ignorado '+tag);
    }
  }
  function at(arr,s){
    const idx=Number(s),item=arr[idx<0?arr.length+idx:idx-1];
    need(Number.isInteger(idx)&&item,'Índice OBJ inválido');return item;
  }
  for(const [tag,...args] of lines(a)){
    if(!tag)continue;
    if(tag==='v')positions.push(numbers(args,3));
    else if(tag==='vn')normals.push(numbers(args,3));
    else if(tag==='vt')coords.push(numbers(args,2));
    else if(tag==='mtllib')await library(refPath(name,args.join(' ')));
    else if(tag==='usemtl')active=args.join(' ');
    else if(tag==='o'||tag==='g')part=args.join(' ')||'Mesh';
    else if(tag==='f'){
      need(args.length>=3&&args.length<=1024,'Face OBJ inválida');
      if(!groups.has(part))groups.set(part,new Map());
      const sections=groups.get(part);
      if(!sections.has(active))sections.set(active,{p:[],n:[],uv:[],i:[]});
      const geo=sections.get(active),first=geo.p.length/3;
      for(const arg of args){
        const [v,t,n]=arg.split('/');geo.p.push(...at(positions,v));
        if(n)geo.n.push(...at(normals,n));
        if(t){const [u,y]=at(coords,t);geo.uv.push(u,1-y);}
      }
      for(let j=2;j<args.length;j++)geo.i.push(first,first+j-1,first+j);
    }else need(tag==='s','Diretiva Wavefront não suportada • '+tag);
  }
  need(groups.size,'Sem faces Wavefront');
  for(const [label,sections] of groups){
    const primitives=[];
    for(const [key,geo] of sections){
      need(!key||mats.has(key),'Material ausente • '+key);
      primitives.push(b.primitive(geo,mats.get(key)));
    }
    b.node('obj_'+(b.g.nodes.length+1),{name:label,mesh:b.g.meshes.push({name:label,primitives})-1});
  }
  return b.finish();
}
export const importers=[
  [/\.(map|bmd)$/i,legacy],
  [/\.aether-scene\.json$/i,loadWork],[/\.height\.json$/i,heightmap],[/\.(glb|gltf)$/i,loadGLTF],
  [/\.obj$/i,wavefront],[/\.(png|jpe?g|tga)$/i,imageCard]
];
export async function openScene(name,read){
  const path=cleanPath(name),entry=importers.find(([re])=>re.test(path));
  need(entry,'Formato não habilitado • '+name);
  return entry[1](path,await read(path),read);
}

