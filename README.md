# Aether World Converter

Editor e conversor local de mapas 3D autorais. O piloto preserva as instâncias, os materiais e quatro tipos de animação em uma cena GLB. A integração com a Unreal Engine 5.9 aguarda execução em laboratório. O Windows x64 ainda requer teste de abertura.

**Escopo da amostra.** WorldN e ObjectN têm um inventário por número. Esta versão não abre os mapas binários de MU Online nem reconstrói suas animações. Use arquivos próprios nos formatos suportados.

## Começar

Baixe o [pacote Windows x64 da branch](https://github.com/heldergaraujo2/Aether-World-Converter/raw/refs/heads/awc/mission-01/dist/AetherWorldConverter-Win64.tar.gz) e confira [SHA-256](https://github.com/heldergaraujo2/Aether-World-Converter/blob/awc/mission-01/dist/AetherWorldConverter-Win64.tar.gz.sha256). Extraia tudo. Não é necessário baixar o cliente legado. O mesmo programa é entregue em ZIP na conversa.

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

No repositório consulte também docs/AUDITORIA.md, docs/ADR-001_PIPELINE.md, docs/RELATORIO_FINAL.md e PROJECT_MEMORY. Para reproduzir os testes na árvore de fontes execute `python packaging/bundle.py` e depois `node --test tests/core.test.mjs tests/mcp.test.mjs tests/viewport.test.mjs`. Gere os arquivos portáteis em uma pasta vazia com `python packaging/package.py ../build-awc` usando Python 3.12, GNU GCC/binutils x64 com i386pep em Linux ou um terminal x64 do Visual Studio com compilador C em Windows.

