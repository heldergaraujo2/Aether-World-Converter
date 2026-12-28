"""Exercise the Python importer outside the engine. No Unreal or PIE claims."""
import hashlib
import json
import os
from pathlib import Path
import runpy
import sys
import tempfile
from types import SimpleNamespace as NS
import unittest
from unittest.mock import patch
from uuid import uuid4


class Mesh:
    def __init__(self, asset='/Game/Shared'):
        self.asset = NS(get_path_name=lambda: asset) if asset else None

    def get_materials(self):
        return [NS(get_path_name=lambda: '/Game/Mat')]


class Skeletal(Mesh):
    def get_skeletal_mesh_asset(self):
        return self.asset


class Static(Mesh):
    def get_editor_property(self, name):
        assert name == 'static_mesh'
        return self.asset


class Light:
    def get_class(self):
        return NS(get_name=lambda: 'PointLightComponent')


class Actor:
    def __init__(self, name, label, component=None, tags=()):
        self.path = '/Game/Test.Map:PersistentLevel.' + name
        self.label = label
        self.component = component
        self.tags = list(tags)
        self.writes = 0
        self.hidden = False

    def get_actor_label(self):
        return self.label

    def get_path_name(self):
        return self.path

    def get_class(self):
        return NS(get_name=lambda: 'Actor')

    def get_components_by_class(self, cls):
        return [self.component] if isinstance(self.component, cls) else []

    def get_editor_property(self, key):
        assert key == 'tags'
        return self.tags

    def set_editor_property(self, key, value):
        assert key == 'tags'
        self.tags = value

    def modify(self):
        self.writes += 1

    def get_actor_transform(self):
        return NS(translation=NS(x=0, y=0, z=0), scale3d=NS(x=1, y=1, z=1),
                  rotation=NS(x=0, y=0, z=0, w=1))

    def get_actor_bounds(self, _):
        return (0, 0)

    def get_attach_parent_actor(self):
        return None

    def set_actor_hidden_in_game(self, hidden):
        self.hidden = hidden


ue = NS(Name=str, StaticMeshComponent=Static, SkeletalMeshComponent=Skeletal, MeshComponent=Mesh,
        LightComponentBase=Light, log=lambda msg: None, log_error=lambda msg: None)
with patch.dict(sys.modules, unreal=ue):
    importer = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'integrations/unreal/import_awc.py'))


def node(key='item', label='AWC_item__3', **opts):
    return dict(dict(id=key, label=label, mesh=0, skin=0, light=None, visible=True,
                     collision='inherit', navigation='inherit'), **opts)


def inspect(actors, rows=None, assign=True, existing=()):
    return importer['inspect_level'](NS(get_all_level_actors=lambda: actors), rows or [node()], assign, existing)


class Bindings(unittest.TestCase):
    def test_helper_and_mesh_in_both_orders(self):
        for reverse in (True, False):
            mesh = Actor('flag', node()['label'], Skeletal(), ['keep'])
            helper = Actor('root', mesh.label)
            actors = [mesh, helper] if reverse else [helper, mesh]
            data = inspect(actors, [node(visible=False)])
            self.assertTrue(importer['valid'](data))
            self.assertEqual(len(data['candidates']['item']), 2)
            self.assertEqual(mesh.tags, ['keep', 'AWC:item', 'AWCCollision:inherit', 'AWCNav:inherit'])
            self.assertTrue(mesh.hidden)
            self.assertEqual(helper.writes, 0)
            self.assertEqual(inspect(actors[::-1], assign=False)['found']['item']['actor_path'], mesh.path)
            self.assertEqual(mesh.writes, 1)

    def test_same_path_enumerated_twice(self):
        a = Actor('flag', node()['label'], Skeletal())
        r = inspect([a, a])
        self.assertEqual(r['repeated_paths'], [a.path])
        self.assertEqual(r['duplicates'], [])
        self.assertEqual(a.writes, 1)

    def test_genuine_ambiguity_does_not_modify_any_actor(self):
        actors = [Actor(n, node()['label'], Skeletal()) for n in ('a', 'b')]
        actors.append(Actor('other', 'other', Static()))
        for group in [actors, actors[::-1]]:
            r = inspect(group, [node(), node('other', 'other', skin=None)])
            self.assertEqual(r['duplicates'], ['item'])
            self.assertNotIn('item', r['found'])
            self.assertEqual(len(r['candidates']['item']), 2)
            self.assertFalse(any(a.writes for a in group))

    def test_tag_collision_and_tag_label_conflict(self):
        a, b = [Actor(n, n, Skeletal(), ['AWC:item']) for n in ('a', 'b')]
        self.assertEqual(inspect([a, b], assign=False)['duplicates'], ['item'])
        self.assertTrue(inspect([a], [node(), node('other', 'a')])['conflicts'])
        a.tags.append('AWC:other')
        self.assertTrue(inspect([a])['conflicts'])
        a.tags = ['AWC:orphan']
        self.assertTrue(inspect([a])['conflicts'])

    def test_no_fallback_on_reopen_or_preexisting_actor(self):
        a = Actor('old', node()['label'], Skeletal())
        self.assertEqual(inspect([a], assign=False)['missing'], ['item'])
        self.assertEqual(inspect([a], existing={a.path})['missing'], ['item'])
        self.assertEqual(a.writes, 0)

    def test_shared_geometry_distinct_placements_and_pending_marker(self):
        shared = Skeletal()
        rows = [node('obj_00001', 'tree1'), node('obj_00002', 'tree2'), node('pending', 'ghost', mesh=None)]
        trees = [Actor(label, label, shared) for label in ['tree1', 'tree2']]
        self.assertEqual(set(inspect(trees, rows)['found']), {'obj_00001', 'obj_00002'})
        self.assertNotEqual(trees[0].tags, trees[1].tags)
        self.assertTrue(importer['valid'](inspect(trees[::-1], rows, False)))

    def test_light_and_static(self):
        rows = [node('lamp', 'lamp', mesh=None, light=0, skin=None), node('tile', 'tile', skin=None)]
        actors = [Actor('aux', 'lamp'), Actor('lamp', 'lamp', Light()), Actor('tile', 'tile', Static())]
        self.assertTrue(importer['valid'](inspect(actors, rows)))
        self.assertFalse(actors[0].tags)

    def test_incompatible_or_empty_component(self):
        for component in (Static(), Skeletal(None), None):
            actor = Actor('a', node()['label'], component)
            self.assertEqual(inspect([actor])['missing'], ['item'])
            actor.tags = ['AWC:item']
            self.assertTrue(inspect([actor])['conflicts'])

    def test_duplicate_manifest_entries(self):
        for invalid in (node('another'), node(label='another')):
            with self.assertRaisesRegex(RuntimeError, 'repetido'):
                inspect([], [node(), invalid])


class EditorHarness(unittest.TestCase):
    """Check real receipt/guard code with a small in-memory level double."""
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.base = Path(d.name)
        project = self.base / 'AWCLab.uproject'
        project.touch()
        (self.base / '.awc-lab').write_text('AWC-ISOLATED-1')
        (self.base / 'scene.glb').write_bytes(b'simulated')
        self.doc = dict(format='aether-export', version=1, sha256=hashlib.sha256(b'simulated').hexdigest(),
                        nodes=[node()], animations=[], source={}, incomplete=False)
        self.env = dict(AWC_UE_LAB=str(project), AWC_PACKAGE=str(self.base), AWC_ALLOW_PARTIAL='0')
        self.saved = False
        self.actors = []
        self.scene = [Actor('helper', node()['label']), Actor('mesh', node()['label'], Skeletal())]
        self.calls = 0

        def save():
            self.saved = True
            return True

        def load(_):
            self.calls += 1
            self.actors = self.scene[::-1]
            return self.saved

        def import_scene(*args):
            self.actors = list(self.scene)
            return True

        services = dict(level=NS(new_level=lambda level: True, save_current_level=save, load_level=load),
                        actors=NS(get_all_level_actors=lambda: self.actors))
        ue.Paths = NS(convert_relative_path_to_full=str, get_project_file_path=lambda: str(project))
        ue.SystemLibrary = NS(get_engine_version=lambda: '5.9.mock')
        ue.LevelEditorSubsystem, ue.EditorActorSubsystem = 'level', 'actors'
        ue.get_editor_subsystem = services.get
        ue.EditorAssetLibrary = NS(does_asset_exist=lambda _: self.saved, save_directory=lambda *a, **kw: True,
                                   list_assets=lambda *a, **kw: ['/Game/Shared'],
                                   find_asset_data=lambda _: NS(asset_class_path=NS(asset_name='SkeletalMesh')))
        ue.InterchangeManager = NS(get_interchange_manager_scripted=lambda: NS(import_scene=import_scene),
                                   create_source_data=str)
        ue.ImportAssetParameters = lambda: NS(set_editor_property=lambda *args: None)

    def run_import(self):
        (self.base / 'manifest.json').write_text(json.dumps(self.doc))
        receipt = self.base / ('ue-' + str(uuid4()) + '.json')
        with patch.dict(os.environ, self.env, AWC_RECEIPT=str(receipt)):
            importer['main']()
        return json.loads(receipt.read_text('utf8'))

    def test_first_save_and_reuse(self):
        first = self.run_import()
        self.assertTrue(first['ok'], first)
        self.assertFalse(first['reused'])
        again = self.run_import()
        self.assertTrue(again['ok'] and again['reused'])
        self.assertEqual(first['inventory']['found'], again['inventory']['found'])
        self.assertEqual(self.calls, 2)
        self.assertEqual(self.scene[1].writes, 1)
        self.scene[1].tags.clear()
        self.assertFalse(self.run_import()['ok'])

    def test_failure_receipt_has_all_candidates(self):
        self.scene.append(Actor('ambiguous', node()['label'], Skeletal()))
        receipt = self.run_import()
        self.assertFalse(receipt['ok'] or self.saved)
        self.assertEqual(receipt['stage'], 'bind')
        self.assertEqual(len(receipt['inventory']['candidates']['item']), 3)
        self.assertFalse(any(a.writes for a in self.scene))

    def test_partial_authorization(self):
        self.doc.update(incomplete=True, source=dict(incomplete=True, missing=[dict(type=43)]))
        self.assertIn('autorização', self.run_import()['error'])
        self.env['AWC_ALLOW_PARTIAL'] = '1'
        partial = self.run_import()
        self.assertTrue(partial['ok'] and partial['incomplete'])
        self.assertIn('/Partial_', partial['level'])
        self.assertEqual(partial['pending'], [dict(type=43)])

    def test_integrity_and_lab(self):
        self.doc['sha256'] = 'invalid'
        self.assertIn('SHA', self.run_import()['error'])
        (self.base / '.awc-lab').write_text('invalid')
        self.assertIn('marcador', self.run_import()['error'])
        self.assertFalse(self.saved)


if __name__ == '__main__':
    unittest.main()
