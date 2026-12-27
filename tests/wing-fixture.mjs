/** AWC original: a five-joint pair of articulated crystalline wings, in the open test profile. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {encodePNG} from '../app/core/codec.mjs';

const joints=[
  ['Core',-1,[0,0,0]],['Left',0,[-9,0,2]],['LeftFan',1,[-52,3,38]],
  ['Right',0,[9,0,2]],['RightFan',3,[52,3,38]]
];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const parts=[[],[]];
function gem(id,part,front,tail,r,h,y=0){
  const [x,z]=front,dx=tail[0]-x,dz=tail[1]-z,len=Math.hypot(dx,dz);
  const point=(u,w,d)=>[x+u*dx+w*r*dz/len,y+d*h,z+u*dz-w*r*dx/len];
  const ring=[point(0,0,0),point(.35,1,0),point(1,0,0),point(.35,-1,0)];
  for(const face of [-1,1])for(let i=0;i<4;i++){
    const a=point(.41,0,face),b=ring[i],c=ring[(i+1)%4];
    const back=cross(sub(b,a),sub(c,a))[1]*face<0;
    const [p,q]=back?[c,b]:[b,c];
    const n=cross(sub(p,a),sub(q,a));
    const normal=n.map(v=>v/Math.hypot(...n));
    const coord=[[.5,.98],[.05,.75],[.5,.02],[.95,.75]];
    const coords=[coord[i],coord[(i+1)%4]];
    parts[part].push({id,normal,points:[a,p,q].map(v=>sub(v,joints[id][2])),uv:[[.5,.48],...(back?coords.reverse():coords)]});
  }
}
function sculpt(){
  for(const dir of [-1,1]){
    const root=dir===1?3:1;
    function blade(j,part,x,z,endX,endZ,w,thick,depth){
      gem(root+j,part,[dir*x,z],[dir*endX,endZ],w,thick,depth);
    }
    blade(0,0,4,-6,57,41,11,7,0);
    blade(0,1,10,0,46,32,4,3,-6);
    blade(0,0,5,4,26,36,6,3,1);
    for(let i=0;i<5;i++){
      blade(0,0,10+i*6,4+i*5,21+i*8,-35+i*5,5,2,4);
      blade(0,1,10+i*6,4+i*5,20+i*8,-30+i*5,3,2,2);
    }
    for(let i=0;i<9;i++){
      const u=i/8,x=43+12*(1-u),z=39-25*u;
      const tipX=113-53*u*u,tipZ=78-104*u+6*Math.sin(i*.7);
      blade(1,0,x,z,tipX+2,tipZ+1,7,4,5-i*.42);
      blade(1,1,x+2,z,tipX,tipZ,5,3,2.8-i*.42);
    }
    blade(1,0,41,23,92,71,12,6,-3);
    blade(1,1,49,31,92,71,5,3,-8);
    for(let i=0;i<4;i++)blade(1,0,47+i*5,37+i*3,62+i*7,5+i*7,5,3,-5);
    blade(1,0,43,31,56,53,10,7,-7);blade(1,1,44,33,55,50,6,5,-12);
    gem(0,0,[dir*2,-10],[dir*18,18],7,7,-6);
  }
  gem(0,0,[0,-25],[0,26],12,9,-9);gem(0,1,[0,-14],[0,18],7,6,-15);
}
export function wings(){
  for(const part of parts)part.length=0;
  sculpt();
  const out=Buffer.alloc(2*1024**2);
  let pos=0;
  const s16=n=>{out.writeInt16LE(n,pos);pos+=2;};
  const floats=v=>{for(const x of v){out.writeFloatLE(x,pos);pos+=4;}};
  const name=n=>{out.write(n,pos,32,'ascii');pos+=32;};
  const byte=v=>{out[pos++]=v;};
  const frames=[49,25,37];
  out.write('BMD',0);pos=3;byte(10);name('Asas de Geada');
  s16(parts.length);s16(joints.length);s16(frames.length);
  for(const [i,tris]of parts.entries()){
    const t=tris.length;
    for(const k of [3*t,t,3*t,t,i])s16(k);
    for(const tri of tris)for(const p of tri.points){s16(tri.id);s16(0);floats(p);}
    for(const tri of tris){s16(tri.id);s16(0);floats(tri.normal);s16(0);s16(0);}
    for(const tri of tris)for(const uv of tri.uv)floats(uv);
    for(let j=0;j<t;j++){
      byte(3);byte(0);
      for(const v of [3*j,3*j+1,3*j+2,0,j,j,j,0,3*j,3*j+1,3*j+2,0])s16(v);
      pos+=38;
    }
    name(i?'Gelo.png':'Aco.png');
  }
  for(const n of frames){s16(n);byte(0);}
  for(const [j,[label,parent,v]]of joints.entries()){
    byte(0);name(label);s16(parent);
    const t=parent<0?v:sub(v,joints[parent][2]);
    for(const [ai,n]of frames.entries()){
      for(let i=0;i<n;i++)floats(t);
      const side=Math.sign(v[0]),tip=j>0&&j%2===0;
      for(let i=0;i<n;i++){
        const phase=2*Math.PI*i/(n-1),a=.5-.5*Math.cos(phase),b=Math.sin(phase);
        const yaw=[.22*b,.85*b,1.22*a][ai],pitch=[-.1*a,.16*b,.48*a][ai];
        floats([0,side*pitch*(tip?.6:1),side*yaw*(tip?.55:1)]);
      }
    }
  }
  return out.subarray(0,pos);
}
export async function frost(folder){
  await fs.mkdir(folder,{recursive:true});
  const save=(f,b)=>fs.writeFile(path.join(folder,f),b,{flag:'wx'});
  await save('AsasDeGeada.bmd',wings());
  for(const icy of [true,false]){
    const buf=new Uint8Array(128*128*4);
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      const f=1-y/128,edge=Math.abs(x-63.5)/64;
      const value=.16+.65*f+.09*Math.sin(y*.42+x*.13)+.09*Math.cos(x*.42-y*.2);
      const color=icy?[185*value**2,70+159*value,145+110*value]:[25+90*value,34+106*value,45+132*value];
      if(edge>.83||Math.abs(edge-.71)<.025||y<5)for(let k=0;k<3;k++)color[k]=[203,230,240][k];
      buf.set([...color.map(c=>Math.max(0,Math.min(255,c))),255],(y*128+x)*4);
    }
    await save(icy?'Gelo.png':'Aco.png',await encodePNG(128,128,buf));
  }
}
if(process.argv[1]===fileURLToPath(import.meta.url))await frost(process.argv[2]);

