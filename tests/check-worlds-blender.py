"""Run in Blender background on the agent-check original examples only."""
import bpy
import json
from pathlib import Path
import sys

receipt = Path(sys.argv[sys.argv.index('--') + 1])
result = json.loads(receipt.read_text('utf8'))
examples = {**result['examples'], **result['variants']}
for name in examples:
    proof = examples[name]
    src = receipt.parent / 'work' / proof['folder'] / 'scene.glb'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(src)) == {'FINISHED'}
    # Blender creates icospheres for bone shapes. Count the manifest mesh IDs only.
    manifest = json.loads((src.parent / 'manifest.json').read_text('utf8'))
    expected = {node['label'] for node in manifest['nodes'] if node['mesh'] is not None}
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o.name in expected]
    assert {o.name for o in meshes} == expected
    assert all(len(o.data.polygons) and len(o.data.uv_layers) for o in meshes)
    assert all(mat and mat.use_nodes and any(n.type == 'TEX_IMAGE' and n.image for n in mat.node_tree.nodes)
               for o in meshes for mat in o.data.materials)
    rigs = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE']
    assert len(meshes) == proof['check']['instances']
    assert len(rigs) == proof['check']['skins']
    animated = 0
    for rig in rigs:
        assert rig.animation_data
        actions = {strip.action for track in rig.animation_data.nla_tracks for strip in track.strips}
        if rig.animation_data.action:
            actions.add(rig.animation_data.action)
        assert len(actions) >= (2 if name == 'repaired' else len(proof['check']['clips']))
        assert all(any(len(f.keyframe_points) > 1 for f in act.fcurves) for act in actions)
        animated += len(actions)
    print('AWC-BLENDER', name, 'meshes', len(meshes), 'rigs', len(rigs), 'actions across rigs', animated)
