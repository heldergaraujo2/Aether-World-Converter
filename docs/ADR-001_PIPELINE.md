# ADR 001 · Cena GLB autocontida

Decisão de 27/12/2026. Trabalhar com um documento glTF 2.0 e um buffer binário. Manter a relação nó → malha → primitivas → materiais → texturas, skins, poses, morfos e curvas. Reaproveitar o mesmo buffer nas instâncias. Empacotar em GLB, gerar manifesto por ID e incluir um relatório por exportação. Não reamostrar nem reduzir a cena a uma única malha. Reabrir o GLB, comparar tabelas de animação e conferir o binário antes de entregar o pacote.

O visor Three.js recebe uma cópia do GLB. O arquivo de saída é produzido diretamente pelo núcleo. Assim as limitações de um renderer não descartam canais da fonte. A interface local e CLI/MCP usam os mesmos módulos JavaScript. A janela web local permite WebGL sem servidor, login ou runtime Qt. O executável nativo abre a interface local. O modo de automação usa Node.js 22+.

| Opção | Decisão |
|---|---|
| glTF/GLB e Interchange | Caminho escolhido para importar uma cena com ativos e atores no laboratório. A aceitação depende da execução no Editor. |
| OpenUSD | Útil para composição e camadas. Sem SDK e testes de estágio no pacote atual. |
| Blender | Leitor externo de conferência quando disponível. Não é requisito para converter. |
| FBX, Assimp | Sem backend testado. Evitar uma segunda transcodificação de rig e clipes. |
| Landscape | Uma grade de altura vira malha. O fluxo Landscape exige provas separadas de escala, costura e camadas. |
| MaterialX | Possível extensão para materiais mais ricos. Não foi integrado. |
| Python com PySide6 | Viável com distribuição do Qt e revisão das obrigações de cada módulo. Evitado para manter o pacote pequeno e testável na nuvem. |
| Gaea e Houdini | Sem dependência para esse piloto. |

Contrato de adaptador em app/core/importers.mjs. Associar uma expressão de sufixo a uma função assíncrona (nome, Uint8Array, read) que devolve {g, bin}. A função deve conferir a assinatura, usar o resolvedor restrito, validar versão e apontar operações não suportadas. Criar testes próprios, positivos e negativos, antes de habilitar um formato. Usar somente documentação e licenças compatíveis. A área de testes da Unreal fica separada do jogo.

## Complemento 1.1

O adaptador de BMD lê o perfil v10 aberto e entrega uma cena no mesmo contrato usado por glTF. O adaptador WorldN cuida da relação com ObjectN, da malha do chão e das instâncias. A ação de um modelo pode animar várias instâncias com os mesmos samplers. Cada cópia tem a própria hierarquia de juntas. O GLB permanece a entrada da automação da Unreal. O par glTF e BIN adicional mantém o mesmo binário para permitir uma segunda leitura independente. Não houve nova dependência de runtime no núcleo.
