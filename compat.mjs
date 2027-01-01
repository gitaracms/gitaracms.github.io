import {readFile,lstat,writeFile,rename,unlink} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {extendOptional,integrationVersion,resolveSchema,optionalFlags} from './gitara-forms.js'
import {defaultLayout,validateLayout} from './preview.js'
import {activePages} from './gitara-pages.js'

export function inspect(schema){
  if(!Array.isArray(schema?.collections))throw Error('collections harus berupa daftar.')
  if(schema.layout?.enabled===true){
    defaultLayout(schema.layout)
    if(schema.collections.some(c=>c.file?.replace(/^\.\//,'')==='data/layout.json'))throw Error('data/layout.json dicadangkan untuk Layout.')
  }
  const ids=new Set()
  function unique(nodes,parent){
    const keys=new Set()
    for(const node of nodes){
      const key=node?.key??node?.name
      if(!key||keys.has(key))throw Error('Field kosong atau duplikat di '+parent+': '+key)
      keys.add(key)
      if(node.type==='repeater')unique(node.fields||[],parent+'.'+key)
    }
  }
  for(const col of schema.collections){
    const key=col?.id??col?.key
    if(!key||ids.has(key)||!col.file?.trim())throw Error('Periksa ID dan file koleksi: '+key)
    ids.add(key)
    unique(col.fields||[],key)
  }
  const live=resolveSchema(activePages(schema))
  if(!live.collections.length)throw Error('Tidak ada koleksi aktif.')
  return live.collections.map(c=>c.id??c.key)
}

export async function compatibility(command,target,dry){
  const dir=resolve(target,'data'),path=resolve(dir,'schema.json')
  if(!(await lstat(dir)).isDirectory()||!(await lstat(path)).isFile())throw Error('Gunakan data/schema.json asli.')
  const raw=await readFile(path,'utf8'),schema=JSON.parse(raw)
  const active=inspect(schema)
  if(schema.layout?.enabled===true){
    const file=resolve(dir,'layout.json')
    const stat=await lstat(file).catch(e=>{if(e.code!=='ENOENT')throw e})
    if(stat){
      if(!stat.isFile())throw Error('Gunakan data/layout.json asli.')
      validateLayout(schema.layout,JSON.parse(await readFile(file,'utf8')))
    }
    console.log('Layout:',schema.layout.sections.length,'section ·',stat?'susunan valid':'susunan bawaan')
  }
  const version=schema.gitaraIntegration?.version
  const supported=/^1(?:\.\d+){0,2}$/
  console.log('Schema',schema.version??'lama','· Integrasi',version??'lama (tanpa versi)')
  console.log('Koleksi aktif:',active.join(', '))
  const flags=optionalFlags(schema)
  for(const key of Object.keys(flags))console.log(key,schema.features?.[key]===true?'aktif':'nonaktif')
  const safe=supported.test(schema.version??'1')&&
    (schema.gitaraIntegration===undefined||supported.test(version))
  if(!safe)throw Error('Versi tidak dikenal. Gunakan CLI yang sesuai sebelum migrasi.')
  if(command==='upgrade')return upgrade(target,path,raw,schema,dry)
  if(command!=='migrate'){
    if(command==='doctor'){
      console.log('Visual Editor:',schema.studio?.visual===false?'dinonaktifkan':'dikonfirmasi saat halaman terhubung di Studio')
      for(const name of ['preview.js','gitara-forms.js']){
        const file=await lstat(resolve(target,name)).catch(e=>{if(e.code!=='ENOENT')throw e})
        console.log(name,file?.isFile()?'ada di root':'cek lokasi modul atau bundler')
      }
    }
    return
  }
  if(version&&version!==integrationVersion)throw Error('Versi integrasi berbeda. Migrasi otomatis dibatalkan.')
  if(version) {console.log('Sudah sesuai. Tidak ada perubahan.');return}
  const next={...schema,gitaraIntegration:{version:integrationVersion}}
  inspect(next)
  console.log('Tambah gitaraIntegration.version =',integrationVersion,'di',path)
  if(dry)return
  const backup=path+'.pre-gitara.bak',tmp=path+'.'+process.pid+'.tmp'
  await writeFile(backup,raw,{flag:'wx',mode:0o600})
  console.log('Cadangan:',backup)
  await writeFile(tmp,JSON.stringify(next,null,2)+'\n',{flag:'wx'})
  try{
    if(await readFile(path,'utf8')!==raw)throw Error('Schema berubah. Batal.')
    await rename(tmp,path)
  }finally{await unlink(tmp).catch(e=>{if(e.code!=='ENOENT')throw e})}
}

const upstream={
  'gitara-forms.js':'5340727c3fdbfea54453d555631a0435a9dc8e4c489b62f50ec410a0ffac244f',
  'preview.js':['e192038c11970af53fce07ecc027f3167223b5ce2a632871cca4d449f91e6ab4','524a91b24a57245738bb404050e75e6a7584584e0fbc6e137b4f5cac328fee55']
}
async function upgrade(target,path,raw,schema,dry){
  const plan=[]
  let compatible=false
  for(const [file,hash] of Object.entries(upstream)){
    const dest=resolve(target,file)
    const stat=await lstat(dest).catch(e=>{if(e.code!=='ENOENT')throw e})
    if(!stat?.isFile()){console.log('Lewati modul di luar root:',file);continue}
    const original=await readFile(dest)
    const latest=await readFile(new URL(file,import.meta.url))
    if(!original.equals(latest)){
      if(![hash].flat().includes(createHash('sha256').update(original).digest('hex'))){
        console.log('Pertahankan modul kustom atau versi lain:',file);continue
      }
      plan.push({dest,original,latest})
    }
    if(file==='gitara-forms.js')compatible=true
  }
  // Never enable schema filtering on an unmanaged site.
  if(compatible&&schema.gitara?.preset&&schema.features){
    const active=inspect(schema)
    const added=extendOptional(schema)
    if(added.length){
      if(JSON.stringify(inspect(schema))!==JSON.stringify(active))throw Error('Koleksi aktif berubah.')
      console.log('Fitur baru (nonaktif):',added.join(', '))
      plan.push({dest:path,original:Buffer.from(raw),latest:Buffer.from(JSON.stringify(schema,null,2)+'\n')})
    }
  }
  if(!plan.length){console.log('Tidak ada perubahan otomatis.');return}
  for(const item of plan){
    item.backup=item.dest+'.pre-upgrade.bak'
    console.log('Perbarui',item.dest,'· cadangan',item.backup)
    if(await lstat(item.backup).catch(e=>{if(e.code!=='ENOENT')throw e}))throw Error('Cadangan sudah ada: '+item.backup)
  }
  if(dry)return
  for(const {dest,original,backup} of plan){
    if(!(await readFile(dest)).equals(original))throw Error('File berubah: '+dest)
    await writeFile(backup,original,{flag:'wx',mode:0o600})
  }
  for(const {dest,original,latest} of plan){
    const temp=dest+'.'+process.pid+'.tmp'
    await writeFile(temp,latest,{flag:'wx'})
    try{
      if(!(await readFile(dest)).equals(original))throw Error('File berubah: '+dest)
      await rename(temp,dest)
    }finally{await unlink(temp).catch(e=>{if(e.code!=='ENOENT')throw e})}
  }
}
