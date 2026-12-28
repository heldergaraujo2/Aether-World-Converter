# AWC 1.3.0 para mapas e itens

## Compatibilidade e malhas

Selecione **Data / Pasta** e autorize a pasta Data completa de um único projeto. Abra o MAP com o nome exato e confira o título da cena. O piso precisa das camadas e alturas em WorldN. Cada objeto requer também um registro de posição legível e uma malha em ObjectN. Alterar o formato da textura só muda a superfície de uma malha existente.

### Associações autorizadas

Trabalhe numa cópia isolada de recursos próprios ou licenciados. Os sufixos abaixo identificam arquivos independentes fornecidos por quem possui o modelo ou o mapa. Renomear um original incompatível conserva o mesmo conteúdo e não o torna legível.

| Seleção | Recurso aberto associado na mesma pasta | Resultado |
|---|---|---|
| Object34/Object01.bmd versão 12 | Object01.awc.bmd v10 ou Object01.awc.glb autocontido | Uma associação para todas as posições daquele tipo |
| Item/Vela.bmd versão 12 | Vela.awc.bmd v10 ou Vela.awc.glb autocontido | Modelo individual com as ações do arquivo aberto |
| World34/EncTerrain34.map | EncTerrain34.awc.map e EncTerrain34.awc.obj em perfil aberto v0 | Camadas e poses do par fornecido, com validação dos índices de mundo disponíveis |

O original v10 tem prioridade. Para v12, o companheiro v10 precede o GLB. Tipos sem arquivo original também aceitam um companheiro com o nome esperado pelo mapa. Para EncTerrain, um par com sufixo .awc tem prioridade quando fornecido. A falta de uma das metades impede o uso de um par misto. Sem o par, o leitor exige o perfil aberto no próprio arquivo escolhido e o OBJ com o mesmo nome-base. Terrain.map e EncTerrainN.map são seleções independentes. O aplicativo não possui leitor nativo para os corpos protegidos. A associação não recupera conteúdo ausente, nem precisa de chaves ou de binários do cliente.

Confira o estado em manifest.json e as associações em source.replacements. Um recurso associado bem-sucedido deixa o estado substituted quando as demais dependências estão resolvidas. Em caso de pendências confira missing, openCompanions e positions em pendencias.json. A seleção de um arquivo avulso no navegador não concede acesso a arquivos vizinhos. Use a pasta completa e recarregue depois de acrescentar recursos.

### Posições e memória

O modo parcial isola NaN, infinito, valores XYZ ou rotações acima de 10⁹ em módulo, escala com módulo fora do intervalo aberto de 0,000001 a 1.000 e tipo a partir de 10.000. O original fica intacto. invalidPlacements traz índice a partir de zero, ID a partir de um, tipo, campos e valores. Valores não finitos ficam nulos. A posição inválida é omitida sem deslocar os IDs seguintes. O modo estrito recusa a tabela com transformações inválidas. Erro estrutural de tamanho ou mundo continua bloqueante nos dois modos.

O teto permanece em 100.000 nós. Na previsão de excesso, a conversão BMD em mapas preserva as juntas vinculadas a vértices e todos os seus ancestrais. Juntas de acessórios fora dessas cadeias podem ser removidas. Confira prunedJoints. Se faltar espaço mesmo assim, o modo parcial distribui os esqueletos por tipo e usa a pose de repouso nas ocorrências excedentes. Cada uma conserva o ID, a malha e a transformação. Confira rigBudget, as pendências de tipo rigBudget e restPose nos nós. Para exigir todos os movimentos use o modo estrito. Itens avulsos mantêm o esqueleto.

### Piso, altura e recortes

O piso usa filtro de área para reduzir texturas compatíveis, composição das camadas e interpolação bilinear de TerrainLight. Descontinuidades já gravadas nas camadas de origem podem continuar visíveis. A grade do visor é independente da imagem exportada. Compare as vistas com o botão **Grade** desligado.

A altura usa índices de 8 bits ou luminância em RGB555, BGR24 e BGRA32, na ordem de armazenamento. A variante uniforme com 66.620 bytes só é aceita com a assinatura, dimensões, deslocamento, tamanho declarado e repetição integral esperados. Um RGB incompleto com amostras divergentes é rejeitado. A altura constante e a luminância são interpretações a conferir no projeto de origem.

Em **Fundo preto em objetos**, teste **Detectar bordas pretas** e recarregue. Se uma superfície escura legítima ficar recortada, escolha **Manter original**. **Remover preto (todos)** é um ajuste global para imagens opacas e pode apagar detalhes. A regra por imagem tem prioridade. A textura precisa do nome real e da extensão. O exemplo abaixo pode ser integrado ao perfil Terrain.awc.json, preservando zones e effects.

~~~json
{
  "format": "awc-world/1",
  "textureAlpha": {
    "Folha.ozj": "black",
    "Ferro.png": "keep",
    "Brilho.jpg": "auto"
  }
}
~~~

O alfa já presente tem prioridade. TGA true-color 24/32 e cinza 8/16 aceitam dados crus e RLE. OZT usa TGA após quatro bytes. A estimativa automática exige bordas quase todas pretas e uma área clara interna. Os recortes são incorporados em PNG no GLB. Efeitos aditivos e shaders próprios ainda exigem revisão no destino.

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

## Outros mundos e itens na versão 1.3.0

Na dúvida, selecione **Data / Pasta** e confirme **Data**. Assim o programa vê WorldN, ObjectN e Item do mesmo projeto. Escolha **World2/Terrain.map** e clique em **Carregar**. Confira o caminho que aparece sobre a cena, a quantidade de objetos e o diagnóstico. Se existir **World2/Terrain2.map**, esse arquivo usa **Terrain2.obj**. Os resultados podem ser diferentes mesmo quando as duas superfícies são idênticas.

- O MAP compacto não informa o mundo. A pasta determina o par. Se um MAP aberto ou OBJ contiver um índice explícito, ele deve concordar com a pasta. Com **Abrir** e um MAP avulso, escolha Data quando solicitado. Em caso de duplicatas idênticas selecione só a WorldN correta e complete com ObjectN.
- Um BMD v10 avulso pode ser reencontrado pelo nome e pelos bytes. Escolha a pasta do item quando solicitado. Para v12, selecione a pasta completa com o recurso aberto associado. Para um objeto de mapa que compartilha imagens, o programa dá preferência à pasta ObjectN e procura em Item da mesma Data apenas se não encontrar a referência local. O diagnóstico lista as imagens compartilhadas. Confira o material.
- Se a abertura falhar, a cena anterior continua identificada. **Voltar à cena exibida** libera novamente sua saída. Confira o título antes de exportar. Uma seleção ainda pendente impede exportar a cena errada.
- **Prévia parcial** indica que foi possível ler a estrutura da cena com pendências. A versão 1.3.0 permite salvar o projeto de trabalho com essas informações e exportar mediante confirmação.
- Em cenas grandes use **Piso 1K** para a primeira inspeção. O limite abrange até 100.000 nós, incluindo ossos e auxiliares. A fluidez depende da GPU e da memória.

## Pacote parcial e substituições

1. Selecione a pasta Data com conteúdo próprio ou autorizado e carregue o MAP aberto. Confira o nome sobre a cena. Um modelo ausente ou com cabeçalho incompatível deixa um marcador na posição original. Texturas indisponíveis aparecem em magenta. Se a abertura inteira falhar, corrija a entrada estrutural indicada no diagnóstico.
2. Para conferir os arquivos e tipos afetados use **Baixar relatório**. Em **Pendências** escolha um tipo, clique em **Substituir modelo** e selecione um único GLB autocontido. Também são aceitos glTF com BIN e imagens, BMD v10 com texturas ou OBJ Wavefront com MTL e imagens. Selecione os auxiliares na mesma janela e pasta. Prefira GLB para modelos com esqueleto e ações. A origem do modelo, os eixos e a escala em metros precisam corresponder ao objeto esperado.
3. Confirme a aplicação em todas as posições do tipo. A hierarquia, as juntas e os canais do modelo escolhido são associados a cada posição. Malhas e materiais são compartilhados. Use desfazer/refazer para revisar. Para texturas faltantes, complete a pasta e selecione novamente os dados. Salve o projeto para reter trocas manuais.
4. Mesmo com pendências, selecione **Pacote Unreal** e clique em **Exportar parcial**. Confirme o aviso. **GLB + glTF (ZIP)** inclui também scene.gltf e scene.bin. **Somente GLB** omite os relatórios externos.
5. Extraia o ZIP parcial. `scene.glb` contém a cena disponível, `manifest.json` lista instâncias e animações, `report.json` detalha validações e `pendencias.json` registra os tipos, recursos, posições sem malha e trocas. Os nomes dos estados são `partial` com pendências, `substituted` com trocas sem pendências restantes e `complete` sem essas ocorrências no perfil suportado. Nenhum estado atesta fidelidade ou reprodução na Unreal.

Um BMD v12 sem recurso aberto associado não abre diretamente. Dentro de mapas ele é identificado pela assinatura e versão e fica disponível para substituição. Essa operação usa as ações do modelo fornecido. Não há recuperação das ações de um original indisponível. Os limites de tamanho, erros de leitura, caminhos ambíguos, modelos sem pasta de origem e estruturas de mapa incompatíveis ainda podem interromper a abertura.

## Efeitos e regiões de terreno

**Animar água (estimativa)** antes de carregar o mapa aplica uma superfície adicional sobre as células de piso 5 que participam da composição. A animação move as coordenadas UV da textura existente em um ciclo de oito segundos. Essa opção vem desligada. A superfície de fundo mantém a composição estática. Não são simuladas ondas físicas, partículas ou regras originais de scripts.

Opcionalmente, junto a `Terrain.map` coloque `Terrain.awc.json` com o perfil autoral abaixo. Para `Terrain2.map` o nome é `Terrain2.awc.json`.

```json
{
  "format": "awc-world/1",
  "zones": [{"x": 40, "y": 30, "width": 8, "height": 4, "navigation": "block", "collision": "complex"}],
  "effects": [{"tile": 5, "cycles": [1, 0], "seconds": 8, "opacity": 0.45, "glow": 0.1}]
}
```

A grade usa índices de coluna e linha do MAP de 0 a 255. Até 64 retângulos sem sobreposição separam malhas do terreno e gravam os metadados de navegação (`inherit`, `block` ou `ignore`) e colisão (`inherit`, `none`, `simple` ou `complex`). Ainda é preciso aplicar as políticas no destino. Até oito efeitos definidos por tile controlam repetição horizontal e vertical inteira, duração, opacidade e pulso de emissão. Cada perfil explícito tem prioridade sobre a estimativa no mesmo tile. AWC cria canais de material no GLB. Confira o suporte no destino e use o manifesto para reconstruir as curvas quando necessário. A leitura automática de ATT e da lógica de cliente continua pendente.

## Seletor direto do Windows

Com Node.js 22 ou superior no PATH, abra `AbrirMapaOuItem.cmd`. Ele usa a janela de arquivos do Windows PowerShell e procura as dependências adjacentes. Selecione um MAP ou BMD próprio. A ferramenta exporta a cena inicial, grava os diagnósticos e abre `preview.html` no navegador padrão. Cada execução usa uma pasta nova em `%USERPROFILE%\AetherWorldConverter\Exportacoes`. Se editar a prévia, exporte de novo para incorporar as alterações. O seletor nativo requer avaliação no Windows.

**Limite do exemplo do print**. `World1/EncTerrain1.map` do acervo não tem o cabeçalho do perfil suportado. A seleção sem o par aberto associado falha explicitamente. AWC não abre outro arquivo em seu lugar. Os arquivos `Terrain.map` e `Terrain.obj` sem prefixo são entradas distintas. A compatibilidade visual desse acervo não foi testada. Uma cena completa da versão do print continua pendente. Não há importação de conteúdo protegido ou reconstrução do nível comercial.

## Arquivos que o leitor espera

| Entrada | Relações e convenções do perfil | Tratamento |
|---|---|---|
| `Data/WorldN/Nome.map` | 3 blocos de 65.536 bytes após versão 0 isolada ou versão 0 seguida de N−1. | Duas camadas e intensidade, 255 indica camada superior ausente. |
| `Data/WorldN/Nome.obj` | Mesmo nome-base. Versão 0 isolada ou seguida de N−1, quantidade de registros e 30 bytes por instância. | Tipo, XYZ, ângulos em graus e escala. Tabela binária, distinguida do Wavefront textual. |
| `TerrainHeight.ozb` ou `.bmp` | BMP 8, 16, 24 ou 32 bits, sem compressão, 256². Campo de altura em ordem de armazenamento. | Malha de 256 m por lado, passo vertical assumido de 1,5 cm, borda repetida. Sem Landscape. |
| Pisos e iluminação | `TileGrass01`, `TileGround01` e outras famílias de `tileName` no código. `TerrainLight` é opcional. | Cor composta com luz bilinear em 1K, 2K ou 4K. A conversão reduz resolução por célula e perde a separação das camadas na malha. |
| `Data/ObjectN` | `Object01.bmd` corresponde ao tipo 0 e assim por diante. World1 também consulta a tabela de nomes de `objectFiles`. | Reutiliza malha, materiais e texturas. Rig próprio por instância animada. Um tipo sem modelo gera marcadores em modo parcial e bloqueia o modo estrito. |
| `Item/*.bmd` ou BMD individual | Perfil aberto v10, pequenas estruturas binárias, índices de vértices, normais, UV, faces triangulares ou quadrangulares, ossos, posições e rotações por ação. | Instância independente. Pose de repouso da primeira ação. Um osso por vértice. Nomes de ossos originais nos metadados. |
| Textura junto ao BMD | JPG prioriza OZJ e TGA prioriza OZT. Quando faltam, procura extensões alternativas de mesmo nome. Resolução sem diferenciar caixa, ambiguidades bloqueadas. | OZJ com JPEG a partir do byte 24, OZT com TGA a partir do byte 4. Cores sRGB. Transparência inferida pelos pixels. |

O eixo vertical passa de Z para Y e o sistema converte centímetros para metros por `(x,z,-y) × 0,01`. Nomes de arquivos são resolvidos dentro do escopo autorizado. A abertura estrita exige dependências compatíveis. No modo parcial o MAP, a tabela de objetos e a altura ainda precisam ser válidos. A lista de pares gerada por scan é só inventário.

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

