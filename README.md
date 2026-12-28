# Aether World Converter

Versão 1.3.0. Editor e conversor local de mapas e itens 3D próprios. O piloto preserva as instâncias, os materiais e quatro tipos de animação em uma cena GLB. O piloto 1.2.0 foi importado pelo operador. A correção de vínculos 1.2.1 ainda precisa passar pela Unreal 5.9 no AWCLab. O Windows x64 ainda requer teste de abertura.

**O que já abre**. AWC lê o perfil MAP aberto v0, busca os objetos no par WorldN e ObjectN e abre itens BMD v10 com texturas, esqueleto e ações internas. EncTerrain aceita perfil aberto ou um par autorizado com o sufixo .awc. Não existe substituição automática por outro mapa. Consulte [Mapas e itens](docs/MAPAS_E_ITENS.md) para ver as condições de entrada.

Para testar agora, extraia o pacote, abra o EXE, clique em **Data / Pasta**, escolha `samples\Data` e carregue `Item/AsasDeGeada.bmd`. Marque **Mostrar esqueleto** e confira as três ações. Para o mapa de teste, selecione `World1/Terrain.map`. A opção **GLB + glTF (ZIP)** entrega as duas variantes da cena. No Windows com Node 22+, `AbrirMapaOuItem.cmd` oferece o seletor de arquivo direto e gera a prévia local.

**Ao selecionar World1**. A janela de pastas só exibe diretórios. Confirme **Fazer upload** mesmo se a lista estiver vazia. Para um mapa compatível, complete a seleção em **Selecionar Object1**. Também é possível usar **Data / Pasta** e confirmar Data, um nível acima de World1. [Passo a passo](docs/MAPAS_E_ITENS.md#se-a-janela-de-world1-estiver-vazia).

## Outros mundos e itens

Selecione **Data / Pasta → Data**. Para cenas com dependências ausentes ou modelos incompatíveis, escolha **Pacote Unreal → Exportar parcial** e confirme. Extraia `Aether-Unreal-PARCIAL.zip` em pasta nova. Confira `pendencias.json` e o caminho da cena. Para usar um modelo próprio, escolha o tipo no painel de pendências e clique em **Substituir modelo**. O mapa original fica intacto. [Guia de mapas e itens](docs/MAPAS_E_ITENS.md#pacote-parcial-e-substituições).

A versão 1.3.0 associa modelos abertos em lote. Para um Object01.bmd v12, selecione **Data / Pasta** com Object01.awc.bmd (v10) ou Object01.awc.glb na mesma pasta. O conversor identifica v12 e usa a geometria e as ações do recurso fornecido. A leitura direta de conteúdo protegido exige um leitor autorizado ainda indisponível. Para diagnosticar um mapa que mostra só o chão, veja [Compatibilidade e malhas](docs/MAPAS_E_ITENS.md#compatibilidade-e-malhas).

O editor agora isola posições inválidas, suaviza o piso e permite ajustar o tratamento do fundo preto. Aceita variantes adicionais de altura e reduz o número de juntas sem influência quando prevê excesso de nós. O estado parcial identifica objetos em repouso e recursos pendentes.

## Criar um mapa 3D original

Consulte o [manual de criação de mapas para o AWC e a Unreal](docs/MANUAL_CRIACAO_MAPAS_AWC.md). Ele inclui um comando para iniciar outro chat, direção de arte, um exemplo executável no Blender e testes de animação, exportação, colisão e caminhada.

## Começar

Baixe o [pacote Windows x64 da branch](https://github.com/heldergaraujo2/Aether-World-Converter/raw/refs/heads/awc/mission-01/dist/AetherWorldConverter-Win64.tar.gz) e confira [SHA-256](https://github.com/heldergaraujo2/Aether-World-Converter/blob/awc/mission-01/dist/AetherWorldConverter-Win64.tar.gz.sha256). Extraia tudo. Não é necessário baixar o cliente legado. Para atualizar uma instalação existente, siga a [missão local](MISSAO_AGENTE_MCP.md) e teste em uma pasta nova.

Abra AetherWorldConverter.exe ou Aether.html no navegador com WebGL ativo. O EXE é um iniciador para o editor HTML local. A interface não requer conexão nem instalação de dependências. A automação usa Node.js 22+. No editor abra seu mapa, escolha o clipe e use **Exportar**. Para material e geometria de OBJ selecione a pasta com MTL e texturas.

Para o agente, siga [MISSAO_AGENTE_MCP.md](MISSAO_AGENTE_MCP.md). A partir da pasta extraída use o PowerShell, um comando por vez.

```powershell
node .\tools\configure.mjs ".\AvaliacaoAWC"
node .\tools\agent-check.mjs ".\AvaliacaoAWC"
```

Para produzir uma cena completa diretamente, com a pasta de destino ainda inexistente, use o comando abaixo. Substitua @lab pelo caminho da sua cena para converter seus próprios arquivos.

```powershell
node .\awc.mjs export "@lab" ".\MeuMapa"
```

A pasta conterá scene.glb, manifest.json e report.json. O destino final é o Editor da Unreal. Consulte o guia para importar com o MCP ou usar Import Into Level. Exportar um GLB não confirma a reprodução de um clipe no jogo.

## Cobertura e documentação

- [Instalação e CLI](docs/GUIA_INSTALACAO.md) · [Servidor MCP](docs/MCP.md) · [Unreal 5.9](docs/GUIA_UNREAL_5_9.md)
- [Matriz por formato](docs/MATRIZ_FORMATOS.md) · [Esquema do projeto](docs/FORMATO.md) · [Licenças](docs/FONTES_E_LICENCAS.md)
- Entradas para recursos próprios em GLB, glTF, Wavefront OBJ/MTL, JPEG, PNG, TGA, .height.json e .aether-scene.json. Exportação GLB de uma cena com recursos embutidos. Sem backend FBX/USD, Landscape nativo, VFX, retarget ou reconstrução de lógica externa.
- Código próprio com licença a definir pelo proprietário. Avisos de terceiros em vendor. O pacote exclui dados do cliente e o ZIP antigo.

No repositório consulte também docs/AUDITORIA.md, docs/ADR-001_PIPELINE.md, docs/RELATORIO_FINAL.md e PROJECT_MEMORY. Para reproduzir os testes na árvore de fontes execute `python packaging/bundle.py` e depois `node --test tests/core.test.mjs tests/legacy.test.mjs tests/selection.test.mjs tests/mcp.test.mjs tests/viewport.test.mjs tests/multiworld.test.mjs tests/partial.test.mjs tests/unreal-receipts.test.mjs` e `python -B tests/test_unreal_import.py -v`. Gere os arquivos portáteis em uma pasta vazia com `python packaging/package.py ../build-awc` usando Python 3.12, GNU GCC/binutils x64 com i386pep em Linux ou um terminal x64 do Visual Studio com compilador C em Windows.

