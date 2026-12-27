import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {runInThisContext,Script} from 'node:vm';
import {pixels} from '../app/core/codec.mjs';

// Offline logic test using the actual bundled Three.js loader, without a GPU or a browser.
test('bundle • Three.js, 4 canais, hierarquia, undo/redo e visibilidade (renderer simulado)',async()=>{
  const html=await fs.readFile(new URL('../Aether.html',import.meta.url),'utf8');
  const [vendor,code]=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(r=>r[1]);
  class Element{
    constructor(){this.children=[];this.classList={add(){},remove(){},toggle(){}};this.style={};this.value='';this.clientWidth=900;this.clientHeight=600;}
    add(e){this.children.push(e);}
    append(...v){this.children.push(...v);}
    replaceChildren(...v){this.children=v;}
    setAttribute(){}
    addEventListener(){}
    scrollIntoView(){}
    click(){this.onclick?.();}
  }
  const elems=new Map(),get=id=>{if(!elems.has(id))elems.set(id,new Element());return elems.get(id);};
  Object.assign(globalThis,{window:globalThis,self:globalThis,devicePixelRatio:1,addEventListener(){},
    document:{getElementById:get,createElement:()=>new Element(),createTextNode:String,createDocumentFragment:()=>new Element()},
    requestAnimationFrame(){},ResizeObserver:class{observe(){}},Option:class{constructor(name,value){this.name=name;this.value=value;}},
    createImageBitmap:async blob=>{const p=await pixels(new Uint8Array(await blob.arrayBuffer()));return {width:p.w,height:p.h};}});
  const cleanCode=new Script(vendor);cleanCode.runInThisContext();
  globalThis.THREE.WebGLRenderer=class{setPixelRatio(){} setSize(){} render(){}};
  get('clips').value='-1';
  const api=runInThisContext('(()=>{'+code+'\nreturn {get current(){return {job,scene,model,report,objects,materialTracks}},select:choose,seek};})()');
  const ready=async()=>{
    for(let i=0;i<200&&api.current.job;i++)await new Promise(res=>setTimeout(res,10));
    assert.equal(get('status').textContent,'✓ Pronto',get('log').textContent);
  };
  await ready();
  const {model,objects,materialTracks,scene}=api.current;
  assert.equal(objects.filter(Boolean).length,120);assert.equal(materialTracks.length,1);
  assert.equal(model.animations.length,4);
  const obj=id=>objects[scene.g.nodes.findIndex(n=>n.extras.awc.id===id)];
  const lights=[];model.scene.traverse(o=>{if(o.material?.name==='Âmbar')lights.push(o.material);});
  api.seek(.5);
  assert.ok(Math.abs(obj('tip').quaternion.y)>.29);
  assert.ok(Math.abs(obj('prism').position.y-1.39)<1e-5);
  assert.ok(Math.abs(obj('reed_18').morphTargetInfluences[0]-.5)<.001);
  assert.ok(lights.length&&Math.abs(lights[0].emissive.r-.68)<.001);
  api.seek(0);assert.ok(Math.abs(obj('tip').quaternion.y)<1e-6);
  api.select(0);get('clone').click();await ready();assert.equal(api.current.report.instances,113);
  get('undo').click();await ready();assert.equal(api.current.report.instances,112);
  get('redo').click();await ready();assert.equal(api.current.report.instances,113);
  get('visible').checked=false;get('visible').onchange();await ready();
  assert.equal(api.current.objects.at(-1).visible,false);
});

