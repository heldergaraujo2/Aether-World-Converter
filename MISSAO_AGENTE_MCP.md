# Missão local · avaliação do Aether World Converter 1.3.0

Você é o agente responsável por testar no Windows a versão entregue na branch awc/mission-01 de heldergaraujo2/Aether-World-Converter. Trabalhe na pasta extraída do pacote ou na cópia isolada da branch. Preserve o histórico. Não altere a main nem o Age of Aether. Não execute arquivos do cliente, do editor antigo ou de terceiros. Não publique resultados. Não copie o conteúdo comercial.

## Correção 1.3.0 · atualização de uma instalação existente

Esta seção substitui as instruções de instalação inicial para quem já usa o MCP 1.2.1. Preserve o ambiente ativo até concluir o ensaio. Use o commit indicado pelo proprietário, na branch `awc/mission-01` do repositório `heldergaraujo2/Aether-World-Converter`. A pasta extraída do programa pode não ser uma árvore Git.

1. Leia as instruções do projeto ativo, o manual local, o catálogo MCP, o relatório anterior e a documentação de erros. Verifique espaço e Storage-Guard antes e depois. Registre versão, estado dos arquivos, configuração efetiva do MCP e localização das evidências. Preserve dados, backups, instruções e configurações existentes.
2. Em pasta nova obtenha somente `dist/AetherWorldConverter-Win64.tar.gz` e seu arquivo `.sha256` da revisão exata indicada, por download direto de `https://raw.githubusercontent.com/heldergaraujo2/Aether-World-Converter/<commit>/dist/` ou usando um checkout esparso isolado sem LFS. Não baixe o cliente legado. Compare o SHA-256 com o valor indicado pelo proprietário e o arquivo da revisão antes de extrair. Recuse caminhos externos, links e entradas inesperadas. Confira cada arquivo do índice `SHA256SUMS.txt` extraído. Nunca extraia sobre a instalação antiga.
   Antes de aplicar a atualização, leia docs/MAPAS_E_ITENS.md e docs/GUIA_UNREAL_5_9.md. Se o agente anterior estiver em execução mantenha o ensaio separado e aguarde a liberação da instalação antes de atualizar ou reconectar. Preserve a versão atual em caso de regressão. Execute na pasta da candidata os oito testes de compatibilidade incluindo o cenário denso, em uma sessão temporária do PowerShell.

~~~powershell
$env:AWC_DENSE_TEST = '1'
node --test --test-reporter=spec .\tests\compat.test.mjs
~~~

   Exija 8 aprovados, sem falha nem salto. Confirme a versão e compatibility no MCP. Use as amostras autorais do pacote para validação. Com os dados de referência, limite-se ao inventário de assinaturas, nomes e disponibilidade de arquivos associados, sem alterar os clientes ou executar binários. Registre separadamente os originais sem leitor compatível. Se houver material autoral ou licenciado para validação, confirme as malhas de objeto pelo manifesto, os recortes de alfa, o piso com grade desligada e os registros em repouso. Não classifique um mapa com somente o terreno ou com substituições como reprodução integral. Documente os casos de World3, World8, World9, World11 e das pastas que só exibiam o terreno. Preserve o relatório PIE que o proprietário estiver produzindo.

3. Na cópia candidata, confirme Node 22+, `awc_status` 1.3.0 e as oito ferramentas. Descubra o caminho de UnrealEditor-Cmd.exe 5.9 pelas configurações já verificadas. Defina apenas no processo de ensaio `AWC_UE_EDITOR` com esse caminho e `AWC_DATA` com o caminho absoluto de `samples/Data` da cópia. Reserve um diretório de ensaio novo, curto e fora da instalação. Defina `$lab` com o caminho absoluto dessa pasta ainda inexistente, com o pai existente. Rode, da cópia candidata, um comando por vez e confira o código de saída.

```powershell
node .\tools\configure.mjs "$lab"
node .\tools\agent-check.mjs "$lab" --unreal-full
```

4. Este modo exige AWCLab novo e importa exclusivamente os exemplos criados pelo teste. Está autorizado o ensaio parcial sintético do World6. Não mantenha esse editor aberto em paralelo. Aguarde cada processo finalizar. Serão até 22 chamadas ao editor. O teste também exige a recusa do pacote parcial em modo estrito. Cada pacote aprovado precisa comprovar criação e reutilização com IDs e vínculos estáveis. Confira o código de saída, o arquivo `resultado-pilot-*.json`, a seção `imports` com **11 resultados PASS**, a etapa DONE, os recibos `ue-*.json` e os logs da Unreal. Se o teste parar, registre o primeiro erro e as etapas não executadas. Em caso de conflito, entregue também `stage`, `inventory.candidates`, `inventory.conflicts` e `inventory.repeated_paths` do recibo de falha. Guarde as evidências. Use outro laboratório em nova tentativa.
5. Compare as contagens com cada manifesto. No World1 confirme terreno e três instâncias, incluindo as duas bandeiras com identidades distintas. Confira materiais, orientação e posição. No World6 verifique as duas posições pendentes e os modelos da variante reparada. Repita as verificações locais de GLB e glTF no Blender, da interface e das animações em PIE quando disponíveis. Não declare PIE, qualidade visual ou reprodução com base apenas no recibo. Registre as verificações separadamente.
6. Se houver falha na matriz, na integridade, regressão confirmada ou bloqueio de armazenamento, mantenha a instalação ativa intacta. Entregue o relatório para correção no repositório. Não crie uma variante local do código.
7. Se os testes passarem, faça backup datado dos arquivos a substituir, do índice de integridade e da lista de arquivos novos. Verifique o índice antigo antes da alteração. Preserve qualquer edição local e resolva divergências antes de substituir o arquivo afetado. Com o MCP do conversor ocioso, aplique apenas os arquivos distribuídos que mudaram e os novos, incluindo `tools/check-imports.mjs`. Atualize o índice por último. Preserve `AgenteAWC`, seus laboratórios, os mapas, os manuais locais do agente e todos os arquivos fora do pacote. Não substitua a pasta inteira. Não altere configurações globais ou de produção.
8. Confira novamente o índice, reconecte o MCP AetherWorldConverter e confirme o handshake, oito ferramentas e `awc_status` 1.3.0. Execute Vela e World1 a partir da instalação atualizada com outro AWCLab novo e configuração temporária. Se houver falha de aplicação ou validação final, restaure os arquivos originais pelo backup e remova apenas arquivos introduzidos por esta atualização que continuem inalterados. Confira a reversão e reporte o estado ativo.
9. Atualize a documentação local de continuidade. Entregue a revisão, os hashes, os caminhos de backup e evidências, a situação de cada caso, as limitações e a versão realmente ativa. Não envie dados particulares ao repositório.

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

Em 1.3.0 confirme `examples.world2` até `examples.world5` e `variants.partial` e `variants.repaired` com dados próprios. Na pasta work, identifique a pasta pilot-…-Data do relatório e selecione-a por **Data / Pasta**. Alterne World1 → 2 → 3 → 4 → 5 → Item → World2. Confira o caminho e 4, 5, 6, 7 e 8 instâncias incluindo o chão, as duas bandeiras animadas e a exportação. Se uma abertura falhar por erro estrutural, confirme o bloqueio da saída anterior.

No World6 de ensaio há um modelo ausente e uma assinatura de teste v12, com dois modelos animados válidos em cena. Confira os tipos 11 e 43 na pendência e a ausência de suas malhas. Em **Pacote Unreal → Exportar parcial**, cancele uma vez para confirmar que não houve download. Repita e aceite. Extraia em nova pasta. Verifique o ZIP pelo MCP e confirme o estado parcial e duas posições no relatório. Substitua os dois tipos, um de cada vez, pelo GLB da prova item ou pelo BMD Vela com tecido.OZT. Verifique seis instâncias contando o chão, quatro esqueletos e seis clipes no pacote reparado. Verifique desfazer, refazer e reabertura do projeto. As duas variantes exigem avaliação local separada do piloto. Para importar uma cena parcial no AWCLab use explicitamente `allowPartial: true` com autorização do proprietário.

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

