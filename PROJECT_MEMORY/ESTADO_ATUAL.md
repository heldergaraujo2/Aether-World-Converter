# Estado do Aether World Converter

## AWC 1.3.0 · 28/12/2026

O operador validou o ciclo de importação e reabertura da 1.2.1 no Unreal 5.9. A nova candidata admite recursos abertos associados em lote, isola transformações inválidas, revisa a leitura de altura, o piso, a transparência e os esqueletos. A leitura dos originais protegidos continua dependente de suporte oficial. Ver [checkpoint](CHECKPOINTS/2026-12-28-AWC-1.3.md) e [resultados](EVIDENCIAS/mcp-1.3.0.json). Repetir no Windows com outro AWCLab e registrar PIE à parte.

## AWC 02 · 28/12/2026

A correção 1.2.1 trata vínculos ambíguos de atores e colisões de rótulo. Ver [relatório recebido e evidências](CHECKPOINTS/2026-12-28-AWC-02.md). O próximo passo é o ensaio `--unreal-full` da [missão local](../MISSAO_AGENTE_MCP.md) em AWCLab novo. Aguardar a matriz e eventuais recibos de falha antes de afirmar que os mapas e itens estão validados na Unreal. Manter a branch de desenvolvimento, as configurações existentes e a produção isolada.

## Histórico da missão AWC-01

Data 27/12/2026. Branch awc/mission-01 criada sobre 919bed99e465ea8281ef32908dce7d8f560376c7. Primeiro commit de implementação ab6f35d0f80c9b1236cf37436d89f0e8b71e3f74. Confira o HEAD vigente antes de editar. O repositório principal do jogo está fora do escopo.

O [relatório da versão](../docs/RELATORIO_FINAL.md) consolida o piloto, os testes e as pendências. CLI, MCP e edição local disponíveis. A versão 1.1 adiciona perfis abertos MAP v0 e BMD v10 com testes autorais. O EncTerrain1.map da referência continua incompatível. Ver [mapas e itens](../docs/MAPAS_E_ITENS.md). O usuário prioriza todas as animações, inclusive bandeiras. A avaliação final será conduzida por um agente local via MCP. Não substituir as evidências locais por suposições. Próximo passo em [MISSAO_AGENTE_MCP.md](../MISSAO_AGENTE_MCP.md).

Não sobrescrever o material de teste. Se o usuário enviar o relatório local, registrar os resultados na próxima entrada de CHECKPOINTS antes da correção. Manter os pacotes sem conteúdo do cliente.

Em 1.1.1 a abertura de mapas no navegador aceita WorldN e ObjectN em duas seleções ou Data completa. O proprietário conseguiu abrir as asas na versão 1.1. A compatibilidade do mapa local ainda precisa de confirmação. Ver [checkpoint da correção](CHECKPOINTS/2026-12-27-AWC-01-1.1.1.md).

Em 1.1.2 o World1 foi confirmado pelo proprietário na versão anterior. Corrigidos os cabeçalhos compactos de World2 em diante, o vínculo de pastas, a busca de imagens, a prévia parcial e a proteção da saída. Testes autorais em 38 casos e sete exemplos MCP reabertos no Blender. Aguardando conferência no Windows e Unreal. Ver [checkpoint 1.1.2](CHECKPOINTS/2026-12-27-AWC-01-1.1.2.md).

Em 1.2.0 o proprietário autorizou o pacote parcial para Unreal com aviso e solicitou evolução da compatibilidade. Entregues isolamento por modelo, pendências, substituições, exportação, CLI, MCP e efeitos de superfície opcionais. [Checkpoint 1.2.0](CHECKPOINTS/2026-12-27-AWC-01-1.2.0.md). BMD v12 ainda sem leitura nativa. Windows e Unreal pendentes.
