# Instalação e uso

1. Extraia todo o pacote portátil em uma pasta nova. Para a versão .tar.gz use o Explorador compatível ou `tar.exe -xf .\AetherWorldConverter-Win64.tar.gz` dentro de uma pasta vazia. Não execute nada da pasta do cliente antigo.
2. No Windows x64 abra `AetherWorldConverter.exe`. Este iniciador nativo só abre o `Aether.html` adjacente no navegador padrão. Se o sistema não associar HTML a um navegador, abra o HTML diretamente no Edge ou Chrome atual com WebGL ativo. Não é preciso iniciar um servidor, instalar o Blender, instalar o Node para a interface ou ter internet. O iniciador não tem assinatura digital. Não desative proteções do Windows.
3. A cena inicial Portão das Marés é autoral. Em Abrir selecione um GLB autocontido ou o projeto salvo. Para OBJ, glTF ou altura com dependências, use Pasta e aponte o diretório comum. Arrastar vários arquivos funciona quando as dependências estão no mesmo nível. A lista Mapas e itens desambigua arquivos de entrada. Para MAP e BMD siga [o guia de mapas e itens](MAPAS_E_ITENS.md). Ao abrir outra cena com alterações, confirme o descarte somente se tiver guardado o trabalho.
4. Selecione pela árvore ou pela malha. Use o botão esquerdo para orbitar, o direito para deslocar e a roda para aproximar. Duplo clique na árvore enquadra. No modo Livre arraste para olhar, use WASD e Q/E. Escolha Perspectiva, Frente, Costas, Topo ou Seleção. PNG captura o canvas.
5. Edite TRS local, visibilidade, colisão e navegação. A opção + Instância compartilha a malha de uma folha estática e desloca a cópia em 1 m no X local. O botão Excluir protege juntas, alvos de animação e pais. Ctrl+Z e Ctrl+Y atuam nos últimos 25 estados, ou 4 em cenas com mais de 2.000 nós. A matriz 4×4 é preservada sem decomposição editável. Para editar um nó animado, considere que as chaves absolutas podem prevalecer sobre a pose de repouso.
6. Escolha um clipe ou Todos os clipes e use a linha do tempo. Clipes concorrentes podem se misturar. Verifique cada um isoladamente antes de concluir a avaliação.
7. Salvar projeto cria mapa.aether-scene.json autocontido. Exportar gera um ZIP com scene.glb, manifest.json e report.json ou, opcionalmente, um GLB isolado. A seleção GLB + glTF também inclui scene.gltf e scene.bin. Extraia o ZIP para uma pasta nova antes de usar o importador Unreal. O cancelamento é cooperativo entre etapas. O programa de origem não é sobrescrito.

## Linha de comando

Requer Node.js 22+ com APIs Web Streams. Desenvolvimento e prova em Node 24.24.0. Use um comando por vez no PowerShell dentro da pasta extraída. Para a pasta de exemplo ajuste o caminho se necessário.

```powershell
node .\awc.mjs --help
node .\awc.mjs scan "C:\Amostra\Data"
node .\awc.mjs validate "@lab"
node .\awc.mjs preview "@lab" ".\Minha prova"
node .\awc.mjs verify ".\Minha prova"
node .\awc.mjs export ".\meu mapa.glb" ".\Novo pacote"
```

A pasta pai deve existir. Escolha um nome de saída novo. O comando preview inclui preview.html e os mesmos arquivos do export. Saída JSON em stdout, erros em stderr. Sucesso devolve 0, erro tratado 2 e cancelamento cooperativo 130. A CLI escreve em pasta temporária própria e renomeia ao concluir. Não iniciar gravações concorrentes no mesmo destino.

## Limites operacionais

Perfil conservador de 128 MiB de entrada binária acumulada por carga, 2.048 recursos externos na CLI, até 100.000 nós e profundidade 256. Imagens até 16.777.216 pixels e 8.192 por lado. O JSON em base64 ocupa mais espaço. Uma cena próxima dos limites pode exigir muitas vezes o seu tamanho em RAM. Arquivos de fontes desconhecidas não são adequados. O orçamento não é uma garantia de desempenho.

Verifique o espaço e a política Storage-Guard do PC antes de gerar pacotes, derivados e cache da Unreal. O teste de espaço na CLI é uma verificação complementar. O piloto não mediu o custo do cache da Unreal. Nenhum instalador eleva privilégios. Para remover, feche o visor e guarde seus mapas e resultados em outra pasta antes de excluir apenas a cópia extraída do conversor.

## Exportação com pendências

Com Node.js 22+ em uma pasta do programa, aponte para os dados próprios e para um destino inexistente. Execute cada exemplo separadamente. A opção de substituição exige um arquivo próprio e o tipo de objeto, como o tipo 43. As aspas no argumento inteiro preservam espaços.

```powershell
node .\awc.mjs export ".\Data\World4\Terrain.map" ".\PacoteParcial" --allow-partial
node .\awc.mjs verify ".\PacoteParcial"
node .\awc.mjs export ".\Data\World4\Terrain.map" ".\PacoteRevisto" "--replace=43=.\Meus Modelos\Placa.glb"
```

Também é possível validar com `--allow-partial`, solicitar `--water` na conversão ou passar mais de uma opção `--replace` com tipos diferentes. O seletor do Windows oferece confirmação em erros recuperáveis. A abertura no editor HTML deixa **Exportar parcial** disponível quando a cena selecionada já foi lida.
