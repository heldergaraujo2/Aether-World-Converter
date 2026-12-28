// Adapter for the pinned official web validator, no network or browser needed.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const [validator,file,output]=process.argv.slice(2);
const bytes=fs.readFileSync(validator);
if(crypto.createHash('sha256').update(bytes).digest('hex')!=='ce5fcdef80bbb03d32eb31cb0340f89ded4fc22d12fcc8e0799e4d7c77a72f20')throw Error('Validator hash');
class FileReader extends EventTarget{
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.dispatchEvent(new Event('load'));this.dispatchEvent(new Event('loadend'));}
  get [Symbol.toStringTag](){return 'FileReader';}
}
class Element extends EventTarget{
  constructor(id){super();this.id=id;this.style={};this.classList={contains(){return false;},add(){},remove(){},clear(){},length:0};this.className='';}
  get [Symbol.toStringTag](){return this.id==='#input'?'HTMLInputElement':this.id==='#inputLink'?'HTMLAnchorElement':'HTMLDivElement';}
}
const nodes={};
const querySelector=id=>nodes[id]??=new Element(id);
Object.assign(global,{FileReader,document:{currentScript:null,querySelector},window:global,self:global,
  location:{protocol:'file:'},Prism:{highlightAll(){}}});
require(path.resolve(validator));
const input=querySelector('#input');
input.files=[new File([fs.readFileSync(file)],path.basename(file))];
// The web validator only resolves external resources included in the same selection.
if(path.basename(file)==='scene.gltf'){
  const bin=path.join(path.dirname(file),'scene.bin');
  input.files.push(new File([fs.readFileSync(bin)],'scene.bin'));
}
input.dispatchEvent(new Event('change'));
process.on('beforeExit',()=>{
  const report=JSON.parse(querySelector('#output').textContent);
  fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
  console.log(report.validatorVersion,report.issues);
  process.exitCode=report.issues.numErrors?1:0;
});

