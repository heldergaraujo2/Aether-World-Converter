# Contrato de cena v1

O projeto .aether-scene.json é um envelope de cena. Um GLB autocontido guarda os bancos de malhas, materiais, imagens, skins, animações e nós por índice. A cena adota metros, mão direita, eixo Y para cima e origem zero. TRS local segue a ordem matemática T × R × S, com quaternion XYZW. Matrizes glTF são coluna a coluna. A origem do pivô é local à malha. Não aplique ajustes globais adicionais.

```json
{
  "format":"aether-scene",
  "version":1,
  "units":"m",
  "basis":"RH_Y_UP",
  "origin":[0,0,0],
  "resource":{"path":"Portao.glb"},
  "instances":[
    {"id":"ilha_extra","mesh":0,"translation":[22,0,0],"visible":true,
     "rotation":[0,0,0,1],"scale":[1,1,1],"collision":"simple","navigation":"block"}
  ]
}
```

O salvamento pela interface usa resource.glbBase64 no lugar de resource.path. Para tabelas grandes substitua instances por instancesFile apontando para um JSON com a mesma lista. Cada registro novo referencia uma malha pelo índice e opcionalmente um pai pelo ID. Use uma única origem e uma única tabela. Não crie ciclos nem IDs repetidos. Cada nó carrega extras.awc com id estável, visible, collision e navigation. terrain e shadows são intenções auxiliares. A importação de um GLB sem IDs cria IDs por índice. Para conservar a identidade entre revisões, reabra o projeto salvo ou forneça IDs explícitos na origem. IDs automáticos não identificam de forma confiável um GLB externo cuja ordem de nós mudou.

A malha de altura usa um arquivo .height.json ao lado da imagem. O canal vermelho do PNG 8 bits define h = minM + (maxM − minM) × R/255. A primeira linha fica em Z negativo, o primeiro pixel em X negativo. A grade se estende de −largura/2 até +largura/2 e de −profundidade/2 até +profundidade/2.

```json
{"format":"aether-height/1","image":"height.png","widthM":32,"depthM":32,"minM":-2,"maxM":6}
```

A exportação produz scene.glb, manifest.json e report.json. O manifesto contém o SHA-256 do arquivo, o nome original, o rótulo de intercâmbio, as referências de pai, malha, skin, luz e TRS por ID. Cada seção identifica material, atributos, limites e contagens. O material lista canais, espaço de cor, UV, emissivo e modo alpha. A cena preserva os valores completos do material, inclusive alphaCutoff. O relatório inclui a quantidade de pixels e o SHA-256 da imagem RGBA decodificada. A matriz de animações separa clipe e canais. O campo uniformHz fica nulo para chaves irregulares. loop e fps podem ser nulos quando a origem não estabelece esses metadados. Os dados binários não são reamostrados.

Uma importação que exija outro espaço de coordenadas deve ser tratada por um adaptador explícito. Dependências externas de arquivos .gltf e OBJ devem estar na mesma pasta ou em subpastas, sem links, unidades, URLs ou travessia. O esquema descritivo em docs/aether-scene.schema.json complementa as validações semânticas, que são feitas no núcleo.

