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
    <style>
      #save-ci[open]{animation:ciEnter .26s cubic-bezier(.2,.8,.3,1)}
      #save-ci time{font-variant-numeric:tabular-nums;color:var(--dim)}
      #save-ci .ci-flow{display:flex;align-items:center;gap:8px;margin:23px 0 18px;font-size:12px;font-weight:600}
      #save-ci .ci-flow span{display:flex;align-items:center;gap:5px;color:var(--dim)}
      #save-ci .ci-flow i{position:relative;height:2px;flex:1;background:var(--edge);overflow:hidden}
      #save-ci .ci-flow b{border-radius:50%;width:23px;height:23px;display:grid;place-items:center;position:relative;background:var(--well);font-size:12px}
      #save-ci .ci-flow [aria-current]{color:var(--accent)}
      #save-ci [aria-current] b:before{content:'';position:absolute;inset:-1px;border-radius:50%;border:2px solid #ffda6038;border-top-color:currentColor;animation:ciTurn .95s linear infinite}
      #save-ci [aria-current]+i:before{content:'';position:absolute;inset:0;background:var(--accent);animation:ciPass 1.35s ease-in-out infinite}
      #save-ci .ci-flow .done b{color:#141517;background:var(--accent);animation:ciEnter .25s ease-out}
      #save-ci .ci-flow .done+i{background:var(--accent)}
      #save-ci .ci-flow .done{color:var(--ink)}
      #save-ci .ci-flow .warning b{background:#ffb098}
      #save-ci h2{line-height:1.25}
      #save-ci ul{margin-bottom:12px}
      #save-ci a{display:block;color:var(--accent);margin:12px 0;font-size:13px}
      #save-ci button{margin-top:14px}
      @keyframes ciEnter{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
      @keyframes ciTurn{to{transform:rotate(360deg)}}
      @keyframes ciPass{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
      @media(prefers-reduced-motion:reduce){#save-ci[open],#save-ci * ,#save-ci *:before{animation:none!important}}
      @media(max-width:380px){#save-ci .ci-flow{gap:4px;font-size:11px}}
    </style>
    <header style="display:flex;justify-content:space-between;font-size:13px"><b>GITARA / CI</b><time></time></header>
    <div class="ci-flow" aria-label="Tahap penyimpanan">
      <span><b>1</b>Commit</span><i></i><span><b>2</b>CI</span><i></i><span><b>3</b>Hasil</span>
    </div>
    <h2 id="ci-title"  aria-live="polite" style="font-size:21px;margin:16px 0 10px"></h2>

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
  const steps=Array.from(dialog.querySelectorAll('.ci-flow span'))
  function status(title,detail) {
    const stage=locked?(get('a').hidden?0:1):2
    steps.forEach((step,i)=>{
      const complete=i<stage||!locked
      const warn=!locked&&title!=='CI berhasil'&&i>0
      step.classList.toggle('done',complete)
      step.classList.toggle('warning',warn)
      if(i===stage&&locked)step.setAttribute('aria-current','step')
      else step.removeAttribute('aria-current')
      step.querySelector('b').textContent=warn?'!':complete?'✓':String(i+1)
    })
    const heading=get('h2')
    if(heading.textContent!==title){
      heading.textContent=title
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        heading.animate?.([{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:210,easing:'ease-out'})
    }
    get('p').textContent = detail
  }
  status('Menyimpan perubahan','Mengirim data ke GitHub…')
  tick()
  return {get,status,close:()=>dialog.close(),finish(title,detail) {
    clearInterval(timer)
    locked = false
    status(title,detail)
    get('aside').hidden = true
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
