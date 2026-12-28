import {need,view,cleanPath,encodePNG} from './codec.mjs';
import {worldProfile,surfaceMeshes,surfaceMotion} from './environment.mjs';
import {Builder,plane} from './scene.mjs';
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
export function entries(bytes,mapByte){
  const d=view(bytes),version=bytes[0];
  const offset=bytes.length%30===3?3:4;
  need(bytes.length>=offset&&version===0&&bytes.length===offset+30*d.getUint16(offset-2,true),'Tabela de objetos incompatível com o mapa');
  if(offset===4)need(bytes[1]===mapByte,'O OBJ indica World'+(bytes[1]+1)+', mas a pasta é World'+(mapByte+1));
  const list=[];
  for(let p=offset;p<bytes.length;p+=30){
    const type=d.getUint16(p,true);
    const values=Array.from({length:7},(_,k)=>d.getFloat32(p+2+k*4,true));
    const scale=values[6];
    need(values.every(Number.isFinite)&&Math.abs(scale)>1e-6&&Math.abs(scale)<1000&&type<10000,'Transformação inválida no objeto '+list.length);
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
export function heights(a){
  const off=a[4]===66&&a[5]===77?4:0,v=view(a);
  need(a.length>off+54&&a[off]===66&&a[off+1]===77&&v.getInt32(off+18,true)===256&&Math.abs(v.getInt32(off+22,true))===256&&v.getUint16(off+28,true)===8&&v.getUint32(off+30,true)===0,'OZB requer BMP 256×256 de 8 bits');
  const s=off+v.getUint32(off+10,true);
  need(s>=off+54&&s+65536<=a.length,'OZB truncado');
  return a.slice(s,s+65536);
}
function sample(img,x,y){
  return 4*((y%img.h)*img.w+(x%img.w));
}
async function terrain(ctx,folder,map){
  const {b,lookup,step,quality}=ctx;
  const profile=await worldProfile(ctx,folder);
  const elev=heights((await lookup([folder+'TerrainHeight.ozb',folder+'TerrainHeight.bmp'])).bytes);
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
  const res=quality*256,rgba=new Uint8Array(res*res*4);
  for(let row=0;row<res;row++){
    if(row%(quality*32)===0)await step('Compondo o piso',10+Math.floor(30*row/res));
    const y=Math.floor(row/quality),fy=(row%quality+.5)/quality;
    const sy=Math.floor((row+.5)*64/quality);
    for(let col=0;col<res;col++){
      const x=Math.floor(col/quality),fx=(col%quality+.5)/quality;
      const i=y*256+x,k=i+(x===255?0:1),down=y===255?0:256,alpha=map.blend;
      const m=tiles.get(map.base[i]),n=tiles.get(map.over[i]);
      const f=n?((alpha[i]*(1-fx)+alpha[k]*fx)*(1-fy)+(alpha[i+down]*(1-fx)+alpha[k+down]*fx)*fy)/255:0;
      const sx=Math.floor((col+.5)*64/quality);
      const p=m?sample(m,sx,sy):0,q=n?sample(n,sx,sy):0,t=(row*res+col)*4;
      const li=lighting?sample(lighting,Math.floor(col*lighting.w/res),Math.floor(row*lighting.h/res)):0;
      for(let c=0;c<3;c++){
        const v=(m?m.data[p+c]*(1-f):0)+(n?n.data[q+c]*f:0);
        rgba[t+c]=Math.round(v*(lighting?lighting.data[li+c]/255:1));
      }
      rgba[t+3]=255;
    }
  }
  const tex=b.image('Surface',await encodePNG(res,res,rgba));
  const material=b.g.materials.push({name:'Terrain',pbrMetallicRoughness:{baseColorTexture:{index:tex},metallicFactor:0,roughnessFactor:1}})-1;
  const geom=plane(256,256,256,256,(x,z)=>.015*elev[Math.min(255,256-z)*256+Math.min(x,255)]);
  for(let i=1;i<geom.uv.length;i+=2)geom.uv[i]=1-geom.uv[i];
  const meta={type:'mesh',grid:[256,256],layers:2,tiles:needed.size,lightmap:!!lighting,bakedPixels:res,texelsPerTile:quality};
  surfaceMeshes(b,geom,material,meta,profile);
  await surfaceMotion(ctx,map,tiles,geom,meta,profile);
  return meta;
}

export function issueLabel(m){
  return (m.reason?'Incompatível ':'Falta ')+m.path+(m.count?' • tipo '+m.type+' • '+m.count+' ocorrência(s)':'')+(m.reason?' • '+m.reason:'');
}
export const partialLabel=n=>'Prévia parcial • '+n+' pendência(s). Modelos indisponíveis ficam sem malha. Texturas ausentes aparecem em magenta.';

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
  const ctx={b,models,materials,step,quality,fps,lookup,partial,markMissing,warnings,stem:file.slice(0,-4),water:read.water===true};
  const meta={entry:file,format:'bmd10',models,fpsAssumed:fps};
  if(/\.bmd$/i.test(file)){
    const model=await prepareModel(ctx,name,bytes,true);
    model.instantiate('item',{});
    if(!model.summary.animated)warnings.push('Somente pose de repouso. Não há movimento embutido neste arquivo.');
    if(!model.summary.bones)warnings.push('Sem esqueleto próprio. Animações externas do personagem não foram fornecidas.');
  }else{
    const layers=openLayers(bytes);
    const match=/^((?:.*\/)?)(World\s*(\d+))\/$/i.exec(folder);
    if(!match)throw new MapFolderRequest('Data',layers.world===null?null:layers.world+1);
    need(Number.isSafeInteger(Number(match[3]))&&Number(match[3])>0,'O índice da pasta World deve ser positivo.');
    const number=Number(match[3]),siblings=match[1]+'Object'+number+'/';
    if(layers.world!==null)need(layers.world===number-1,'O MAP indica World'+(layers.world+1)+', mas a pasta é World'+number);
    const objectName=folder+file.slice(0,-4)+'.obj';
    const table=await lookup([objectName]);
    const placements=entries(table.bytes,number-1);
    meta.headers={map:layers.world===null?1:2,obj:table.bytes.length%30};
    meta.table=table.name.split('/').at(-1);
    const types=[...new Set(placements.map(p=>p.type))].sort((a,b)=>a-b);
    if(types.length&&![...index.keys()].some(k=>k.startsWith(siblings.toLowerCase())&&k.endsWith('.bmd'))){
      throw new MapFolderRequest('Object'+number,number,match[1]);
    }
    ctx.shared=match[1]+'Item/';
    ctx.sharedUsed=new Set();
    const definitions=new Map(),counts=new Map();
    for(const {type}of placements)counts.set(type,(counts.get(type)??0)+1);
    const unresolved=(type,path,info={})=>{
      markMissing(path,'model',{type,count:counts.get(type),...info});
      meta.unresolvedPlacements=(meta.unresolvedPlacements??0)+counts.get(type);
    };
    for(const type of types){
      const found=await lookup(objectFiles(number,type).map(n=>siblings+n),true);
      if(found)definitions.set(type,found);
      else unresolved(type,siblings+objectFiles(number,type)[0],{code:'missing',alternatives:objectFiles(number,type)});
    }
    need(partial||!meta.unresolvedPlacements,warnings.slice(0,20).join('\n'));
    await step('Lendo a altura e as camadas',8);
    meta.format='world0';meta.world=number;meta.placements=placements.length;
    meta.terrain=await terrain(ctx,folder,layers);
    let progress=0;
    for(const [type,entry]of definitions){
      if(progress%4===0)await step('Modelo '+(progress+1)+' / '+types.length,42+Math.floor(40*progress/types.length));
      progress++;
      try{
        const model=await prepareModel(ctx,entry.name,entry.bytes);
        model.summary.type=type;definitions.set(type,model);
      }catch(e){
        if(!partial||!(e instanceof ModelInputError))throw Error(entry.name+' • '+e.message);
        const bytes=entry.bytes;
        const version=bytes.length>=4&&bytes[0]===66&&bytes[1]===77&&bytes[2]===68?bytes[3]:null;
        const code=version!==null&&version!==10?'unsupported':'invalid';
        definitions.delete(type);
        unresolved(type,entry.name,{code,version,reason:e.message});
      }
    }
    for(const [i,p] of placements.entries()){
      const {type,...trs}=p;
      if(i%256===0)await step('Instâncias '+(i+1)+' / '+placements.length,83);
      const id='obj_'+String(i+1).padStart(5,'0'),model=definitions.get(type);
      if(model)model.instantiate(id,trs,{objectType:type});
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
  return b.finish();
}

