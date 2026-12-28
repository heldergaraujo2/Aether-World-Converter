# Entrega AWC-01 · 27/12/2026

A versão 1.1 importa mapas e itens nos [perfis abertos documentados](MAPAS_E_ITENS.md), inclui um editor 3D, CLI, MCP e produz GLB ou GLB com glTF e BIN. O arquivo específico EncTerrain1.map do print não passa na identificação da entrada. O conversor não troca o arquivo escolhido por outro. Não houve teste de conversão de um nível comercial. O objetivo integral de abrir a versão exata da referência e comprová-la na Unreal continua pendente.

## Gates da missão

| Gate | Resultado | Evidência e limite |
|---|---|---|
| G-AUDIT | PASS | [Árvore, pares, tamanhos e assinaturas](../PROJECT_MEMORY/EVIDENCIAS/inventario.json). 22 pares completos e World6 sem Object6. Ponteiro LFS registrado. |
| G-IMPORT | PASS | [Testes do perfil de entrada](../PROJECT_MEMORY/EVIDENCIAS/tests-1.1.txt). MAP v0, BMD v10, GLB, glTF, Wavefront/MTL, imagens e altura dos perfis elegíveis. Ver [matriz](MATRIZ_FORMATOS.md). |
| G-VISUAL | PARTIAL | 12.288 pixels RGBA conferidos, associação de materiais, lógica de seleção e [vistas externas](../PROJECT_MEMORY/EVIDENCIAS/frente.jpg). O teste da interface usa renderer simulado. |
| G-ANIM | PARTIAL | [Quatro canais e reabertura](../PROJECT_MEMORY/EVIDENCIAS/report.json), [leitura independente](../PROJECT_MEMORY/EVIDENCIAS/blender.txt). Movimento da bandeira comprovado fora da engine. Reprodução no destino pendente. |
| G-EXPORT | PASS | [GLB real](../tests/fixtures_original/Portao.glb), [Khronos](../PROJECT_MEMORY/EVIDENCIAS/khronos.json), ZIP do editor com os mesmos três arquivos da CLI. |
| G-UE | NOT RUN | [Script de laboratório](../integrations/unreal/import_awc.py) com sintaxe válida. Sem Editor, PIE ou projeto real da Unreal nesta máquina. |
| G-PACK | PARTIAL | [Builds e hashes](../PROJECT_MEMORY/EVIDENCIAS/packaging-1.1.txt). PE x64 gerado e inspecionado, pacote extraído e automação testada em Linux. Abertura Windows pendente. |
| G-PRES | PASS | Árvore base mantida por SHA, novas pastas isoladas, sem edição da main ou do cliente. Testes de links, diretórios externos, falhas e cancelamento. |

Índice de avanço técnico estimado de **68,75%** para a missão delimitada. Peso igual por gate, 1 ponto por PASS, meio ponto por PARTIAL e zero por NOT RUN. Quatro completos e três parciais totalizam 5,5 em 8. Não é probabilidade de sucesso por mapa. Esse índice cobre os perfis elegíveis da missão e não mede compatibilidade com o arquivo EncTerrain1.map. Nenhum mapa comercial foi reconstruído. Uma taxa empírica de aprovação da Unreal exige ensaio local.

## Novas evidências da versão 1.1

- [Inventário complementar](../PROJECT_MEMORY/EVIDENCIAS/estrutura-1.1.json), [29 testes sem falhas](../PROJECT_MEMORY/EVIDENCIAS/tests-1.1.txt), [cliente MCP a partir do ZIP](../PROJECT_MEMORY/EVIDENCIAS/mcp-1.1.json), [contagens, SHA-256, tempos e memória](../PROJECT_MEMORY/EVIDENCIAS/conversoes-1.1.json).
- O cliente MCP validou @lab, o mapa, o item articulado simples e as asas. A árvore foi testada em pasta com espaço e acento. Já no pacote extraído, GLB e glTF tinham dados e ações equivalentes. O agente local ainda deve testar o seletor nativo, a GPU e o Editor.
- [Medição independente no Blender 4.3.2](../PROJECT_MEMORY/EVIDENCIAS/blender-1.1.txt). Nos dois contêineres das Asas de Geada, os deslocamentos máximos entre início e um quarto do ciclo foram 0,31801 m, 1,19713 m e 0,96468 m. O retorno das pontas ao fim de cada ação ficou abaixo de 0,1 mm. No mapa, verificamos separadamente o movimento dos dois esqueletos e suas posições iniciais. São amostragens de poses. A equivalência quadro a quadro na Unreal segue em aberto.

| Cena autoral | Resultado do Validator | Resultado observado |
|---|---|---|
| Asas de Geada | [GLB](../PROJECT_MEMORY/EVIDENCIAS/khronos-wings.json) e [glTF](../PROJECT_MEMORY/EVIDENCIAS/khronos-wings-gltf.json) | 5 juntas, 2 seções, 2 materiais e 3 ações. |
| Vela | [GLB](../PROJECT_MEMORY/EVIDENCIAS/khronos-item.json) e [glTF](../PROJECT_MEMORY/EVIDENCIAS/khronos-item-gltf.json) | 2 juntas, transparência e 2 ações. |
| Terreno pequeno | [GLB](../PROJECT_MEMORY/EVIDENCIAS/khronos-map.json) e [glTF](../PROJECT_MEMORY/EVIDENCIAS/khronos-map-gltf.json) | Piso composto 1K, duas instâncias animadas e uma estática. |
| Carga com 3.000 objetos | [GLB](../PROJECT_MEMORY/EVIDENCIAS/khronos-3000.json) | Piso 4K, 3.364 nós, 121 skins, 3 malhas ao todo junto ao terreno. 2,447 s para gerar o pacote e prévia, 366.168 KiB de RSS no pico do processo. |

Nos sete resultados houve zero erros e zero avisos. O primeiro ensaio do adaptador de teste com glTF isolado indicou falta do BIN. Corrigimos o adaptador para fornecer os dois arquivos ao validador web. O ensaio de carga usa muitas cópias de duas malhas simples e não prevê o desempenho de um nível real. O editor Three.js foi exercitado com WebGLRenderer simulado. A imagem abaixo é um render feito no Blender do glTF reaberto, com luzes de inspeção.

![Asas de Geada no Blender](../PROJECT_MEMORY/EVIDENCIAS/asas.jpg)

## Evidências do piloto inicial

Ambiente Linux x86-64, CPU virtual AMD EPYC 9V74, Node 24.24.0, Python 3.12.16, Blender 4.3.2, GCC 14 e GNU binutils 2.44. A área de trabalho tinha cerca de 18 GiB livres, com previsão de uso inferior a 100 MiB no desenvolvimento. Nenhuma instalação de engine, cliente ou driver. A avaliação da máquina do proprietário ficou com o agente local. A GPU não foi medida. A sessão de navegador não conseguiu se conectar ao servidor local do editor no ambiente isolado. A prova de código do visor usou Three.js real e APIs de DOM, ImageBitmap e renderização simuladas. Os JPEGs foram renderizados pelo Blender a partir do GLB. Não são capturas da Unreal ou de uma janela Windows.

[Exportação medida](../PROJECT_MEMORY/EVIDENCIAS/export.json) do piloto em 58 ms, RSS de pico do processo de 53.252 KiB. Um ensaio, sem extrapolação para mapas grandes. 217.880 bytes nos três arquivos, 131.936 no GLB. SHA-256 do GLB 7da70885673bd0948100f15d149d126f7378167d3b06367ba1baead1a96c3649. 120 IDs de nós, 112 instâncias de 16 malhas, 10 materiais, 3 imagens e uma luz. Os testes compararam os dados binários, ordens de hierarquia, TRS, UVs, referências, pesos, juntas e todos os clipes antes e depois. O cliente [MCP](../PROJECT_MEMORY/EVIDENCIAS/mcp.json) comparou o mesmo pacote. A integridade binária não garante aparência equivalente na engine.

O validador Khronos 2.0.0-dev.3.10 retornou zero erros, zero avisos e uma informação, INCOMPLETE_EXTENSION_SUPPORT para KHR_animation_pointer. O piloto usa a extensão para variar a emissão. O primeiro ensaio acusou seis influências com peso zero e índice de junta não nulo. A geração foi corrigida e a versão final não tem esses avisos. A ampliação de três tipos de movimento além da bandeira adicionou uma malha própria de morph. O log do Three.js alerta para a descontinuação do bundle clássico da biblioteca. O núcleo usa a versão fixada no lockfile.

O Blender criou 120 objetos, três imagens e quatro ações. Um vértice da ponta da bandeira deslocou-se 0,91517573 m no quadro 12 e voltou ao ponto original no 48. Os testes de Three.js verificam quatro valores ao longo do tempo. A reimportação da própria cena gerou GLB de mesmo hash. A confirmação em UE de slots, IDs únicos, movimento e PIE está em aberto.

| Frente | Costas |
|---|---|
| ![Frente](../PROJECT_MEMORY/EVIDENCIAS/frente.jpg) | ![Costas](../PROJECT_MEMORY/EVIDENCIAS/costas.jpg) |
| ![Topo](../PROJECT_MEMORY/EVIDENCIAS/topo.jpg) | ![Material](../PROJECT_MEMORY/EVIDENCIAS/material.jpg) |

## Reprodução na árvore de fontes

Execute a partir da raiz, em pastas de saída novas. Verifique se o download do validador é a cópia oficial fixada em [FONTES_E_LICENCAS.md](FONTES_E_LICENCAS.md). O adaptador confere o SHA-256 antes da execução. Os testes não exigem cliente ou jogo.

```powershell
python -B .\packaging\bundle.py
node --test --test-reporter=spec tests/core.test.mjs tests/legacy.test.mjs tests/mcp.test.mjs tests/viewport.test.mjs
node .\awc.mjs export "@lab" ".\PilotoNovo"
node .\awc.mjs verify ".\PilotoNovo"
node .\tests\khronos.cjs "C:\Ferramentas\validator.dart.js" ".\PilotoNovo\scene.glb" ".\PilotoNovo\khronos.json"
blender -b --factory-startup --disable-autoexec -t 6 --python-exit-code 2 -P tests/blender_check.py -- ".\PilotoNovo\scene.glb" ".\PilotoNovo\Vistas"
python -B .\packaging\package.py "..\pacotes-awc"
```

Os arquivos ZIP e TAR.GZ da versão 1.1 contêm os mesmos 55 itens, incluindo a lista interna de 54 SHA-256. Duas compilações no mesmo ambiente produziram hashes idênticos. O repositório recebe o TAR.GZ por já reservar ZIP ao Git LFS. O ZIP é uma entrega portátil à parte. O iniciador Windows não é assinado e abre a interface offline no navegador padrão. Node é necessário para CLI e MCP. Não houve publicação de release ou alteração do branch principal.

O próximo passo está em [MISSAO_AGENTE_MCP.md](../MISSAO_AGENTE_MCP.md). Não declarar suporte integral até conferir o relatório local por ID e por canal.

## Reprodução adicional em PowerShell

Use um diretório novo para cada execução. Para os três casos de glTF, repita tests/khronos.cjs com o caminho de scene.glb ou scene.gltf, mantendo scene.bin ao lado do glTF. A medição do mapa pequeno usou qualidade 4. O ensaio de 3.000 instâncias usou 16.

```powershell
$env:AWC_TILE_QUALITY = "4"
node .\awc.mjs gltf ".\samples\Data\Item\AsasDeGeada.bmd" ".\Asas"
node .\awc.mjs gltf ".\samples\Data\Item\Vela.bmd" ".\Vela"
node .\awc.mjs gltf ".\samples\Data\World1\Terrain.map" ".\Mapa"
node .\awc.mjs verify ".\Mapa"
blender -b --factory-startup --disable-autoexec -t 4 --python-exit-code 2 -P tests/blender_legacy.py -- ".\Vela\scene.glb" ".\Mapa\scene.glb"
blender -b --factory-startup --disable-autoexec -t 4 --python-exit-code 2 -P tests/blender_wings.py -- ".\Asas\scene.glb" ".\Asas\scene.gltf" ".\Asas\asas.jpg"
$env:AWC_TILE_QUALITY = "16"
node .\tests\legacy-fixture.mjs ".\Carga\Data" 3000
node .\awc.mjs preview ".\Carga\Data\World1\Terrain.map" ".\Mapa3000"
node .\awc.mjs verify ".\Mapa3000"
```

## Atualização 1.1.1

O [checkpoint da abertura de mapas](../PROJECT_MEMORY/CHECKPOINTS/2026-12-27-AWC-01-1.1.1.md) registra a correção para MAP avulso, seleção separada de pastas e novos testes. O programa mantém os mesmos perfis de formato. O resultado local do World1 do usuário e a importação na Unreal seguem pendentes.

## Atualização 1.1.2

O [checkpoint de mundos e itens](../PROJECT_MEMORY/CHECKPOINTS/2026-12-27-AWC-01-1.1.2.md) separa os dados do inventário, os 38 testes autorais, o novo limite de nós, as prévias parciais e as verificações MCP e Blender. Windows, Unreal 5.9 e PIE seguem pendentes.

## Atualização 1.2.0

O [checkpoint de exportação parcial e reparo](../PROJECT_MEMORY/CHECKPOINTS/2026-12-27-AWC-01-1.2.0.md) descreve o comportamento, 43 testes, provas com 9.399 objetos autorais e as pendências locais.
