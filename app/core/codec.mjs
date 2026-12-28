import jpegDecode from '../../vendor/jpeg.cjs';

export const MAX = 128 * 1024 * 1024;
export const utf = s => new TextEncoder().encode(s);
export const txt = b => new TextDecoder('utf-8',{fatal:true}).decode(b);
export const view = a => new DataView(a.buffer,a.byteOffset,a.byteLength);
export function need(ok,message) { if(!ok) throw new Error(message); }
export function join(chunks,limit=MAX) {
  const size=chunks.reduce((n,b)=>n+b.length,0);
  need(size<=limit,'Limite de tamanho do pacote excedido');
  const out=new Uint8Array(size);
  let pos=0;
  for(const b of chunks){out.set(b,pos);pos+=b.length;}
  return out;
}
export function u32(x,little=true){const a=new Uint8Array(4); view(a).setUint32(0,x,little); return a;}
export function b64(bytes) {
  let str='';
  for(let i=0;i<bytes.length;i+=24576) str+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
  return str;
}
export function from64(s) {
  need(typeof s==='string' && s.length<=MAX*1.34,'Base64 excede limite');
  const str=atob(s),a=new Uint8Array(str.length);
  for(let i=0;i<a.length;i++)a[i]=str.charCodeAt(i);
  return a;
}
export function cleanPath(s) {
  need(typeof s==='string' && s.length>0 && s.length<1024,'Caminho inválido');
  s=s.replaceAll('\\','/');
  for(const p of s.split('/')) need(p && !/[ .]$|[\x00-\x1f:?*<>"|#%]/.test(p)
    && !/^(con|com\d|prn|aux|nul|lpt\d)(\.|$)/i.test(p),'Caminho inseguro ou externo');
  return s;
}
export function refPath(parent,uri){
  need(typeof uri==='string','URI ausente');
  const name=cleanPath(decodeURIComponent(uri.replace(/^(\.\/)+/,'')));
  return cleanPath(parent.slice(0,parent.lastIndexOf('/')+1)+name);
}
export async function resolveBytes(parent,uri,read) {
  if(/^data:/.test(uri)){
    need(/^data:(?:application\/(?:octet-stream|gltf-buffer)|image\/(?:png|jpeg));base64,/.test(uri),'Data URI não permitida');
    return from64(uri.slice(uri.indexOf(',')+1));
  }
  return read(refPath(parent,uri));
}
export async function digest(bytes){
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
}

const table=Uint32Array.from({length:256},(_,v)=>{
  for(let k=0;k<8;k++)v=(v>>>1)^((v&1)?0xedb88320:0); return v;
});
export function crc32(bytes) {
  let c=-1;
  for(let i=0;i<bytes.length;i++) c=(c>>>8)^table[(c^bytes[i])&255];
  return (c^-1)>>>0;
}
async function compressed(bytes,encode,limit){
  const stream=encode?new CompressionStream('deflate'):new DecompressionStream('deflate');
  const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader();
  let size=0;
  const chunks=[];
  while(true){
    const {done,value}=await reader.read(); if(done)break;
    size+=value.length;
    if(size>limit){await reader.cancel();throw Error('Imagem descompactada excede limite');}
    chunks.push(value);
  }
  return join(chunks);
}
const pngMagic=Uint8Array.of(137,80,78,71,13,10,26,10);
function pngChunk(name,bytes) {
  const b=join([utf(name),bytes]);
  return join([u32(bytes.length,false),b,u32(crc32(b),false)]);
}
export async function encodePNG(w,h,pixels) {
  need(w*h*4===pixels.length,'RGBA incompleto');
  const b=new Uint8Array(h*(1+4*w));
  for(let y=0;y<h;y++) b.set(pixels.subarray(4*w*y,4*w*(y+1)),y*(1+4*w)+1);
  const header=join([u32(w,false),u32(h,false),Uint8Array.of(8,6,0,0,0)]);
  return join([pngMagic,pngChunk('IHDR',header),pngChunk('IDAT',await compressed(b,true,MAX)),pngChunk('IEND',new Uint8Array())]);
}
function pixelLimit(w,h){
  need(w>0&&h>0&&w<=8192&&h<=8192&&w*h<=16777216,'Dimensão de imagem inválida ou >16 MP');
}
async function decodePNG(a){
  let p=8,w,h,n,end=false,palette,mask;
  const idat=[],d=view(a);
  while(p+12<=a.length){
    const len=d.getUint32(p),type=txt(a.subarray(p+4,p+8)),o=p+8;
    need(o+len+4<=a.length&&crc32(a.subarray(p+4,o+len))===d.getUint32(o+len),'PNG truncado ou CRC incorreto em '+type);
    const part=a.subarray(o,o+len);
    if(type==='IHDR'){
      need(p===8&&len===13,'IHDR inválido');
      w=d.getUint32(o);h=d.getUint32(o+4);pixelLimit(w,h);
      n=({0:1,2:3,3:1,4:2,6:4})[part[9]];
      need(n&&part[8]===8&&!part[10]&&!part[11]&&!part[12],'PNG requer 8 bits e sem entrelaçamento');
      if(part[9]===3)palette=new Uint8Array();
    }else if(type==='IDAT')idat.push(part);
    else if(type==='PLTE'&&palette)palette=part;
    else if(type==='tRNS'){need(palette,'tRNS requer paleta ou RGBA');mask=part;}
    else if(type==='IEND'){end=len===0&&o+4===a.length;break;}
    p=o+len+4;
  }
  need(w&&n&&idat.length&&end,'Estrutura PNG inválida');
  const row=w*n,raw=await compressed(join(idat),false,(row+1)*h);
  need(raw.length===h*(row+1),'PNG com linhas ausentes');
  const data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++){
    const start=y*(row+1)+1, filter=raw[start-1]; need(filter<=4,'Filtro PNG inválido');
    for(let x=0;x<row;x++){
      const i=start+x,l=x>=n?raw[i-n]:0,u=y?raw[i-row-1]:0,ul=y&&x>=n?raw[i-row-1-n]:0;
      const t=l+u-ul,pl=Math.abs(t-l),pu=Math.abs(t-u),pd=Math.abs(t-ul);
      raw[i]+=filter===0?0:filter===1?l:filter===2?u:filter===3?((l+u)>>1):pl<=pu&&pl<=pd?l:pu<=pd?u:ul;
    }
    for(let x=0;x<w;x++){
      const i=start+x*n,j=4*(y*w+x);
      if(palette){
        const idx=raw[i];need(idx*3+2<palette.length,'Paleta PNG inválida');
        data.set(palette.subarray(idx*3,idx*3+3),j);data[j+3]=mask?.[idx]??255;
      }else{
        data[j]=raw[i];data[j+1]=raw[i+(n>=3?1:0)];data[j+2]=raw[i+(n>=3?2:0)];data[j+3]=n%2?255:raw[i+n-1];
      }
    }
  }
  return {w,h,data,channels:palette?(mask?4:3):n,mime:'image/png'};
}
function decodeTGA(a){
  const d=view(a),w=d.getUint16(12,true),h=d.getUint16(14,true),n=a[16]/8,start=18+a[0];
  pixelLimit(w,h);
  const grey=a[2]===3||a[2]===11,rle=a[2]===10||a[2]===11;
  need(!a[1]&&[2,3,10,11].includes(a[2])&&(grey?[1,2]:[3,4]).includes(n)&&!(a[17]&192),'Perfil TGA desconhecido');
  const data=new Uint8Array(w*h*4);
  for(let at=start,k=0;k<w*h;){
    need(at<a.length,'TGA truncado');
    const packet=rle?a[at++]:0,count=(packet&127)+1,repeat=packet&128;
    need(k+count<=w*h&&at+n*(repeat?1:count)<=a.length,'Pacote TGA truncado ou excessivo');
    for(let z=0;z<count;z++,k++){
      const i=at+(repeat?0:z*n),x=k%w,y=Math.floor(k/w),j=((a[17]&32?y:h-y-1)*w+(a[17]&16?w-x-1:x))*4;
      data[j]=grey?a[i]:a[i+2];data[j+1]=grey?a[i]:a[i+1];data[j+2]=a[i];data[j+3]=n%2?255:a[i+n-1];
    }
    at+=n*(repeat?1:count);
  }
  return {w,h,data,channels:n,mime:'image/tga'};
}
export async function pixels(a,kind='') {
  let out;
  if(pngMagic.every((v,i)=>a[i]===v))out=await decodePNG(a);
  else if(a[0]===255&&a[1]===216&&a[2]===255){
    need(a.at(-2)===255&&a.at(-1)===217,'JPEG sem marcador final');
    const j=jpegDecode(a,{useTArray:true,tolerantDecoding:false,maxResolutionInMP:16,maxMemoryUsageInMB:192});
    pixelLimit(j.width,j.height);
    out={w:j.width,h:j.height,data:j.data,channels:3,mime:'image/jpeg'};
  }else if(kind==='image/tga'&&a.length>=18)out=decodeTGA(a);
  else throw Error('Imagem inválida ou assinatura desconhecida');
  need(!kind||kind===out.mime,'MIME e assinatura divergem');
  need(out.data.length===4*out.w*out.h,'Pixels incompletos');
  let minAlpha=255,maxAlpha=0;
  for(let i=3;i<out.data.length;i+=4){minAlpha=Math.min(minAlpha,out.data[i]);maxAlpha=Math.max(maxAlpha,out.data[i]);}
  return {...out,minAlpha,maxAlpha};
}
export function zipFiles(files){
  const records=[],index=[];let offset=0;
  const short=x=>u32(x).subarray(0,2);
  for(const [name,b] of Object.entries(files)){
    const n=utf(cleanPath(name));
    const info=join([short(20),short(2048),short(0),short(0),short(33),u32(crc32(b)),u32(b.length),u32(b.length),short(n.length),short(0)]);
    const local=join([u32(0x04034b50),info,n]);
    records.push(local,b);
    index.push(join([u32(0x02014b50),short(20),info,new Uint8Array(10),u32(offset),n]));
    offset+=local.length+b.length;
  }
  const center=join(index);
  return join([...records,center,u32(0x06054b50),u32(0),short(index.length),short(index.length),u32(center.length),u32(offset),short(0)],MAX*2);
}

