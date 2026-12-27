# Fontes e licenças

Consulta técnica em 27/12/2026. A licença do código e dos fixtures próprios cabe ao proprietário. Nenhum conteúdo comercial integra o pacote portátil.

## Componentes redistribuídos

| Componente | Fixação | Uso e avisos |
|---|---|---|
| [Three.js r160](https://github.com/mrdoob/three.js/tree/d04539a76736ff500cae883d6a38b3dd8643c548) | d04539a76736ff500cae883d6a38b3dd8643c548 | MIT, vendor/three-LICENSE.txt. Renderer, OrbitControls, GLTFLoader e BufferGeometryUtils. O empacotador adapta imports e exports para a página offline. |
| [jpeg-js 0.4.4](https://github.com/jpeg-js/jpeg-js/tree/9ccd35fb5f55a6c4f1902ac5b0f270f675750c27) | 9ccd35fb5f55a6c4f1902ac5b0f270f675750c27 | Decodificador, BSD de três cláusulas e cabeçalho Apache 2.0 no arquivo. vendor/jpeg-LICENSE.txt e vendor/Apache-2.0.txt. |

O arquivo packaging/deps.lock contém os SHA-256 das cópias locais. O build não instala dependências de rede. O runtime Node, o navegador, a Unreal, o Blender e os compiladores não estão no pacote. A edição clássica de Three.js emite alerta de descontinuação no console. A revisão fica fixa para reprodução. Avaliar migração para ESM atualizado antes de ampliar o uso. Conservar as licenças junto do programa e de qualquer cópia redistribuída.

## Verificação e alternativas consultadas

- [glTF 2.0](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) e [KHR_animation_pointer](https://github.com/KhronosGroup/glTF/blob/748284ce8a88a147e7369ac404963d561a80b44f/extensions/2.0/Khronos/KHR_animation_pointer/README.md), revisão 748284ce8a88a147e7369ac404963d561a80b44f. Base de coordenadas, atributos e canais.
- [Khronos Validator](https://github.com/KhronosGroup/glTF-Validator/tree/40a561dad1bfaee4f1adbcb3d0fb0718fdf6b200), Apache 2.0. Foi executado o [script oficial da versão web](https://github.com/KhronosGroup/glTF-Validator/blob/f2e7a49f38262ddde44ac4c604b4361f737337ec/scripts/validator.dart.js) em Node com adaptação local das APIs de arquivo. Hash fixado em tests/khronos.cjs. O script oficial não é redistribuído.
- [Blender 4.3.2](https://www.blender.org/) executado em processo separado para ler o GLB e gerar as vistas. Sem incorporação de código do Blender ao conversor.
- [OpenUSD](https://github.com/PixarAnimationStudios/OpenUSD/tree/c90657089762f2031ee24a0f253b545c18c53840), licença específica no LICENSE.txt da revisão. [USD na Unreal 5.9](https://dev.epicgames.com/documentation/unreal-engine/universal-scene-description-in-unreal-engine?application_version=5.9). Opção para composição futura.
- [Assimp](https://github.com/assimp/assimp/tree/443680bc3b414fe2044114676067eeb1ee177d17), licença BSD e dependências específicas. [MaterialX](https://github.com/AcademySoftwareFoundation/MaterialX/tree/5819256959d8092294912f760205052bafdf0b61), Apache 2.0. Somente avaliação de arquitetura.
- [Interchange](https://dev.epicgames.com/documentation/unreal-engine/importing-assets-using-interchange-in-unreal-engine) e [Landscape](https://dev.epicgames.com/documentation/unreal-engine/importing-and-exporting-landscape-heightmaps-in-unreal-engine). Ver o guia de laboratório para limites da prova.
- [Protocolo MCP](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) e [OpenCode](https://opencode.ai/docs/mcp-servers/). Implementação própria sobre stdio, sem SDK incorporado.

## Referências de arquitetura sem incorporação

- [RPGSky](https://github.com/bet0x/wodegongjubao/blob/b8563d3d2203349ee35dfcc0959fb1fe30ea09bb/WorldEditor/Dialog/DlgMainEditor.cpp). Revisão b8563d3d2203349ee35dfcc0959fb1fe30ea09bb. Despacho por extensão. Licença geral não confirmada.
- [Xulek](https://github.com/xulek/muonline-bmd-viewer/tree/3f11bf89f3702261174d8efa1436d56a15c7d97a). Revisão 3f11bf89f3702261174d8efa1436d56a15c7d97a. package.json indicava ISC. A árvore examinada não tinha licença geral autônoma na raiz. Estudo de módulos e tipo de saída de OBJWriter.ts. Nenhum reaproveitamento de código ou assets.
- [Aether World Converter, base](https://github.com/heldergaraujo2/Aether-World-Converter/tree/919bed99e465ea8281ef32908dce7d8f560376c7). Somente inventário do material legado. Não presumir direito de distribuição por estar publicamente acessível.

## Perfis de interoperabilidade 1.1

Na revisão Xulek indicada acima, estudamos a organização dos registros v10 e o relacionamento dos tipos com modelos, incluindo os módulos de carregamento e de terreno. Foram consultadas também referências públicas de estrutura em [MuMain](https://github.com/Mutizens/MuMain/tree/73b08b3d63a0c5ff618c0b4e2578ee6eae12fe44). Usamos relações de dados e contagens. Nenhum código, executável, decodificador protegido, nível ou ilustração desses repositórios compõe o produto. A licença de qualquer uso adicional permanece a verificar.

As estruturas aceitas estão delimitadas no guia do perfil. app/core/bmd.mjs e world.mjs são implementações independentes. O gerador tests/legacy-fixture.mjs produz o terreno de teste, a placa, a bandeira e seus arquivos auxiliares. tests/wing-fixture.mjs produz as Asas de Geada com duas texturas procedurais, cinco juntas e três ações de teste. São arquivos do próprio conversor, separados do inventário do cliente.
