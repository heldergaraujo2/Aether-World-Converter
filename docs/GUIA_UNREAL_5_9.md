# Unreal Engine 5.9 · prova em laboratório isolado

**AWC 1.2.1 em avaliação.** O operador informou sucesso no piloto 1.2.0 e IDs duplicados em itens e mapas. A versão atual verifica os caminhos dos atores, a correspondência dos componentes com o manifesto e as tags persistidas. A prova em Unreal 5.9 desta revisão permanece pendente. Use exclusivamente AWCLab.

## Regressão de importação e reabertura

Em laboratório novo configurado conforme o [roteiro de atualização](../MISSAO_AGENTE_MCP.md), rode `node .\tools\agent-check.mjs ".\Prova59" --unreal-full`. O modo completo usa o MCP e autoriza apenas o caso parcial sintético para o ensaio. Testa o piloto, Vela, AsasDeGeada, Placa, World1 a World5 e as variantes parcial e reparada do World6. Para cada sucesso compara criação, reabertura e reutilização do nível. É preciso outro laboratório vazio para repetir a primeira importação.

O campo `inventory.candidates` lista os candidatos quando o rótulo não basta. Um auxiliar sem a malha ou a luz necessária fica sem vínculo. Uma referência enumerada duas vezes pelo mesmo caminho entra em `repeated_paths`. Atores distintos com a mesma malha permanecem separados. Vários candidatos compatíveis para o mesmo ID ou tags em conflito bloqueiam a gravação. O recibo de falha mantém o inventário quando a resolução é rejeitada. Confira também `initial_candidates` e `initial_repeated_paths` na primeira importação bem-sucedida. O modo de reabertura exige tags persistidas. Os testes Python usam uma simulação e não comprovam a execução no Editor.

## Pacote parcial

Extraia `Aether-Unreal-PARCIAL.zip` em uma pasta nova. Confira `pendencias.json`. Para inspeção manual em um nível vazio de AWCLab use **File → Import Into Level** e selecione somente `scene.glb`. O GLB parcial contém o terreno disponível e os recursos reconhecidos. Nós sem malha podem não aparecer como atores. Use o relatório para conferir posições. Confira separadamente as animações de esqueletos, morphs, transformações e materiais. Fluxo UV e emissão podem precisar de um material com Panner e curvas na Unreal. Confira `source.terrain.effects` no manifesto.

Para a automação, a autorização parcial é independente na importação. `node awc.mjs unreal ".\PastaExtraida" --allow-partial` ou `awc_import_unreal` com `allowPartial` verdadeiro envia o pacote ao projeto AWCLab configurado. O importador usa a pasta `/Game/AWC/Partial_<hash>` e marca as pendências no recibo. O modo estrito continua como padrão. A presença de um recibo de importação não confirma o teste de PIE.

## Caminho automatizado

Use Node.js 22+ na pasta do conversor. Ajuste apenas os caminhos. Verifique o espaço livre e as políticas de armazenamento. Não mantenha o laboratório aberto durante a chamada. O primeiro comando serve como exemplo de configuração para um editor já instalado.

```powershell
$env:AWC_UE_EDITOR = 'D:\Unreal\UE_5.9\Engine\Binaries\Win64\UnrealEditor-Cmd.exe'
node .\tools\configure.mjs ".\Prova59"
node .\tools\agent-check.mjs ".\Prova59" --unreal
```

O configurador cria uma pasta nova com work, configurações MCP e AWCLab/AWCLab.uproject sem C++. Requer Interchange com glTF, Python Editor Script Plugin e Editor Scripting Utilities. Se a instalação pedir recursos faltantes, interrompa apenas a etapa da engine e registre a causa. Não abra um projeto de produção para contornar o bloqueio.

O cliente de teste fala com o servidor MCP por stdio, exporta a cena, compara todos os canais e solicita duas aberturas do mesmo pacote. O servidor executa o editor configurado com -ExecutePythonScript em processo separado e aguarda o encerramento. O script verifica o nome, o caminho, o marcador .awc-lab, a versão 5.9 e o SHA-256 antes de importar. InterchangeManager.import_scene processa o GLB. O destino tem a forma /Game/AWC/Lab_<hash>/Map_AWC. Importar uma segunda vez o mesmo binário reabre o nível existente e confere IDs. Um GLB alterado cria um novo nível. A atualização de atores no mesmo nível para uma revisão diferente ainda não está implementada.

O recibo ue-<uuid>.json aparece junto ao pacote. Usa os rótulos determinísticos do manifesto para relacionar atores e tags AWC. Ossos e nós de organização não precisam virar atores separados. O script lista slots de material e referências vazias, salva, reabre e coleta transformações e bounds. Divergências de rótulos, agrupamentos feitos pelo Interchange e renomeações podem impedir o vínculo. Um recibo de importação não atesta animação, fidelidade, colisão, navegação ou PIE. Não apague automaticamente um nível de uma tentativa parcial. Use outro laboratório para reproduzir a partir de zero.

## Caminho assistido para diagnosticar uma falha

1. Abra somente AWCLab e um nível de teste novo. Verifique os plugins antes de importar.
2. Use **File → Import Into Level** e selecione scene.glb. Escolha uma pasta de conteúdo de laboratório vazia. Solicite malhas, materiais, texturas, animações e atores na configuração efetiva do Interchange. Registre as opções e as mensagens do importador.
3. Confira o World Outliner e os assets. Salve, feche e reabra o nível. Não reimporte às cegas sobre uma cena ocupada. Compare os IDs com o manifesto.
4. Confira a escala com os marcadores do piloto de 1 m, os eixos e a orientação. O GLB usa metros e Y para cima. A conversão de unidades e de eixos é responsabilidade do importador. Evite multiplicar por 100 duas vezes. Para cada nó com malha, componha transformações dos pais antes de comparar com o mundo do Editor. Registre a base usada. Limites propostos de erro de 1 cm em posição e bounds, 0,5° em rotação e 0,1% em escala. Compare a pose inicial em instantes equivalentes.
5. Confira UVs, normais, winding, repetição das instâncias, sombras, luz pontual, normal linear, cor sRGB, máscara dos juncos, água translúcida, cristal e emissivo. Capture frente, costas, topo e detalhe no Editor. As imagens no GitHub são leituras independentes pelo Blender.
6. Verifique todos os clipes do manifest.json, inclusive os sem esqueleto. No piloto são quatro ações de 2 s, 49 chaves a 24 Hz. Verifique os quadros 0, 12, 24, 36 e 48. Brisa move a ponta da bandeira e fecha o ciclo. Flutuação move o cristal. Ondulação deforma o junco por morph. Pulsar varia o emissivo. Busque assets de animação esquelética, curvas de morph, sequência ou material dinâmico, conforme o destino. Um canal importado sem reprodução em execução continua pendente. A duração aceita desvio de até um quadro. KHR_animation_pointer pode exigir recriar curvas na engine.
7. Rode Play In Editor e registre o que realmente se move. Teste colisão, NavMesh, persistência e repetição do pacote. Tags de intenção não criam automaticamente colisão ou navegação. Não confunda terreno mesh com Landscape. Landscape, camadas, emendas, grandes mapas e World Partition aguardam pilotos próprios.
8. Entregue resultado-pilot-*.json, recibos, sintomas e capturas sem credenciais ou caminhos pessoais dispensáveis. Em caso de falha informe o primeiro erro e em que etapa surgiu.

Referências da Epic em [Importação de glTF](https://dev.epicgames.com/documentation/en-us/unreal-engine/importing-gltf-files-into-unreal-engine), [Interchange](https://dev.epicgames.com/documentation/unreal-engine/importing-assets-using-interchange-in-unreal-engine), [Python no Editor](https://dev.epicgames.com/documentation/en-us/unreal-engine/scripting-the-unreal-editor-using-python) e [InterchangeManager 5.7](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/InterchangeManager?application_version=5.7). A assinatura Python disponível para consulta era de outra versão. A compatibilidade com 5.9 deve ser provada no laboratório.

