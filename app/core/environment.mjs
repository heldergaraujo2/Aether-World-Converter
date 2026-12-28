import {need,txt,encodePNG} from './codec.mjs';

// Optional, author-supplied data. No rules are inferred from proprietary ATT files.
export async function worldProfile(ctx,folder){
  const file=await ctx.lookup([folder+ctx.stem+'.awc.json'],true);
  let doc={};
  if(file){
    need(file.bytes.length<=65536,'Perfil de terreno acima de 64 KiB');
    doc=JSON.parse(txt(file.bytes));need(doc?.format==='awc-world/1','Perfil de terreno desconhecido');
  }
  const alpha=doc.textureAlpha??{};
  need(alpha&&typeof alpha==='object'&&!Array.isArray(alpha)&&Object.keys(alpha).length<=512,'Regras de transparência inválidas');
  ctx.textureAlpha=new Map();
  for(const [name,value] of Object.entries(alpha)){
    const key=name.toLowerCase();
    need(!ctx.textureAlpha.has(key)&&['auto','keep','black'].includes(value),'Regra de transparência inválida • '+name);
    ctx.textureAlpha.set(key,value);
  }
  const zones=doc.zones??[],effects=doc.effects??[];
  need(Array.isArray(zones)&&zones.length<=64&&Array.isArray(effects)&&effects.length<=8,'Perfil de terreno fora dos limites');
  const cells=new Uint8Array(65536);
  const rules=zones.map(({x,y,width,height,navigation='inherit',collision='complex'},i)=>{
    need([x,y,width,height].every(Number.isInteger)&&x>=0&&y>=0&&width>0&&height>0&&x+width<=256&&y+height<=256&&
      ['inherit','ignore','block'].includes(navigation)&&['none','simple','complex','inherit'].includes(collision),'Região de terreno inválida • '+i);
    for(let v=y;v<y+height;v++)for(let u=x;u<x+width;u++){
      need(!cells[v*256+u],'Regiões sobrepostas');cells[v*256+u]=i+1;
    }
    return {x,y,width,height,navigation,collision};
  });
  const unique=new Set();
  const flows=effects.map(({tile,cycles=[1,0],seconds=8,opacity=.45,glow=0})=>{
    need(Number.isInteger(tile)&&tile>=0&&tile<30&&!unique.has(tile)&&Array.isArray(cycles)&&cycles.length===2&&
      cycles.every(x=>Number.isInteger(x)&&Math.abs(x)<=16)&&Number.isFinite(seconds)&&seconds>=.25&&seconds<=600&&
      [opacity,glow].every(x=>Number.isFinite(x)&&x>=0&&x<=1),'Efeito de piso inválido');
    unique.add(tile);return {tile,cycles,seconds,opacity,glow};
  });
  if(ctx.water&&!unique.has(5))flows.push({tile:5,cycles:[1,0],seconds:8,opacity:.45,glow:0,estimated:true});
  return {cells,rules,flows};
}

export function surfaceMeshes(b,geom,material,meta,profile){
  const {cells,rules}=profile;
  if(rules.length)meta.zones=rules;
  const groups=Array.from({length:rules.length+1},()=>[]);
  for(let i=0;i<65536;i++){
    const cell=(255-(i>>8))*256+(i%256);
    groups[cells[cell]].push(i);
  }
  for(const [index,list] of groups.entries()){
    if(!list.length)continue;
    const id=index?'region_'+index:'terrain',rule=rules[index-1];
    const geo=rules.length?{p:[],uv:[],n:[],i:[]}:geom;
    if(rules.length){
      const indices=new Map();
      for(const tile of list)for(let k=0;k<6;k++){
        const v=geom.i[tile*6+k];
        if(!indices.has(v)){
          indices.set(v,indices.size);
          geo.p.push(...geom.p.slice(3*v,3*v+3));geo.n.push(...geom.n.slice(3*v,3*v+3));
          geo.uv.push(geom.uv[v*2],geom.uv[v*2+1]);
        }
        geo.i.push(indices.get(v));
      }
    }
    b.node(id,{name:index?'Região '+index:'Terreno',mesh:b.mesh(index?id:'Terrain',geo,material),translation:[128,0,-128]},null,
      {terrain:index?{zone:rule}:meta,collision:rule?.collision??'complex',navigation:rule?.navigation??'inherit'});
  }
}

// Use the same heights, triangles and layer weights as the terrain. Keep the
// baked base underneath so non-animating importers still show a textured floor.
export async function surfaceMotion(ctx,map,tiles,geom,meta,profile){
  const {b}=ctx,g=b.g;
  for(const effect of profile.flows){
    const {tile,cycles,seconds,opacity,glow}=effect,img=tiles.get(tile);
    if(!img||img.placeholder){ctx.warnings.push('Sem superfície para animar • piso '+tile);continue;}
    const geo={p:[],n:[],uv:[],i:[]},col=[];
    for(let i=0;i<65536;i++){
      const base=map.base[i],over=map.over[i];
      if(base!==tile&&over!==tile)continue;
      const x=i%256,y=i>>8,z=255-y;
      const weights=[[0,1],[1,1],[0,0],[1,0]].map(([du,dv])=>{
        const f=over===255?0:map.blend[Math.min(255,y+dv)*256+Math.min(255,x+du)]/255;
        return (base===tile?1-f:0)+(over===tile?f:0);
      });
      if(!weights.some(n=>n>0))continue;
      const first=geo.p.length/3;
      for(let j=0;j<4;j++){
        const u=x+(j%2),v=z+(j>>1),n=(v*257+u)*3;
        geo.p.push(geom.p[n],geom.p[n+1]+.008,geom.p[n+2]);
        geo.n.push(...geom.n.slice(n,n+3));geo.uv.push(u*64/img.w,(256-v)*64/img.h);
        col.push(1,1,1,weights[j]);
      }
      geo.i.push(first,first+2,first+1,first+2,first+3,first+1);
    }
    if(!geo.i.length)continue;
    const name='Fluxo_'+tile,tex=b.image(name,await encodePNG(img.w,img.h,img.data));
    const material=g.materials.push({name,doubleSided:true,alphaMode:'BLEND',emissiveFactor:[0,0,0],
      pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.45,baseColorFactor:[1,1,1,opacity],
        baseColorTexture:{index:tex,extensions:{KHR_texture_transform:{offset:[0,0]}}}}})-1;
    const mesh=b.mesh(name,geo,material);
    g.meshes[mesh].primitives[0].attributes.COLOR_0=b.accessor(col,'VEC4');
    b.node('flow_'+tile,{name,mesh,translation:[128,0,-128]},null,{navigation:'ignore',collision:'none'});
    const clip={name,samplers:[],channels:[],extras:{loop:true,action:0}};
    const curve=(key,times,values,kind)=>{
      const input=b.accessor(times,'SCALAR',5126,null,true),output=b.accessor(values,kind,5126,null);
      const sampler=clip.samplers.push({input,output,interpolation:'LINEAR'})-1;
      const pointer='/materials/'+material+'/'+key;
      clip.channels.push({sampler,target:{path:'pointer',extensions:{KHR_animation_pointer:{pointer}}}});
    };
    curve('pbrMetallicRoughness/baseColorTexture/extensions/KHR_texture_transform/offset',[0,seconds],[0,0,...cycles],'VEC2');
    if(glow)curve('emissiveFactor',[0,seconds/2,seconds],[0,0,0,glow,glow,glow,0,0,0],'VEC3');
    (g.animations??=[]).push(clip);
    g.extensionsUsed=[...new Set([...(g.extensionsUsed??[]),'KHR_texture_transform','KHR_animation_pointer'])];
    (meta.effects??=[]).push({...effect,material,clip:name});
    ctx.warnings.push('Fluxo UV '+(effect.estimated?'estimado':'autoral')+' • piso '+tile+'. Confira o movimento no destino.');
  }
}
