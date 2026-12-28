# Servidor MCP local

Servidor JSON-RPC 2.0 via stdio. Não abre porta. Node.js 22 ou superior. Versões negociadas 2025-11-25, 2025-06-18, 2025-03-26 e 2024-11-05. O cliente deve implementar transporte local e ferramentas MCP. A entrega foi testada com um cliente Node por processo separado. Outros hosts permanecem por conferir.

Na pasta do programa, execute `node .\tools\configure.mjs ".\AgenteAWC"`. A pasta deve ser nova. O script grava dois exemplos com caminhos absolutos reais. Para OpenCode abra a pasta AgenteAWC como projeto e confira o servidor aether. Para hosts que adotam mcpServers use a entrada de mcp.json. Não substitua o arquivo de configurações do usuário. Se mudar o programa de pasta, gere uma configuração nova.

Para iniciar diretamente use `node .\awc.mjs mcp "C:\AWC\work"` e uma raiz de trabalho já existente. O processo aguarda o cliente em stdin. Para testar o protocolo sem um host externo, após configurar use `node .\tools\agent-check.mjs ".\AgenteAWC"`. O teste escreve resultado-pilot-*.json, um pacote e um preview.html local. A opção --unreal solicita importação no laboratório.

| Ferramenta | Argumentos JSON | Comportamento |
|---|---|---|
| awc_status | `{}` | Versão e opções configuradas. |
| awc_scan | `{"data":"@data"}` | Pareia WorldN e ObjectN no diretório de inventário. Também aceita uma subpasta da raiz. |
| awc_validate | `{"input":"@lab"}` | Decodifica pixels e inspeciona a cena. |
| awc_animations | `{"input":"@lab"}` | Lista clipes, canais, alvos, duração, interpolação e frequência uniforme quando detectável. |
| awc_export | `{"input":"mapa.glb","output":"Entrega01"}` | Cria o pacote em work/Entrega01. |
| awc_preview | `{"input":"@lab","output":"Piloto01"}` | Inclui uma página interativa autocontida. |
| awc_verify | `{"folder":"Piloto01"}` | Confere SHA-256, GLB, IDs e inventário das animações. |
| awc_import_unreal | `{"folder":"Piloto01"}` | Abre editor configurado e chama o script fixo do laboratório. |

Uma operação de ferramenta por vez. Caminhos relativos ficam dentro da área dedicada ao agente. O servidor rejeita links na resolução, caminhos externos e destinos existentes. Não coloque segredos na raiz. O processo deve ter somente acesso normal do usuário. AWC_DATA, se fornecida, permite o inventário e a leitura dos perfis especificados a seguir. Escolha uma árvore com arquivos autorizados. Não há ferramentas de terminal, exclusão, upload ou alteração global de configuração.

As variáveis AWC_UE_EDITOR e AWC_UE_LAB habilitam a integração. O configurador gera a segunda quando informado o editor e fixa AWCLab.uproject. O editor precisa do marcador .awc-lab. Não encerre o processo à força durante o salvamento. O cancelamento de exportação é cooperativo. Cancelar uma chamada de editor já iniciada não interrompe uma gravação de ativos.

[Transporte MCP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) · [Ferramentas](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) · [OpenCode](https://opencode.ai/docs/mcp-servers/)

## Mapas e itens na versão 1.1

Para usar os exemplos inclusos, no PowerShell da pasta do programa defina `$env:AWC_DATA = (Resolve-Path ".\samples\Data").Path` antes de executar o configurador. O agente pode chamar as seguintes ferramentas.

| Chamada | Argumentos |
|---|---|
| awc_validate | `{"input":"@data/World1/Terrain.map"}` |
| awc_animations | `{"input":"@data/Item/AsasDeGeada.bmd"}` |
| awc_export | `{"input":"@data/Item/AsasDeGeada.bmd","output":"Asas01","format":"both"}` |
| awc_preview | `{"input":"@data/World1/Terrain.map","output":"Mundo01"}` |
| awc_verify | `{"folder":"Asas01"}` |
| awc_import_unreal | `{"folder":"Asas01"}` |

O último comando depende do laboratório Unreal 5.9. O formato opcional `both` acrescenta glTF e BIN ao GLB. Sem esse parâmetro a exportação mantém o pacote padrão. O leitor de `@data/` aceita somente um MAP imediato de WorldN ou BMD de Item ou ObjectN, com dependências na pasta correspondente. A área de trabalho isolada continua aceitando os demais formatos. O programa não grava em @data. Reserve a cópia do cliente comercial só a awc_scan. A validação, a prévia e a exportação exigem material próprio ou autorizado. O agente de teste gera seu próprio Data em work.

Por padrão a conversão exige dependências compatíveis. `awc_verify` reabre a cena, valida IDs, hash e clipes. Também verifica o estado parcial e a correspondência de pendencias.json com o GLB. Em pacotes duplos compara os bytes das duas variantes. A verificação de arquivos deixa a Unreal como NOT RUN.

## Pendências, modelos de substituição e água

Com os arquivos autorais abaixo presentes na raiz work, use as chamadas de exemplo. Escolha pastas de saída novas.

| Ferramenta | Argumentos |
|---|---|
| awc_validate | `{"input":"Data/World4/Terrain.map","allowPartial":true}` |
| awc_export | `{"input":"Data/World4/Terrain.map","output":"Parcial04","allowPartial":true}` |
| awc_verify | `{"folder":"Parcial04"}` |
| awc_export | `{"input":"Data/World4/Terrain.map","output":"Revisto04","replacements":{"43":"MeusModelos/Placa.glb"},"water":true}` |
| awc_import_unreal | `{"folder":"Parcial04","allowPartial":true}` |

`allowPartial` precisa ser booleano e é necessário a cada operação de exportação ou importação parcial. Validação, animações e prévia também aceitam essa opção. `replacements` aceita até 64 pares de tipo numérico para arquivo próprio sob work. Não permite caminho absoluto nem travessia de diretório. Use `water` apenas para a estimativa opcional do piso 5. A leitura de modelos v12 não é nativa. O relatório identifica a versão. Não declare fidelidade a partir de uma substituição.

## Diagnóstico de mapas na 1.3.0

Consulte compatibility em awc_status. As oito ferramentas permanecem com os parâmetros anteriores. Em awc_validate, use allowPartial=true para identificar objetos incompatíveis sem descartar as posições válidas. Verifique source.invalidPlacements, source.missing, source.replacements e source.rigBudget antes de exportar. O estado substituted indica associação de modelos ou par aberto. Sem associados o suporte nativo a dados protegidos permanece indisponível. Consulte [Compatibilidade e malhas](MAPAS_E_ITENS.md#compatibilidade-e-malhas) para os nomes aceitos.
