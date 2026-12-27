# Cobertura por formato

| Formato | Natureza | Entrada suportada | Saída suportada | Licença | Teste | Limitações | Status |
|---|---|---|---|---|---|---|---|
| GLB 2.0 | Cena | Sim | Sim | Especificação Khronos | Khronos, Node e Blender | Uma cena, triângulos, accessors densos | PASS piloto |
| glTF 2.0 | JSON e binários | Sim | GLB | Khronos | Buffer relativo com acento | Sem rede, compressão Draco, Meshopt ou múltiplas cenas | PASS perfil |
| Wavefront OBJ + MTL | Malha textual e seções | Sim | GLB | Implementação própria | Duas seções e map_Kd | Faces convexas, UV V invertido, unidades em metros. Kd, Ke, d, Tr e map_Kd. Sem rig | PARTIAL |
| Aether Scene 1 | Projeto | Sim | JSON + GLB | Autoral | Salvar, abrir, instâncias externas | RH, Y para cima, origem zero | PASS piloto |
| PNG | Textura | Sim | Dentro do GLB | Implementação própria | RGBA e CRC inválido | 8 bits sem entrelaçamento. Transparência tRNS só com paleta | PASS perfil |
| JPEG | Textura | Sim | Dentro do GLB | jpeg-js | Gradiente autoral e truncamento | Até 16 MP, EOI no fim | PASS perfil |
| TGA | Textura | Sim | PNG no GLB | Implementação própria | True-color com alpha | 24/32 bits sem RLE | PASS perfil |
| .height.json | Terreno de altura | PNG 8 bits | Malha GLB | Autoral | Grade 2×2 | Sem Landscape, até 262.144 pontos | PASS perfil |
| Skin, TRS, morph | Movimento | Sim | GLB | Khronos | Quatro clipes no piloto | Até quatro pesos float. Sem retarget. UE por testar | PARTIAL |
| KHR_animation_pointer | Material | Cor, emissivo, metal, rugosidade | GLB | Khronos | Emissivo no piloto | Outros destinos de ponteiro falham explicitamente. Sem VFX ou UV animado | PARTIAL |
| Luz pontual | Luz | Sim | GLB | Khronos | Piloto | Sombras e aparência dependem do motor | PARTIAL |
| ATT, MAP, OBJ binário, BMD, OZJ, OZT, OZB | Referências legadas | Contagens e tipos por pasta | JSON de inventário | Terceiros | Metadados Git e amostras de prefixo | Sem leitura de nível, conversão ou reprodução do cliente | INVENTÁRIO |
| WorldEditor ZIP | Ferramenta antiga | Ponteiro LFS | Nenhuma | Incerta | Metadados | Nenhuma execução | INVENTÁRIO |
| USD, FBX, MaterialX | Intercâmbio | Não | Não | Dependente do backend | Não executado | Adaptadores ausentes | NOT RUN |
| Unreal 5.9 | Destino | Script de laboratório | Atores e assets pretendidos | Epic | Sintaxe Python | Execução no Editor e PIE pendentes | NOT RUN |

Imagens soltas produzem um plano de inspeção com proporção original. Modos OPAQUE, MASK e BLEND seguem o material. Emissão não implica mistura aditiva. Sem tradução automática de shaders personalizados. Os dados brutos do GLB preservam UVs extras, tangentes, pesos e canais declarados no perfil. Não há garantia para todos os modelos de terceiros.

