# Como criar mapas 3D para o Aether World Converter e a Unreal

**Age of Aether · Manual de autoria para artistas, desenvolvedores e agentes**

Este guia acompanha o AWC 1.3.0 na branch [awc/mission-01](https://github.com/heldergaraujo2/Aether-World-Converter/tree/awc/mission-01). O destino de testes é o Unreal Editor 5.9 em um projeto AWCLab isolado. Confira a versão instalada antes de usar limites ou comandos em outra revisão.

**Resultado esperado.** O jogador reconhece o tema do lugar, entende por onde seguir e consegue percorrer o cenário. O autor recebe uma cena editável, um arquivo 3D autocontido para abrir no AWC, um pacote verificado para a Unreal e um registro dos testes realizados.

## 1. Comando completo para um novo chat

Copie o bloco inteiro. Substitua somente o pedido entre colchetes.

```text
Você é responsável pela criação do próximo mapa 3D autoral de Age of Aether. Meu pedido é [nome, tema, referências, tamanho ou tempo de travessia e o que desejo aprovar primeiro].

O AWC é o Aether World Converter, nosso visualizador, editor, validador e exportador de cenas 3D. Consulte o repositório https://github.com/heldergaraujo2/Aether-World-Converter na branch awc/mission-01. Leia docs/MANUAL_CRIACAO_MAPAS_AWC.md por inteiro. Consulte também AGENTS.md, README.md, docs/FORMATO.md, docs/MCP.md e docs/GUIA_UNREAL_5_9.md. Preserve o conversor e os projetos existentes. Não publique nada sem meu pedido.

Se eu pedir uma imagem para aprovação, pesquise referências visuais e funcionais, crie uma única imagem conceitual da área principal na perspectiva de jogo e aguarde minha aprovação antes de modelar. Se eu já tiver aprovado o conceito, prossiga a partir dele. Mantenha o estilo medieval fantástico semirrealista, sóbrio, com materiais convincentes e leitura clara de MMORPG isométrico. Evite aparência cartoon, brilho excessivo e detalhes caros sem benefício visual. Crie arquitetura, traçado, malhas e texturas próprios.

Use o método do Icarus II animado. Planeje a escala em metros, rotas, entrada, serviços, áreas de combate, colisão e custo de renderização. Modele em Blender ou por código. Crie malhas 3D reais, UVs, normais, materiais PBR, texturas incorporadas, identificadores estáveis e animações em loop adequadas ao tema. Adapte a geografia à região solicitada. Não reaproveite automaticamente ilhas, pontes ou símbolos de outro cenário.

Entregue o GLB independente para abrir no AWC, fonte editável, prévias da cena real, planta com rotas, colisão auxiliar quando útil e pacote Unreal completo gerado pelo AWC com scene.glb, manifest.json e report.json. Confira a reprodução simultânea no AWC e, se necessário, gere uma versão com um ciclo unificado para a Unreal. Valide as duas versões, verifique o pacote e compare geometria, materiais e animações.

Use o MCP AetherWorldConverter quando disponível e a CLI local como alternativa. Com acesso ao AWCLab autorizado, teste a importação, reabertura e Play In Editor. Sem esse acesso, entregue uma missão completa para o agente do meu PC realizar os testes pendentes. Separe resultados medidos, estimativas e etapas não executadas. Informe como abrir os arquivos. Não confunda um conceito visual com a entrega de um mapa 3D.
```

## 2. O papel de cada ferramenta

| Etapa | Ferramenta e responsabilidade | Evidência |
| --- | --- | --- |
| Conceito | Pesquisa e direção de arte definem identidade, escala e composição | Imagem aprovada se solicitada |
| Autoria | Blender ou gerador procedural cria malhas, UVs, texturas, pivôs e animações | Arquivo editável ou código com insumos |
| Inspeção | O AWC mostra a cena em WebGL, hierarquia, materiais, transformações e clipes | Prévia real, contagens e diagnóstico |
| Conversão | A interface, a CLI ou o MCP executam o fluxo do AWC | Pacote verificado e seu SHA-256 |
| Integração | O Interchange cria os recursos e o nível no editor | Recibo, inspeção e reabertura |
| Jogo | A Unreal executa personagem, câmera, navegação e lógica | Teste em Play In Editor, abreviado PIE |

Para um cenário novo, comece pelo **GLB autocontido em glTF 2.0**. Ele pode ser criado sem arquivos World, Object, BMD ou EncTerrain. O fluxo legado atende aos perfis que a versão instalada efetivamente aceita. Consulte [Mapas e itens](https://github.com/heldergaraujo2/Aether-World-Converter/blob/awc/mission-01/docs/MAPAS_E_ITENS.md) se houver recursos compatíveis a importar.

O arquivo de projeto `.aether-scene.json` é útil para salvar ajustes do editor. Conserve também a fonte de modelagem e o GLB. Um terreno de altura é útil para superfícies contínuas. Pontes, cavernas, interiores e pisos sobrepostos precisam de geometria própria.

## 3. Pesquisa e aprovação visual

1. Levante referências de três escalas. Use uma planta para entender deslocamentos, capturas isométricas para entender o enquadramento e vistas próximas para ler materiais e proporções. Registre os links e a versão de cada referência.
2. Liste o que torna o local reconhecível. Separe elementos observados, interpretações do artista e invenções novas. Compare versões quando as imagens divergirem. Priorize a edição solicitada.
3. Proponha uma identidade própria. Reaproveite a função dos marcos e as sensações de escala, luz e percurso. Crie os modelos e o traçado do novo mundo com recursos autorais ou licenciados.
4. Quando o pedido exigir aprovação, mostre uma imagem larga da área principal. Enquadre entrada, marco dominante, pelo menos uma saída e espaço livre para circular. Inclua uma referência de escala humana discreta. Identifique a imagem como conceito.
5. **Pare nessa etapa até a aprovação solicitada.** Registre o que foi aprovado e qualquer correção pedida. A partir daí, mantenha a paleta, os marcos e a composição durante a modelagem.

### Direção de arte por ambiente

| Ambiente | Silhueta e materiais | Movimento e custo |
| --- | --- | --- |
| Floresta élfica | Árvores antigas com raízes expostas, oficinas de madeira entalhada, lajes úmidas, folhagem verde-oliva, bronze patinado e pequenas flores | Movimento concentrado nas extremidades dos galhos, água rasa e poucos pontos de luz. Preserve janelas de visão sobre as rotas |
| Cidade inicial | Praça de encontro, portão reconhecível, muralha, telhados inclinados, pedra e madeira com desgaste localizado | Bandeiras, braseiros, rodas e sombras estáveis na rota principal. Reutilize módulos de fachada |
| Reino aéreo | Recortes verticais, penhascos invertidos, passarelas, pórticos e um monumento legível à distância | Separe o terreno estável de rochas flutuantes, tecidos e anéis móveis. Use camadas de névoa com moderação |
| Ruína ou masmorra | Corredores de largura variável, colunas quebradas, metal oxidado e marcas de umidade | Portas e mecanismos com pivôs funcionais. Use oclusão e limite luzes dinâmicas sobrepostas |
| Neve ou deserto | Relevo amplo, caminhos em contraste suave, rocha exposta e um marco visível no horizonte | Vento baixo e efeitos localizados. Evite cobrir a tela com transparência |

**Padrão visual.** Procure fantasia medieval semirrealista. Construa os materiais em escala física. Dê espessura às peças, faça chanfros onde a luz alcança, varie rugosidade e sujeira conforme o uso. Sustente o peso aparente com vigas, suportes e fundações. Reserve saturação e emissão para marcos, forjas, portais ou efeitos mágicos. Evite contornos desenhados, proporções de brinquedo, cores fluorescentes por toda parte e superfícies de plástico.

**Teste de leitura.** Reduza a imagem ao tamanho de uma miniatura. O foco principal e o caminho de saída ainda devem ser reconhecíveis. Em vista próxima, confirme a altura de portas, degraus, bancadas e guarda-corpos. Use iluminação lateral para revelar volumes e sombra aberta para manter o piso visível.

## 4. Escala, planta e jogabilidade

Defina primeiro quanto tempo uma travessia deve levar. Meça a velocidade do personagem do projeto. Multiplique a velocidade em metros por segundo pelo tempo de caminhada em segundos para obter o comprimento aproximado da rota. A 5 m/s, 90 segundos correspondem a 450 m de caminho. Essa é uma hipótese de projeto, não uma medição do personagem.

Se um mapa anterior pareceu pequeno, aumente a distância útil entre atividades, inclua rotas secundárias e crie regiões com função própria. Mantenha a escala de portas, personagens e utensílios. Aumentar tudo por um único fator também aumenta escadas, bancadas e a distância de interação.

Antes de detalhar, desenhe uma planta orientada e marque os seguintes pontos.

- Ponto de entrada, retorno e reaparecimento, com posição, altura e direção inicial.
- Área de encontro, armazenamento, vendedores, oficina, saídas e locais de interação quando fizerem sentido para o tema.
- Rotas principal e alternativa, atalhos, travessias, gargalos e caminho de volta. Distinga visualmente área segura e zona de combate.
- Limites, água, áreas de queda, volumes de recuperação e locais onde a câmera pode ficar presa.
- Posições previstas de NPCs, portais, encontros e objetos interativos. Um marcador visual precisa de código ou Blueprint próprio para se tornar funcional.

Comece com uma maquete de volumes simples. Compare a escala com uma régua de 2 m e com a cápsula real do jogo. Dimensione a rota para o diâmetro da cápsula, margem lateral, quantidade de jogadores e largura dos grupos inimigos. Confira o percurso nos dois sentidos e meça as inclinações. Em rampas, calcule o ângulo com `atan2(desnível, distância horizontal)` e compare com a configuração de caminhada do personagem.

Para a câmera isométrica, teste rotações, aproximação máxima, zoom distante e clique atrás das copas. Deixe as partes altas em peças separadas para permitir que o jogo esconda ou atenue o que bloquear o avatar. Para movimentação por clique, valide também se a seleção atinge o chão navegável.

## 5. Construção de uma cena leve

### Organize a autoria

- Separe piso, estrutura, vegetação, decoração, efeitos, peças animadas e colisão auxiliar em coleções de trabalho. Exporte somente o que pertence ao mapa.
- Modele uma peça reutilizável no seu espaço local. Posicione o pivô de uma porta na dobradiça, o de uma roda no eixo, o de uma árvore na raiz e o de uma bandeira na barra de suporte.
- Reutilize a mesma malha e os materiais para objetos repetidos. Dê uma transformação e um ID estável a cada posicionamento. Em objetos animados, confirme a atuação independente em várias cópias.
- Faça o mundo em setores quando necessário. Mantenha origem, eixos, escala, IDs e pontos de encaixe comuns. Registre os limites de cada setor e teste as costuras. Cada GLB deve abrir por conta própria.
- Separe colisores simples dos detalhes visuais. Desative a colisão de faíscas, folhas, tecidos e névoa. Teste portas e pontes na posição real de uso.

### Distribua o detalhe conforme a câmera

Comece com texturas compartilhadas de 512 ou 1.024 pixels para peças repetidas. Reserve 2.048 pixels para um marco quando uma comparação visual justificar o custo. Esses valores são sugestões iniciais. Use atlas onde houver compatibilidade de material e resolução. Evite uma textura grande exclusiva por árvore ou pedra.

Um piso pode ter vegetação rasteira e desgaste por cima de uma textura contínua. Mantenha a mesma escala de UV entre módulos, misture transições e varie elementos secundários para disfarçar a repetição. Use geometria para mudar silhuetas. Guarde detalhes finos para mapas normais e de rugosidade.

| Custo observado | Primeira tentativa | Como conferir |
| --- | --- | --- |
| Muitas chamadas de desenho | Compartilhar materiais, reduzir seções e testar instanciamento no destino | Comparar chamadas e tempo de quadro na mesma vista |
| GPU lenta sob árvores | Folhas com recorte de alfa, menos camadas, sombras seletivas e níveis de detalhe | Repetir a rota sob as copas e observar o custo de transparência |
| Memória alta | Reutilizar imagens e reduzir texturas distantes | Medir memória de texturas e pico durante abertura |
| Tempo alto de animação | Animar partes visíveis e restringir canais e ossos desnecessários | Comparar a mesma cena parada e em movimento |
| GLB pesado | Reduzir dados redundantes, repetições de imagem e chaves sem movimento | Comparar tamanho e tempo de carregamento antes e depois |

Meça no computador alvo, com resolução, qualidade, câmera e percurso constantes. Registre tamanho do GLB, triângulos únicos e instanciados, nós, materiais, texturas, canais, memória e tempos de CPU e GPU. Se a meta for 60 FPS, o orçamento é de aproximadamente 16,7 ms por quadro. Identifique a vista mais cara e registre quedas. Um arquivo comprimido pequeno ainda pode ocupar muita memória depois de aberto.

Na Unreal, avalie níveis de detalhe, instâncias agrupadas e carregamento por região conforme as medições. Confira os recursos realmente criados pelo importador. O AWC não configura automaticamente HISM, World Partition, NavMesh, Landscape ou todas as opções de renderização.

## 6. Contrato do GLB para o AWC 1.3.0

| Item | Regra prática |
| --- | --- |
| Cena | Um GLB 2.0 autocontido, uma cena, geometria triangular, buffers e imagens internos. Sem dependências de rede |
| Coordenadas | Metros, sistema destro, eixo Y para cima no glTF. No gerador Z para cima, a conversão usada foi (x, y, z) → (x, z, −y). O exportador do Blender com Y para cima já efetua a conversão |
| Hierarquia | Sem ciclos, nós órfãos ou dois pais para o mesmo nó. Cada ID é único, de 1 a 64 caracteres, com letras ASCII, números, hífen ou sublinhado |
| Transformação | Translação, rotação por quaternion XYZW normalizado e escala diferente de zero. Para nós animados use TRS. Não misture matriz e TRS no mesmo nó |
| Malha | Posições válidas, limites corretos, índices dentro do intervalo, orientação coerente, normais e coordenadas UV para cada textura usada |
| Materiais | Cor base em sRGB, normal e dados físicos em espaço linear. Gere tangentes para mapas normais e confira a orientação do canal verde no destino |
| Imagens | JPEG para superfícies opacas ou PNG quando houver alfa. Inclua os arquivos nos bufferViews. Evite depender de compressão de geometria ou extensões obrigatórias sem suporte |
| Transparência | OPAQUE para opacos, MASK com corte ajustado para folhas e grades, BLEND para transparência contínua. Inspecione contra fundos claro e escuro |
| Limites da revisão | Constante binária de 128 MiB, até 100.000 nós. O núcleo verifica dimensões por imagem de até 8.192 por eixo e 16.777.216 pixels no total. O decodificador JPEG tem limite próprio de 16 MP. Deixe margem para exportação |

Verifique a versão de [scene.mjs](https://github.com/heldergaraujo2/Aether-World-Converter/blob/awc/mission-01/app/core/scene.mjs), [validation.mjs](https://github.com/heldergaraujo2/Aether-World-Converter/blob/awc/mission-01/app/core/validation.mjs) e [codec.mjs](https://github.com/heldergaraujo2/Aether-World-Converter/blob/awc/mission-01/app/core/codec.mjs). Os limites de aceitação do arquivo não garantem desempenho.

### Exemplo de nó

O trecho ilustra um nó em um documento glTF que já contém uma malha no índice 0.

```json
{
  "name": "Ponte_Norte_01",
  "mesh": 0,
  "translation": [10, 2, -18],
  "rotation": [0, 0, 0, 1],
  "scale": [1, 1, 1],
  "extras": {
    "awc": {
      "id": "Ponte_Norte_01",
      "displayName": "Ponte norte 01",
      "visible": true,
      "collision": "complex",
      "navigation": "inherit"
    }
  }
}
```

O AWC pode atribuir IDs por ordem quando faltarem. Para manter a identidade entre revisões, forneça IDs estáveis na origem. Em `collision`, os valores aceitos são `none`, `simple`, `complex` e `inherit`. Em `navigation`, use `inherit`, `block` ou `ignore`. Essas informações orientam a integração. Confira o efeito físico no editor de destino.

## 7. Materiais, animação e ciclos

Comece com a cena parada. Teste uma cópia de cada elemento móvel antes de preencher o mapa. Deixe o caminho e a colisão estáveis, salvo mecânicas móveis especificamente planejadas.

| Elemento | Técnica recomendada | Erro a procurar |
| --- | --- | --- |
| Estandarte | Deformação por alvos de forma ou esqueleto. Mantenha o topo preso e propague ondas ao longo do tecido | Tecido atravessa o mastro ou só a primeira bandeira responde |
| Árvores | Peso crescente da raiz à copa. Varie fase e amplitude entre instâncias | Tronco desliza ou todo o bosque balança em sincronia perfeita |
| Engrenagens e cristais | Rotação e translação locais com pivô correto | Eixo deslocado, teleporte ou inversão na emenda do ciclo |
| Água e névoa | Movimento suave de superfície ou camadas limitadas. Preveja material equivalente na Unreal | Transparência fora de ordem, superfície atravessando o piso |
| Portal e emissão | Componentes rotativos, partículas econômicas e curva emissiva separada | Enfeite bloqueia a rota ou emissão fica estática após a importação |

Para um ciclo de 24 s a 24 quadros por segundo, reproduza os quadros 0 a 575. A amostra de fechamento no quadro 576 repete a pose inicial. Confira a velocidade dos dois lados da emenda, além da posição. Use amostragem menor para movimentos lentos quando a comparação visual permitir.

**Versão do AWC.** Separe clipes por função quando o usuário precisar inspecioná-los. No editor 1.3.0, a opção de reprodução conjunta considera `animation.extras.action` igual a 0 ou ausente. Evite que clipes simultâneos disputem a mesma propriedade do mesmo objeto. Dê nomes únicos aos filhos animados quando a reutilização de malha provocar vínculos ambíguos.

**Versão para importação.** Se o destino tocar apenas a primeira ação, gere uma variante com os canais simultâneos reunidos em um ciclo. Preserve as chaves e os tempos. Ao juntar os vetores de samplers, some a quantidade anterior ao índice de sampler de cada novo canal. Verifique durações, alvos repetidos e interpolação. Se dois clipes forem alternativas, mantenha-os separados. Compare o resultado em um segundo importador.

**Plano de contingência.** O AWC pode reproduzir curvas de material via KHR_animation_pointer e avisar que o destino precisa de conferência. Exporte também uma tabela com tempo em segundos e valores RGB lineares por material. Se o Interchange não reproduzir a curva, use os dados para orientar um material parametrizado na Unreal. Mantenha a evidência da diferença.

## 8. Exemplo executável de ponta a ponta

Use esta cena mínima para descobrir problemas de escala, IDs ou animação antes de criar um mapa grande. O script gera um piso de 12 por 8 m, uma coluna de 2 m e um cristal que sobe e desce. Ele foi testado no Blender 4.3.2, em processo separado, com o AWC 1.3.0.

Salve o bloco como `ProvaEscala.py` em uma pasta de trabalho. Execute pelo terminal em um processo novo do Blender. O script começa com uma cena vazia.

```python
import bpy
import sys
from pathlib import Path

destino = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
if destino.exists() or destino.suffix.lower() != ".glb":
    raise ValueError("Escolha um arquivo .glb novo")
destino.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.render.fps = 24
cena.frame_start, cena.frame_end = 0, 96
cena.unit_settings.system = "METRIC"

def peca(nome, pos, escala, cor, cristal=False):
    if cristal:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
    else:
        bpy.ops.mesh.primitive_cube_add(size=2)
    obj = bpy.context.object
    obj.name, obj.location, obj.scale = nome, pos, escala
    mat = bpy.data.materials.new(nome + "_mat")
    mat.diffuse_color = (*cor, 1.0)
    obj.data.materials.append(mat)
    obj["awc"] = {"id": nome, "visible": True,
                  "collision": "none" if cristal else "complex",
                  "navigation": "ignore" if cristal else "inherit"}
    return obj

peca("Piso_01", (0, 0, -0.1), (6, 4, 0.1), (0.23, 0.25, 0.26))
peca("Regua_2m", (-3, 0, 1), (0.25, 0.25, 1), (0.48, 0.3, 0.14))
gema = peca("Cristal_01", (1, 0, 2), (0.4, 0.4, 0.85),
            (0.06, 0.52, 0.67), True)
for quadro, z in [(0, 2.0), (48, 2.6), (96, 2.0)]:
    gema.location.z = z
    gema.keyframe_insert(data_path="location", frame=quadro)
cena.frame_set(0)
bpy.ops.export_scene.gltf(filepath=str(destino), export_format="GLB",
                          export_extras=True, export_animations=True,
                          export_yup=True)
```

Com o Blender no PATH e o terminal aberto na pasta do script, execute em PowerShell.

```powershell
blender --background --factory-startup --python-exit-code 1 --python ".\ProvaEscala.py" -- ".\Teste.glb"
```

Abra o resultado no AWC. Espere três instâncias, três materiais de cor sólida e um clipe de quatro segundos. O cristal sai da altura de 2 m, chega a 2,6 m e retorna. A contagem de texturas externas ou incorporadas é zero nesse exemplo. Para uma cena final, desenvolva as texturas e os marcos do ambiente escolhido.

## 9. Inspeção no visualizador

1. Abra o Aether World Converter pelo executável ou por `Aether.html` em um navegador com WebGL 2. Clique em **Abrir** e selecione apenas o GLB destinado à visualização.
2. Confirme o nome da nova cena, as contagens de instâncias, malhas e materiais e o resultado de **Validar**. Se uma abertura falhar, a cena anterior pode continuar na tela.
3. Arraste para orbitar, use o botão direito para mover a vista e a roda para aproximar. Dê dois cliques em um elemento da hierarquia para enquadrá-lo. Use a vista **Topo** para conferir a planta.
4. Em **Livre**, use W, A, S e D para voar e Q e E para mudar a altura. Arraste para olhar. Confira a entrada, o centro, uma saída, o trecho mais denso e o ponto mais distante.
5. Escolha **Todos os clipes** quando disponível. Se aparecer **Reproduzir**, clique. Se aparecer **Pausar**, a reprodução já está ativa. Mova a barra de tempo para comparar poses e depois retome a reprodução.
6. Inspecione superfícies de frente e por trás, juntas dos pisos, reflexos, recortes de folhas e movimento de cópias afastadas. Verifique se o nível de detalhe continua legível sem o céu e as luzes da cena de apresentação.
7. Salve a fonte e, se tiver feito ajustes no AWC, use **Salvar projeto**. Reabra o arquivo salvo. Exporte as alterações aprovadas, mantendo o original intacto.

## 10. CLI e MCP

### PowerShell com Node.js 22 ou mais recente

Com a CLI na pasta do conversor, a cena de exemplo em uma pasta de trabalho e o AWC instalado no caminho escolhido, ajuste as duas primeiras variáveis. O bloco executa a validação, a exportação e a verificação em sequência. Se a versão para Unreal for diferente, indique o segundo GLB em `$ParaUnreal`.

```powershell
$AWC = 'C:\Ferramentas\AetherWorldConverter-Win64\awc.mjs'
$Cena = (Resolve-Path -LiteralPath '.\Teste.glb').Path
$ParaUnreal = $Cena
$Destino = Join-Path (Get-Location).Path ('Unreal_' + (Get-Date -Format 'yyyyMMdd_HHmmss'))
if (-not (Test-Path -LiteralPath $AWC -PathType Leaf)) { throw 'Localize o awc.mjs da instalação.' }
if (Test-Path -LiteralPath $Destino) { throw 'Escolha uma pasta nova.' }
node $AWC validate $Cena
if ($LASTEXITCODE -ne 0) { throw 'Falha ao validar a cena do visor.' }
if ($ParaUnreal -ne $Cena) {
    node $AWC validate $ParaUnreal
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao validar o ciclo para importação.' }
}
node $AWC export $ParaUnreal $Destino
if ($LASTEXITCODE -ne 0) { throw 'Falha na exportação.' }
$Saida = node $AWC verify $Destino
if ($LASTEXITCODE -ne 0) { throw 'Falha na verificação do pacote.' }
$Resultado = ($Saida -join [Environment]::NewLine) | ConvertFrom-Json
if ($Resultado.status -ne 'complete' -or $Resultado.incomplete -or $Resultado.missing.Count -gt 0) {
    throw 'Confira as pendências antes de importar.'
}
$Resultado | Select-Object status, nodes, instances, meshes, materials, textures, sha256, unreal
Write-Host "Pacote em $Destino"
```

O comando `preview` gera uma pasta com o visualizador offline. O comando `gltf` produz também glTF e BIN. Use um destino novo e independente para cada exportação. Não misture o conteúdo de duas revisões.

### Agente com MCP AetherWorldConverter

Confirme os schemas anunciados por `tools/list`. As entradas são relativas à raiz de trabalho configurada. Coloque ali uma cópia do GLB do visor e, quando houver, outra do ciclo conjunto. Não envie um caminho absoluto de outra máquina. Exemplo com pasta de origem `Projeto` e nomes de saída ainda livres.

| Ordem | Ferramenta | Argumentos de exemplo | O que conferir |
| --- | --- | --- | --- |
| 1 | awc_status | `{}` | Versão e disponibilidade das integrações |
| 2 | awc_validate | `{"input":"Projeto/Mapa_AWC.glb"}` | Contagens, materiais, imagens e avisos |
| 3 | awc_animations | `{"input":"Projeto/Mapa_AWC.glb"}` | Clipes, alvos, duração e canais |
| 4 | awc_preview | `{"input":"Projeto/Mapa_AWC.glb","output":"Previa_01"}` | Abrir a prévia e observar as animações |
| 5 | awc_validate | `{"input":"Projeto/Mapa_Ciclo.glb"}` | Confirmar a variante de importação |
| 6 | awc_export | `{"input":"Projeto/Mapa_Ciclo.glb","output":"MapaUE_01","format":"glb"}` | Arquivos e estado da exportação |
| 7 | awc_verify | `{"folder":"MapaUE_01"}` | Integridade, IDs e lista de clipes |
| 8 | awc_import_unreal | `{"folder":"MapaUE_01"}` | Somente com AWCLab disponível e autorizado. Guardar o recibo |

Se houver um único GLB, use-o nas duas funções. Para um pacote já entregue, copie a pasta completa para a raiz de trabalho e use `awc_verify` antes da importação. Evite recriar o pacote a partir do arquivo errado. A ferramenta de inventário `awc_scan`, atende aos dados legados e é dispensável na criação de uma cena nova.

## 11. Pacote e testes na Unreal

### Quando o pacote está pronto para levar

| Arquivo | Função |
| --- | --- |
| scene.glb | Cena exportada com os rótulos usados pelo importador |
| manifest.json | Identidade dos nós, transformações, materiais, animações e hash |
| report.json | Diagnóstico e contagens da conversão |

Mantenha os três juntos. Para um mapa autoral final, exija `status=complete`, `incomplete=false`, lista de ausências vazia e verificação bem-sucedida. Se editar o GLB, exporte uma nova revisão e verifique novamente. Um pacote parcial para diagnóstico precisa ser identificado como parcial e incluir as pendências correspondentes.

### Como importar

- **Pelo agente.** Verifique a instalação Windows, o executável do editor, `AWC_UE_EDITOR`, `AWC_UE_LAB`, o projeto `AWCLab.uproject` e o marcador de isolamento. Use o configurador do repositório e o [guia de integração](https://github.com/heldergaraujo2/Aether-World-Converter/blob/awc/mission-01/docs/GUIA_UNREAL_5_9.md). Preserve o projeto de produção.
- **Pelo editor.** Em um nível vazio do laboratório, use **File → Import Into Level** e escolha `scene.glb`. Confira as opções de importação de cena, atores, materiais, texturas e animações. Evite importar também o GLB de visualização no mesmo nível.

Compare as posições dos marcos e os IDs com o manifesto. Uma coluna de 2 m deve medir aproximadamente 200 cm na Unreal. Evite aplicar correções de escala ou rotação duas vezes. Guarde o recibo, salve, feche e reabra. Na automação, confira uma segunda chamada e o sinal de reuso quando aplicável. Registre qualquer duplicação.

### Como transformar o nível em um teste jogável

1. Duplique o nível importado dentro do AWCLab. Preserve o original para comparar revisões.
2. Confira a iluminação no modo Lit, materiais, UVs, normais, alfa, emissão, sombras e exposição. Recrie céu, névoa, água e efeitos do destino que tenham ficado apenas na apresentação artística.
3. Confira a colisão existente. Para um piso auxiliar estático, importe com a mesma origem e valide o alinhamento em três marcos distantes. Quando adequado, use **Use Complex Collision As Simple** no auxiliar sem simulação física, bloqueie Pawn e mantenha a colisão ativa ao ocultá-lo em jogo. Retire sombras e colisões duplicadas. Prefira colisores simples quando couberem na geometria.
4. Verifique guarda-corpos, árvores, portas, limites e recuperação de quedas. Ajuste a cobertura da NavMesh à área caminhável. Confira caminhos por clique e trajetos de IA quando existirem.
5. Coloque um Player Start em posição segura, sem sobrepor o piso. Use um personagem controlável e a câmera real do jogo. Confira escala, velocidade, altura do degrau, limites de inclinação e passagem sob arcos.
6. Confira a sequência de transformação, as deformações e os materiais. Configure reprodução e repetição quando necessário. Registre separadamente cada categoria que realmente se move na Unreal. Observe pelo menos duas voltas do ciclo.
7. Em PIE, percorra as rotas nos dois sentidos, teste a pior vista de desempenho e valide interações. Salve e repita depois de reabrir. Se faltar equipamento ou acesso ao editor, marque a etapa como **não executada** e entregue um roteiro local.

Um pacote verificado é um insumo de importação. O arquivo `.umap` nasce no projeto Unreal. O recibo do importador confirma o que foi importado, enquanto a caminhada, a animação em execução e o desempenho dependem do teste em jogo.

## 12. Diagnóstico rápido

| Sintoma | Verificação e correção |
| --- | --- |
| Só aparece o chão | Confira se foi selecionado o piso auxiliar. Conte nós com malha, visibilidade, escala e limites da cena. Em dados legados, confira pares e arquivos ausentes |
| O AWC continua mostrando o mapa anterior | Confira o nome atual e o erro de abertura. Valide o GLB isolado e teste em uma sessão limpa |
| Vegetação preta ou retângulos | Inspecione se a imagem possui canal alfa de fato, o modo do material e a UV. Confira iluminação e normais antes de converter a imagem |
| Piso quadriculado ou cintilando | Confira escala e costura das UVs, transição entre camadas, normais e superfícies coincidentes |
| Apenas uma bandeira se move | Inspecione a associação entre canais, nós filhos e alvos de forma nas cópias. Dê nomes independentes aos grupos animados e reteste |
| O Blender inicia apenas uma ação | Se os movimentos pertencem ao mesmo momento, use a variante de ciclo conjunto e compare todos os canais |
| Cena acima do orçamento | Conte nós e ossos por cópia. Reutilize malhas, remova esqueletos inúteis e divida a cena por região quando necessário |
| Brilho parado na Unreal | Verifique os canais de material e a tabela de curvas. Teste um material parametrizado no destino |
| Personagem cai ou fica preso | Confira o canal de colisão da cápsula, os apoios, as emendas, a altura inicial e colisores invisíveis duplicados |
| Importação completa, jogo sem movimento | Confira o vínculo dos atores, o recurso de animação, o evento de início e a reprodução dentro do PIE |

## 13. Estudo de caso do Icarus II animado

O primeiro mapa estabeleceu o processo. Seus números não são metas obrigatórias para mapas novos.

- Nove praças, 14 pontes e 25 m de subida. A área de entrada tem 28 m de diâmetro e a arena, 58 m.
- O GLB para o AWC reúne 832 instâncias, 114 malhas, 24 materiais, nove imagens e dez clipes. Foram observados 696 objetos em movimento e cinco materiais com brilho variável.
- O ciclo de importação preservou os mesmos 1.337 canais em 24 segundos. No Blender 4.3.2, a importação com clipes separados ativou primeiro as bandeiras. A versão unificada reproduziu os 696 objetos e os cinco materiais juntos.
- A inspeção de 16.550 pontos cobriu cinco linhas por travessia, com espaçamento longitudinal de até 25 cm. As alterações nas cabeceiras eliminaram os degraus acima de 23,5 cm nas amostras. Esse teste não substitui a colisão de uma cápsula em movimento.
- A exportação foi verificada no AWC 1.3.0. O teste específico desse cenário no Unreal Editor e no PIE permanece pendente. A validação de outros mapas não comprova este caso.

O kit de referência do autor, quando anexado, inclui o gerador, as texturas e as prévias. Reproduza o exemplo em pasta nova. Ao criar outro ambiente, substitua planta, volumes, linguagem arquitetônica, materiais, animações e testes específicos. A descrição e a prova de escala deste manual são independentes do kit.

### Registro de verificação deste guia

No ambiente de preparação, o script da seção 8 foi executado em processo separado do Blender 4.3.2. A CLI do AWC 1.3.0 em Node 24.24.0 validou, exportou e verificou a cena com três nós, três malhas, três materiais e um clipe de quatro segundos. O gerador do kit também reproduziu o GLB de visualização e o GLB do pacote Icarus II com os mesmos SHA-256 da entrega de referência. Os comandos PowerShell são destinados ao PC Windows. Esta execução foi em Linux.

## 14. Lista de entrega e continuidade

| Entregável | Critério de conclusão |
| --- | --- |
| Conceito | Aprovação registrada quando solicitada, referências e decisões de escala |
| Fonte | Arquivo editável com dependências ou gerador reproduzível com instruções |
| Visualizador | GLB autocontido, instrução de abertura, captura da cena real ou vídeo e contagens verificadas |
| Plantas e rotas | Entrada, cotas, destinos, travessias e observações de colisão |
| Unreal | Pasta completa, integridade conferida, ciclo conjunto quando necessário e insumos auxiliares separados |
| Testes | Relatório de erros, avisos e medições, com ambiente, versões e resultados por etapa |
| Continuidade | O que foi aprovado, o que mudou, onde estão os arquivos e qual teste falta fazer |

Para o agente local, entregue uma única missão completa com os caminhos corretos da máquina, a leitura do manual, a verificação de hashes, o diagnóstico do MCP, o teste no AWCLab, os critérios do PIE e o local do relatório. Descreva os resultados como **passou**, **falhou** ou **não executado**. Inclua evidência suficiente para outro agente repetir os testes. Evite credenciais, caminhos pessoais e arquivos de terceiros em material público.

## 15. Fontes técnicas

- [Contrato de cena do AWC](https://github.com/heldergaraujo2/Aether-World-Converter/blob/awc/mission-01/docs/FORMATO.md) e [guia do MCP](https://github.com/heldergaraujo2/Aether-World-Converter/blob/awc/mission-01/docs/MCP.md)
- [Especificação glTF 2.0 do Khronos Group](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
- [Importação e exportação glTF no Blender](https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html)
- [Importação de cenas glTF na Unreal](https://dev.epicgames.com/documentation/en-us/unreal-engine/importing-gltf-files-into-unreal-engine)
- [Colisão simples e complexa na Unreal](https://dev.epicgames.com/documentation/en-us/unreal-engine/simple-versus-complex-collision-in-unreal-engine)
