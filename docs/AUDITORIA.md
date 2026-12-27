# Auditoria da origem · 27/12/2026

Base [main em 919bed9](https://github.com/heldergaraujo2/Aether-World-Converter/tree/919bed99e465ea8281ef32908dce7d8f560376c7). A árvore Git recursiva retornou 6.809 entradas sem truncamento. Na raiz havia .gitattributes, ClienteX201_OGOCX e WorldEditor 0.7.1.zip. Sem AGENTS.md nessa base. O conversor é novo. Leitura por API GitHub, sem checkout dos binários no ambiente de desenvolvimento. A branch awc/mission-01 conserva a árvore base. Nenhum executável do cliente ou do editor foi iniciado.

## Inventário verificado

[Contagens, somas de bytes e amostras de assinatura](../PROJECT_MEMORY/EVIDENCIAS/inventario.json). ClienteX201_OGOCX/Data tem 64 entradas imediatas, 56 diretórios. O sufixo numérico associa WorldN e ObjectN, sem pressupor sequência contínua. Há 22 pares. World6 tem 4 arquivos e não há Object6 na árvore. A ausência pode ser intencional. World1.zip e Object1.zip são arquivos separados de 864.026 e 2.223.265 bytes. Não foram extraídos nem contados nos pares.

| Pasta | Extensões e quantidades | Bytes |
|---|---|---:|
| World1 | ATT 2, MAP 2, OBJ 2, OZB 1, OZJ 10, OZT 5 | 1.454.301 |
| Object1 | BMD 115, OZT 32, OZJ 73 | 3.846.051 |

As amostras iniciais de Terrain.obj e Terrain.map têm bytes nulos e a primeira não é Wavefront textual. PoseBox01.bmd começa por BMD e 0A. TerrainHeight.OZB tem BM em dois pontos iniciais. TileGround02.OZJ e ston03.OZJ exibem marcadores JPEG. Nos OZT inspecionados há um padrão repetido de quatro bytes. O prefixo de ATT veio com indício de recodificação e foi descartado. Não houve teste de decodificação dessas imagens. Atribuir terreno, objetos, atributos, malhas ou textura às categorias é uma hipótese de organização. Essas evidências não provam relações por objeto, versão do formato, esqueleto, ações disparadas em runtime ou permissões de uso.

O editor é um ponteiro Git LFS de 132 bytes. Declara tamanho de 6.271.695 bytes e SHA-256 a0f0fb641c283e7c241495ae2a2c83e326583c085bd736d1a7606c70333276fd. O conteúdo real e a procedência não foram verificados. Não associar o arquivo automaticamente ao código do RPGSky.

## Estudo independente

Em WorldEditor/Dialog/DlgMainEditor.cpp do RPGSky, o editor solicita a um plugin escolhido pela extensão a leitura e a escrita da cena. A observação anterior sobre .layout e .sce não foi usada como garantia. A arquitetura do Xulek separa formatos, objetos, instanciamento, textura e testes. O OBJWriter.ts produz bytes com DataView, não uma lista de vértices em texto. Nenhuma rotina desses projetos foi incorporada.

O material técnico está público. Revisar a autorização de distribuição do cliente e do editor antes de divulgar o repositório. Compartilhar somente o pacote do programa. Não usar o ZIP de toda a branch para distribuir o conversor.

