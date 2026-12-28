# Histórico

## 1.2.1 · 28/12/2026

- Importador do AWCLab confere o caminho do ator, os componentes e a unicidade das associações antes de escrever tags. Preserva instâncias que compartilham malha. Conflitos reais continuam bloqueados e agora deixam registro dos candidatos.
- Prova local opcional com `--unreal-full` para 11 cenas autorais, incluindo a recusa do pacote parcial sem autorização, primeira importação e reutilização.
- A validação local com Unreal 5.9 e PIE permanece pendente. Veja o [checkpoint da correção](PROJECT_MEMORY/CHECKPOINTS/2026-12-28-AWC-02.md).

## 1.2.0 · 27/12/2026

- Exportação confirmada do Pacote Unreal parcial, com posições e recursos indisponíveis em pendencias.json. Salvar, reabrir e verificar cenas parciais.
- Falhas de leitura de modelos isoladas por tipo nos mapas. BMD v12 detectado, sem decodificação. Substituição manual de modelos por tipo com animações, desfazer e refazer.
- CLI, MCP e AWCLab com autorização explícita para pacotes parciais. Zonas autorais de terreno, fluxo de textura e pulso de emissão opcionais.

## 1.1.2 · 27/12/2026

- Corrigida a associação de MAP e OBJ compactos com WorldN e ObjectN. Os índices explícitos continuam validados.
- Identificação de MAP e BMD avulsos pelo conteúdo. Resolução de texturas compartilhadas em Item e descarte de camadas de piso completamente ocultas.
- Prévia parcial identificada para dependências ausentes. Saída anterior protegida após uma falha. Caminho da cena no visor.
- Orçamento de 100 mil nós e índice de nomes no vínculo das animações de mapas grandes. Testes autorais para World1 a 5 e itens no MCP.

## 1.1.1 · 27/12/2026

- Abertura de WorldN e ObjectN em etapas pelo navegador. Um MAP isolado agora é identificado antes da solicitação de Data.
- Verificação do conteúdo ao reencontrar o arquivo selecionado, mensagem de formato incompatível e indicação de pasta pendente. Preservação da cena anterior ao cancelar.
- Sem alteração dos perfis de arquivo suportados. Não houve teste do mapa do cliente de outra versão.

## 1.1.0 · 27/12/2026

- Leitores independentes para perfis abertos MAP v0 com WorldN/ObjectN e BMD v10 com materiais, esqueleto e ações internas.
- Seletor Windows por arquivo e lista no editor. Exibição do esqueleto, clipes isolados e transformação da raiz de cada instância animada.
- Saída glTF e BIN opcional com comparação ao GLB. MCP inclui exemplos autorais com mapa, bandeiras e Asas de Geada.
- O EncTerrain1.map do acervo continua incompatível. Windows real, GPU e Unreal 5.9 aguardam avaliação.

## 1.0.0 · 27/12/2026

- Primeira entrega do editor offline, importadores, projeto v1 e GLB com manifesto e relatório.
- CLI, servidor MCP com oito ferramentas e cliente de avaliação.
- Piloto autoral com bandeira animada, movimento rígido, morph e emissão.
- Integração experimental isolada para Unreal 5.9. Windows, renderização em GPU e PIE aguardam prova local.

