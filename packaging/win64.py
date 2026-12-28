"""Cross-build x64 launcher using GNU GCC and binutils with i386pep support."""
import subprocess as sp
import tempfile
from pathlib import Path
from sys import argv

root = Path(__file__).resolve().parents[1]
out = Path(argv[1]).resolve()
with tempfile.TemporaryDirectory() as t:
    def run(*args):
        sp.run(args, cwd=t, check=True)
    libraries = {'kernel32':['GetModuleFileNameW','ExitProcess'], 'shell32':['ShellExecuteW'], 'user32':['MessageBoxW']}
    # Build import libraries only. The temporary headers provide symbol names to ld.
    for lib, symbols in libraries.items():
        Path(t,'imports.s').write_text(''.join(f'.globl {name}\n{name}: ret\n' for name in symbols))
        run('as','imports.s','-o','imports.o')
        run('objcopy','-O','pe-x86-64','imports.o','imports.obj')
        definition=Path(t,lib+'.def')
        definition.write_text('LIBRARY '+lib+'.dll\nEXPORTS\n'+'\n'.join(symbols)+'\n')
        run('ld','-mi386pep','--dll','--no-insert-timestamp','--out-implib',lib+'.a',definition,'imports.obj','-o',lib+'.dll','--entry','0')
    run('gcc','-c','-O2','-mabi=ms','-march=x86-64','-fshort-wchar','-fno-asynchronous-unwind-tables',
        '-fno-merge-constants','-fno-ident','-ffreestanding','-fpie','-fno-tree-vectorize',
        root/'packaging/windows.c','-o','start.elf')
    run('ld','-mi386pep','--subsystem','windows','--entry','entry','--no-insert-timestamp',
        '--dynamicbase','--nxcompat','-s','start.elf',*(k+'.a' for k in libraries),'-o',out)

