# AWC 1.1.2 para mapas e itens

## Abrir sem instalar o Node

1. Extraia a pasta portátil completa. Abra `AetherWorldConverter.exe` no Windows x64 com um navegador compatível com WebGL. `Aether.html` também abre diretamente.
2. Clique em **Data / Pasta** e selecione `samples\Data` do pacote. A permissão do navegador vale para a árvore selecionada. O processamento ocorre localmente.
3. Na lista **Mapas e itens**, escolha `Item/AsasDeGeada.bmd` e clique em **Carregar**. Selecione **Frente**, marque **Mostrar esqueleto** e escolha uma das três ações. Use o controle de tempo para percorrer os quadros. Os números ao lado dos materiais informam o canal e o UV. O esqueleto desenhado é auxiliar e fica fora da exportação.
4. Na mesma lista, escolha `World1/Terrain.map`. Clique em **Carregar**. O mapa de ensaio tem 256 × 256 células, três objetos no centro e dois deles têm animação. Pesquise `obj_00001` e dê duplo clique para aproximar. O primeiro resultado é a bandeira com malha reutilizada. Use a roda para afastar, arraste para orbitar e use o botão direito para deslocar a câmera.
5. Escolha **Pacote Unreal** e clique em **Exportar**. Extraia a pasta gerada. O pacote contém `scene.glb`, `manifest.json` e `report.json`. **GLB + glTF (ZIP)** acrescenta `scene.gltf` e `scene.bin`. Mantenha os dois juntos. **Somente GLB** grava o arquivo isolado. Importe uma única variante. A automação da Unreal usa o GLB.
6. Para editar depois, salve também o projeto `.aether-scene.json`. A edição altera a cópia de trabalho. AWC não grava de volta no cliente.

Com recursos próprios, selecione a pasta Data que contém as pastas irmãs WorldN e ObjectN. Para abrir só itens, a pasta Item basta. O botão **Abrir** serve para arquivos autocontidos ou um conjunto de arquivos no mesmo diretório. Se o navegador vir um único arquivo sem suas dependências, use **Data / Pasta**. Respeite os direitos de uso das fontes.

## Se a janela de World1 estiver vazia

A janela **Selecionar pasta para upload** mostra diretórios. Pode aparecer “Nenhum item corresponde à pesquisa” mesmo quando existem arquivos MAP. Neste aplicativo a confirmação permite ler a seleção no próprio navegador. O editor não envia os arquivos para um servidor.

- **Pelo diretório Data**. Na barra de caminho, clique em Data, um nível acima de World1. Confirme **Fazer upload**. No editor escolha o arquivo desejado em **Mapas e itens** e clique em **Carregar**.
- **Por duas pastas**. Selecione `samples\Data\World1` e confirme. Se houver mais de um mapa, escolha o desejado e clique em **Carregar**. Quando aparecer **Selecionar Object1**, escolha `samples\Data\Object1` no mesmo projeto e confirme. O programa retoma o MAP selecionado. Para World2 ele pede Object2, e assim sucessivamente. Verifique se os dois diretórios pertencem ao mesmo conjunto de dados. O navegador não revela o caminho absoluto dos pais.
- **Por arquivo**. Em **Abrir**, escolha um MAP aberto. Se o cabeçalho for aceito, clique em **Selecionar Data** e indique a pasta que contém World1 e Object1. O programa confere o nome, o mundo e os bytes do MAP antes de continuar. Para selecionar somente World1 neste passo, confirme depois o diretório de modelos.
- **Se aparecer Falha**. Confira o nome e o motivo no painel Diagnóstico. Uma entrada de formato desconhecido continua incompatível mesmo com as duas pastas. A cena anterior permanece até a nova carga. Confira o título da cena antes de exportar.

## Outros mundos e itens na versão 1.1.2

Na dúvida, selecione **Data / Pasta** e confirme **Data**. Assim o programa vê WorldN, ObjectN e Item do mesmo projeto. Escolha **World2/Terrain.map** e clique em **Carregar**. Confira o caminho que aparece sobre a cena, a quantidade de objetos e o diagnóstico. Se existir **World2/Terrain2.map**, esse arquivo usa **Terrain2.obj**. Os resultados podem ser diferentes mesmo quando as duas superfícies são idênticas.

- O MAP compacto não informa o mundo. A pasta determina o par. Se um MAP aberto ou OBJ contiver um índice explícito, ele deve concordar com a pasta. Com **Abrir** e um MAP avulso, escolha Data quando solicitado. Em caso de duplicatas idênticas selecione só a WorldN correta e complete com ObjectN.
- Um BMD v10 avulso pode ser reencontrado pelo nome e pelos bytes. Escolha a pasta do item quando solicitado. BMD v12 continua fora do perfil. Para um objeto de mapa que compartilha imagens, o programa dá preferência à pasta ObjectN e procura em Item da mesma Data apenas se não encontrar a referência local. O diagnóstico lista as imagens compartilhadas. Confira o material.
- Se a abertura falhar, a cena anterior continua identificada. **Voltar à cena exibida** libera novamente a saída daquela cena. A seleção pendente e a prévia parcial bloqueiam **Exportar** e **Salvar projeto**.
- **Prévia parcial** indica que a leitura estrutural passou e faltam dependências. Consulte o painel Diagnóstico. Modelos ausentes têm um nó sem malha que preserva a transformação. Magenta sinaliza texturas ou pisos ausentes. Use **Baixar GLB parcial…** apenas para inspeção e confirme o aviso. O arquivo AWC-PARCIAL.glb inclui `extras.awcImport.incomplete` e `extras.awcImport.missing`. Para gerar o pacote final complete os recursos e selecione Data outra vez. CLI e MCP exigem os recursos desde a carga. Arquivos inválidos, tabelas ausentes e versões incompatíveis continuam bloqueados.
- Em cenas grandes use **Piso 1K** para a primeira inspeção. O limite abrange até 100.000 nós, incluindo ossos e auxiliares. A fluidez depende da GPU e da memória.

## Seletor direto do Windows

Com Node.js 22 ou superior no PATH, abra `AbrirMapaOuItem.cmd`. Ele usa a janela de arquivos do Windows PowerShell e procura as dependências adjacentes. Selecione um MAP ou BMD próprio. A ferramenta exporta a cena inicial, grava os diagnósticos e abre `preview.html` no navegador padrão. Cada execução usa uma pasta nova em `%USERPROFILE%\AetherWorldConverter\Exportacoes`. Se editar a prévia, exporte de novo para incorporar as alterações. O seletor nativo requer avaliação no Windows.

**Limite do exemplo do print**. `World1/EncTerrain1.map` do acervo não tem o cabeçalho do perfil suportado. A seleção falha explicitamente. AWC não abre outro arquivo em seu lugar. Os arquivos `Terrain.map` e `Terrain.obj` sem prefixo são entradas distintas. A compatibilidade visual desse acervo não foi testada. Uma cena completa da versão do print continua pendente. Não há importação de conteúdo protegido ou reconstrução do nível comercial.

## Arquivos que o leitor espera

| Entrada | Relações e convenções do perfil | Tratamento |
|---|---|---|
| `Data/WorldN/Nome.map` | 3 blocos de 65.536 bytes após versão 0 isolada ou versão 0 seguida de N−1. | Duas camadas e intensidade, 255 indica camada superior ausente. |
| `Data/WorldN/Nome.obj` | Mesmo nome-base. Versão 0 isolada ou seguida de N−1, quantidade de registros e 30 bytes por instância. | Tipo, XYZ, ângulos em graus e escala. Tabela binária, distinguida do Wavefront textual. |
| `TerrainHeight.ozb` ou `.bmp` | BMP indexado de 8 bits, sem compressão, 256². Campo de altura em ordem de armazenamento. | Malha de 256 m por lado, passo vertical assumido de 1,5 cm, borda repetida. Sem Landscape. |
| Pisos e iluminação | `TileGrass01`, `TileGround01` e outras famílias de `tileName` no código. `TerrainLight` é opcional. | Cor composta com a luz em 1K, 2K ou 4K. A conversão reduz resolução por célula e perde a separação das camadas na malha. |
| `Data/ObjectN` | `Object01.bmd` corresponde ao tipo 0 e assim por diante. World1 também consulta a tabela de nomes de `objectFiles`. | Reutiliza malha, materiais e texturas. Rig próprio por instância animada. Um tipo sem modelo bloqueia a conversão. |
| `Item/*.bmd` ou BMD individual | Perfil aberto v10, pequenas estruturas binárias, índices de vértices, normais, UV, faces triangulares ou quadrangulares, ossos, posições e rotações por ação. | Instância independente. Pose de repouso da primeira ação. Um osso por vértice. Nomes de ossos originais nos metadados. |
| Textura junto ao BMD | JPG procura OZJ, JPG e PNG. TGA procura OZT, TGA e PNG. Resolução sem diferenciar caixa, ambiguidades bloqueadas. | OZJ com JPEG a partir do byte 24, OZT com TGA a partir do byte 4. Cores sRGB. Transparência inferida pelos pixels. |

O eixo vertical passa de Z para Y e o sistema converte centímetros para metros por `(x,z,-y) × 0,01`. Nomes de arquivos são resolvidos dentro do escopo autorizado. AWC rejeita formatos desconhecidos, arquivos truncados, dependências obrigatórias ausentes e referências incompatíveis. A lista de pares gerada por scan é só inventário.

## Animações e fidelidade

O leitor preserva as ações internas suportadas como clipes separados. Na visualização geral, roda a primeira ação por modelo BMD. Para avaliar cada uma, selecione-a individualmente. A exportação inclui as demais mesmo quando o visor está pausado. A mesma ação de uma malha compartilhada reúne os canais de cada cópia. A edição de posição de uma instância animada move a raiz do seu esqueleto.

Uma única pose sem movimento não cria um clipe artificial. Objetos estáticos em mapas usam geometria na pose inicial. O item avulso mantém seu esqueleto disponível. Se a origem não contém osso próprio, o programa não cria um rig de personagem. Não estão implementados retarget, vínculo a um personagem externo, velocidades determinadas por lógica do jogo, animações externas de água ou vegetação, partículas, ATT, colisão ou navegação prontas. As trilhas de translação bloqueada ficam no manifesto e não geram root motion. Repetição e taxa de 24 Hz são suposições configuráveis quanto à taxa. Uma ação de pose única pode ter duração zero. Não há conversão para FBX ou USD.

Para a CLI e o MCP, defina `AWC_BMD_FPS` de 1 a 120 e `AWC_TILE_QUALITY` em 4, 8 ou 16 texels por célula antes de iniciar o processo. Valores padrão de 24 e 16. Os limites incluem 128 MiB de entrada agregada, 2.048 arquivos lidos na CLI, 100 mil nós, 16 megapixels por imagem e 128 MiB no GLB. Reduza a qualidade do piso se o uso de memória for alto. O editor não mede fidelidade automática em relação ao jogo.

## Exemplos reproduzíveis

No PowerShell do pacote, execute uma linha por vez com destinos ainda inexistentes.

```powershell
node .\awc.mjs preview ".\samples\Data\World1\Terrain.map" ".\TesteMapa"
node .\awc.mjs gltf ".\samples\Data\Item\AsasDeGeada.bmd" ".\TesteAsas"
node .\awc.mjs verify ".\TesteAsas"
```

Os exemplos desta pasta vieram dos geradores `tests/legacy-fixture.mjs` e `tests/wing-fixture.mjs`. Os nomes Tree01 e Stone01 exercitam a tabela de tipos. Representam uma bandeira e uma placa geométrica originais. Nenhuma parte do mapa de referência é necessária. Confira a lista completa de testes em [MISSAO_AGENTE_MCP.md](../MISSAO_AGENTE_MCP.md).

