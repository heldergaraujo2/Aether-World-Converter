"""Independent GLB reader and optional views. Run from the repository root."""
import bpy
import sys
from pathlib import Path
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:]
source = Path(args[0]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
assert bpy.ops.import_scene.gltf(filepath=str(source)) == {'FINISHED'}
scene = bpy.context.scene
actions = [a.name for a in bpy.data.actions]
print('AWC_CHECK', bpy.app.version_string, len(scene.objects), len(bpy.data.images), actions)
assert len(bpy.data.images) == 3
assert len(scene.objects) == 120
for clip in ('Brisa', 'Flutuação', 'Ondulação', 'Pulsar'):
    assert any(a.startswith(clip) for a in actions), clip
arm = next(o for o in scene.objects if o.type == 'ARMATURE')
assert len(arm.data.bones) == 2
flag = next(o for o in scene.objects if o.type == 'MESH' and o.find_armature() is not None)
def point(frame):
    scene.frame_set(frame)
    deps = bpy.context.evaluated_depsgraph_get()
    obj = flag.evaluated_get(deps)
    return obj.matrix_world @ obj.data.vertices[-1].co
a, b, c = [point(frame) for frame in (0, 12, 48)]
print('AWC_FLAG', 'delta_12_m', (b-a).length, 'delta_48_m', (c-a).length)
assert (b-a).length > .2 and (c-a).length < .001
if len(args)>1:
    out = Path(args[1])
    out.mkdir(exist_ok=True, parents=True)
    scene.frame_set(12)
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 16
    scene.cycles.max_bounces = 4
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 840
    scene.render.resolution_y = 560
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'JPEG'
    scene.render.image_settings.quality = 88
    scene.world = bpy.data.worlds.new('Inspection')
    scene.world.color = (.14, .18, .23)
    bpy.ops.object.light_add(type='SUN', location=(4,-6,10), rotation=(.5,.25,-.45))
    bpy.context.object.data.energy = 3.2
    bpy.ops.object.light_add(type='AREA', location=(-3,1,8))
    bpy.context.object.data.energy = 500
    bpy.context.object.data.size = 6
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    scene.camera = cam
    cam.data.lens = 45
    for label,position,target in [
        ('frente',(13,-26,15),(0,0,1.3)),('costas',(-10,25,13),(0,0,1)),
        ('topo',(0,-.001,29),(0,0,0)),('material',(3.7,-6.1,3.7),(1.1,1,2.0))]:
        cam.location = position
        cam.rotation_euler = (Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath = str((out / (label+'.jpg')).resolve())
        bpy.ops.render.render(write_still=True)

