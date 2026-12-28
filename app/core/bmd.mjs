import {textureCoverage} from './compat.mjs';
import {MAX_NODES} from './scene.mjs';
import {need,view,pixels,encodePNG,cleanPath} from './codec.mjs';

// Little-endian, fixed-record v10. Storage unit is one centimetre in this profile.
const mul=(a,b)=>[
  a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
  a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
  a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const turn=(q,p)=>mul(mul(q,[...p,0]),inv(q)).slice(0,3);
const plus=(a,b)=>a.map((x,i)=>x+b[i]);
const xyz=([x,y,z])=>[x,z,-y];
export const meters=v=>xyz(v).map(x=>x*.01);
export function bmdRotation(angles,degrees=false){
  const [x,y,z]=angles.map(v=>v*(degrees?Math.PI/360:.5));
  const a=mul([0,0,Math.sin(z),Math.cos(z)],mul([0,Math.sin(y),0,Math.cos(y)],[Math.sin(x),0,0,Math.cos(x)]));
  return [...xyz(a),a[3]];
}
function matrixInverse(bind){
  const q=inv(bind.r),t=turn(q,bind.t).map(x=>-x);
  return [...turn(q,[1,0,0]),0,...turn(q,[0,1,0]),0,...turn(q,[0,0,1]),0,...t,1];
}
class Reader{
  constructor(bytes){this.bytes=bytes;this.v=view(bytes);this.pos=0;}
  next(n){const i=this.pos;need(Number.isInteger(n)&&n>=0&&n<=this.bytes.length-i,'BMD truncado • byte '+i);this.pos+=n;return i;}
  u8(){return this.v.getUint8(this.next(1));}
  s16(){return this.v.getInt16(this.next(2),true);}
  float(){const f=this.v.getFloat32(this.next(4),true);need(Number.isFinite(f),'Valor BMD não finito');return f;}
  triple(){return [this.float(),this.float(),this.float()];}
  name(){const i=this.next(32);return new TextDecoder('windows-1252').decode(this.bytes.subarray(i,i+32)).split('\0')[0].trim();}
  count(max=32767){const n=this.s16();need(n>=0&&n<=max,'Contagem BMD inválida');return n;}
}
export function parseBmd(bytes){
  const r=new Reader(bytes);
  need(r.u8()===66&&r.u8()===77&&r.u8()===68,'Assinatura BMD ausente');
  const version=r.u8();
  need(version!==12,'BMD 12 • forneça a versão aberta de mesmo nome com final .awc.bmd (v10) ou substitua por GLB.');
  need(version===10,'BMD '+version+' fora do perfil. Use um modelo v10 aberto ou exporte o item para GLB em uma ferramenta compatível.');
  r.name(); // Never propagate a path from the author's machine.
  const nm=r.count(512),nb=r.count(512),na=r.count(512),parts=[],actions=[],bones=[];
  need(nm>0,'BMD sem malha de objeto ou item');
  let corners=0;
  for(let j=0;j<nm;j++){
    const nv=r.count(),nn=r.count(),nt=r.count(),nf=r.count(),slot=r.s16();
    const vectors=(n,normal)=>Array.from({length:n},()=>{
      const joint=r.s16();r.next(2);const p=r.triple();if(normal)r.next(4);
      need(joint>=-1&&joint<Math.max(1,nb),'Índice de osso inválido');return {joint,p};
    });
    const positions=vectors(nv,false),normals=vectors(nn,true);
    const uv=Array.from({length:nt},()=>[r.float(),r.float()]);
    const faces=Array.from({length:nf},()=>{
      const start=r.next(64),count=bytes[start];need(count===3||count===4,'Face BMD inválida');
      corners+=count;need(corners<=1500000,'Geometria BMD excede orçamento');
      return Array.from({length:count},(_,i)=>{
        const at=off=>r.v.getInt16(start+off+i*2,true);
        const v=at(2),n=at(10),t=at(18);
        need(positions[v]&&(!nn||normals[n])&&(!nt||uv[t]),'Índice de face fora dos limites');
        return [v,n,t];
      });
    });
    const texture=r.name();
    if(faces.length)parts.push({positions,normals,uv,faces,texture,slot});
  }
  need(parts.length,'BMD sem triângulos');
  let samples=0;
  for(let j=0;j<na;j++){
    const frames=r.count(16384),locked=r.u8();
    need(frames>0&&locked<=1,'Sequência BMD inválida');
    samples+=frames*Math.max(1,nb);need(samples<=600000,'Amostras BMD acima do limite');
    const motion=locked?Array.from({length:frames},()=>meters(r.triple())):null;
    actions.push({frames,motion});
  }
  for(let i=0;i<nb;i++){
    const dummy=r.u8();need(dummy<=1,'Marcador de osso BMD inválido');
    if(dummy){bones.push({name:'dummy_'+i,parent:-1,tracks:[],dummy:true});continue;}
    const name=r.name()||'bone_'+i,parent=r.s16();
    need(parent>=-1&&parent<nb&&parent!==i,'Pai de osso inválido');
    const tracks=actions.map(({frames})=>{
      const t=Array.from({length:frames},()=>meters(r.triple())),rlist=[];
      for(let k=0;k<frames;k++){
        let q=bmdRotation(r.triple());
        if(k&&q.reduce((sum,x,d)=>sum+x*rlist[k-1][d],0)<0)q=q.map(x=>-x);
        rlist.push(q);
      }
      return {t,r:rlist};
    });
    bones.push({name,parent,tracks});
  }
  need(r.pos===bytes.length,'BMD com extensão desconhecida • '+(bytes.length-r.pos)+' bytes extras');
  const jointLocal=bones.map(b=>({t:b.tracks[0]?.t[0]??[0,0,0],r:b.tracks[0]?.r[0]??[0,0,0,1]}));
  const bind=[],visiting=new Set();
  function resolve(i){
    if(bind[i])return bind[i];
    need(!visiting.has(i)&&visiting.size<250,'Ciclo ou hierarquia BMD profunda');
    visiting.add(i);
    const {parent}=bones[i],own=jointLocal[i];
    const p=parent===-1?null:resolve(parent);
    bind[i]=p?{t:plus(p.t,turn(p.r,own.t)),r:mul(p.r,own.r)}:own;
    visiting.delete(i);return bind[i];
  }
  bones.forEach((_,i)=>resolve(i));
  return {parts,bones,actions,bind,jointLocal};
}

export async function decodeLegacyImage(bytes,name){
  const suffix=name.toLowerCase().split('.').pop();
  let b=bytes,kind;
  if(suffix==='ozj'){
    if(bytes[24]===255&&bytes[25]===216)b=bytes.subarray(24);
    kind='image/jpeg';
  }else if(suffix==='ozt'){b=bytes.subarray(4);kind='image/tga';}
  else if(suffix==='tga')kind='image/tga';
  else if(suffix==='png')kind='image/png';
  else if(suffix==='jpg'||suffix==='jpeg')kind='image/jpeg';
  else throw Error('Formato de textura não aceito • '+name);
  const img=await pixels(b,kind);
  return {...img,bytes:b};
}
export async function bmdMaterial(ctx,folder,file){
  const {b,lookup,materials}=ctx;
  if(!file)return undefined;
  const base=cleanPath(file.replaceAll('\\','/').split('/').at(-1));
  need(/\.(jpe?g|tga|ozj|ozt|png)$/i.test(base),'Referência de textura inválida • '+base);
  const stem=base.replace(/\.[^.]+$/,'');
  const preferred=/\.tga$/i.test(base)?[stem+'.ozt',base,stem+'.png']:/\.jpe?g$/i.test(base)?[stem+'.ozj',base,stem+'.png']:[base];
  const options=[...new Set([...preferred,...['.png','.ozt','.tga','.ozj','.jpg','.jpeg'].map(ext=>stem+ext)])];
  const key='missing:'+folder+base.toLowerCase();
  if(materials.has(key))return materials.get(key);
  // Only map objects can fall back to Item inside the very same selected Data.
  const paths=options.map(f=>folder+f);
  if(ctx.shared)paths.push(...options.map(f=>ctx.shared+f));
  const tex=await lookup(paths,ctx.partial);
  if(tex&&ctx.shared&&tex.name.toLowerCase().startsWith(ctx.shared.toLowerCase()))ctx.sharedUsed.add(tex.name.split('/').at(-1));
  if(tex&&materials.has(tex.name))return materials.get(tex.name);
  let img,problem;
  if(tex){
    try{img=await decodeLegacyImage(tex.bytes,tex.name);}
    catch(e){
      if(!ctx.partial||!ctx.shared)throw Error(base+' • '+e.message);
      problem=e.message;
    }
  }
  if(!img){
    ctx.markMissing(tex?.name??folder+base,'texture',{material:b.g.materials.length,alternatives:options,...(problem?{reason:problem}:{})});
    const mat=b.g.materials.push({name:'Ausente '+base,doubleSided:true,
      pbrMetallicRoughness:{baseColorFactor:[1,0,.7,1],metallicFactor:0,roughnessFactor:1},extras:{missingTexture:true}})-1;
    materials.set(key,mat);
    return mat;
  }
  const rule=ctx.textureAlpha?.get(tex.name.split('/').at(-1).toLowerCase())??ctx.matte;
  const keyed=textureCoverage(img,rule);
  if(keyed)ctx.warnings.push('Fundo preto convertido em transparência • '+tex.name+' • '+(rule==='black'?'perfil':'estimativa'));
  const tga=img.mime==='image/tga'||keyed;
  const index=b.image(stem,tga?await encodePNG(img.w,img.h,img.data):img.bytes,tga?'image/png':img.mime);
  let mode='OPAQUE';
  if(img.minAlpha<255){
    mode='MASK';
    for(let i=3;i<img.data.length;i+=4)if(img.data[i]>8&&img.data[i]<247){mode='BLEND';break;}
  }
  const material=b.g.materials.push({name:stem,alphaMode:mode,...(mode==='MASK'?{alphaCutoff:.5}:{}),doubleSided:mode!=='OPAQUE',
    pbrMetallicRoughness:{baseColorTexture:{index},metallicFactor:0,roughnessFactor:.85},extras:{source:base,...(keyed?{blackKey:rule==='black'?'profile':'estimated'}:{})}})-1;
  materials.set(tex.name,material);return material;
}

// Keep all deforming joints and their complete parent chains. Compact only
// map instances under pressure. Individual items retain every attachment.
function pruneRig(model){
  const used=new Set(),{bones,parts}=model;
  for(const part of parts)for(const v of part.positions){
    for(let i=v.joint;i>=0&&!used.has(i);i=bones[i].parent)used.add(i);
  }
  if(!used.size||used.size===bones.length)return 0;
  const ids=[...used].sort((a,b)=>a-b),remap=new Map(ids.map((old,i)=>[old,i]));
  for(const part of parts)for(const v of part.positions)if(v.joint>=0)v.joint=remap.get(v.joint);
  model.bones=ids.map(i=>({...bones[i],parent:remap.get(bones[i].parent)??-1}));
  model.jointLocal=ids.map(i=>model.jointLocal[i]);
  model.originalBind=model.bind;
  model.bind=ids.map(i=>model.bind[i]);
  return bones.length-ids.length;
}

// Classify only failures before the scene builder has been modified.
// Budgets, I/O, path ambiguity and cancellation still abort the operation.
export class ModelInputError extends Error{}
export async function prepareModel(ctx,name,bytes,keepSkeleton=false){
  const {b,fps}=ctx;
  const folder=name.slice(0,name.lastIndexOf('/')+1),label=name.slice(folder.length).replace(/\.bmd$/i,'');
  let parsed;
  try{
    parsed=parseBmd(bytes);
    for(const part of parsed.parts)if(part.texture){
      need(part.uv.length,'Textura sem UV • '+label);
      const leaf=cleanPath(part.texture.replaceAll('\\','/').split('/').at(-1));
      need(/\.(jpe?g|tga|ozj|ozt|png)$/i.test(leaf),'Referência de textura inválida • '+leaf);
    }
  }catch(e){throw new ModelInputError(e.message);}
  const pruned=ctx.compact&&!keepSkeleton&&parsed.bones.length?pruneRig(parsed):0;
  const {parts,bones,actions,bind,jointLocal}=parsed;
  const animated=actions.some(a=>a.frames>1)||actions.length>1;
  const rigidRoot=parts.some(p=>p.positions.some(v=>v.joint<0));
  const rigged=!!bones.length&&(animated||keepSkeleton);
  if(rigged&&rigidRoot){
    bind.push({t:[0,0,0],r:[0,0,0,1]});jointLocal.push(bind.at(-1));bones.push({name:'unbound',parent:-1,tracks:[]});
  }
  const primitives=[];
  for(const part of parts){
    const mat=await bmdMaterial(ctx,folder,part.texture);
    need(mat===undefined||part.uv.length,'Textura sem UV • '+label);
    const geo={p:[],n:[],uv:[],j:[],w:[],i:[]},map=new Map();
    function vertex(triple){
      const [vi,ni,ti]=triple,key=triple.join('/');
      if(map.has(key))return map.get(key);
      const idx=map.size;map.set(key,idx);
      const v=part.positions[vi],n=part.normals[ni],joint=bind[v.joint],pos=meters(v.p);
      geo.p.push(...(joint?plus(joint.t,turn(joint.r,pos)):pos));
      if(n){
        const bone=(parsed.originalBind??bind)[n.joint],dir=bone?turn(bone.r,xyz(n.p)):xyz(n.p);
        const mag=Math.hypot(...dir);geo.n.push(...(mag>1e-9?dir.map(c=>c/mag):[0,1,0]));
      }
      if(part.uv.length)geo.uv.push(...part.uv[ti]);
      if(rigged){geo.j.push(v.joint<0?bones.length-1:v.joint,0,0,0);geo.w.push(1,0,0,0);}
      return idx;
    }
    for(const face of part.faces){
      const tri=face.map(vertex);geo.i.push(tri[0],tri[1],tri[2]);if(tri.length===4)geo.i.push(tri[0],tri[2],tri[3]);
    }
    const prim=b.primitive(geo,mat);prim.extras={bmdSlot:part.slot};primitives.push(prim);
  }
  const mesh=b.g.meshes.push({name:label,primitives,extras:{bmd:10,bindBones:bones.length,actions:actions.map(a=>a.frames)}})-1;
  const invBind=rigged?b.accessor(bind.flatMap(matrixInverse),'MAT4',5126,null):null;
  const tracks=[];
  if(rigged&&animated)for(const [ai,action]of actions.entries()){
    const input=b.accessor(Array.from({length:action.frames},(_,j)=>j/fps),'SCALAR',5126,null,true);
    const defs=[];
    for(const [bi,bone]of bones.entries()){
      const track=bone.tracks[ai];if(!track)continue;
      for(const [field,path] of [['r','rotation'],['t','translation']]){
        const values=track[field],start=jointLocal[bi][field];
        if(!values.some(p=>p.some((v,d)=>Math.abs(v-start[d])>1e-7)))continue;
        const output=b.accessor(values.flat(),field==='t'?'VEC3':'VEC4',5126,null);
        defs.push({bi,path,input,output});
      }
    }
    // A stored action may intentionally repeat the resting pose.
    if(!defs.length)defs.push({bi:0,path:'translation',input,output:b.accessor(Array.from({length:action.frames},()=>jointLocal[0].t).flat(),'VEC3',5126,null)});
    tracks.push(defs);
  }
  const summary={model:label,mesh,sections:parts.length,bones:bones.length,rigged,actions:actions.map(a=>a.frames),animated};
  if(actions.some(a=>a.motion))summary.lockedTranslations=actions.map(a=>a.motion);
  if(pruned)summary.prunedJoints=pruned;
  ctx.models.push(summary);
  let restMesh;
  function rest(id,trs,extra){
    if(restMesh===undefined){
      const flat=primitives.map(p=>{
        const {JOINTS_0,WEIGHTS_0,...attributes}=p.attributes;
        return {...p,attributes};
      });
      restMesh=b.g.meshes.push({name:label+'_rest',primitives:flat,extras:{restOf:mesh}})-1;
    }
    return b.node(id,{name:label+'_'+id,mesh:restMesh,...trs},null,{...extra,bmd:label,restPose:true});
  }
  return {label,mesh,summary,rest,instantiate(id,trs,extra={}){
    const meta={...extra,bmd:label};
    if(!rigged)return b.node(id,{name:label+'_'+id,mesh,...trs},null,meta);
    need(b.g.nodes.length+bones.length+2<=MAX_NODES,'Mapa excede o orçamento de nós com os esqueletos');
    const root=b.node(id+'_rig',{name:id+'_armature',...trs},null,{helper:true,owner:id});
    const joints=bones.map((bone,i)=>b.g.nodes.push({name:id+'_'+i+'_'+bone.name,translation:jointLocal[i].t,rotation:jointLocal[i].r,
      extras:{awc:{id:id+'_j'+i,helper:true,owner:id,bone:bone.name}}})-1);
    bones.forEach((bone,i)=>{const p=bone.parent<0?root:joints[bone.parent];(b.g.nodes[p].children??=[]).push(joints[i]);});
    const skin=(b.g.skins??=[]).push({name:label+'_'+id,joints,skeleton:root,inverseBindMatrices:invBind})-1;
    const obj=b.node(id,{name:label+'_'+id,mesh,skin},null,{...meta,transformOwner:id+'_rig'});
    for(const [ai,defs] of tracks.entries()){
      if(!defs.clip){
          defs.clip={name:label+'_Action_'+(ai+1),samplers:[],channels:[],extras:{fps,loop:true,sourceMesh:mesh,action:ai}};
          (b.g.animations??=[]).push(defs.clip);
        }
        const animation=defs.clip;
      for(const d of defs){
        if(d.sampler===undefined)d.sampler=animation.samplers.push({input:d.input,output:d.output,interpolation:'LINEAR'})-1;
        animation.channels.push({sampler:d.sampler,target:{node:joints[d.bi],path:d.path}});
      }
    }
    return obj;
  }};
}

