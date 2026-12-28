# Missão local · avaliação do Aether World Converter 1.1.2

Você é o agente responsável por testar no Windows a versão entregue na branch awc/mission-01 de heldergaraujo2/Aether-World-Converter. Trabalhe na pasta extraída do pacote ou na cópia isolada da branch. Preserve o histórico. Não altere a main nem o Age of Aether. Não execute arquivos do cliente, do editor antigo ou de terceiros. Não publique resultados. Não copie o conteúdo comercial.

## 1. Preparar a avaliação

Leia README.md, docs/GUIA_INSTALACAO.md, docs/MCP.md e docs/GUIA_UNREAL_5_9.md. Verifique a política Storage-Guard e o espaço antes de gerar cache. Confira os hashes do pacote, a presença do Node 22+ e a instalação real da Unreal 5.9. Não substitua a versão da engine. Se não houver 5.9, conclua o restante e marque G-UE como NOT RUN.

Use preferencialmente o Data dos exemplos autorais. A amostra pública do cliente é restrita a inventário por awc_scan. Não converta nem reconstrua recursos comerciais. Se usar a árvore autoral fornecida no pacote, defina `$env:AWC_DATA = (Resolve-Path ".\samples\Data").Path` antes do configurador. A variável AWC_DATA deve apontar para a pasta que contém World1 e Object1, sem colocar o cliente na área de trabalho do MCP. Defina AWC_UE_EDITOR com o caminho absoluto real de UnrealEditor-Cmd.exe 5.9 somente se a versão estiver disponível. Nunca aponte para projeto de produção.

Na pasta do programa execute um comando por vez. O configurador recusa uma pasta existente. Use um sufixo novo se necessário e mantenha esse nome em todas as chamadas seguintes.

```powershell
node .\tools\configure.mjs ".\AvaliacaoAWC"
```

A configuração local opencode.json e o exemplo mcp.json estão em AvaliacaoAWC. Se o seu host aceitar servidores MCP locais, use o servidor aether gerado, sem substituir configurações globais. O cliente de teste incluído também se conecta ao servidor real por stdio.

## 2. Testar a entrega

Abra AetherWorldConverter.exe e registre qualquer falha do iniciador. Se necessário teste também Aether.html. Documente Windows, navegador, GPU, RAM e versão do Node. No visor valide câmera, zoom, grade, seleção por malha e árvore, nova instância, exclusão, visibilidade, desfazer/refazer, TRS e persistência. Salve e reabra um projeto em pasta com espaços e acentos. Exporte o ZIP, extraia e confira os três arquivos. Verifique o que ocorre ao cancelar, abrir uma imagem truncada ou remover uma dependência de uma cópia de teste.

Com Unreal configurada e espaço suficiente execute o cliente de prova com a opção --unreal. Sem a engine execute o mesmo comando omitindo essa opção.

```powershell
node .\tools\agent-check.mjs ".\AvaliacaoAWC" --unreal
```

Use também as ferramentas MCP diretamente se estiverem disponíveis. Liste as oito ferramentas. Faça awc_scan em @data caso a pasta esteja configurada, awc_validate e awc_animations em @lab. Teste awc_export em uma nova pasta e awc_verify nesse resultado. Faça o mesmo em cenas próprias do usuário se forem fornecidas, preservando as fontes. Registre separadamente os dados reconhecidos na origem, os que chegaram ao GLB e os efetivamente reproduzidos na Unreal.

## 2.1 Mapas, itens e formatos de saída

Leia também docs/MAPAS_E_ITENS.md. Confira no resultado do cliente MCP as seções `examples.map`, `examples.item` e `examples.wings`. Elas usam dados originais gerados em work. Para cada caso confira `check.gltf`, a assinatura do GLB e o número de clipes. Inspecione o preview do piloto. Abra também o seletor direto `AbrirMapaOuItem.cmd` com os três exemplos abaixo e repita na interface por **Data / Pasta** usando `samples\Data`.

| Entrada de teste | Conferência |
|---|---|
| `World1/Terrain.map` | Malha de terreno, camada de luz, duas bandeiras animadas e uma placa. Quatro instâncias incluindo o chão. Escolha cada ação e confira as duas bandeiras. Edite uma delas sem deslocar a outra. |
| `Item/Vela.bmd` | Transparência, dois ossos, movimento em dois clipes com quatro e cinco amostras. |
| `Item/AsasDeGeada.bmd` | Duas seções e texturas, cinco ossos e três ações com 49, 25 e 37 quadros. Confira frente e costas, articulação e retorno ao primeiro quadro. |

Em 1.1.2 o teste MCP também gera `examples.world2` até `examples.world5` com dados próprios. Na pasta work identifique a pasta pilot-…-Data do relatório. Selecione-a no navegador por **Data / Pasta**. Alterne World1 → 2 → 3 → 4 → 5 → Item → World2. Confira a atualização do caminho sobre a cena e 4, 5, 6, 7 e 8 instâncias respectivamente, contando o chão. Verifique o par MAP/OBJ, as duas bandeiras animadas e a exportação no navegador. Se uma seleção falhar, confirme o bloqueio da saída anterior. Para ensaiar prévia parcial, use uma cópia temporária própria sem Object5/Object31.bmd. Confira o aviso e se o pacote normal fica bloqueado. Não remova nada da fonte.

Ative Mostrar esqueleto. Exporte em GLB + glTF, reabra as duas representações e confira a associação de cada material. Se disponível, efetue a prova no AWCLab pela opção --unreal. O cliente tenta o GLB de cada exemplo após a prova inicial. Anote qual etapa falhou se a execução parar. Não importe as duas variantes no mesmo nível.

Registre separadamente a ausência de suporte ao `EncTerrain1.map` do print. Não substitua um arquivo por outro e não trate êxito sintético como prova de abertura desse mapa específico. Para cada arquivo autorizado adicional anote formato, contagens, dependências, ações, falhas e diferenças no destino. Não atribua movimento a uma pose única.

### Regressão da abertura no navegador

Com a cena das asas visível, use Data / Pasta e escolha somente `samples\Data\World1`. Confirme a seleção mesmo se a janela de diretórios estiver vazia. Confira a solicitação por Object1. Tente uma pasta incorreta e confira que a cena não mudou. Depois use o botão Selecionar Object1 e selecione `samples\Data\Object1`. Confira os três objetos e o terreno. Repita usando Abrir com `Terrain.map` isolado e aponte `samples\Data` quando solicitado. Confira a equivalência entre os caminhos. Se algum teste falhar, registre o nome do arquivo, o status e o texto integral do diagnóstico.

## 3. Conferir TODAS as animações

Não limite o teste ao primeiro clipe. A cena Portão das Marés contém 120 nós, 112 instâncias, 16 malhas, 10 materiais, 3 texturas, 1 skin e 4 clipes. Cada clipe do piloto tem 49 chaves e duração de 2 segundos.

| Ação | Tipo | Prova |
|---|---|---|
| Brisa | Esquelética | A ponta da bandeira se desloca e retorna sem ruptura. Conferir a articulação tip e os pesos. |
| Flutuação | Transformação | O cristal sobe e desce respeitando o pai rotacionado. |
| Ondulação | Morph | O junco reed_18 se curva. |
| Pulsar | Material | A emissão âmbar varia. Conferir KHR_animation_pointer e o material real no destino. |

Compare 0, 0,5, 1, 1,5 e 2 segundos no visor e no PIE. Registre por clipe o nome do asset ou sequência, ação observada, duração, número de canais, loop e falhas. Para qualquer mapa adicional, extraia a lista completa de manifest.json e repita para cada ação. Verifique também movimento de texturas, partículas e efeitos ligados ao código do jogo. Se faltarem dados, informe a dependência. Não invente curvas e não marque PASS a partir de uma captura estática.

## 4. Retorno para Helder

Siga os oito passos de verificação de docs/GUIA_UNREAL_5_9.md. O importador cria um laboratório novo e mantém o nível ao repetir o mesmo pacote. Confira manualmente as diferenças de posição, rotação, escala, bounds e IDs. Um recibo de importação não substitui o PIE.

Produza em AvaliacaoAWC um RELATORIO_AGENTE.md com tabela de gates, evidências, primeira falha, nome do clipe ou ID atingido, impacto e correção recomendada. Use PASS, PARTIAL, FAIL ou NOT RUN. Inclua resultado-pilot-*.json, recibos ue-*.json e capturas de frente, costas, topo e detalhe. Entregue os caminhos locais para Helder. Omita credenciais, informações pessoais e arquivos da amostra comercial. Não modifique o conversor durante a avaliação.

