// Check only freshly generated fixtures, with both first-import and persistence receipts.
import fs from 'node:fs/promises';
import path from 'node:path';
import {need} from '../app/core/codec.mjs';

function samePose(a,b){
  if(!a||!b)return false;
  const close=(x,y,n,eps,sign=1)=>x.length===n&&y.length===n&&x.every((v,i)=>Math.abs(v-sign*y[i])<=eps);
  return close(a.cm,b.cm,3,0.01)&&close(a.scale,b.scale,3,1e-5)&&
    (close(a.quat,b.quat,4,1e-5)||close(a.quat,b.quat,4,1e-5,-1));
}

export async function checkImports(work,cases,call,result){
  const failures=[];
  result.imports={};
  for(const [name,proof] of Object.entries(cases)){
    const log=result.imports[name]={folder:proof.folder,stage:'first'};
    try{
      const folder=proof.folder,partial=name==='partial';
      need(proof.check.incomplete===partial,'Estado parcial inesperado');
      const manifest=JSON.parse(await fs.readFile(path.join(work,folder,'manifest.json'),'utf8'));
      const ids=manifest.nodes.filter(n=>n.mesh!==null||n.light!==null).map(n=>n.id).sort();
      const args=partial?{folder,allowPartial:true}:{folder};
      if(partial){
        let denied=false;
        try{await call('awc_import_unreal',{folder});}
        catch(e){if(!e.message.includes('Confirme allowPartial'))throw e;denied=true;}
        need(denied,'O modo estrito aceitou o pacote parcial');
        log.strictRejected=true;
      }
      for(const stage of ['first','again']){
        log.stage=stage;
        const data=log[stage]=await call('awc_import_unreal',args);
        need(data.ok&&data.sha256===proof.check.sha256&&data.incomplete===partial&&
          data.reused===(stage==='again'),'Recibo inesperado. Use um AWCLab novo para esta rodada.');
        const inv=data.inventory;
        need(!inv.duplicates.length&&!inv.missing.length&&!inv.conflicts.length&&!data.missing_materials.length&&
          JSON.stringify(ids)===JSON.stringify(Object.keys(inv.found).sort()),'IDs ou materiais divergentes');
        need(new Set(ids.map(key=>inv.found[key].actor_path)).size===ids.length,'Ator compartilhado entre IDs');
        need(JSON.stringify(data.pending)===JSON.stringify(manifest.source?.missing??[]),'Pendências divergentes');
      }
      const {first,again}=log;
      need(first.level===again.level&&first.assets===again.assets,'Nível ou assets divergentes');
      for(const key of ids){
        const a=first.inventory.found[key],b=again.inventory.found[key];
        need(samePose(a.pose,b.pose),'Transformação divergente: '+key);
        for(const field of ['actor_path','actor_type','meshes','lights','materials','parent'])
          need(JSON.stringify(a[field])===JSON.stringify(b[field]),'Vínculo divergente: '+key+' / '+field);
      }
      log.stage='PASS';
    }catch(e){
      log.error=e.message;
      failures.push(name);
    }
    console.log('AWCLab • '+name+' • '+(log.error??log.stage));
  }
  need(!failures.length,'Falhas no AWCLab: '+failures.join(', '));
}
