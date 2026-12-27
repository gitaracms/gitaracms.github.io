#!/usr/bin/env node
import {withFeatures} from './gitara-forms.js';
import {parseArgs} from 'node:util';
import {mkdir,writeFile,readFile,lstat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {starters,customSite,initialize} from './core/starters.js';

async function main() {
  const {values,positionals:[command,target='.',...extra]} = parseArgs({
    allowPositionals:true,options:{images:{type:'boolean'},preset:{type:'string'},collections:{type:'string'},'dry-run':{type:'boolean'}}
  });
  if (!command || command==='list') {
    console.log('gitara init [folder] --preset <id> [--collections "Agenda,Galeri"] [--dry-run]');
    console.log('gitara sync [folder] [--images] [--dry-run]');
    for (const p of starters) console.log(p.id,p.label);
    return;
  }
  if(command==='sync'&&!extra.length){
    const {sync}=await import('./gitara-sync.mjs');
    await sync(target,values);
    return;
  }
  let chosen=starters.find(p=>p.id===values.preset);
  if (command!=='init'||extra.length||!chosen) throw Error('Gunakan gitara list untuk melihat pilihan.');
  if (values.collections!==undefined) {
    if (chosen.id!=='custom') throw Error('--collections hanya untuk custom.');
    chosen=customSite(values.collections.split(','));
  }
  chosen=withFeatures(chosen);
  const root=resolve(target);
  const stat=async path=>lstat(path).catch(e=>{if(e.code!=='ENOENT') throw e;});
  const data=await stat(resolve(root,'data'));
  if (data && !data.isDirectory()) throw Error('data harus berupa direktori asli.');

  const shaCache=new Map();
  await initialize({
    shaCache,
    async getJSON(path) {
      const file=resolve(root,path), info=await stat(file);
      if (!info) return null;
      if (!info.isFile()) throw Error('Bukan file biasa: '+path);
      shaCache.set(path,true);
      return JSON.parse(await readFile(file,'utf8'));
    },
    async saveJSON(path,value) {
      console.log('+',resolve(root,path));
      if (values['dry-run']) return;
      await mkdir(resolve(root,'data'),{recursive:true});
      await writeFile(resolve(root,path),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
    }
  },chosen);
  for(const file of ['gitara-forms.js','gitara-display.js','DISPLAY-LICENSES.txt']){
    const helper=resolve(root,file);
    if(!await stat(helper)){
      console.log('+',helper);
      if(!values['dry-run']) await writeFile(helper,await readFile(new URL(file,import.meta.url)),{flag:'wx'});
    }else console.log('Pertahankan',helper);
  }
  console.log('Pasang mountGitara di frontend. Panduan: https://gitaracms.github.io/panduan.html#forms');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
