/** Original two-joint pennant, an opaque panel and an invented wave landscape. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export function pennant(animated=true){
  const a=Buffer.alloc(4096);let at=0;
  function raw(s,n=s.length){a.write(s,at,n,'ascii');at+=n;}
  function word(x){a.writeInt16LE(x,at);at+=2;}
  function vec(...args){for(const x of args){a.writeFloatLE(x,at);at+=4;}}
  function byte(x){a[at++]=x;}
  raw('BMD');byte(10);raw('Aether pennant',32);
  word(1);word(2);word(animated?2:1);
  for(const n of [4,1,4,1,0])word(n);
  for(const [i,x,z] of [[0,0,0],[0,100,0],[1,100,50],[1,0,50]]){word(i);word(0);vec(x,0,z);}
  word(0);word(0);vec(0,-1,0);at+=4;
  vec(0,1,1,1,1,0,0,0);
  byte(4);byte(0);
  for(const n of [0,1,2,3,0,0,0,0,0,1,2,3])word(n);
  at+=38;raw(animated?'Tecido.tga':'Pedra.jpg',32);
  const clips=animated?[[0,.7,-.45,0],[0,-.2,.3,.5,0]]:[[0]];
  for(const clip of clips){word(clip.length);byte(0);}
  for(let j=0;j<2;j++){
    byte(0);raw(j?'Ponta':'Base',32);word(j-1);
    for(const clip of clips){
      for(const _ of clip)vec(0,0,j*50);
      for(const angle of clip)vec(j*angle,0,0);
    }
  }
  return a.subarray(0,at);
}
export async function authorData(base,count=3){
  for(const dir of ['Item','World1','Object1'])await fs.mkdir(path.join(base,dir),{recursive:true});
  const put=(name,bytes)=>fs.writeFile(path.join(base,name),bytes,{flag:'wx'});
  const jpeg=await fs.readFile(new URL('fixtures_original/color.jpg',import.meta.url));
  const ozj=Buffer.concat([jpeg.subarray(0,24),jpeg]);
  const ozt=Uint8Array.of(0,0,2,0, 0,0,2,0,0,0,0,0,0,0,0,0,2,0,2,0,32,40,
    45,28,224,255, 42,143,251,255, 45,28,224,96, 42,143,251,255);
  for(const dir of ['Item','Object1']){
    await put(dir+'/tecido.OZT',ozt);await put(dir+'/PEDRA.ozj',ozj);
    await put(dir+(dir==='Item'?'/Vela.bmd':'/Tree01.bmd'),pennant());
    await put(dir+(dir==='Item'?'/Placa.bmd':'/Stone01.bmd'),pennant(false));
  }
  const height=Buffer.alloc(4+1078+65536);height.write('BM',4);
  height.writeUInt32LE(height.length-4,6);height.writeUInt32LE(1078,14);height.writeUInt32LE(40,18);
  height.writeUInt32LE(256,22);height.writeUInt32LE(256,26);height.writeUInt16LE(1,30);height.writeUInt16LE(8,32);
  const map=Buffer.alloc(196609);map.fill(1,65537,131073);
  for(let k=0;k<65536;k++){
    const x=k%256,y=k>>8;
    map[131073+k]=x;
    height[1082+k]=Math.round(10+5*Math.cos(x/10)*Math.sin(y/12));
  }
  const obj=Buffer.alloc(3+30*count);obj.writeUInt16LE(count,1);
  for(let k=0;k<count;k++){
    const offset=3+30*k;
    obj.writeUInt16LE(k<2||k%25===0?0:30,offset);
    [12600+150*(k%60),12800+Math.floor(k/60)*150,25,0,0,30*k%360,k===1?1.5:1].forEach((v,i)=>obj.writeFloatLE(v,offset+2+i*4));
  }
  for(const [file,data] of Object.entries({'Terrain.map':map,'Terrain.obj':obj,'TerrainHeight.OZB':height,'TerrainLight.ozj':ozj,
    'TileGrass01.OZJ':ozj,'TileGrass02.ozt':ozt}))await put('World1/'+file,data);
}
if(process.argv[1]===fileURLToPath(import.meta.url))await authorData(process.argv[2],Number(process.argv[3]??3));

