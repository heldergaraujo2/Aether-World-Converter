import {need,cleanPath,MAX} from '../core/codec.mjs';

// A file picker grants no access to a file's parent. Every additional file
// below comes from the second picker, with a webkitRelativePath chosen by the user.
export function selectionFiles(files){
  const map=new Map();
  for(const f of files){
    const key=f.webkitRelativePath||f.name;
    need(!map.has(key),'Arquivo ambíguo • '+key);
    map.set(key,f);
  }
  return map;
}

export async function completeMapSelection(pending,files){
  const {request,main,source}=pending;
  const folder=request.directory;
  const picked=selectionFiles(files);
  if(folder==='Data'||folder==='Item'){
    const item=folder==='Item',leaf=main.split('/').at(-1),original=source.get(main);
    const candidates=[...picked.keys()].filter(path=>{
      const pieces=path.split('/');
      const dir=/^world\s*(\d+)$/i.exec(pieces.at(-2)??'');
      return pieces.length>=2&&pieces.at(-1).toLowerCase()===leaf.toLowerCase()&&
        (item||(dir&&Number(dir[1])>0&&(request.world===null||Number(dir[1])===request.world)));
    });
    const wanted=item?leaf:'World'+(request.world??'N')+'/'+leaf;
    need(candidates.length>0,'Não encontrei '+wanted+'. Escolha a pasta de origem.');
    need(original.size<=MAX,'Arquivo acima de 128 MiB');
    // A compact MAP has no world id. Match the actual chosen file, never
    // the first directory containing a Terrain.map with the right size.
    const bytes=new Uint8Array(await original.arrayBuffer());
    let key,checked=0;
    for(const path of candidates){
      const f=picked.get(path);
      if(f.size!==original.size)continue;
      checked+=f.size;
      need(checked<=MAX,'Muitos candidatos. Escolha apenas a pasta de origem.');
      const candidate=new Uint8Array(await f.arrayBuffer());
      if(!bytes.every((v,i)=>v===candidate[i]))continue;
      need(!key,'Há mais de um arquivo idêntico a '+wanted+'. Escolha apenas a pasta de origem.');
      key=path;
    }
    need(key,'O conteúdo de '+wanted+' difere do arquivo escolhido. Selecione a pasta de origem.');
    return {main:key,source:picked};
  }
  const combined=new Map(source);
  let bmd=0;
  for(const [path,f]of picked){
    const parts=path.split('/');
    need(parts.length>=2&&parts[0].toLowerCase()===folder.toLowerCase(),
      'Pasta incorreta. Escolha '+folder+' do mesmo projeto de World'+request.world+'.');
    if(parts.length!==2||!/\.(bmd|awc\.glb|ozj|ozt|jpg|jpeg|png|tga)$/i.test(parts[1]))continue;
    const target=cleanPath(request.prefix+folder+'/'+parts[1]);
    need(!combined.has(target),'Dependência duplicada • '+target+'. Selecione Data novamente.');
    if(/\.(bmd|awc\.glb)$/i.test(target))bmd++;
    combined.set(target,f);
  }
  need(bmd>0,'Nenhum modelo BMD em '+folder+'. Escolha a pasta que contém os modelos.');
  return {main,source:combined};
}

