"""Build the offline editor from pinned local sources. No network access."""
from pathlib import Path
import hashlib
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
VENDOR = ROOT / 'vendor'


def verify():
    for line in (ROOT / 'packaging/deps.lock').read_text().splitlines():
        checksum, name = line.split()
        if hashlib.sha256((VENDOR / name).read_bytes().replace(b'\r\n',b'\n')).hexdigest() != checksum:
            raise ValueError(f'Hash mismatch: {name}')


def three_plugin(filename):
    src = (VENDOR / filename).read_text('utf8')
    src = re.sub(r"import\s+(\{[^}]*\}) from 'three';", r'const \1 = window.THREE;', src)
    src = re.sub(r"import\s+(\{[^}]*\}) from '../utils/BufferGeometryUtils.js';", r'const \1 = window.AWCUtils;', src)
    src = src.replace('export {', 'return {').replace('export function ', 'function ')
    key = 'AWCUtils' if filename.startswith('Buffer') else filename[:-3]
    suffix = '' if key == 'AWCUtils' else '.' + key
    return f'\nwindow.{key} = (function(){{"use strict";\n{src}\n}})(){suffix};\n'


def build(out):
    verify()
    vendor = (VENDOR/'three.min.js').read_text('utf8') + ';\n'
    for module in ['BufferGeometryUtils.js', 'GLTFLoader.js', 'OrbitControls.js']:
        vendor += three_plugin(module)
    jpeg = (VENDOR / 'jpeg.cjs').read_text('utf8')
    app = 'const jpegDecode=(()=>{const module={};\n' + jpeg + '\nreturn module.exports;})();\n'
    for part in ['core/codec', 'core/scene', 'core/validation', 'core/compat', 'core/bmd', 'core/environment', 'core/world', 'core/replacement', 'core/importers', 'core/export',
                 'core/lab', 'ui/editor', 'ui/map-selection', 'ui/actions']:
        src = (ROOT / 'app' / (part + '.mjs')).read_text('utf8')
        src = re.sub(r'^import .*?;\s*', '', src, flags=re.MULTILINE)
        app += '\n' + re.sub('^export ', '', src, flags=re.MULTILINE) + '\n'
    if '</script' in (vendor+app).lower():
        raise ValueError('Unexpected script end in module')
    html = (ROOT / 'app/ui/index.html').read_text('utf8')
    out.write_text(html.replace('/*VENDORS*/', vendor).replace('/*APP*/', app),encoding='utf8',newline='\n')


if __name__ == '__main__':
    build(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'Aether.html')

