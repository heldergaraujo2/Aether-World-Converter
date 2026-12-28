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


def inspect_level(actors, rows, assign):
    wanted = {row['label']: row for row in rows if row['mesh'] is not None or row['light'] is not None}
    found = {}
    unmapped = []
    duplicate = []
    for actor in actors.get_all_level_actors():
        label = str(actor.get_actor_label())
        tags = [str(t) for t in actor.get_editor_property('tags')]
        tag_ids = [t[4:] for t in tags if t.startswith('AWC:')]
        if tag_ids:
            key = tag_ids[0]
        elif assign and label in wanted:
            row = wanted[label]
            key = row['id']
            actor.modify()
            tags.extend(['AWC:' + key, 'AWCCollision:' + row['collision'], 'AWCNav:' + row['navigation']])
            actor.set_editor_property('tags', [ue.Name(t) for t in tags])
            if not row['visible']:
                actor.set_actor_hidden_in_game(True)
        else:
            if assign:
                unmapped.append(label)
            continue
        if key in found:
            duplicate.append(key)
        transform = actor.get_actor_transform()
        components = actor.get_components_by_class(ue.MeshComponent)
        materials = [[m.get_path_name() if m else None for m in c.get_materials()] for c in components]
        origin, extent = actor.get_actor_bounds(False)
        found[key] = dict(label=label, actual_transform=str(transform), bounds_cm=[str(origin), str(extent)],
                          materials=materials, actor_type=actor.get_class().get_name())
    missing = sorted({r['id'] for r in wanted.values()} - set(found))
    return dict(found=found, missing=missing, duplicates=duplicate, unmapped=unmapped)


def execute(package):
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
    root = ('/Game/AWC/Partial_' if incomplete else '/Game/AWC/Lab_') + checksum[:16]
    level = root + '/Map_AWC'
    service = ue.get_editor_subsystem(ue.LevelEditorSubsystem)
    actors = ue.get_editor_subsystem(ue.EditorActorSubsystem)
    library = ue.EditorAssetLibrary
    # Same payload opens its existing level. A changed payload uses a different lab level.
    reused = library.does_asset_exist(level)
    if reused:
        require(service.load_level(level), 'Falha ao reabrir nível')
    else:
        require(service.new_level(level), 'Falha ao criar nível')
        manager = ue.InterchangeManager.get_interchange_manager_scripted()
        source = ue.InterchangeManager.create_source_data(str(scene))
        params = ue.ImportAssetParameters()
        params.set_editor_property('is_automated', True)
        params.set_editor_property('replace_existing', False)
        result = manager.import_scene(root + '/Assets', source, params)
        require(result, 'Interchange.import_scene falhou')
        inspection = inspect_level(actors, doc['nodes'], True)
        require(not inspection['duplicates'], 'IDs duplicados na primeira importação')
        require(library.save_directory(root + '/Assets', only_if_is_dirty=True, recursive=True), 'Não salvou assets')
        require(service.save_current_level(), 'Não salvou nível')
        require(service.load_level(level), 'Não reabriu nível salvo')
    inventory = inspect_level(actors, doc['nodes'], False)
    assets = [str(x) for x in library.list_assets(root + '/Assets', recursive=True)]
    animations = []
    for path in assets:
        data = library.find_asset_data(path)
        kind = str(data.asset_class_path.asset_name)
        if 'Anim' in kind or 'Sequence' in kind:
            animations.append(dict(path=path, kind=kind))
    expected = [{'clip': a['name'], 'seconds': a['duration'], 'tracks': a['tracks'],
                 'playback': 'NOT RUN'} for a in doc['animations']]
    if not reused:
        inventory['unmapped'] = inspection['unmapped']
    missing_materials = [key for key, item in inventory['found'].items()
                         if any(slot is None for slots in item['materials'] for slot in slots)]
    ok = bool(assets and inventory['found']) and not (inventory['duplicates'] or inventory['missing'] or missing_materials)
    return dict(ok=ok, incomplete=incomplete, pending=(doc.get('source') or {}).get('missing', []), sha256=checksum, version=str(version), level=level, reused=reused, assets=len(assets),
                inventory=inventory, missing_materials=missing_materials, animation_assets=animations,
                expected_clips=expected, PIE='NOT RUN', error=None if ok else 'Confira IDs e materiais no recibo')


def main():
    package = Path(os.environ['AWC_PACKAGE']).resolve()
    receipt = Path(os.environ['AWC_RECEIPT']).resolve()
    require(receipt.parent == package and re.fullmatch(r'ue-[a-f0-9-]{36}\.json', receipt.name), 'Destino inválido')
    try:
        result = execute(package)
    except Exception as error:
        result = dict(ok=False, error=str(error), PIE='NOT RUN')
        ue.log_error('Aether World Converter - ' + str(error))
    with receipt.open('x', encoding='utf8') as out:
        json.dump(result, out, indent=2, ensure_ascii=False)
    ue.log('AWC - ' + receipt.name)


if __name__ == '__main__':
    main()

