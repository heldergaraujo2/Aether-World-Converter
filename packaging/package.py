"""Make equivalent deterministic portable archives. Use an explicit allowlist."""
from pathlib import Path
import gzip
import hashlib
import io
import shutil
import subprocess as sp
import sys
import tarfile
import tempfile
import zipfile
from bundle import ROOT, build

NAME='AetherWorldConverter-Win64'
out=Path(sys.argv[1]).resolve()
out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    dest=Path(tmp)
    if shutil.disk_usage(out).free<100*1024**2:
        raise SystemExit('Reserve 100 MiB or more for packaging')
    build(dest/'Aether.html')
    exe=dest/'AetherWorldConverter.exe'
    if sys.platform=='win32':
        sp.run(['cl.exe','/nologo','/O2','/GS','/Fe:'+str(exe),str(ROOT/'packaging/windows.c'),
                '/link','/subsystem:windows','/entry:entry','kernel32.lib','user32.lib','shell32.lib'],cwd=tmp,check=True)
    else:
        sp.run([sys.executable,ROOT/'packaging/win64.py',exe],check=True)
    data=exe.read_bytes()
    offset=int.from_bytes(data[60:64],'little')
    if data[:2]!=b'MZ' or data[offset:offset+6]!=b'PE\x00\x00\x64\x86':
        raise SystemExit('Expected PE x64')
    entries={'Aether.html':(dest/'Aether.html').read_bytes(),exe.name:data}
    paths=['README.md','MISSAO_AGENTE_MCP.md','awc.mjs','packaging/deps.lock','integrations/unreal/import_awc.py',
           'tools/configure.mjs','tools/agent-check.mjs','tests/fixtures_original/Portao.glb',
           'vendor/jpeg.cjs','vendor/Apache-2.0.txt','vendor/jpeg-LICENSE.txt','vendor/three-LICENSE.txt',
           'docs/GUIA_INSTALACAO.md','docs/GUIA_UNREAL_5_9.md','docs/MCP.md','docs/FORMATO.md',
           'docs/aether-scene.schema.json','docs/FONTES_E_LICENCAS.md','docs/MATRIZ_FORMATOS.md']
    for part in ('app/core','app/cli'):
        paths.extend(p.relative_to(ROOT).as_posix() for p in sorted((ROOT/part).glob('*.mjs')))
    for item in paths:
        p=ROOT/item
        if p.is_symlink() or not p.resolve().is_relative_to(ROOT):
            raise SystemExit('Unsafe item '+item)
        entries[item]=p.read_bytes()
    entries['SHA256SUMS.txt']=''.join(f'{hashlib.sha256(b).hexdigest()}  {k}\n' for k,b in sorted(entries.items())).encode()
    archive=io.BytesIO()
    with tarfile.open(fileobj=archive,mode='w') as tar,zipfile.ZipFile(out/(NAME+'.zip'),'w') as z:
        for key,content in sorted(entries.items()):
            name=NAME+'/'+key
            info=tarfile.TarInfo(name)
            info.size=len(content)
            info.mode=0o755 if key.endswith('.exe') else 0o644
            tar.addfile(info,io.BytesIO(content))
            zi=zipfile.ZipInfo(name,(2026,12,27,0,0,0))
            zi.external_attr=info.mode<<16
            z.writestr(zi,content,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    (out/(NAME+'.tar.gz')).write_bytes(gzip.compress(archive.getvalue(),compresslevel=9,mtime=0))
    for suffix in ('.zip','.tar.gz'):
        f=out/(NAME+suffix)
        digest=hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.name+'\n'
        (out/(f.name+'.sha256')).write_text(digest,encoding='ascii')
        print(digest,end='')
    print(len(entries),'entries in each archive')

