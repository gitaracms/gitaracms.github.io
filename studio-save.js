// Publish one snapshot. Unreferenced blobs never update the branch or trigger Pages.
export async function saveContent(cms, path, text, pending, progress, extra = []) {
  const files = [[path,text],...extra]
  if(new Set(files.map(([name])=>name)).size!==files.length)throw Error('Lokasi konten ganda.')
  const media = Object.entries(pending || {}).filter(([name]) => files.some(([,body])=>body.includes(name)))
  progress('Mengirim ' + path)
  if (!media.length && files.length===1) return cms.saveText(path, text)

  const base = cms.apiBase + '/repos/' + [cms.owner, cms.repo].map(encodeURIComponent).join('/')
  const branch = cms.branch.split('/').map(encodeURIComponent).join('/')
  const encodePath = value => value.split('/').map(encodeURIComponent).join('/')
  const conflict = () => new Error('409: File atau branch berubah di GitHub.')
  async function request(endpoint, body, method = 'POST', optional = false) {
    const response = await fetch(base + endpoint, {
      headers: cms._headers(true), cache: 'no-store', method: body ? method : 'GET',
      body: body ? JSON.stringify(body) : undefined
    })
    if (optional && response.status === 404) return null
    if (!response.ok) {
      if (method === 'PATCH' && [409,422].includes(response.status)) throw conflict()
      throw Error((await response.json().catch(()=>null))?.message || 'GitHub HTTP ' + response.status)
    }
    return response.json()
  }
  const head = await request('/commits/' + branch)
  const read = name => request('/contents/' + encodePath(name) + '?ref=' + head.sha, null, 'GET', true)
  for(const [path] of files){
    const current = await read(path)
    if (current ? current.sha !== cms.shaCache.get(path) : cms.shaCache.has(path)) throw conflict()
  }
  const tree = []
  for (const [name, {file}] of media) {
    if (files.some(([p])=>p===name) || name.split('/').some(p=>!p || p==='.' || p==='..' || p.startsWith('.git')))
      throw Error('Lokasi media tidak valid.')
    progress('Mengunggah ' + (tree.length+1) + '/' + media.length + ' · ' + file.name)
    if (await read(name)) throw Error('Media sudah ada. Pilih nama baru untuk ' + name)
    const bytes = new Uint8Array(await file.arrayBuffer())
    let binary = ''
    for (let i=0;i<bytes.length;i+=32768) binary += String.fromCharCode(...bytes.subarray(i,i+32768))
    const blob = await request('/git/blobs', {content:btoa(binary), encoding:'base64'})
    tree.push({path:name, mode:'100644', type:'blob', sha:blob.sha})
  }
  progress('Menyimpan perubahan dalam satu commit')
  const versions=new Map()
  for(const [path,text] of files){
    const content = await request('/git/blobs', {content:text,encoding:'utf-8'})
    tree.push({path, mode:'100644', type:'blob', sha:content.sha})
    if(!content?.sha)throw Error("Blob gagal")
    versions.set(path,content)
  }
  const content=versions.get(path)
  const snapshot = await request('/git/trees', {base_tree:head.commit.tree.sha, tree})
  const commit = await request('/git/commits', {
    message:'chore(cms): update ' + files.map(([p])=>p).join(', '), tree:snapshot.sha, parents:[head.sha]
  })
  await request('/git/refs/heads/' + branch, {sha:commit.sha,force:false}, 'PATCH')
  for(const [name,blob] of versions)cms.shaCache.set(name,blob.sha)
  return {commit,content}
}
