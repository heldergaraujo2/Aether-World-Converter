"""Check original BMD conversions with an independent skinning evaluator."""
from pathlib import Path
import sys
import bpy

for item in sys.argv[sys.argv.index('--')+1:]:
    file = Path(item).resolve()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(filepath=str(file)) == {'FINISHED'}
    scene = bpy.context.scene
    flags = [o for o in scene.objects if o.type == 'MESH' and o.find_armature()]
    clips = [a.name for a in bpy.data.actions]
    print("AWC", file.parent.name, bpy.app.version_string, 'meshes', len([o for o in scene.objects if o.type=='MESH']),
          'textures',len(bpy.data.images),'rigs',len(flags),'actions',clips)
    assert len(flags) in (1,2)
    assert len(bpy.data.images)==(3 if len(flags)==2 else 1)
    for flag in flags:
        arm=flag.find_armature()
        assert len(arm.data.bones)>=2
        assert flag.data.materials[0].use_nodes
        def points(frame):
            scene.frame_set(frame)
            o = flag.evaluated_get(bpy.context.evaluated_depsgraph_get())
            return [o.matrix_world @ v.co for v in o.data.vertices]
        anim=arm.animation_data
        assert anim
        actions={strip.action for track in anim.nla_tracks for strip in track.strips}
        if anim.action:
            actions.add(anim.action)
        assert len(actions)==2
        anim.use_nla=False
        for action in sorted(actions,key=lambda a:a.name):
            anim.action=action
            first,last=map(round,action.frame_range)
            start,mid,end=points(first),points(first+1),points(last)
            moved=max((a-b).length for a,b in zip(start,mid))
            returned=max((a-b).length for a,b in zip(start,end))
            print('AWC_ANIM',flag.name,action.name,'start',list(map(lambda x:round(x,3),start[0])),
                  'moved_m',round(moved,5),'return_error_m',round(returned,7))
            assert moved>.05 and returned<.0001
            if len(flags)==2:
                assert abs(start[0].y-128)<.001 and abs(start[0].z-.25)<.001
    print('AWC_ANIMATION_PASS')

