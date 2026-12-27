"""Independent round trip of the three original actions, with optional render of a pose."""
from pathlib import Path
import sys
import bpy
from mathutils import Vector

args=sys.argv[sys.argv.index('--')+1:]
for source in args[:2]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(Path(source).resolve()))=={'FINISHED'}
    scene=bpy.context.scene
    arms=[o for o in scene.objects if o.type=='ARMATURE']
    assert len(arms)==1 and len(arms[0].data.bones)==5
    assert len(bpy.data.images)==2
    mesh=next(o for o in scene.objects if o.type=='MESH' and o.find_armature())
    assert len(mesh.data.materials)==2
    anim=arms[0].animation_data
    actions={strip.action for track in anim.nla_tracks for strip in track.strips}
    if anim.action:
        actions.add(anim.action)
    assert len(actions)==3
    anim.use_nla=False
    def points(frame):
        scene.frame_set(frame)
        obj=mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
        return [obj.matrix_world @ v.co for v in obj.data.vertices]
    print('AWC_WING', Path(source).name, 'bones',len(arms[0].data.bones),'images',len(bpy.data.images),'actions',len(actions))
    for i,action in enumerate(sorted(actions,key=lambda a:a.name)):
        anim.action=action
        a,b=map(round,action.frame_range)
        assert b-a==[48,24,36][i]
        rest,pose,loop=points(a),points(a+(b-a)//4),points(b)
        delta=max((v-u).length for u,v in zip(rest,pose))
        gap=max((v-u).length for u,v in zip(rest,loop))
        print('AWC_WING',action.name,'frames',b-a+1,'motion_m',round(delta,5),'loop_error_m',round(gap,6))
        assert delta>.12 and gap<.0001
if len(args)>2:
    anim.action=sorted(actions,key=lambda a:a.name)[0]
    scene.frame_set(10)
    scene.render.engine='CYCLES'
    scene.cycles.samples=12
    scene.cycles.max_bounces=3
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1000
    scene.render.resolution_y=560
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.image_settings.quality=92
    scene.world=bpy.data.worlds.new('Midnight')
    scene.world.color=(.017,.025,.045)
    for loc,color,power in [((-1,-2,3),(.85,.95,1),170),((2,-2,1),(1,.85,.7),110),((0,2,1),(.55,.8,1),230)]:
        bpy.ops.object.light_add(type='AREA',location=loc)
        lamp=bpy.context.object
        lamp.data.energy=power
        lamp.data.color=color
        lamp.data.size=1.5
        lamp.rotation_euler=(-lamp.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=(.36,-4,.56))
    cam=bpy.context.object
    cam.data.lens=60
    cam.rotation_euler=(Vector((0,0,.22))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=cam
    scene.render.filepath=str(Path(args[2]).resolve())
    bpy.ops.render.render(write_still=True)

