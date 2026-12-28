import {Builder,plane} from './scene.mjs';
import {encodePNG} from './codec.mjs';

const rot=(axis,angle)=>[...Array.from({length:3},(_,i)=>i===axis?Math.sin(angle/2):0),Math.cos(angle/2)];
function box(){
  const geo={p:[],n:[],uv:[],i:[],t:[]};
  for(const side of [-1,1])for(let k=0;k<3;k++){
    const a=(k+1)%3,b=(k+2)%3,start=geo.p.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const p=[0,0,0],n=[0,0,0],t=[0,0,0];
      p[k]=.5*side;p[a]=(u-.5)*side;p[b]=v-.5;n[k]=side;t[a]=side;
      geo.p.push(...p);geo.n.push(...n);geo.uv.push(u,v);geo.t.push(...t,1);
    }
    geo.i.push(start,start+1,start+2,start,start+2,start+3);
  }
  return geo;
}
function lathe(rings,count,angle=0){
  const geo={p:[],n:[],i:[]};
  const vertex=([r,y,x=0],i)=>[x+r*Math.cos(angle+i*2*Math.PI/count),y,r*Math.sin(angle+i*2*Math.PI/count)];
  for(let k=1;k<rings.length;k++)for(let i=0;i<count;i++){
    const p=vertex(rings[k-1],i),q=vertex(rings[k],i),r=vertex(rings[k],i+1),s=vertex(rings[k-1],i+1);
    const a=q.map((x,j)=>x-p[j]),b=s.map((x,j)=>x-p[j]);
    const n=a.map((_,j)=>a[(j+1)%3]*b[(j+2)%3]-a[(j+2)%3]*b[(j+1)%3]);
    const m=Math.hypot(...n),start=geo.p.length/3;
    if(m<1e-8)continue;
    for(const v of [p,q,r,s]){geo.p.push(...v);geo.n.push(...n.map(x=>x/m));}
    geo.i.push(start,start+1,start+2,start,start+2,start+3);
  }
  return geo;
}
async function pattern(fn){
  const bytes=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++)bytes.set(fn(x,y),(y*64+x)*4);
  return encodePNG(64,64,bytes);
}
export async function laboratory(){
  const b=new Builder(),g=b.g;
  const stone=b.image('Basalt',await pattern((x,y)=>{
    const v=145+Math.round(10*Math.sin(x/5+y/9)+12*Math.cos(y/6)+(x*7+y*13)%14);
    return [v-27,v-5,v,255];
  }));
  const norm=b.image('Fine grain',await pattern((x,y)=>[128+Math.round(8*Math.sin(x)),128+Math.round(8*Math.cos(y)),254,255]));
  const leaf=b.image('Reeds',await pattern((x,y)=>{
    const h=y/64;
    const alpha=[-1,0,1].some(i=>Math.abs(x-32-i*23*(1-h)-Math.sin(y/12)*4)<(1+6*h)&&h>Math.abs(i)*.25);
    return [120-y,220-y,148-y,alpha?255:0];
  }));
  function mat(name,rgb,extra={},pbr={}){
    return g.materials.push({name,pbrMetallicRoughness:{baseColorFactor:rgb.length===3?[...rgb,1]:rgb,metallicFactor:0,roughnessFactor:.8,...pbr},...extra})-1;
  }
  const rock=mat('Basalto',[.9,.89,.84],{normalTexture:{index:norm,scale:.4}},{baseColorTexture:{index:stone}});
  const shore=mat('Musgo',[.12,.30,.23]),dark=mat('Ardósia',[.09,.14,.19]),light=mat('Calcário',[.73,.64,.48]);
  const metal=mat('Cobre',[.68,.26,.06],{},{metallicFactor:.48,roughnessFactor:.36});
  const fire=mat('Âmbar',[1,.4,.045],{emissiveFactor:[1,.32,.015]});
  const sea=mat('Água',[.02,.48,.55,.72],{alphaMode:'BLEND',doubleSided:true},{roughnessFactor:.12});
  const green=mat('Junco',[1,1,1],{alphaMode:'MASK',alphaCutoff:.5,doubleSided:true},{baseColorTexture:{index:leaf}});
  const fabric=mat('Bandeira',[.97,.12,.025],{doubleSided:true}),glass=mat('Cristal',[.05,.95,.84,.66],{alphaMode:'BLEND',emissiveFactor:[.01,.26,.24]});
  const cube=box(),blocks=new Map();
  function block(id,m,x,y,z,w,h,d,parent=null,rotation){
    if(!blocks.has(m))blocks.set(m,b.mesh('Block_'+m,m===rock?cube:{p:cube.p,n:cube.n,i:cube.i},m));
    return b.node(id,{mesh:blocks.get(m),translation:[x,y,z],scale:[w,h,d],...(rotation?{rotation}:{})},parent);
  }
  const ground=plane(18,14,40,32,(x,z)=>{
    const u=x/40-.5,v=z/32-.5;
    return -.28+.13*Math.cos(x*.64)*Math.sin(z*.55)+Math.max(0,Math.abs(u)-.24)*2.7+Math.max(0,-v-.31)*3;
  });
  delete ground.uv;
  // Close the irregular rim of the terrain to meet the base at y = -0.42 m.
  function edge(i,j,x,z){
    const a=ground.p.slice(3*i,3*i+3),b=ground.p.slice(3*j,3*j+3),k=ground.p.length/3;
    ground.p.push(...a,...b,b[0],-.42,b[2],a[0],-.42,a[2]);
    for(let v=0;v<4;v++)ground.n.push(x,0,z);
    ground.i.push(k,k+1,k+2,k,k+2,k+3);
  }
  for(let x=0;x<40;x++){edge(x,x+1,0,-1);edge(32*41+x+1,32*41+x,0,1);}
  for(let z=0;z<32;z++){edge(41*(z+1),41*z,-1,0);edge(41*z+40,41*(z+1)+40,1,0);}
  b.node('island',{mesh:b.mesh('Terrain',ground,shore)},null,{terrain:{type:'mesh',samples:[41,33]},collision:'complex',navigation:'block'});
  block('plinth',dark,0,-.83,0,18, .82,14);
  block('lagoon',sea,0,-.16,0,15,.3,13.8);
  const gate=b.node('portico',{translation:[0,0,-1.2],rotation:rot(1,-.13)});
  block('base',rock,0,.18,0,9,.76,5,gate);
  block('deck',light,0,.60,0,9.3,.14,5.2,gate);
  for(let i=0;i<4;i++)block('stair_'+i,rock,0,.48-.166*i,2.88+.56*i,4.6+.22*i,.33,.56,gate);
  for(let i=0;i<3;i++)block('ford_'+i,light,0,.004,5.3+i*.89,2.4,.18,.75,gate,rot(1,i*.075));
  const pillar=b.mesh('Pillar',lathe([[.56,0],[.56,.22],[.44,.34],[.36,2.54],[.51,2.71],[.51,2.94]],8,Math.PI/8),dark);
  const crown=b.mesh('Crown',lathe([[.45,0],[.45,.18],[.12,.87],[.01,.92]],8),metal);
  for(const x of [-3.38,3.38])for(const z of [-1.53,1.53]){
    const id='tower_'+(x<0?'w':'e')+(z<0?'n':'s'),p=b.node(id,{translation:[x,.67,z]},gate);
    b.node(id+'_column',{mesh:pillar},p);
    block(id+'_foot',metal,0,.34,0,.95,.14,.95,p);
    block(id+'_trim',metal,0,2.73,0,1.09,.10,1.09,p);
    block(id+'_cap',light,0,3,0,1.17,.21,1.17,p);
    block(id+'_lamp',fire,0,3.44,0,.5,.72,.5,p);
    b.node(id+'_peak',{mesh:crown,translation:[0,3.78,0]},p);
  }
  for(let i=0;i<15;i++){
    const angle=i*Math.PI/14;
    block('arch_'+i,i===7?metal:rock,2.37*Math.cos(angle),2.61+2.37*Math.sin(angle),-.45,.70,.525,.91,gate,rot(2,angle));
  }
  for(const sign of [-1,1])block('arch_leg_'+(sign+1),rock,2.37*sign,1.47,-.45,.7,1.6,.91,gate);
  const gem=b.mesh('Asymmetric',lathe([[.025,0],[.61,.91],[.45,1.46],[.02,2.14,.27]],5),glass);
  const crystal=b.node('prism',{mesh:gem,translation:[0,1.26,-.44]},gate);
  block('altar',metal,0,.82,-.44,1.6,.30,1.6,gate);
  block('halo',fire,0,1,-.44,1.26,.06,1.26,gate);
  const reed=plane(1.2,1.32,1,1),weed=b.mesh('Reed',reed,green);
  const bent=b.mesh('Bending reed',reed,green);
  g.meshes[bent].weights=[0];
  g.meshes[bent].primitives[0].targets=[{POSITION:b.accessor([.35,0,0,.35,0,0,0,0,0,0,0,0],'VEC3',5126,34962,true)}];
  let reedNode;
  const crag=b.mesh('Crag',lathe([[.95,-.35],[1,.2],[.72,.78],[.01,1,.24]],6),dark);
  for(let i=0;i<26;i++){
    const s=i%2===0?-1:1,t=.55+((i*73)%10)*.09;
    if(i===18)reedNode=g.nodes.length;
    b.node('reed_'+i,{mesh:i===18?bent:weed,translation:[s*(5+.92*Math.cos(i*2.3)),.52,-6+i*.48],rotation:rot(0,1.57)});
    b.node('crag_'+i,{mesh:crag,translation:[s*(6.75+Math.cos(i*2.3)),.04,-6+i*.48],scale:[t,t*1.25,t],rotation:rot(1,i*.47)});
  }
  block('axis_x_1m',fabric,-2.6,.708,1.52,1,.065,.065,gate);
  block('axis_z_1m',glass,-3.09,.708,2.02,.065,.065,1,gate);
  block('mast',metal,0,5.85,-1.65,.074,2.47,.074);
  const cloth={p:[],n:[],i:[],w:[],j:[]};
  for(let i=0;i<=8;i++){
    for(let k=0;k<2;k++){
      cloth.p.push(i*.25,6.95-k*.85-i*.027,-1.65);cloth.n.push(0,0,1);cloth.j.push(0,i>2?1:0,0,0);
      const w=Math.max(0,(i-2)/6);cloth.w.push(1-w,w,0,0);
    }
    const j=i*2;if(i<8)cloth.i.push(j,j+1,j+2,j+1,j+3,j+2);
  }
  const root=b.node('rig',{translation:[0,6.95,-1.65]}),bone=b.node('tip',{translation:[.5,0,0]},root);
  const ibm=[0,.5].flatMap(x=>[1,0,0,0,0,1,0,0,0,0,1,0,-x,-6.95,1.65,1]);
  g.skins=[{name:'Pennant',joints:[root,bone],skeleton:root,inverseBindMatrices:b.accessor(ibm,'MAT4',5126,null)}];
  b.node('pennant',{mesh:b.mesh('Pennant',cloth,fabric),skin:0});
  const times=Array.from({length:49},(_,i)=>i/24);
  g.animations=[{name:'Brisa',extras:{loop:true,fps:24},channels:[{sampler:0,target:{node:bone,path:'rotation'}}],
    samplers:[{input:b.accessor(times,'SCALAR',5126,null,true),output:b.accessor(times.flatMap(t=>rot(1,.62*Math.sin(t*Math.PI))),'VEC4',5126,null),interpolation:'LINEAR'}]}];
  const clip=(name,target,type,values)=>g.animations.push({name,extras:{loop:true,fps:24},channels:[{sampler:0,target}],
    samplers:[{input:g.animations[0].samplers[0].input,output:b.accessor(values,type,5126,null)}]});
  clip('Flutuação',{node:crystal,path:'translation'},'VEC3',times.flatMap(t=>[0,1.26+.13*Math.sin(t*Math.PI),-.44]));
  clip('Ondulação',{node:reedNode,path:'weights'},'SCALAR',times.map(t=>.5-.5*Math.cos(t*Math.PI)));
  clip('Pulsar',{path:'pointer',extensions:{KHR_animation_pointer:{pointer:'/materials/'+fire+'/emissiveFactor'}}},
    'VEC3',times.flatMap(t=>[.68+.32*Math.cos(t*Math.PI),.23+.09*Math.cos(t*Math.PI),.015]));
  g.extensionsUsed=['KHR_lights_punctual','KHR_animation_pointer'];
  g.extensions={KHR_lights_punctual:{lights:[{type:'point',color:[1,.65,.28],intensity:32,range:6,name:'Lantern'}]}};
  b.node('lantern',{translation:[0,2.1,1],extensions:{KHR_lights_punctual:{light:0}}},null,{shadows:true});
  return b.finish();
}

