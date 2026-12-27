import {need,cleanPath} from '../core/codec.mjs';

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
  if(folder==='Data'){
    const leaf=main.split('/').at(-1);
    const candidates=[...picked.keys()].filter(path=>{
      const pieces=path.split('/');
      return pieces.length>=2&&pieces.at(-2).toLowerCase()==='world'+request.world&&
        pieces.at(-1).toLowerCase()===leaf.toLowerCase();
    });
    const wanted='World'+request.world+'/'+leaf;
    need(candidates.length>0,'Não encontrei '+wanted+'. Escolha a pasta Data do arquivo original.');
    need(candidates.length===1,'Há mais de um '+wanted+'. Selecione a pasta Data de um único projeto.');
    const key=candidates[0],candidate=picked.get(key),original=source.get(main);
    // One exact match only. Comparing at most one validated MAP (about 192 KiB)
    // prevents silently switching maps when two projects use the same filename.
    const mismatch='O conteúdo de '+wanted+' difere do MAP escolhido. Selecione a pasta de origem.';
    need(candidate.size===original.size,mismatch);
    const [a,b]=await Promise.all([original.arrayBuffer(),candidate.arrayBuffer()]);
    const bytes=new Uint8Array(b);
    need(new Uint8Array(a).every((v,i)=>v===bytes[i]),mismatch);
    return {main:key,source:picked};
  }
  const combined=new Map(source);
  let bmd=0;
  for(const [path,f]of picked){
    const parts=path.split('/');
    need(parts.length>=2&&parts[0].toLowerCase()===folder.toLowerCase(),
      'Pasta incorreta. Escolha '+folder+' do mesmo projeto de World'+request.world+'.');
    if(parts.length!==2||!/\.(bmd|ozj|ozt|jpg|jpeg|png|tga)$/i.test(parts[1]))continue;
    const target=cleanPath(request.prefix+folder+'/'+parts[1]);
    need(!combined.has(target),'Dependência duplicada • '+target+'. Selecione Data novamente.');
    if(/\.bmd$/i.test(target))bmd++;
    combined.set(target,f);
  }
  need(bmd>0,'Nenhum modelo BMD em '+folder+'. Escolha a pasta que contém os modelos.');
  return {main,source:combined};
}

