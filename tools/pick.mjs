import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {convert} from '../app/cli/io.mjs';
import {need} from '../app/core/codec.mjs';
const run=promisify(execFile);
async function pick(){
  need(process.platform==='win32','Esta janela usa Windows. Em outros sistemas use a CLI ou Data / Pasta.');
  const shell=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  const ps=['-NoProfile','-STA','-NonInteractive','-Command'];
  const {stdout}=await run(shell,[...ps,[
    'Add-Type -AssemblyName System.Windows.Forms',
    '$dlg = New-Object System.Windows.Forms.OpenFileDialog',
    '$dlg.Title = "Aether World Converter - Abrir mapa ou item"',
    '$dlg.Filter = "Mapa ou modelo|*.map;*.bmd;*.glb;*.gltf|Terreno|*.map|Itens e objetos|*.bmd|glTF|*.glb;*.gltf"',
    'if ($dlg.ShowDialog() -eq [Windows.Forms.DialogResult]::OK) { [Console]::Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($dlg.FileName))) }'
  ].join('; ')],{windowsHide:true});
  if(!stdout.trim())return;
  const selected=Buffer.from(stdout.trim(),'base64').toString('utf8');
  need(path.isAbsolute(selected)&&/\.(bmd|map|glb|gltf)$/i.test(selected),'Extensão não permitida');
  const parent=path.join(os.homedir(),'AetherWorldConverter','Exportacoes');
  await fs.mkdir(parent,{recursive:true});
  const name=path.basename(selected,path.extname(selected))+'-'+Date.now();
  const out=path.join(parent,name);
  console.log('Lendo',selected);
  try{await convert(selected,out,undefined,true);}
  catch(e){
    if(!/\.map$/i.test(selected)||!/BMD|[dD]ependência ausente|^Falta /.test(e.message))throw e;
    const dialog='Add-Type -AssemblyName System.Windows.Forms; $v=[Windows.Forms.MessageBox]::Show("Modelos ou texturas indisponiveis. Gerar pacote PARCIAL para inspecao?","Aether World Converter","YesNo","Warning","Button2"); [Console]::Write($v.ToString())';
    const answer=await run(shell,[...ps,dialog],{windowsHide:true});
    if(answer.stdout.trim()!=='Yes')return;
    const result=await convert(selected,out,undefined,true,false,{allowPartial:true});
    if(result.incomplete)console.log('PACOTE PARCIAL. Veja pendencias.json');
  }
  const preview=path.join(out,'preview.html');
  console.log('Pacote e visualizador em',out);
  await run(shell,[...ps,'Start-Process -FilePath $env:AWC_PREVIEW'],{env:{...process.env,AWC_PREVIEW:preview},windowsHide:true});
}
pick().catch(e=>{console.error('Falha • '+e.message);process.exitCode=2;});
