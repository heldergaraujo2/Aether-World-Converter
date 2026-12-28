import test from 'node:test';
import assert from 'node:assert/strict';
import {selectionFiles,completeMapSelection} from '../app/ui/map-selection.mjs';
import {MapFolderRequest} from '../app/core/world.mjs';

function picked(path,bytes=[1,2]){
  const f=new File([Uint8Array.from(bytes)],path.split('/').at(-1));
  Object.defineProperty(f,'webkitRelativePath',{value:path});return f;
}
function pending(request,main){
  return {request,main,source:selectionFiles([picked(main)])};
}
test('MAP avulso • procura o mesmo nome e conteúdo em World1, sem trocar pelo vizinho',async()=>{
  const p=pending(new MapFolderRequest('Data',1),'Terreno.map');
  const ok=picked('Data/World1/Terreno.map');
  const result=await completeMapSelection(p,[ok,picked('Data/World1/Outro.map')]);
  assert.equal(result.main,'Data/World1/Terreno.map');
  assert.equal(result.source.get(result.main),ok);
  await assert.rejects(completeMapSelection(p,[picked('Data/World1/Terreno.map',[1,3])]),/difere/);
  await assert.rejects(completeMapSelection(p,[picked('Data/World2/Terreno.map')]),/World1/);
  await assert.rejects(completeMapSelection(p,[picked('Data/World1/Outro.map')]),/Terreno\.map/);
  await assert.rejects(completeMapSelection(p,[ok,picked('B/World1/Terreno.map')]),/mais de um/);
});
test('Par de pastas • exige o número correto, aceita caixa diferente e mantém o prefixo de origem',async()=>{
  const p=pending(new MapFolderRequest('Object2',2,'Data/'),'Data/World2/Terrain.map');
  const model=picked('OBJECT2/Object01.bmd');
  const result=await completeMapSelection(p,[model,picked('OBJECT2/Tile.ozt'),picked('OBJECT2/fora.txt')]);
  assert.equal(result.source.get('Data/Object2/Object01.bmd'),model);
  assert.equal(result.source.size,3);assert.equal(p.source.size,1);
  await assert.rejects(completeMapSelection(p,[picked('Object1/Test.bmd')]),/Object2/);
  await assert.rejects(completeMapSelection(p,[picked('Object2/SemModelo.png')]),/Nenhum modelo/);
  await assert.rejects(completeMapSelection(p,[model,model]),/ambíguo/);
  await assert.rejects(completeMapSelection(p,[model,picked('Object1/A.bmd')]),/incorreta/);
});

