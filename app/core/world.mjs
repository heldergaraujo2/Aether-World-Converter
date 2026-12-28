import {replaceModel,checkSubstitute} from './replacement.mjs';
import {validate} from './validation.mjs';
import {heightRaster,modelSource,layerSource,issueLabel,partialLabel} from './compat.mjs';
import {need,view,cleanPath,encodePNG} from './codec.mjs';
import {worldProfile,surfaceMeshes,surfaceMotion} from './environment.mjs';
import {Builder,plane,MAX_NODES,loadGLTF} from './scene.mjs';
import {ModelInputError,prepareModel,meters,bmdRotation,decodeLegacyImage} from './bmd.mjs';

// A valid map can be selected without its folders in a sandboxed browser.
// Keep these recoverable requests distinct from malformed or unsupported input.
export class MapFolderRequest extends Error{
  constructor(directory,world,prefix=''){
    super(directory==='Data'?(world===null?'Selecione Data ou a pasta World de origem do MAP.':'Selecione Data, que contém World'+world+' e Object'+world+'.'):
      'Falta a pasta '+directory+' com os modelos do mapa. Selecione a pasta correspondente ao mesmo projeto.');
    this.directory=directory;this.world=world;this.prefix=prefix;
  }
}

const worldRanges=[
  [0,13,'Tree'],[20,8,'Grass'],[30,5,'Stone'],[40,3,'StoneStatue'],[43,1,'SteelStatue'],[44,3,'Tomb'],
  [50,2,'FireLight'],[52,1,'Bonfire'],[55,1,'DoungeonGate'],[56,2,'MerchantAnimal'],[58,1,'TreasureDrum'],
  [59,1,'TreasureChest'],[60,1,'Shop'],[65,3,'SteelWall'],[68,1,'SteelDoor'],[69,6,'StoneWall'],[75,4,'StoneMuWall'],
  [80,1,'Bridge'],[81,4,'Fence'],[85,1,'BridgeStone'],[90,1,'StreetLight'],[91,3,'Cannon'],[95,1,'Curtain'],
  [96,2,'Sign'],[98,4,'Carriage'],[102,2,'Straw'],[105,1,'Waterspout'],[106,4,'Well'],[110,1,'Hanging'],
  [111,1,'Stair'],[115,5,'House'],[120,1,'Tent'],[121,6,'HouseWall'],[127,3,'HouseEtc'],[130,3,'Light'],
  [133,1,'PoseBox'],[140,7,'Furniture'],[150,1,'Candle'],[151,3,'Beer']
];
const pad=n=>String(n).padStart(2,'0');
export function objectFiles(world,type){
  const names=['Object'+pad(type+1),'Object'+(type+1)];
  if(world===1){
    const group=worldRanges.find(([start,n])=>type>=start&&type<start+n);
    if(group)names.push(group[2]+pad(1+type-group[0]));
    if(type===60)names.push('Ship01');
    if(type>=140&&type<=146)names.push('Forniture'+pad(type-139));
  }
  return [...new Set(names)].map(n=>n+'.bmd');
}
export function tileName(i){
  if(i<2)return 'TileGrass'+pad(i+1);
  if(i<5)return 'TileGround'+pad(i-1);
  if(i===5)return 'TileWater01';
  if(i===6)return 'TileWood01';
  if(i<=13)return 'TileRock'+pad(i-6);
  if(i>=14&&i<=29)return 'TileExtra'+pad(i-13);
  throw Error('ID de piso não mapeado • '+i);
}
const placementId=i=>'obj_'+String(i+1).padStart(5,'0');
export function entries(bytes,mapByte,partial=false){
  const d=view(bytes),version=bytes[0];
  const offset=bytes.length%30===3?3:4;
  need(bytes.length>=offset&&version===0&&bytes.length===offset+30*d.getUint16(offset-2,true),'Tabela de objetos incompatível com o mapa');
  if(offset===4)need(bytes[1]===mapByte,'O OBJ indica World'+(bytes[1]+1)+', mas a pasta é World'+(mapByte+1));
  const list=[];
  for(let p=offset;p<bytes.length;p+=30){
    const type=d.getUint16(p,true);
    const values=Array.from({length:7},(_,k)=>d.getFloat32(p+2+k*4,true));
    const scale=values[6];
    const fields=['x','y','z','rx','ry','rz','scale'].filter((_,k)=>!Number.isFinite(values[k])||
      (k===6?(Math.abs(scale)<=1e-6||Math.abs(scale)>=1000):Math.abs(values[k])>1e9));
    if(type>=10000)fields.push('type');
    if(fields.length){
      const index=list.length,id=placementId(index);
      const reason='Transformação inválida no objeto '+index+' • '+id+' • '+fields.join(', ');
      need(partial,reason);
      list.push({invalid:{id,index,type,fields,values:values.map(v=>Number.isFinite(v)?v:null),reason}});
      continue;
    }
    list.push({type,translation:meters(values.slice(0,3)),rotation:bmdRotation(values.slice(3,6),true),scale:[scale,scale,scale]});
  }
  return list;
}
export function openLayers(a){
  const start=a.length-3*65536;
  need((start===1||start===2)&&a[0]===0,'Entrada MAP não reconhecida. Somente dados de terreno abertos no perfil 0. Nenhum outro mapa foi carregado.');
  // Compact profile: version only. The optional second byte identifies the world.
  return {world:start===2?a[1]:null,base:a.subarray(start,start+65536),over:a.subarray(start+65536,start+131072),blend:a.subarray(start+131072)};
}
export function heights(a){return heightRaster(a).values;}

// Interpolate light samples in the same coordinate frame as the height grid.
// Clamp the last edge instead of wrapping it to the opposite side of the map.
export function lightAxis(size,res){
  const base=new Uint32Array(res),next=new Uint32Array(res),frac=new Float32Array(res);
  for(let i=0;i<res;i++){
    const p=Math.min(size-1,(i+.5)*size/res);
    base[i]=Math.floor(p);next[i]=Math.min(size-1,base[i]+1);frac[i]=p-base[i];
  }
  return {base,next,frac};
}
// One output texel covers 4, 8 or 16 original samples along each axis.
// Average the footprint once per repeated tile. Keep originals for water UVs.
export function floorFilter(img,quality){
  const n=64/quality;
  if(img.w%n||img.h%n)return {...img,step:n};
  const w=img.w/n,h=img.h/n,data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let r=0,g=0,b=0;
    for(let j=0;j<n;j++){
      let p=4*((y*n+j)*img.w+x*n);
      for(let k=0;k<n;k++,p+=4){r+=img.data[p];g+=img.data[p+1];b+=img.data[p+2];}
    }
    const p=4*(y*w+x);
    data[p]=Math.round(r/(n*n));data[p+1]=Math.round(g/(n*n));data[p+2]=Math.round(b/(n*n));data[p+3]=255;
  }
  return {w,h,data,step:1};
}
function sample(img,x,y){
  if(img.step>1){x=Math.floor((x+.5)*img.step);y=Math.floor((y+.5)*img.step);}
  return 4*((y%img.h)*img.w+(x%img.w));
}
async function terrain(ctx,folder,map){
  const {b,lookup,step,quality}=ctx;
  const profile=await worldProfile(ctx,folder);
  const raster=heightRaster((await lookup([folder+'TerrainHeight.ozb',folder+'TerrainHeight.bmp'])).bytes);
  const elev=raster.values;
  if(raster.encoding==='constant-rgb24')ctx.warnings.push('OZB uniforme abreviado • altura constante '+elev[0]+'. Confira a elevação no destino.');
  if(raster.bits!==8&&raster.encoding!=='constant-rgb24')ctx.warnings.push('Altura estimada pela luminância RGB • '+raster.bits+' bits.');
  const light=await lookup([folder+'TerrainLight.ozj',folder+'TerrainLight.jpg',folder+'TerrainLight.png'],true);
  let lighting=null;
  if(light){
    try{lighting=await decodeLegacyImage(light.bytes,light.name);}
    catch(e){
      if(!ctx.partial)throw e;
      ctx.markMissing(light.name,'lightmap',{reason:e.message});
    }
  }
  const needed=new Set(),tiles=new Map();
  need(!map.base.includes(255),'Camada base com tile ausente');
  // Skip a layer only when all four blend corners make its contribution zero.
  // An absent overlay (255) always leaves the entire base visible.
  for(let i=0;i<65536;i++){
    const base=map.base[i],over=map.over[i],a=map.blend;
    if(over===255){needed.add(base);continue;}
    const k=i+(i%256===255?0:1),down=i>=65280?0:256;
    const sum=a[i]+a[k]+a[i+down]+a[k+down];
    if(sum<4*255)needed.add(base);
    if(sum>0)needed.add(over);
  }
  for(const k of needed){
    const stem=k<=29?tileName(k):null;
    if(!stem)need(ctx.partial,'ID de piso não mapeado • '+k);
    const src=stem?await lookup(['.ozj','.jpg','.png','.ozt','.tga'].map(ext=>folder+stem+ext),ctx.partial):null;
    let problem=stem?null:'ID de piso não mapeado';
    if(src){
      try{tiles.set(k,await decodeLegacyImage(src.bytes,src.name));}
      catch(e){if(!ctx.partial)throw e;problem=e.message;}
    }
    if(!tiles.has(k)){
      ctx.markMissing(src?.name??folder+(stem??'piso '+k),'tile',{tile:k,...(problem?{reason:problem}:{})});
      tiles.set(k,{placeholder:true,w:1,h:1,data:Uint8Array.of(255,0,210,255)});
    }
  }
  const floor=new Map([...tiles].map(([k,img])=>[k,floorFilter(img,quality)]));
  const res=quality*256,rgba=new Uint8Array(res*res*4);
  const lx=lighting&&lightAxis(lighting.w,res),ly=lighting&&lightAxis(lighting.h,res);
  for(let row=0;row<res;row++){
    const l0=lighting?ly.base[row]*lighting.w:0,l1=lighting?ly.next[row]*lighting.w:0,v=lighting?ly.frac[row]:0;
    if(row%(quality*32)===0)await step('Compondo o piso',10+Math.floor(30*row/res));
    const y=Math.floor(row/quality),fy=(row%quality+.5)/quality;
    for(let col=0;col<res;col++){
      const x=Math.floor(col/quality),fx=(col%quality+.5)/quality;
      const i=y*256+x,k=i+(x===255?0:1),down=y===255?0:256,alpha=map.blend;
      const m=floor.get(map.base[i]),n=floor.get(map.over[i]);
      const f=n?((alpha[i]*(1-fx)+alpha[k]*fx)*(1-fy)+(alpha[i+down]*(1-fx)+alpha[k+down]*fx)*fy)/255:0;
      const p=m?sample(m,col,row):0,q=n?sample(n,col,row):0,t=(row*res+col)*4;
      const ld=lighting?.data,left=ld?lx.base[col]:0,right=ld?lx.next[col]:0,u=ld?lx.frac[col]:0;
      for(let c=0;c<3;c++){
        const color=(m?m.data[p+c]*(1-f):0)+(n?n.data[q+c]*f:0);
        const lightValue=ld?((ld[4*(l0+left)+c]*(1-u)+ld[4*(l0+right)+c]*u)*(1-v)+
          (ld[4*(l1+left)+c]*(1-u)+ld[4*(l1+right)+c]*u)*v)/255:1;
        rgba[t+c]=Math.round(color*lightValue);
      }
      rgba[t+3]=255;
    }
  }
  const tex=b.image('Surface',await encodePNG(res,res,rgba));
  const material=b.g.materials.push({name:'Terrain',pbrMetallicRoughness:{baseColorTexture:{index:tex},metallicFactor:0,roughnessFactor:1}})-1;
  const geom=plane(256,256,256,256,(x,z)=>.015*elev[Math.min(255,256-z)*256+Math.min(x,255)]);
  for(let i=1;i<geom.uv.length;i+=2)geom.uv[i]=1-geom.uv[i];
  const meta={type:'mesh',grid:[256,256],layers:2,tiles:needed.size,lightmap:!!lighting,bakedPixels:res,texelsPerTile:quality};
  if(raster.bits!==8)meta.heightEncoding=raster.encoding;
  surfaceMeshes(b,geom,material,meta,profile);
  await surfaceMotion(ctx,map,tiles,geom,meta,profile);
  return meta;
}

// Count one base node per valid placement. Each live skeleton consumes
// its own transform and joints. Reserve an instance of each animated type
// before distributing any remaining capacity in deterministic rounds.
function rigPlan(ctx,definitions,counts,meta){
  const animated=[...definitions].filter(([,model])=>model.summary.rigged);
  const cost=type=>definitions.get(type).summary.bones+1;
  const fixed=ctx.reserve+ctx.b.g.nodes.length+[...counts.values()].reduce((a,b)=>a+b,0);
  const projected=animated.reduce((n,[type])=>n+counts.get(type)*cost(type),fixed);
  need(fixed<=MAX_NODES,'Posições excedem o limite de nós da cena');
  const saved=animated.reduce((n,[type,m])=>n+counts.get(type)*(m.summary.prunedJoints??0),0);
  if(saved)ctx.warnings.push('Esqueletos otimizados • '+saved+' nós sem influência visual removidos.');
  if(saved||projected>MAX_NODES)meta.rigBudget={limit:MAX_NODES,projected:projected+saved,pruned:saved,rest:0};
  if(projected<=MAX_NODES)return;
  need(ctx.partial,'Mapa excede o orçamento de nós com os esqueletos. Use o modo parcial para preservar todas as malhas em pose de repouso onde necessário.');
  let room=MAX_NODES-fixed;
  for(const [,model]of animated)model.remaining=0;
  let changed=true;
  while(changed){
    changed=false;
    for(const [type,model]of animated)if(model.remaining<counts.get(type)&&room>=cost(type)){
      model.remaining++;room-=cost(type);changed=true;
    }
  }
  for(const [type,model]of animated){
    const rest=counts.get(type)-model.remaining;
    if(!rest)continue;
    meta.rigBudget.rest+=rest;
    ctx.markMissing(model.label,'rigBudget',{type,count:rest,reason:rest+' ocorrência(s) em repouso por limite de nós. Malhas e posições preservadas.'});
  }
}

// Exactly one selected input. No replacement of a rejected file by its neighbour.
export async function legacy(name,bytes,read){
  const b=new Builder(),models=[],materials=new Map(),warnings=[];
  const step=read.step??(async()=>{}),quality=read.tileQuality??16,fps=read.fps??24;
  need([4,8,16].includes(quality)&&Number.isFinite(fps)&&fps>=1&&fps<=120,'Perfil de qualidade inválido');
  const folder=name.slice(0,name.lastIndexOf('/')+1),file=name.slice(folder.length);
  const index=new Map();
  for(const path of read.names??[]){
    const key=path.toLowerCase();
    if(index.has(key)&&path!==index.get(key))index.set(key,null);else index.set(key,path);
  }
  async function lookup(options,optional=false){
    for(const path of options){
      const real=index.get(cleanPath(path).toLowerCase());
      if(real===null)throw Error('Arquivos com nomes ambíguos • '+path);
      if(real)return {name:real,bytes:await read(real)};
    }
    if(optional)return null;
    throw Error('Dependência ausente • '+options[0]+' • selecione a pasta Data completa.');
  }
  // A viewer may identify missing resources visually. Conversion stays strict.
  const missingResources=[];
  const partial=read.allowPartial===true;
  const markMissing=(path,kind,detail={})=>{
    missingResources.push({path,kind,...detail});
    warnings.push(issueLabel(missingResources.at(-1)));
  };
  const ctx={b,matte:read.matte??'auto',models,materials,step,quality,fps,lookup,partial,markMissing,warnings,stem:file.slice(0,-4),water:read.water===true};
  const companions=new Map();
  ctx.reserve=0;
  const companionGLB=asset=>loadGLTF(asset.name,asset.bytes,async()=>{throw Error('O GLB associado deve ser autocontido.');});
  const meta={entry:file,format:'bmd10',models,fpsAssumed:fps};
  if(/\.bmd$/i.test(file)){
    const asset=await modelSource(ctx,{name,bytes});
    if(asset.glb){
      const scene=await companionGLB(asset),info=await validate(scene,step);
      need(info.instances&&!info.source?.incomplete&&info.source?.format!=='world0','O GLB associado deve conter um modelo completo.');
      const resource=asset.name.split('/').at(-1);
      scene.g.extras={...scene.g.extras,awcImport:{format:'glb',entry:file,replacements:[{resource,entry:file,version:12,count:1}]},
        warnings:['BMD 12 • recurso aberto '+resource,...info.warnings]};
      return scene;
    }
    const model=await prepareModel(ctx,name,asset.bytes,true);
    if(asset.original){
      meta.replacements=[{resource:asset.name.split('/').at(-1),entry:file,version:12,count:1}];
      warnings.push('BMD 12 • recurso aberto '+asset.name);
    }
    model.instantiate('item',{});
    if(!model.summary.animated)warnings.push('Somente pose de repouso. Não há movimento embutido neste arquivo.');
    if(!model.summary.bones)warnings.push('Sem esqueleto próprio. Animações externas do personagem não foram fornecidas.');
  }else{
    const input=await layerSource(ctx,name,bytes);
    let layers;
    try{layers=openLayers(input.bytes);}
    catch(e){
      if(!/^EncTerrain\d*$/i.test(ctx.stem))throw e;
      throw Error(e.message+' Forneça o par aberto autorizado '+ctx.stem+'.awc.map e '+ctx.stem+'.awc.obj na pasta World e selecione Data.');
    }
    if(input.table){
      meta.replacements=[{entry:file,resource:input.name.split('/').at(-1),table:input.table.name.split('/').at(-1)}];
      warnings.push('EncTerrain • par aberto '+input.name+' e '+input.table.name);
    }
    const match=/^((?:.*\/)?)(World\s*(\d+))\/$/i.exec(folder);
    if(!match)throw new MapFolderRequest('Data',layers.world===null?null:layers.world+1);
    need(Number.isSafeInteger(Number(match[3]))&&Number(match[3])>0,'O índice da pasta World deve ser positivo.');
    const number=Number(match[3]),siblings=match[1]+'Object'+number+'/';
    if(layers.world!==null)need(layers.world===number-1,'O MAP indica World'+(layers.world+1)+', mas a pasta é World'+number);
    const objectName=folder+file.slice(0,-4)+'.obj';
    const table=input.table??await lookup([objectName]);
    const placements=entries(table.bytes,number-1,partial);
    const valid=placements.filter(p=>!p.invalid);
    if(valid.length!==placements.length){
      meta.invalidPlacements=placements.filter(p=>p.invalid).map(p=>p.invalid);
      meta.unresolvedPlacements=meta.invalidPlacements.length;
      for(const {id,index,type,fields,reason}of meta.invalidPlacements)
        markMissing(table.name,'placement',{id,index,type,fields,reason,count:1});
    }
    meta.headers={map:layers.world===null?1:2,obj:table.bytes.length%30};
    meta.table=table.name.split('/').at(-1);
    const types=[...new Set(valid.map(p=>p.type))].sort((a,b)=>a-b);
    if(types.length&&![...index.keys()].some(k=>k.startsWith(siblings.toLowerCase())&&(k.endsWith('.bmd')||k.endsWith('.awc.glb')))){
      throw new MapFolderRequest('Object'+number,number,match[1]);
    }
    ctx.shared=match[1]+'Item/';
    ctx.sharedUsed=new Set();
    const definitions=new Map(),counts=new Map();
    for(const {type}of valid)counts.set(type,(counts.get(type)??0)+1);
    const unresolved=(type,path,info={})=>{
      markMissing(path,'model',{type,count:counts.get(type),...info});
      meta.unresolvedPlacements=(meta.unresolvedPlacements??0)+counts.get(type);
    };
    for(const type of types){
      const candidates=objectFiles(number,type).map(n=>siblings+n);
      const found=await modelSource(ctx,await lookup(candidates,true),candidates);
      if(found?.glb){
        await step('Verificando GLB associado • '+type,7);
        try{
          const asset=await companionGLB(found),info=await checkSubstitute(asset);
          companions.set(type,{asset,found,info});
        }catch(e){
          if(!partial)throw Error(found.name+' • '+e.message);
          unresolved(type,found.name,{code:'invalid',reason:e.message});
        }
      }else if(found)definitions.set(type,found);
      else unresolved(type,siblings+objectFiles(number,type)[0],{code:'missing',alternatives:objectFiles(number,type)});
    }
    need(partial||!meta.unresolvedPlacements,warnings.slice(0,20).join('\n'));
    await step('Lendo a altura e as camadas',8);
    meta.format='world0';meta.world=number;meta.placements=placements.length;
    meta.terrain=await terrain(ctx,folder,layers);
    // Reserve the actual terrain (including zones and water) before
    // admitting a complete GLB hierarchy for all occurrences of a type.
    for(const [type,{asset,found}]of companions){
      const nodes=asset.g.nodes.length*counts.get(type);
      if(b.g.nodes.length+valid.length+ctx.reserve+nodes>MAX_NODES){
        const reason='GLB associado excede o limite de nós.';
        need(partial,found.name+' • '+reason);
        companions.delete(type);
        unresolved(type,found.name,{code:'budget',reason});
      }else{
        ctx.reserve+=nodes;
        unresolved(type,found.original,{version:found.version,code:found.version?'unsupported':'missing'});
      }
    }
    let estimate=b.g.nodes.length+valid.length+ctx.reserve;
    for(const [type,{bytes}]of definitions)if(bytes.length>=42&&bytes[3]===10){
      const joints=view(bytes).getUint16(38,true);
      if(joints<=512)estimate+=(joints+2)*counts.get(type);
    }
    ctx.compact=estimate>MAX_NODES;
    let progress=0;
    for(const [type,entry]of definitions){
      if(progress%4===0)await step('Modelo '+(progress+1)+' / '+types.length,42+Math.floor(40*progress/types.length));
      progress++;
      try{
        const model=await prepareModel(ctx,entry.original??entry.name,entry.bytes);
        if(entry.original){
          (meta.replacements??=[]).push({type,entry:entry.original,version:entry.version,resource:entry.name,count:counts.get(type)});
          warnings.push('Modelo aberto associado • '+entry.name+' • '+counts.get(type)+' ocorrência(s)');
        }
        model.summary.type=type;definitions.set(type,model);
      }catch(e){
        if(!partial||!(e instanceof ModelInputError))throw Error(entry.name+' • '+e.message);
        const bytes=entry.bytes;
        const version=bytes.length>=4&&bytes[0]===66&&bytes[1]===77&&bytes[2]===68?bytes[3]:null;
        const code=version!==null&&version!==10?'unsupported':'invalid';
        definitions.delete(type);
        unresolved(type,entry.name,{code,version,reason:e.message,...(version===12?{
          openCompanions:['.awc.bmd','.awc.glb'].map(suffix=>entry.name.slice(0,-4)+suffix)}:{})});
      }
    }
    rigPlan(ctx,definitions,counts,meta);
    for(const [i,p] of placements.entries()){
      if(p.invalid)continue;
      const {type,...trs}=p;
      if(i%256===0)await step('Instâncias '+(i+1)+' / '+placements.length,83);
      const id=placementId(i),model=definitions.get(type);
      if(model){
        if(model.remaining===0)model.rest(id,trs,{objectType:type});
        else{
          model.instantiate(id,trs,{objectType:type});
          if(model.remaining!==undefined)model.remaining--;
        }
      }
      else b.node(id,{name:'Pendente '+type+' '+id,...trs},null,{objectType:type,missingModel:true});
    }
    for(const issue of missingResources)if(issue.kind==='texture'){
      issue.affectedTypes=[...definitions].filter(([,model])=>b.g.meshes[model.mesh].primitives.some(p=>p.material===issue.material))
        .map(([type])=>({type,count:counts.get(type)}));
    }
    if(ctx.sharedUsed.size){
      meta.sharedItemTextures=[...ctx.sharedUsed];
      warnings.push('Texturas resolvidas na pasta Item do mesmo projeto • '+meta.sharedItemTextures.join(', '));
    }
    warnings.push('Terreno em malha com duas camadas compostas. ATT e efeitos específicos do cliente não são interpretados automaticamente.');
    if(!meta.terrain.lightmap)warnings.push('Sem TerrainLight compatível, usado apenas o piso.');
  }
  if(missingResources.length){
    meta.incomplete=true;meta.missing=missingResources;
    warnings.unshift(partialLabel(missingResources.length));
  }
  if(b.g.animations?.length)warnings.push('Clipes BMD a '+fps+' Hz presumidos. A velocidade e a repetição do cliente devem ser conferidas.');
  if(models.some(m=>m.lockedTranslations))warnings.push('Translação bloqueada preservada no manifesto, sem aplicação de root motion.');
  warnings.push('Transparência inferida pelos pixels. Verifique o material no destino.');
  b.g.extras={awcImport:meta,warnings};
  for(const [type,{asset,found,info}]of companions)
    await replaceModel(b,type,asset,found.name.split('/').at(-1),step,{info});
  const result=b.finish();
  if(companions.size)await validate(result,step);
  return result;
}

