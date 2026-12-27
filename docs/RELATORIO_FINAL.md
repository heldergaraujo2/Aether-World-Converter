# Entrega AWC-01 · 27/12/2026

A primeira versão gera um GLB real, um manifesto e um relatório. O mesmo núcleo funciona no editor, na CLI e no servidor MCP. O teste autoral passou pelo glTF Validator, pelo Blender e pelo cliente MCP. Windows, WebGL em GPU real, Unreal 5.9 e PIE ainda precisam de avaliação local. O inventário do cliente antigo não é um conversor dos formatos binários. Para passar diretamente de WorldN e ObjectN ao Editor falta um adaptador de entrada autorizado, com testes próprios e dados sobre efeitos e animações executadas pelo código do jogo.

## Gates da missão

| Gate | Resultado | Evidência e limite |
|---|---|---|
| G-AUDIT | PASS | [Árvore, pares, tamanhos e assinaturas](../PROJECT_MEMORY/EVIDENCIAS/inventario.json). 22 pares completos e World6 sem Object6. Ponteiro LFS registrado. |
| G-IMPORT | PASS | [Testes do perfil de entrada](../PROJECT_MEMORY/EVIDENCIAS/tests.txt). GLB, glTF, Wavefront/MTL, imagens e altura. Ver [matriz](MATRIZ_FORMATOS.md). |
| G-VISUAL | PARTIAL | 12.288 pixels RGBA conferidos, associação de materiais, lógica de seleção e [vistas externas](../PROJECT_MEMORY/EVIDENCIAS/frente.jpg). O teste da interface usa renderer simulado. |
| G-ANIM | PARTIAL | [Quatro canais e reabertura](../PROJECT_MEMORY/EVIDENCIAS/report.json), [leitura independente](../PROJECT_MEMORY/EVIDENCIAS/blender.txt). Movimento da bandeira comprovado fora da engine. Reprodução no destino pendente. |
| G-EXPORT | PASS | [GLB real](../tests/fixtures_original/Portao.glb), [Khronos](../PROJECT_MEMORY/EVIDENCIAS/khronos.json), ZIP do editor com os mesmos três arquivos da CLI. |
| G-UE | NOT RUN | [Script de laboratório](../integrations/unreal/import_awc.py) com sintaxe válida. Sem Editor, PIE ou projeto real da Unreal nesta máquina. |
| G-PACK | PARTIAL | [Builds e hashes](../PROJECT_MEMORY/EVIDENCIAS/packaging.txt). PE x64 gerado e inspecionado, pacote extraído e automação testada em Linux. Abertura Windows pendente. |
| G-PRES | PASS | Árvore base mantida por SHA, novas pastas isoladas, sem edição da main ou do cliente. Testes de links, diretórios externos, falhas e cancelamento. |

Índice de avanço técnico estimado de **68,75%** para a missão delimitada. Peso igual por gate, 1 ponto por PASS, meio ponto por PARTIAL e zero por NOT RUN. Quatro completos e três parciais totalizam 5,5 em 8. Não é probabilidade de sucesso por mapa. O caminho de conversão direta dos binários World/Object está indisponível nesta versão. Nenhum mapa comercial foi reconstruído. Uma taxa empírica de aprovação da Unreal exige ensaio local.

## Evidências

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
node --test --test-reporter=spec tests/core.test.mjs tests/mcp.test.mjs tests/viewport.test.mjs
node .\awc.mjs export "@lab" ".\PilotoNovo"
node .\awc.mjs verify ".\PilotoNovo"
node .\tests\khronos.cjs "C:\Ferramentas\validator.dart.js" ".\PilotoNovo\scene.glb" ".\PilotoNovo\khronos.json"
blender -b --factory-startup --disable-autoexec -t 6 --python-exit-code 2 -P tests/blender_check.py -- ".\PilotoNovo\scene.glb" ".\PilotoNovo\Vistas"
python -B .\packaging\package.py "..\pacotes-awc"
```

Os arquivos ZIP e TAR.GZ contêm os mesmos 30 itens. Duas compilações no mesmo ambiente produziram hashes idênticos. O repositório recebe o TAR.GZ por já reservar ZIP ao Git LFS. O ZIP é uma entrega portátil à parte. O iniciador Windows não é assinado e abre a interface offline no navegador padrão. Node é necessário para CLI e MCP. Não houve publicação de release ou alteração do branch principal.

O próximo passo está em [MISSAO_AGENTE_MCP.md](../MISSAO_AGENTE_MCP.md). Não declarar suporte integral até conferir o relatório local por ID e por canal.

