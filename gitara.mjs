#!/usr/bin/env node
import {withFeatures,displayRows,visibleData} from './gitara-forms.js';
import {parseArgs} from 'node:util';
import {mkdir,writeFile,readFile,lstat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {starters,customSite,initialize} from './core/starters.js';

async function main() {
  const {values,positionals:[command,target='.',...extra]} = parseArgs({
    allowPositionals:true,options:{help:{type:'boolean',short:'h'},version:{type:'boolean',short:'v'},site:{type:'string'},title:{type:'string'},images:{type:'boolean'},preset:{type:'string'},collections:{type:'string'},'dry-run':{type:'boolean'}}
  });
  if(values.version){console.log(JSON.parse(await readFile(new URL('./package.json',import.meta.url),'utf8')).version);return}
  if(!values.help&&['doctor','validate','migrate','upgrade'].includes(command)&&!extra.length){
    const {compatibility}=await import('./compat.mjs');
    return compatibility(command,target,values['dry-run']);
  }
  if (values.help || !command || command==='list') {
    console.log('gitara init [folder] --preset <id> [--collections "Agenda,Galeri"] [--dry-run]');
    console.log('gitara rss [folder] --site https://example.org/ [--title Blog] [--dry-run]');
    console.log('gitara sync [folder] [--images] [--dry-run]');
    console.log('gitara upgrade [folder] [--dry-run]');
    console.log('gitara doctor [folder] | gitara validate [folder] | gitara migrate [folder] [--dry-run]');
    for (const p of starters) console.log(p.id,p.label);
    return;
  }
  if(command==='rss'&&!extra.length){
    const site=new URL(values.site);
    if(!['http:','https:'].includes(site.protocol)||site.username||site.password)throw Error('Periksa --site.');
    if(!site.pathname.endsWith('/'))site.pathname+='/';
    const root=resolve(target);
    const load=async path=>{
      const full=resolve(root,path);
      if(!(await lstat(full)).isFile())throw Error('Bukan berkas biasa: '+path);
      return JSON.parse(await readFile(full,'utf8'));
    };
    const schema=await load('data/schema.json');
    if(!schema.collections.some(c=>c.id==='articles'&&c.file==='data/articles.json'))throw Error('Gunakan preset blog dengan data/articles.json.');
    const raw=await load('data/articles.json');
    const rows=visibleData(schema,'articles',displayRows('articles',raw))||[];
    const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const feed=rows.filter(x=>x.title).map(x=>{
      const link=new URL(x.link||x.slug||'',site);
      if(!['http:','https:'].includes(link.protocol))throw Error('Tautan artikel tidak valid.');
      return '<item><title>'+escape(x.title)+'</title><link>'+escape(link.href)+'</link><description>'+escape(x.summary)+'</description></item>';
    });
    const title=escape(values.title||site.hostname);
    const xml='<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+title+'</title><link>'+escape(site.href)+'</link><description>'+title+'</description>'+feed.join('')+'</channel></rss>';
    const path=resolve(root,'rss.xml');
    if(!values['dry-run']){
      const {rename,unlink}=await import('node:fs/promises');
      const temp=path+'.'+process.pid+'.tmp';
      await writeFile(temp,xml,{flag:'wx'});
      try{await rename(temp,path)}catch(e){await unlink(temp);throw e}
    }
    console.log(path,feed.length+' artikel');return;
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
  for(const file of ['gitara-forms.js','gitara-display.js','DISPLAY-LICENSES.txt','preview.js']){
    const helper=resolve(root,file);
    if(!await stat(helper)){
      console.log('+',helper);
      if(!values['dry-run']) await writeFile(helper,await readFile(new URL(file,import.meta.url)),{flag:'wx'});
    }else console.log('Pertahankan',helper);
  }
  console.log("Visual Editor: import { enableGitaraVisual } from './preview.js'; enableGitaraVisual(); Petunjuk: https://github.com/gitaracms/gitaracms.github.io#visual-editor");
  console.log('Pasang mountGitara di frontend. Panduan: https://gitaracms.github.io/panduan.html#forms');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
