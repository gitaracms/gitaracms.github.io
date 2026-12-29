const key = cms => 'gitara:ci:' + [cms.owner,cms.repo,cms.branch].join('/')
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms))
const labels = {queued:'Antre',waiting:'Menunggu persetujuan',pending:'Menunggu',requested:'Diminta',
  in_progress:'Berjalan',success:'Berhasil',failure:'Gagal',cancelled:'Dibatalkan',skipped:'Dilewati',
  timed_out:'Waktu habis',action_required:'Perlu tindakan',neutral:'Netral',stale:'Kedaluwarsa'}

export function inspectRuns(data, sha, seen) {
  const runs = data.workflow_runs.filter(r => r.head_sha === sha)
  for (const run of runs) seen.add(run.id)
  const complete = runs.length > 0 && seen.size === runs.length && data.total_count <= runs.length &&
    runs.every(r => r.status === 'completed' && r.conclusion)
  return {runs,complete,success:complete && runs.every(r => r.conclusion === 'success')}
}

function store(id,value) {
  try {
    if(value) sessionStorage.setItem(id,JSON.stringify(value))
    else sessionStorage.removeItem(id)
  } catch { /* Monitoring still works without storage. */ }
}

function popup(start) {
  const dialog = document.createElement('dialog')
  dialog.className = 'modal-dialog'
  dialog.id = 'save-ci'
  dialog.setAttribute('closedby','none')
  dialog.setAttribute('aria-labelledby','ci-title')
  dialog.style.cssText = 'width:min(430px,92vw);max-height:90dvh;padding:24px;border-radius:18px;overflow-wrap:anywhere'
  dialog.innerHTML = `
    <header style="display:flex;justify-content:space-between;font-size:13px"><b>GITARA / CI</b><time></time></header>
    <h2 id="ci-title" aria-live="polite" style="font-size:21px;margin:16px 0 10px"></h2>
    <progress style="width:100%;accent-color:#fddb45"></progress>
    <p style="margin:12px 0"></p>
    <ul style="font-size:14px;display:grid;gap:8px"></ul>
    <a hidden target="_blank" rel="noopener noreferrer" style="text-decoration:underline;font-size:14px"></a>
    <aside hidden style="margin-top:16px;font-size:14px">Status tidak berubah? Refresh halaman untuk memeriksa lagi. Tidak perlu menyimpan ulang.</aside>
    <button hidden type="button" style="margin-top:16px;padding:10px 16px;background:#ffe451;color:#161616;border-radius:10px;font-weight:bold"></button>`
  const get = s => dialog.querySelector(s)
  const button = get('button')
  let locked = true
  dialog.oncancel = e => {if(locked)e.preventDefault()}
  const tick = () => {
    const seconds = Math.floor((Date.now()-start)/1000)
    get('time').textContent = [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
    if(seconds >= 90 && get('a').hidden) {
      get('aside').hidden = false
      get('aside').textContent = 'Jika macet, refresh halaman. Periksa commit di GitHub sebelum mencoba lagi.'
    }
    if(seconds >= 90 && !get('a').hidden && locked) {
      get('aside').textContent = 'Status tidak berubah? Refresh halaman untuk memeriksa lagi. Tidak perlu menyimpan ulang.'
      get('aside').hidden = button.hidden = false
      button.textContent = 'Refresh halaman'
      button.onclick = () => location.reload()
    }
  }
  const timer = setInterval(tick,1000)
  dialog.onclose = () => { clearInterval(timer); dialog.remove() }
  document.body.append(dialog)
  dialog.showModal()
  function status(title,detail) {
    if(get('h2').textContent !== title)get('h2').textContent = title
    get('p').textContent = detail
  }
  status('Menyimpan perubahan','Mengirim data ke GitHub…')
  tick()
  return {get,status,close:()=>dialog.close(),finish(title,detail) {
    clearInterval(timer)
    locked = false
    status(title,detail)
    get('progress').hidden = get('aside').hidden = true
    button.hidden = false
    button.textContent = 'Kembali ke editor'
    button.onclick = () => dialog.close()
    button.focus()
  }}
}

async function monitor(cms,ui,record) {
  const {sha,start} = record
  const id = key(cms)
  const seen = new Set(record.ids)
  const repo = [cms.owner,cms.repo].map(encodeURIComponent).join('/')
  const headers = cms._headers(false)
  const base = cms.apiBase + '/repos/' + repo + '/actions/runs'
  const link = ui.get('a')
  link.hidden = false
  link.href = 'https://github.com/'+repo+'/commit/'+sha+'/checks'
  link.textContent = 'Lihat pemeriksaan '+sha.slice(0,7)+' ↗'
  ui.status('Menunggu GitHub Actions','Commit tersimpan. Mencari workflow untuk perubahan ini…')
  let previous = '', errors = 0
  function finish(...args) {
    store(id,null)
    ui.finish(...args)
  }
  for (;;) {
    let delay = 5000
    try {
      const response = await fetch(base+'?head_sha='+sha+'&per_page=100',
        {headers,cache:'no-store',signal:AbortSignal.timeout(15000)})
      if(!response.ok) {
        delay = Math.max(15000,1000*Number(response.headers.get('Retry-After')||0))
        if([401,403,404].includes(response.status) && !seen.size && !response.headers.get('Retry-After'))
          return finish('Status CI tidak tersedia','Commit tersimpan. Periksa izin baca Actions pada token dan cek hasilnya di GitHub.')
        throw Error('Actions unavailable')
      }
      const {runs,complete,success} = inspectRuns(await response.json(),sha,seen)
      errors = 0
      record.ids = [...seen]
      store(id,record)
      const list = ui.get('ul')
      list.replaceChildren()
      for(const run of runs) {
        const item = document.createElement('li')
        const state = run.conclusion || run.status
        item.textContent = run.name+' · '+(labels[state] || state)
        list.append(item)
      }
      const signature = runs.map(r=>[r.id,r.run_attempt,r.conclusion].join('/')).sort().join(',')
      if(complete && previous===signature && Date.now()-start>=10000)
        return finish(success?'CI berhasil':'CI selesai dengan catatan',success?
          'Semua workflow yang terdeteksi berhasil.':'Commit tersimpan. Periksa hasil workflow di GitHub sebelum menyimpan ulang.')
      previous = complete ? signature : ''
      if(!seen.size && Date.now()-start>=120000)
        return finish('Workflow belum terdeteksi','Commit tersimpan. Refresh halaman dan cek GitHub Actions jika repo ini menggunakan CI.')
      if(seen.size) {
        const done = runs.filter(r=>r.status==='completed').length
        const running = runs.find(r=>r.status==='in_progress')
        const title = complete?'Memastikan hasil CI':running?'CI sedang berjalan':'Menunggu GitHub Actions'
        ui.status(title,'Commit tersimpan. '+done+' dari '+seen.size+' workflow selesai.')
        if(running) {
          const jobs = await fetch(base+'/'+running.id+'/jobs?per_page=100',
            {headers,cache:'no-store',signal:AbortSignal.timeout(5000)}).then(r=>r.ok?r.json():null).catch(()=>null)
          for(const job of jobs?.jobs||[])if(job.status==='in_progress'){
            const step = job.steps?.find(s=>s.status==='in_progress')
            const item = document.createElement('li')
            item.textContent = '→ '+job.name+(step?' / '+step.name:'')
            list.append(item)
          }
        }
      }
    } catch {
      previous = ''
      delay = Math.max(delay,Math.min(30000,5000*++errors))
      ui.status('Memeriksa ulang CI','Commit tersimpan. Status GitHub belum bisa dibaca. Jika macet, refresh halaman.')
    }
    await sleep(delay)
  }
}

export async function withCI(cms,write) {
  if(document.querySelector('#save-ci[open]'))throw Error('Penyimpanan masih berlangsung.')
  const ui = popup(Date.now())
  let result
  try {
    result = await write(path=>ui.status('Menyimpan perubahan',path))
  } catch(error) {
    ui.close()
    throw error
  }
  const sha = result?.commit?.sha
  if(!sha)ui.finish('Status CI tidak tersedia','GitHub tidak mengembalikan ID commit. Periksa repositori.')
  else {
    const record = {sha,start:Date.now(),ids:[]}
    store(key(cms),record)
    void monitor(cms,ui,record)
  }
  return result
}

export function resumeCI(cms) {
  if(document.querySelector('#save-ci[open]'))return
  let record
  try { record = JSON.parse(sessionStorage.getItem(key(cms))) } catch { return }
  if(/^[a-f0-9]{40}$/.test(record?.sha) && Array.isArray(record.ids))
    void monitor(cms,popup(record.start),record)
}
