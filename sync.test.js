import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,mkdir,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {sync,discover,inferRoute} from './gitara-sync.mjs';
import {matchesWhen,activePages} from './gitara-pages.js';
async function site(t){
  const dir=await mkdtemp(join(tmpdir(),'gitara-'));
  t.after(()=>rm(dir,{force:true,recursive:true}));
  return dir;
}
test('static source adapters and explicit React route',()=>{
  for(const [file,path] of Object.entries({
    'index.html':'/','gallery/event/index.html':'/gallery/event',
    'src/pages/team.jsx':'/team','src/app/(public)/gallery/page.tsx':'/gallery',
    'src/pages/gallery.vue':'/gallery','pages/gallery/index.vue':'/gallery',
    'src/pages/gallery.astro':'/gallery','src/routes/gallery/+page.svelte':'/gallery',
    'resources/views/gallery.blade.php':'/gallery'
  })){
    assert.equal(inferRoute(file),path);
    const snippet='<h1 data-gitara="name">Hello</h1>';
    const src=file.endsWith('.vue')?'<template>'+snippet+'</template>':snippet;
    assert.equal(discover(src,file).data.name,'Hello');
  }
  assert.equal(discover('<div data-gitara-page="/team"><img src="a.png"></div>','src/App.jsx').col.route,'/team');
});
test('dynamic routes and expressions require concrete mapping',()=>{
  const src='<h1 data-gitara="title">{product.title}</h1>';
  const file='app/products/[slug]/page.tsx';
  assert.throws(()=>discover(src,file),/defaults/);
  assert.throws(()=>discover(src,file,{defaults:{title:'A'}}),/dinamis/);
  assert.equal(discover(src,file,{route:'/products/a',defaults:{title:'A'}}).data.title,'A');
});
test('image discovery, ignored content and conditional fields',()=>{
  const src='<h1 data-gitara="on" data-gitara-type="boolean">true</h1><img src="skip.jpg"><section data-gitara-page="/event"><img src="photo.png"><img data-gitara-ignore src="ignored.jpg"><img data-gitara="banner" data-gitara-if="on=true" src="/banner.jpg"></section>';
  const {col,data}=discover(src,'event/index.html');
  assert.equal(col.fields.length,3);
  assert.equal(discover(src,'event/index.html',{},true).col.fields.length,4);
  assert.equal(data[col.fields[1].key],'event/photo.png');
  assert.equal(matchesWhen(col.fields[2].when,{on:false}),false);
  assert.equal(matchesWhen(col.fields[2].when,{on:true}),true);
  assert.throws(()=>discover('<i data-gitara="__proto__">x</i>','index.html'));
});
test('nested data types are inferred recursively',()=>{
  const result=discover('','page.html',{defaults:{albums:[{photos:[{src:'a.png',featured:true}]}],tags:['aa'],price:0,cv:'cv.pdf'}});
  const fields=result.col.fields;
  assert.deepEqual(fields.map(f=>f.type),['repeater','tags','number','file']);
  assert.deepEqual(fields[0].fields[0].fields.map(f=>f.type),['image','boolean']);
});
test('dry run, resync, retire and restore without erasing Studio edits',async t=>{
  const dir=await site(t),file=join(dir,'index.html'),schema=join(dir,'data/schema.json');
  const src='<h1 data-gitara="title">Awal</h1>';
  await writeFile(file,src);
  await sync(dir,{'dry-run':true});
  await assert.rejects(readFile(schema),{code:'ENOENT'});
  await sync(dir);
  const get=async()=>JSON.parse(await readFile(schema));
  const data=join(dir,(await get()).collections[0].file);
  await writeFile(data,'{"title":"Studio","legacy":0}');
  assert.equal(await sync(dir),0);
  await writeFile(file,'<img data-gitara="cover" src="ok.jpg">');
  await sync(dir);
  assert.deepEqual(activePages(await get()).collections[0].fields.map(f=>f.key),['cover']);
  await writeFile(file,'');
  await sync(dir);
  assert.equal(activePages(await get()).collections.length,0);
  await writeFile(file,src);
  await sync(dir);
  assert.equal(activePages(await get()).collections[0].fields[0].key,'title');
  assert.deepEqual(JSON.parse(await readFile(data)),{title:'Studio',legacy:0,cover:'ok.jpg'});
});
test('conflicts and symlinks do not overwrite data',async t=>{
  const dir=await site(t);
  const src='<h1 data-gitara-page="/" data-gitara="title">A</h1>';
  await writeFile(join(dir,'index.html'),src);
  await writeFile(join(dir,'a.html'),src);
  await assert.rejects(sync(dir),/Route ganda/);
  await assert.rejects(readFile(join(dir,'data/schema.json')),{code:'ENOENT'});
  await symlink(dir,join(dir,'data'),'dir');
  await assert.rejects(sync(dir),/Folder data/);
});
test('Existing preview markers are not routed and unknown conditions fail before saving',()=>{
  assert.equal(discover('<h1 data-gitara="profile.name">Rani</h1>','index.html'),null);
  assert.throws(()=>discover('<img data-gitara="cover" data-gitara-if="missing" src="x.jpg">','index.html'),/kondisi/);
});
