  const DEFAULT_SCHEMA = {
    version: '1.0',
    collections: [
      {
        id: 'profile',
        label: 'Profil & Bio',
        file: 'data/profile.json',
        type: 'single',
        fields: [
          { key: 'name', label: 'Nama Lengkap', type: 'text' },
          { key: 'role', label: 'Jabatan / Role', type: 'text' },
          { key: 'tagline', label: 'Tagline Hero', type: 'text' },
          { key: 'about', label: 'Tentang Saya', type: 'richtext' },
          { key: 'avatar', label: 'Foto Profil', type: 'image' },
          { key: 'resume', label: 'CV / Resume (PDF)', type: 'file', accept: '.pdf,application/pdf' },
          { key: 'location', label: 'Lokasi', type: 'text' },
          { key: 'email', label: 'Email Kontak', type: 'text' },
          { key: 'github', label: 'URL GitHub', type: 'url' },
          { key: 'linkedin', label: 'URL LinkedIn', type: 'url' }
        ]
      },
      {
        id: 'projects',
        label: 'Daftar Proyek',
        file: 'data/projects.json',
        type: 'list',
        itemLabel: 'title',
        fields: [
          { key: 'title', label: 'Judul Proyek', type: 'text' },
          { key: 'category', label: 'Kategori', type: 'text' },
          { key: 'year', label: 'Tahun', type: 'text' },
          { key: 'description', label: 'Deskripsi Singkat', type: 'richtext' },
          { key: 'cover_image', label: 'Gambar Cover', type: 'image' },
          { key: 'tags', label: 'Teknologi / Tags', type: 'tags' },
          { key: 'demo_url', label: 'Link Demo / Repo', type: 'url' }
        ]
      }
    ]
  };

  const DEFAULT_PROFILE = {
    name: 'Nama Lengkap Anda',
    role: 'Web Developer & Designer',
    tagline: 'Membangun pengalaman web yang bersih, cepat, dan berkarakter.',
    about: 'Tulis deskripsi singkat tentang diri Anda di sini.',
    avatar: 'https://placehold.co/400x400/18181b/ffffff?text=Foto+Profil',
    resume: '',
    location: 'Jakarta, Indonesia',
    email: 'email@contoh.com',
    github: 'https://github.com/username',
    linkedin: 'https://linkedin.com/in/username'
  };

  const DEFAULT_PROJECTS = [
    {
      title: 'Proyek Pertama',
      category: 'Web Design',
      year: '2026',
      description: 'Deskripsi singkat proyek pertama Anda.',
      cover_image: 'https://placehold.co/800x600/18181b/ffffff?text=Project+Preview',
      tags: ['HTML', 'CSS', 'JavaScript'],
      demo_url: 'https://github.com/username'
    }
  ];


const fields = {
  title:['Judul'], description:['Deskripsi','richtext'], image:['Gambar','image'],
  link:['Tautan','url'], price:['Harga','number'], photos:['Galeri','gallery'],
  category:['Kategori'], author:['Penulis'], tags:['Tag','tags'], body:['Isi','richtext'],
  attachment:['Lampiran','file'], name:['Nama'], email:['Email'], phone:['Telepon'],
  role:['Peran'], period:['Periode'], address:['Alamat','textarea'], date:['Tanggal'],
  question:['Pertanyaan'], answer:['Jawaban','richtext'], button:['Teks tombol']
};

function section(id,label,keys='title description image',type='list') {
  const columns = keys.split(' ').map(key=>{
    const [label,type='text'] = fields[key];
    return {key,label,type};
  });
  return {id,label,type,file:`data/${id}.json`,itemLabel:columns[0].key,fields:columns};
}
const single = (id,label,keys) => section(id,label,keys,'single');
function preset(id,label,...collections) {
  return {id,label,schema:{version:'1.0',collections},data:collections.map(c=>c.type==='list'?[]:{})};
}
const category = section('categories','Kategori','title description');
const pricing = section('pricing','Harga','title price description link');
const profile = single('site','Profil','name description image link');
const contacts = single('contact','Kontak','email phone address link');
const portfolio = preset('portfolio','Portfolio',
  {...DEFAULT_SCHEMA.collections[0],label:'Profil, Hero & Kontak'}, DEFAULT_SCHEMA.collections[1],
  section('skills','Keahlian / Skills','name category image'),
  section('experience','Pengalaman Kerja','name role period description'),
  section('organization','Organisasi','name role period description'),
  section('education','Pendidikan','name period description'));
portfolio.data[0]=DEFAULT_PROFILE;
portfolio.data[1]=DEFAULT_PROJECTS;

export function customPreset(names) {
  if (!Array.isArray(names) || !names.length) throw Error('Masukkan minimal satu nama koleksi.');
  const ids=new Set();
  return preset('custom','Custom',...names.map(value=>{
    const label=value.trim();
    const id=label.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    if (!id || id.length>64 || id==='schema' || ids.has(id))
      throw Error('Gunakan nama koleksi unik, maksimal 64 karakter. Nama schema dicadangkan.');
    ids.add(id);
    return section(id,label);
  }));
}

const basePresets = [
  portfolio,
  preset('landing','Landing Page',single('hero','Hero','title description image button link'),
    section('features','Fitur'),pricing,section('testimonials','Testimoni','name description image'),
    section('faq','FAQ','question answer'),single('cta','Ajakan bertindak','title button link')),
  preset('company','Company Profile',profile,section('services','Layanan'),
    section('team','Tim','name role image'),section('clients','Klien','name image link'),contacts),
  preset('blog','Blog',section('articles','Artikel','title date author category tags image body'),
    category,section('tags','Tag','name'),section('authors','Penulis','name image description')),
  preset('catalog','Product Catalog',section('products','Produk','title category price description photos link'),
    category,pricing,section('promos','Promo','title description image link')),
  preset('restaurant','Restaurant',section('menu','Menu','title category price description image'),
    category,section('promos','Promo'),section('locations','Lokasi','name address phone link')),
  preset('docs','Documentation',section('guides','Panduan','title body attachment'),
    section('tutorials','Tutorial','title body link'),section('api','Referensi API','title body link'),
    section('changelog','Riwayat perubahan','title date body')),
  preset('education','Education',profile,section('teachers','Pengajar','name role image'),
    section('programs','Program'),section('awards','Prestasi'),section('announcements','Pengumuman','title date body attachment')),
  customPreset(['Halaman'])
];

// Presets configure public content only. Never create an orders or visitor file.
const f = (key,label,type='text',extra={}) => ({key,label,type,...extra});
const select = (key,label,...options) => f(key,label,'select',{options});
const rows = (key,label,...fields) => f(key,label,'repeater',{fields});
const money = (key,label) => f(key,label,'currency');
const flag = (key,label) => f(key,label,'boolean');
const date = (key,label) => f(key,label,'date');
const url = (key,label) => f(key,label,'url');
const num = (key,label) => f(key,label,'number');

const phone = f('whatsapp','WhatsApp • kode negara, tanpa nol awal');
const schedule = rows('hours','Jam buka',select('day','Hari','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'),f('open','Buka','time'),f('close','Tutup','time'));
const links = rows('links','Tautan eksternal',f('label','Platform'),url('url','URL'));
const features = rows('specs','Spesifikasi',f('label','Atribut'),f('value','Nilai'));
const featured = flag('featured','Unggulan');
const range = [date('from','Mulai'),date('until','Berakhir')];
const publicFields = {
  steps:[num('position','Urutan')],
  teachers:[f('specialty','Bidang keahlian')],
  awards:[date('date','Tanggal'),f('level','Tingkat')],
  downloads:[f('version','Versi'),f('platform','Platform')],
  certificates:[f('issuer','Penerbit')],
  projects:[f('photos','Galeri','gallery'),url('repo','Kode sumber')],
  profile:[flag('available','Terbuka untuk kerja sama'),links],
  skills:[select('level','Kemampuan','Dasar','Menengah','Mahir')],
  pricing:[money('annual','Harga tahunan'),f('benefits','Manfaat','tags'),featured],
  hero:[date('until','Akhir promo')],
  site:[f('slogan','Slogan'),f('history','Sejarah','richtext'),f('vision','Visi & misi','richtext'),f('brochure','Brosur PDF','file',{accept:'.pdf,application/pdf'})],
  services:[money('price','Harga mulai'),url('link','Tautan')],
  articles:[url('link','URL artikel'),url('comments','Diskusi eksternal'),f('slug','Slug'),f('summary','Ringkasan','richtext'),featured,f('seoTitle','Judul SEO'),f('seoDescription','Deskripsi SEO')],
  authors:[f('email','Email publik'),links],
  promos:range,
  locations:[phone,schedule,f('zone','Zona waktu IANA'),url('maps','Google Maps')],
  programs:[f('duration','Durasi'),money('price','Biaya'),num('quota','Kuota display'),url('link','Pendaftaran'),f('attachment','Brosur','file')],
  guides:[f('language','Bahasa'),f('parent','Induk'),f('category','Kategori'),f('version','Versi'),num('position','Urutan'),f('code','Contoh kode','textarea')],
  api:[select('method','Metode','GET','POST','PUT','PATCH','DELETE'),f('endpoint','Endpoint'),features,f('example','Contoh respons','textarea')],
  tutorials:[f('version','Versi'),f('code','Contoh kode','textarea')],
  changelog:[f('version','Versi')],
};
const extras = {
  portfolio:[section('certificates','Sertifikasi','title name date image link')],
  landing:[section('steps','Cara kerja'),section('partners','Partner','name image link')],
  company:[section('portfolio','Portofolio','title date description photos'),section('licenses','Legalitas publik','title image link'),section('locations','Cabang','name address phone link'),section('jobs','Lowongan','title description link')],
  blog:[section('banners','Banner','title image link')],
  catalog:[profile,section('faq','FAQ','question answer')],
  restaurant:[profile,section('gallery','Galeri','title photos')],
  docs:[profile,section('downloads','Unduhan','title description attachment link'),section('faq','FAQ','question answer'),section('contributors','Kontributor','name image link')],
  education:[section('facilities','Fasilitas','title description photos'),section('events','Agenda','title date address description'),section('registration','Pendaftaran','title description attachment link'),contacts]
};
const formDefaults = {
  portfolio:['Ajukan kerja sama','Jenis kerja sama','Ceritakan proyekmu'],
  landing:['Minta demo','Paket pilihan','Pertanyaan'],
  company:['Minta penawaran','Layanan','Kebutuhan'],
  blog:['Hubungi penulis','Judul artikel','Pesan'],
  catalog:['Pesan produk','Catatan pesanan'],
  restaurant:['Pesan menu','Metode pesanan','Catatan pesanan'],
  docs:['Minta bantuan','Versi','Kendala'],
  education:['Tanya program','Program pilihan','Pertanyaan'],
  custom:['Hubungi kami','Pesan']
};
const channelFields = [f('label','Nama admin / platform'),select('type','Kanal','WhatsApp','Email','Telepon','Instagram','Facebook','TikTok','Telegram','LinkedIn','Marketplace','GitHub','Custom'),f('target','Nomor internasional, email, atau URL HTTPS'),f('icon','Ikon atau emoji'),flag('primary','Kontak utama'),flag('hidden','Sembunyikan')];
const formFields = [f('label','Label'),select('type','Input','text','textarea','select','number','date','time'),f('placeholder','Petunjuk'),f('options','Pilihan, pisahkan dengan koma'),flag('required','Wajib diisi')];

function enhance(p) {
  const copy=JSON.parse(JSON.stringify(p));
  const {collections}=copy.schema;
  const add=(col,initial={})=>{
    if(collections.some(c=>c.id===col.id))throw Error('Nama koleksi dicadangkan: '+col.id);
    collections.push(col);
    copy.data.push(col.type==='list'?[]:initial);
  };
  for(const col of JSON.parse(JSON.stringify(extras[p.id]||[])))add(col);
  const commerce=['restaurant','catalog'].includes(p.id);
  const source=p.id==='restaurant'?'menu':p.id==='catalog'?'products':'';
  for(const col of collections) {
    if(p.id==='custom')continue;
    col.fields.push(...(publicFields[col.id]||[]));
    for(const field of col.fields){
      if(field.key==='price')field.type='currency';
      if(field.key==='date')field.type='date';
    }
    if(col.id===source){
      col.fields.push(f('sku','Kode produk'),money('salePrice','Harga promo'),num('stock','Stok display'),num('minimum','Minimal pembelian'),select('status','Ketersediaan','Tersedia','Terbatas','Habis','Pre-order'),featured,
        rows('variants','Varian',f('name','Nama / ukuran'),money('price','Harga varian'),num('stock','Stok display'),num('weight','Berat (g)')));
      if(source==='menu') col.fields.push(rows('extras','Topping',f('name','Nama'),money('price','Biaya tambahan')));
      else col.fields.push(f('brand','Merek'),num('weight','Berat (g)'),money('bulkPrice','Harga grosir per unit'),num('bulkMin','Jumlah minimum grosir'),features,url('video','URL video'),links);
    }
  }
  const [button,...labels]=formDefaults[p.id];
  const config=single('gitara','Kontak & Formulir','name');
  config.fields=[f('name','Nama publik'),rows('channels','Kontak & media sosial',...channelFields),flag('enabled','Aktifkan formulir'),f('button','Teks tombol'),rows('fields','Kolom pengunjung',...formFields),
    f('template','Template pesan • {store_name} {items} {total} {weight} {fields} {product_url} {notes} {branch}','textarea')];
  if(p.id==='company')config.fields.push(flag('branches','Pilih cabang tujuan'));
  if(commerce)config.fields.push(flag('cart','Keranjang sementara'),select('currency','Mata uang','IDR','USD','MYR','SGD'),num('minimum','Minimal jumlah pesanan'));
  if(p.id==='restaurant')config.fields.push(flag('reservation','Izinkan permintaan reservasi'));
  const inputs=labels.map((label,i)=>({label,type:i===labels.length-1?'textarea':'text',required:!commerce}));
  if(p.id==='restaurant')Object.assign(inputs[0],{type:'select',options:'Dine-in, Takeaway, Delivery'});
  add(config,{name:'',channels:[],enabled:false,button,fields:inputs,
    template:['Halo {store_name},',button,commerce?'{items}\nTotal: {total}':'',source==='products'?'{weight}':'',source==='menu'?'{branch}':'','{fields}','{product_url}'].filter(Boolean).join('\n'),
    ...(commerce?{cart:true,currency:'IDR',minimum:1}:{})});
  const options={landing:'pricing',education:'programs',company:'services',portfolio:'projects',blog:'articles',docs:'guides'};
  copy.schema.gitara={preset:p.id,source,config:config.file};
  if(options[p.id]&&p.id!=='portfolio'&&p.id!=='docs')copy.schema.gitara.choices=options[p.id];
  return copy;
}
export const starters=basePresets.map(enhance);
export const customSite=names=>enhance(customPreset(names));

export const schemaPath = 'data/schema.json';
export async function initialize(cms, preset) {
  // Create only. GitHub rejects an existing path when the PUT omits its SHA.
  const pending = [];
  for (const [index, col] of preset.schema.collections.entries()) {
    const data = await cms.getJSON(col.file);
    if (data === null && !cms.shaCache.has(col.file)) pending.push([col.file,preset.data[index]]);
    else if (!data || typeof data !== 'object' || Array.isArray(data) !== (col.type === 'list'))
      throw new Error('Struktur tidak cocok. Periksa ' + col.file);
  }
  if (await cms.getJSON(schemaPath) !== null || cms.shaCache.has(schemaPath))
    throw new Error('Skema sudah ada. Muat ulang workspace.');
  for (const [path, data] of [...pending, [schemaPath,preset.schema]]) {
    await cms.saveJSON(path, data, 'feat(gitara): create ' + path, {createOnly:true});
  }
}
