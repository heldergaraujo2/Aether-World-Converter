# Missão local · avaliação do Aether World Converter 1.0

Você é o agente responsável por testar no Windows a versão entregue na branch awc/mission-01 de heldergaraujo2/Aether-World-Converter. Trabalhe na pasta extraída do pacote ou na cópia isolada da branch. Preserve o histórico. Não altere a main nem o Age of Aether. Não execute arquivos do cliente, do editor antigo ou de terceiros. Não publique resultados. Não copie o conteúdo comercial.

## 1. Preparar a avaliação

Leia README.md, docs/GUIA_INSTALACAO.md, docs/MCP.md e docs/GUIA_UNREAL_5_9.md. Verifique a política Storage-Guard e o espaço antes de gerar cache. Confira os hashes do pacote, a presença do Node 22+ e a instalação real da Unreal 5.9. Não substitua a versão da engine. Se não houver 5.9, conclua o restante e marque G-UE como NOT RUN.

Confirme o caminho do diretório Data apenas se estiver acessível por meios autorizados. A variável AWC_DATA deve apontar para a pasta que contém World1 e Object1, sem colocar o cliente na área de trabalho do MCP. Defina AWC_UE_EDITOR com o caminho absoluto real de UnrealEditor-Cmd.exe 5.9 somente se a versão estiver disponível. Nunca aponte para projeto de produção.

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

