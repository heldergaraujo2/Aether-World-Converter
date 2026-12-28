"""Run inside Unreal Editor in the dedicated AWCLab project only."""
import hashlib
import json
import os
from pathlib import Path
import re
import unreal as ue


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


def targets(rows):
    """Check the full manifest before indexing the renderable subset."""
    ids, labels, wanted = set(), set(), {}
    for row in rows:
        key, label = row['id'], row['label']
        require(key and key not in ids, 'ID repetido ou vazio no manifesto: ' + str(key))
        require(label and label not in labels, 'Rótulo repetido ou vazio no manifesto: ' + str(label))
        ids.add(key)
        labels.add(label)
        if row['mesh'] is not None or row['light'] is not None:
            wanted[key] = row
    require(wanted, 'Nenhum nó com malha ou luz')
    return wanted


def describe(actor, label, tags):
    meshes, materials = [], []
    for component in actor.get_components_by_class(ue.MeshComponent):
        if isinstance(component, ue.SkeletalMeshComponent):
            kind, asset = 'skeletal', component.get_skeletal_mesh_asset()
        elif isinstance(component, ue.StaticMeshComponent):
            kind, asset = 'static', component.get_editor_property('static_mesh')
        else:
            kind, asset = component.get_class().get_name(), None
        meshes.append(dict(kind=kind, asset=asset.get_path_name() if asset else None))
        materials.append([m.get_path_name() if m else None for m in component.get_materials()])
    lights = [c.get_class().get_name() for c in actor.get_components_by_class(ue.LightComponentBase)]
    parent = actor.get_attach_parent_actor()
    transform = actor.get_actor_transform()
    t, q, s = transform.translation, transform.rotation, transform.scale3d
    pose = dict(cm=[t.x, t.y, t.z], quat=[q.x, q.y, q.z, q.w], scale=[s.x, s.y, s.z])
    origin, extent = actor.get_actor_bounds(False)
    return dict(label=label, actor_path=actor.get_path_name(), actor_type=actor.get_class().get_name(),
                parent=parent.get_path_name() if parent else None, tags=tags, meshes=meshes, lights=lights,
                actual_transform=str(transform), pose=pose, bounds_cm=[str(origin), str(extent)],
                materials=materials)


def compatible(row, info):
    if row['light'] is not None and not info['lights']:
        return False
    if row['mesh'] is None:
        return True
    return any(m['asset'] and (row.get('skin') is None or m['kind'] == 'skeletal')
               for m in info['meshes'])


def inspect_level(actors, rows, assign, existing=()):
    """Resolve the entire level first. A label is a hint, never the identity of an actor."""
    wanted = targets(rows)
    labels = {row['label']: key for key, row in wanted.items()}
    found, groups, conflicts = {}, {}, []
    seen, repeated, unmapped, duplicates, details = set(), [], [], [], {}
    for actor in actors.get_all_level_actors():
        path = actor.get_path_name()
        if path in seen:
            repeated.append(path)
            continue
        seen.add(path)
        label = str(actor.get_actor_label())
        tags = [str(t) for t in actor.get_editor_property('tags')]
        tagged = [t[4:] for t in tags if t.startswith('AWC:')]
        hint = labels.get(label)
        if not tagged and (path in existing or hint is None):
            unmapped.append(label)
            continue
        info = describe(actor, label, tags)
        key = tagged[0] if tagged else hint
        if (len(tagged) > 1 or key not in wanted or path in existing
                or (hint is not None and key != hint)):
            conflicts.append(dict(reason='tag ou identidade incompatível', actor=info, expected=hint))
            continue
        info['compatible'] = compatible(wanted[key], info)
        info['binding'] = 'tag' if tagged else 'label'
        groups.setdefault(key, []).append((actor, info))

    # Never collapse different placements that happen to share a mesh asset.
    writes = []
    for key, group in groups.items():
        candidates = [(a, i) for a, i in group if i['compatible']]
        tagged = [i for _, i in group if i['binding'] == 'tag']
        if len(group) > 1 or not candidates or (not assign and not tagged):
            details[key] = sorted((i for _, i in group), key=lambda i: i['actor_path'])
        if len(candidates) > 1 or len(tagged) > 1:
            duplicates.append(key)
            continue
        if any(not info['compatible'] for info in tagged):
            conflicts.append(dict(reason='tag em ator incompatível', id=key, actors=tagged))
            continue
        for _, info in group:
            if not info['compatible']:
                unmapped.append(info['label'])
        if not candidates:
            continue
        actor, info = candidates[0]
        if not tagged:
            if not assign:  # Reopening must prove persistence, never recreate missing tags.
                continue
            writes.append((actor, info, wanted[key]))
        found[key] = info

    missing = sorted(set(wanted) - set(found))
    if not (missing or duplicates or conflicts):
        for actor, info, row in writes:
            tags = info['tags'] + ['AWC:' + row['id'], 'AWCCollision:' + row['collision'],
                                   'AWCNav:' + row['navigation']]
            actor.modify()
            actor.set_editor_property('tags', [ue.Name(t) for t in tags])
            if not row['visible']:
                actor.set_actor_hidden_in_game(True)
    return dict(found=found, missing=missing, duplicates=sorted(duplicates), unmapped=sorted(unmapped),
                conflicts=conflicts, candidates=details, repeated_paths=sorted(repeated))


def valid(inventory):
    return not (inventory['duplicates'] or inventory['missing'] or inventory['conflicts'])


def failure(inventory):
    return ('Vínculos AWC inválidos. IDs duplicados: %s. Sem vínculo: %s. Conflitos: %d. '
            'Consulte inventory.candidates e inventory.conflicts no recibo.' %
            (inventory['duplicates'][:6], inventory['missing'][:6], len(inventory['conflicts'])))


def execute(package, trace):
    project = Path(ue.Paths.convert_relative_path_to_full(ue.Paths.get_project_file_path())).resolve()
    require(project == Path(os.environ['AWC_UE_LAB']).resolve() and project.name == 'AWCLab.uproject',
            'AWCLab isolado obrigatório')
    require((project.parent / '.awc-lab').read_text(encoding='utf8').strip() == 'AWC-ISOLATED-1', 'Sem marcador')
    version = ue.SystemLibrary.get_engine_version()
    require(str(version).startswith('5.9.'), 'Requer Unreal 5.9, encontrado ' + str(version))
    scene = package / 'scene.glb'
    doc = json.loads((package / 'manifest.json').read_text(encoding='utf8'))
    checksum = hashlib.sha256(scene.read_bytes()).hexdigest()
    require(doc['format'] == 'aether-export' and doc['version'] == 1 and doc['sha256'] == checksum, 'SHA ou contrato inválido')
    incomplete = bool((doc.get('source') or {}).get('incomplete'))
    require(bool(doc.get('incomplete')) == incomplete, 'Estado parcial inconsistente')
    require(not incomplete or os.getenv('AWC_ALLOW_PARTIAL') == '1', 'Falta autorização para pacote parcial')
    targets(doc['nodes'])
    root = ('/Game/AWC/Partial_' if incomplete else '/Game/AWC/Lab_') + checksum[:16]
    level = root + '/Map_AWC'
    service = ue.get_editor_subsystem(ue.LevelEditorSubsystem)
    actors = ue.get_editor_subsystem(ue.EditorActorSubsystem)
    library = ue.EditorAssetLibrary
    # Same payload opens its existing level. A changed payload uses a different lab level.
    reused = library.does_asset_exist(level)
    trace.update(stage='reopen' if reused else 'import', reused=reused, level=level, sha256=checksum,
                 incomplete=incomplete, pending=(doc.get('source') or {}).get('missing', []))
    if reused:
        require(service.load_level(level), 'Falha ao reabrir nível')
    else:
        require(service.new_level(level), 'Falha ao criar nível')
        existing = {a.get_path_name() for a in actors.get_all_level_actors()}
        manager = ue.InterchangeManager.get_interchange_manager_scripted()
        source = ue.InterchangeManager.create_source_data(str(scene))
        params = ue.ImportAssetParameters()
        params.set_editor_property('is_automated', True)
        params.set_editor_property('replace_existing', False)
        result = manager.import_scene(root + '/Assets', source, params)
        require(result, 'Interchange.import_scene falhou')
        trace['stage'] = 'bind'
        inspection = inspect_level(actors, doc['nodes'], True, existing)
        trace['inventory'] = inspection
        require(valid(inspection), failure(inspection))
        trace['stage'] = 'save'
        require(library.save_directory(root + '/Assets', only_if_is_dirty=True, recursive=True), 'Não salvou assets')
        require(service.save_current_level(), 'Não salvou nível')
        require(service.load_level(level), 'Não reabriu nível salvo')
    trace['stage'] = 'verify'
    inventory = inspect_level(actors, doc['nodes'], False)
    trace['inventory'] = inventory
    if not reused:
        inventory['initial_candidates'] = inspection['candidates']
        inventory['initial_repeated_paths'] = inspection['repeated_paths']
    assets = [str(x) for x in library.list_assets(root + '/Assets', recursive=True)]
    animations = []
    for path in assets:
        data = library.find_asset_data(path)
        kind = str(data.asset_class_path.asset_name)
        if 'Anim' in kind or 'Sequence' in kind:
            animations.append(dict(path=path, kind=kind))
    expected = [{'clip': a['name'], 'seconds': a['duration'], 'tracks': a['tracks'],
                 'playback': 'NOT RUN'} for a in doc['animations']]
    missing_materials = [key for key, item in inventory['found'].items()
                         if any(slot is None for slots in item['materials'] for slot in slots)]
    ok = bool(assets and inventory['found']) and valid(inventory) and not missing_materials
    return dict(ok=ok, incomplete=incomplete, pending=(doc.get('source') or {}).get('missing', []), sha256=checksum, version=str(version), level=level, reused=reused, assets=len(assets),
                inventory=inventory, missing_materials=missing_materials, animation_assets=animations,
                expected_clips=expected, PIE='NOT RUN', error=None if ok else (failure(inventory) if not valid(inventory) else 'Confira assets e materiais no recibo'))


def main():
    package = Path(os.environ['AWC_PACKAGE']).resolve()
    receipt = Path(os.environ['AWC_RECEIPT']).resolve()
    require(receipt.parent == package and re.fullmatch(r'ue-[a-f0-9-]{36}\.json', receipt.name), 'Destino inválido')
    trace = dict(stage='preflight')
    try:
        result = execute(package, trace)
    except Exception as error:
        result = dict(ok=False, error=str(error), PIE='NOT RUN', **trace)
        ue.log_error('Aether World Converter - ' + str(error))
    with receipt.open('x', encoding='utf8') as out:
        json.dump(result, out, indent=2, ensure_ascii=False)
    ue.log('AWC - ' + receipt.name)


if __name__ == '__main__':
    main()

