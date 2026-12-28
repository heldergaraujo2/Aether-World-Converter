import {need,view} from './codec.mjs';

// In this format rows in file order correspond to rows of the OBJ grid.
// Index values in 8-bit files are heights, not palette references.
export function heightRaster(a){
  const off=a[4]===66&&a[5]===77?4:0,v=view(a);
  need(a.length>=off+54&&a[off]===66&&a[off+1]===77,'OZB sem cabeçalho BMP');
  const d=v.getUint32(off+14,true),w=v.getInt32(off+18,true),h=v.getInt32(off+22,true);
  const bits=v.getUint16(off+28,true),start=off+v.getUint32(off+10,true);
  need(d>=40&&start>=off+14+d&&w===256&&Math.abs(h)===256&&v.getUint16(off+26,true)===1&&
    [8,16,24,32].includes(bits)&&v.getUint32(off+30,true)===0,'OZB requer BMP RGB 256×256 de 8, 16, 24 ou 32 bits sem compressão');
  const n=bits/8,values=new Uint8Array(65536);
  if(start+n*65536>a.length){
    // The compact uniform variant has a full RGB size in its header, yet
    // stores a single repeated value. Never extrapolate nonuniform samples.
    need(off===4&&a[0]===66&&a[1]===77&&a.length===66620&&d===40&&start===58&&
      h===256&&bits===24&&v.getUint32(off+2,true)===196664&&a.subarray(start).every(c=>c===a[start]),'OZB truncado');
    return {values:values.fill(a[start]),encoding:'constant-rgb24',bits};
  }
  if(bits===8)return {values:a.slice(start,start+65536),encoding:'index8',bits};
  for(let i=0,p=start;i<65536;i++,p+=n){
    const x=n===2?v.getUint16(p,true):0;
    const r=n===2?((x>>10)&31)*255/31:a[p+2],g=n===2?((x>>5)&31)*255/31:a[p+1],b=n===2?(x&31)*255/31:a[p];
    values[i]=Math.round((77*r+150*g+29*b)/256);
  }
  return {values,encoding:bits===16?'rgb555-luma':'rgb-luma',bits};
}

// Optional open companions are confined to the exact input directory.
// A protected input is never parsed as an open body or passed to executable code.
export const version12=a=>a?.[0]===66&&a[1]===77&&a[2]===68&&a[3]===12;
export async function modelSource(ctx,src,candidates){
  if(src&&!version12(src.bytes))return src;
  const paths=src?[src.name]:candidates;
  const open=await ctx.lookup(paths.map(p=>p.slice(0,-4)+'.awc.bmd'),true);
  if(!open){
    const glb=await ctx.lookup(paths.map(p=>p.slice(0,-4)+'.awc.glb'),true);
    if(!glb)return src;
    return {...glb,glb:true,original:src?.name??paths[0],version:src?12:null};
  }
  return {...open,original:src?.name??paths[0],version:src?12:null};
}
export async function layerSource(ctx,name,bytes){
  if(!/^EncTerrain\d*$/i.test(ctx.stem))return {name,bytes};
  const stem=name.slice(0,-4)+'.awc';
  const map=await ctx.lookup([stem+'.map'],true),table=await ctx.lookup([stem+'.obj'],true);
  if(!map&&!table)return {name,bytes};
  need(map&&table,'Forneça o par aberto completo '+stem+'.map e .obj. Nenhum outro mapa foi carregado.');
  return {...map,table};
}

// Reconstruct coverage only for likely black-backed effect cards. An explicit
// per-image rule can also opt in or preserve any dark, opaque material.
export function textureCoverage(img,rule='auto'){
  const {data,w,h,minAlpha}=img;
  if(rule==='keep'||minAlpha!==255)return false;
  const l=i=>Math.max(data[i],data[i+1],data[i+2]);
  if(rule==='auto'){
    if(Math.min(w,h)<8)return false;
    let border=0,black=0,bright=0;
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
      const c=l(i);
      if(c<=12){black++;if(!x||!y||x===w-1||y===h-1)border++;}
      if(c>=90)bright++;
    }
    if(border<.94*(2*w+2*h-4)||black<.48*w*h||bright<.01*w*h)return false;
  }
  for(let i=0;i<data.length;i+=4)data[i+3]=Math.min(255,Math.max(0,(l(i)-12)*8));
  img.minAlpha=0;
  return true;
}

export function issueLabel(m){
  if(m.kind==='placement'||m.kind==='rigBudget')return m.path+' • '+m.reason;
  return (m.reason?'Incompatível ':'Falta ')+m.path+(m.count?' • tipo '+m.type+' • '+m.count+' ocorrência(s)':'')+(m.reason?' • '+m.reason:'');
}
export const partialLabel=n=>'Prévia parcial • '+n+' pendência(s). Modelos indisponíveis ficam sem malha. Texturas ausentes aparecem em magenta.';
