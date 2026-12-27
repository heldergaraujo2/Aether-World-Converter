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

Uma operação de ferramenta por vez. Caminhos relativos ficam dentro da área dedicada ao agente. O servidor rejeita links na resolução, caminhos externos e destinos existentes. Não coloque segredos na raiz. O processo deve ter somente acesso normal do usuário. AWC_DATA, se fornecida, serve exclusivamente ao inventário. Não há ferramentas de terminal, exclusão, upload ou alteração global de configuração.

As variáveis AWC_UE_EDITOR e AWC_UE_LAB habilitam a integração. O configurador gera a segunda quando informado o editor e fixa AWCLab.uproject. O editor precisa do marcador .awc-lab. Não encerre o processo à força durante o salvamento. O cancelamento de exportação é cooperativo. Cancelar uma chamada de editor já iniciada não interrompe uma gravação de ativos.

[Transporte MCP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) · [Ferramentas](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) · [OpenCode](https://opencode.ai/docs/mcp-servers/)

