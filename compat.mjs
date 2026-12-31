import {readFile,lstat,writeFile,rename,unlink} from 'node:fs/promises'
import {resolve} from 'node:path'
import {integrationVersion,resolveSchema,optionalFlags} from './gitara-forms.js'
import {activePages} from './gitara-pages.js'

export function inspect(schema){
  if(!Array.isArray(schema?.collections))throw Error('collections harus berupa daftar.')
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
  const version=schema.gitaraIntegration?.version
  const supported=/^1(?:\.\d+){0,2}$/
  console.log('Schema',schema.version??'lama','· Integrasi',version??'lama (tanpa versi)')
  console.log('Koleksi aktif:',active.join(', '))
  const flags=optionalFlags(schema)
  for(const key of Object.keys(flags))console.log(key,schema.features?.[key]===true?'aktif':'nonaktif')
  const safe=supported.test(schema.version??'1')&&
    (schema.gitaraIntegration===undefined||supported.test(version))
  if(!safe)throw Error('Versi tidak dikenal. Gunakan CLI yang sesuai sebelum migrasi.')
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
