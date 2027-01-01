# Gitara CMS

[**Buka Gitara Studio**](https://gitaracms.github.io/) · [Panduan interaktif](https://gitaracms.github.io/panduan.html) · [Demo 9 preset](https://gitaracms.github.io/forms-demo.html) · [Alur kerja](#alur-kerja)

Kelola konten beberapa website dari satu panel. Gitara Studio membaca skema tiap repositori dan menyimpan perubahan sebagai commit di GitHub. Konten tetap berupa JSON atau Markdown di repo website.

## Tampilan Gitara Studio

![Editor profil Gitara Studio di desktop dengan navigasi koleksi, kolom pencarian, editor Visual dan tombol Simpan](./studio-desktop.png)

Di desktop, pilih koleksi di sidebar lalu edit isinya. Status **Belum disimpan** menandai draf yang belum dikirim ke GitHub.

### Di ponsel

<p align="center">
  <img src="./studio-start.png" width="32%" alt="Halaman awal dengan tombol Tambah website dan Impor backup">
  <img src="./studio-menu.png" width="32%" alt="Menu pilihan koleksi portofolio yang terbuka dari bawah layar">
  <img src="./studio-edit.png" width="32%" alt="Editor proyek dengan format teks dan tombol Terapkan Item">
</p>

Dari kiri ke kanan, **tambahkan website**, **pilih koleksi**, lalu **edit proyek**. Untuk daftar, tekan **Terapkan Item** agar perubahan masuk ke draf. Tekan **Simpan** pada halaman koleksi untuk membuat commit.

_Screenshot diambil dari Gitara Studio dengan data contoh preset Portfolio. Menu dan kolom mengikuti skema masing-masing website._

## Struktur konten dan media

Buka **Struktur konten** di Studio. Pilih koleksi atau buat koleksi baru, lalu klik **+ Field**. Beri kunci tetap, misalnya `warna`, pilih jenis input dan atur label, bagian, urutan, batas nilai atau panjang, serta kondisi seperti `status=Aktif`. Simpan struktur untuk memperbarui `data/schema.json`. File koleksi baru dibuat saat konten pertama disimpan. Hubungkan kunci baru ke komponen situs agar tampil di halaman publik. Untuk halaman hasil sync, tetap deklarasikan field di sumber halaman agar tidak dinonaktifkan saat sync berikutnya.

**Pustaka media** membaca cabang aktif. Cari file dan salin lokasinya atau gunakan **Pilih dari pustaka** di editor. Unggah langsung dari pustaka membuat commit media tersendiri. Pengaturan opsional `"studio":{"schema":false,"media":false}` menyembunyikan kedua alat tersebut.

Input tambahan mencakup `color`, `email`, `slug`, `rating` (1–5), `range`, `multiselect`, `audio`, `video` dan `relation`. Contoh relasi ke koleksi daftar dengan kunci unik:

```json
{"key":"authorId","label":"Penulis","type":"relation","collection":"authors","valueKey":"id","labelKey":"title","required":true}
```

Studio menyimpan ID pilihan. Situs membaca ID itu untuk mencari record terkait. Hindari mengganti ID yang sudah dirujuk.

| Preset | Tambahan pada [demo](https://gitaracms.github.io/forms-demo.html) |
| --- | --- |
| Portfolio | Tantangan, solusi, hasil proyek |
| Landing | Pesan promo dengan awal dan akhir penayangan |
| Company | Area dan hasil layanan |
| Blog | Seri, draf, tanggal tayang |
| Catalog | Label, estimasi prapesan dan harga bertingkat berdasarkan jumlah per varian |
| Restaurant | Diet, kalori dan tingkat pedas per item pesanan |
| Docs | Filter versi, catatan dan perubahan versi |
| Education | Materi, tenggat dan beasiswa |
| Custom | Label dan sorotan |

Situs lama tetap menggunakan skemanya. Untuk mengadopsi fitur, bandingkan dengan preset baru di folder terpisah, gabungkan field dan flag yang diperlukan lalu perbarui salinan `gitara-forms.js` jika memakai widget. Jangan timpa file konten. Jadwal memakai tanggal lokal pengunjung ketika widget dimuat. Draf dan konten terjadwal tetap bisa dibaca dari JSON publik. Jangan masukkan rahasia, data pelanggan atau transaksi.

## Alat edit dan riwayat

- **Urungkan / Ulangi** menelusuri hingga 50 perubahan sebelum penyimpanan. Pada daftar, tekan **Terapkan Item** dahulu. Gunakan Ctrl/Cmd + Z atau Shift + Z di luar kolom input, dan Ctrl/Cmd + S untuk menyimpan.
- Seret item untuk mengurutkan atau gunakan panah di ponsel. Pilih beberapa item untuk mengubah satu atribut atau menghapusnya setelah konfirmasi. Periksa kunci unik hasil duplikasi sebelum menyimpan.
- **Cari semua** membaca setiap koleksi aktif saat diminta. **Riwayat** menampilkan hingga 20 commit untuk file aktif. Memuat versi lama mengganti isi editor. Tinjau perubahan lalu simpan untuk membuat commit baru. Untuk Markdown, yang dipulihkan hanya isi, sedangkan front matter mengikuti file saat ini.
- **Draf lokal** bersifat opsional dan disimpan di browser per repo, cabang dan file. Hindari pada perangkat bersama. Pemulihan memerlukan revisi dan struktur field yang sama. Unggahan media tertunda tidak masuk draf. Simpan ke GitHub atau nonaktifkan draf untuk membersihkannya.

## Field dinamis

Contoh konfigurasi untuk satu koleksi di `data/schema.json`:

```json
[
  {"key":"qty","label":"Jumlah","type":"number","min":1},
  {"key":"price","label":"Harga","type":"currency","min":0},
  {"key":"subtotal","label":"Subtotal","type":"computed","formula":"price * qty"},
  {"key":"note","label":"Catatan","type":"text","when":"qty>=5 && price>0 || qty>=20"},
  {"key":"speakers","label":"Pembicara","type":"multiRelation","collection":"people","valueKey":"id","labelKey":"name"}
]
```

Kondisi mendukung `=`, `!=`, perbandingan numerik, `&&` lalu `||`. Rumus menerima dua operand numerik berupa nama field atau konstanta dan satu operator `+`, `-`, `*`, atau `/`. Pembagian nol memberi nilai kosong. Untuk HTML hasil sync gunakan `data-gitara-type="computed" data-gitara-formula="price * qty"`.

- Input langsung meliputi `phone`, `percentage`, `icon`, `code`, `embed`, `multiRelation`, dan `computed`. Embed memvalidasi tautan YouTube, Vimeo, atau Google Maps. Field teks mendukung format email, URL, angka dan slug.
- Di **Struktur konten**, opsi `dateRange`, `timeRange`, `gradient`, `schedule`, `location`, `social`, `link`, `keyValue`, `table`, `unit`, `dimension`, `duration`, dan `nestedRepeater` membuat repeater dengan kolom awal. Nilainya berupa array objek. Tambahkan satu baris untuk satu rentang atau ukuran.
- **Gunakan ulang struktur** menyalin, mengekspor atau mengimpor definisi field satu koleksi. Kunci yang sudah ada dipertahankan. Folder unggahan, kredensial, path koleksi dan isi konten tidak ikut diekspor.

## Widget sembilan preset

| Preset | Contoh penggunaan |
| --- | --- |
| Portfolio | Bandingkan gambar, tampilkan metrik dan tahapan proyek. Muat statistik repo publik dengan klik. Tambahkan pilihan CV dari lokasi PDF di pustaka, testimoni dan masa berlaku sertifikat. |
| Landing | Atur periode promo dan pengumuman, hitung mundur, tombol CTA, perangkat sasaran, perbandingan paket dan harga tahunan. |
| Company | Tampilkan tim, kantor, peta, klien, lowongan via email, brosur, perjalanan perusahaan dan estimasi harga per satuan. |
| Blog | Aktifkan daftar isi dari h2/h3, progres baca, penanda lokal, revisi, profil penulis serta navigasi seri dan artikel terkait. |
| Catalog | Atur jadwal diskon, paket, satuan, spesifikasi, perbandingan, favorit lokal, QR produk dan tarif kirim. |
| Restaurant | Pilih jadwal, cabang dan harga dasar per cabang, gula, es, paket, gizi, pajak dan layanan. URL meja memakai `?table=4`. |
| Docs | Gunakan jalur seperti `Mulai/Instalasi`, pencarian, tab kode, catatan, API, changelog dan contoh HTML dalam sandbox tanpa skrip. Untuk diagram, berikan fungsi `diagramRenderer` milik situs yang menerima teks Mermaid dan mengembalikan SVG. Secara default widget menampilkan sumber diagram. |
| Education | Tambahkan modul, pelajaran, progres lokal, kuis latihan, syarat, pengajar, perbandingan, jadwal dan periode tautan pendaftaran. |
| Custom | Susun bagian konten, tautan bertingkat, atribut, kolom dan relasi sendiri. |

Tarif kirim dihitung dari biaya dasar ditambah tarif per kilogram yang dibulatkan ke atas sesuai berat dalam gram. Layanan dan pajak masing-masing dihitung dari subtotal. Gunakan placeholder `{total}` untuk menyertakan estimasi ini pada pesan. Harga varian dan promo tetap berlaku. Jam menu mengikuti zona IANA yang diatur, dengan default Asia/Jakarta. Favorit dan progres tersimpan hanya di perangkat pengunjung. Isi formulir tidak ditulis ke GitHub.

Untuk membuat ulang feed sebelum deploy blog, jalankan `node gitara.mjs rss ../blog --site https://example.org/ --title "Artikel"`. Perintah ini menulis ulang `rss.xml` dari `data/articles.json` dan melewati draf serta artikel yang belum waktunya tayang. Gunakan `--dry-run` untuk memeriksa jumlah artikel. Jalankan ulang saat artikel terjadwal mulai tayang.

## Alur kerja

[![Alur Gitara dari menghubungkan repositori, membaca skema, mengedit draf, membuat commit hingga menerbitkan website melalui GitHub Pages](./gitara-workflow.png)](https://gitaracms.github.io/gitara-workflow.html)

[Diagram HTML responsif](https://gitaracms.github.io/gitara-workflow.html) · [Gambar resolusi penuh](./gitara-workflow.png)

Untuk repo tanpa `data/schema.json`, Studio menawarkan inisialisasi sebelum pengeditan. Setelah konten disimpan, proses penerbitan mengikuti konfigurasi repo tujuan. Frontend website perlu membaca berkas konten tersebut.

---

## Dua cara memakai Gitara

- **Studio** adalah panel GitHub Pages di `index.html`. Hubungkan repo website untuk mengedit konten.
- **Framework** terdiri dari modul `core/` dan CLI `gitara.mjs`. Developer menjalankannya dari checkout Gitara dengan Node.js 20+ untuk menyiapkan repo website terpisah. Studio dan CLI memakai skema yang sama.

## Sinkronisasi halaman dan subroute

[Lihat panduan visual](https://gitaracms.github.io/panduan.html#routes) · [Contoh galeri](https://testing-gitara.github.io/gallery/event/)

Jalankan dari checkout Gitara dengan Node.js 20+. Ganti `../website` dengan root proyek situs. Perintah sync juga bisa dipakai tanpa init. Pastikan folder yang dipindai berisi semua halaman yang ingin disinkronkan.

```sh
npm install --omit=dev
node gitara.mjs sync ../website --dry-run
node gitara.mjs sync ../website
```

Jika CLI sudah diinstal dari checkout, perintahnya `gitara sync .`. Untuk membuat kolom dari semua gambar HTML statis di luar penanda halaman, tambahkan `--images` setiap kali sync. Periksa hasil simulasi karena logo dan ikon juga bisa terpilih.

### Contoh halaman gallery/event/index.html

```html
<main data-gitara-page="/gallery/event" data-gitara-title="Galeri acara">
  <h1 data-gitara="judul">Pameran</h1>
  <img src="acara.jpg" alt="Foto pembukaan">
  <div data-gitara="cerita">Hari pertama <strong>pameran</strong>.</div>
</main>
<script type="module">
  import { mountPage } from '../../gitara-pages.js'
  await mountPage()
</script>
```

Letakkan modul yang disalin CLI dan folder data di root publik situs. Untuk hosting dalam subfolder, gunakan base yang berakhir garis miring, misalnya `mountPage({base:'/proyek/',route:'/gallery/event'})`. Commit data dan modul bersama website. Muat ulang workspace setelah GitHub menerima perubahan. Ulangi sync ketika struktur sumber berubah. Edit konten biasa di Studio cukup disimpan lalu di-deploy.

- Nama kolom menggunakan huruf, angka, garis bawah atau tanda hubung. Mulai dengan huruf atau garis bawah. Nama dengan titik seperti `profile.name` tetap milik editor visual lama.
- Di dalam `data-gitara-page`, gambar dengan src literal mendapat kunci berdasarkan src. Beri `data-gitara="banner"` untuk kunci tetap saat nama file berubah. Gunakan `data-gitara-ignore` untuk melewati cabang markup. Tandai elemen isi secara terpisah. Jangan menandai pembungkus dan turunannya sebagai dua field.
- `data-gitara-type` memilih tipe eksplisit. `data-gitara-value` memberi nilai awal. Gunakan nilai JSON untuk boolean, angka atau daftar. Label opsional memakai `data-gitara-label`. Kondisi `data-gitara-if="tampil=true"` merujuk ke field lain di halaman yang sama. Kondisi juga dapat ditulis sebagai properti `when` pada skema. Informasi tersembunyi tetap ada dalam file publik.
- Sync mempertahankan nilai yang sudah disimpan di Studio dan koleksi manual. Field atau route hasil deteksi yang hilang ditandai tidak aktif. Nilainya dipakai kembali saat penanda kembali. Mengganti nama route atau field membuat identitas baru. Perubahan tipe dan konflik file harus diperiksa manual. File modul yang sudah ada tidak ditimpa.

### Adaptasi framework dan route dinamis

Pemindai membaca markup statis HTML, React JSX/TSX, Next.js app/pages, Vue/Nuxt, Astro, SvelteKit dan Blade. Ia mengikuti konvensi jalur file. Untuk router React/Vue, route Laravel dan framework dengan konfigurasi khusus, deklarasikan jalurnya lewat `data-gitara-page` atau `gitara.routes.json`. Pemindai tidak menjalankan komponen, query database atau kode router. Gunakan atribut literal. Jika nilai berasal dari ekspresi, berikan defaults.

Contoh `gitara.routes.json` di root website untuk dua URL dari satu template:

```json
[
  {"file":"app/products/[slug]/page.tsx","route":"/products/koi","defaults":{"judul":"Pakan koi"}},
  {"file":"app/products/[slug]/page.tsx","route":"/products/bibit","defaults":{"judul":"Bibit"}}
]
```

Untuk SPA, panggil mountPage setelah halaman selesai dirender dan pada setiap perpindahan route. Untuk SSR atau template yang mengelola DOM sendiri, baca koleksi berdasarkan route dari data/schema.json dan render JSON terkait di komponen. Pastikan folder data masuk ke output build. Modul browser menyediakan teks, tautan HTTP(S), gambar, galeri dan rich text yang disanitasi.

### Daftar bertingkat

Definisikan nilai di `defaults` seperti `{"album":[{"judul":"Pameran","foto":[{"caption":"Pembukaan"}]}]}`. Tipe anak diturunkan dari data contoh. Pakai setidaknya satu contoh lengkap per tingkat. Tambahkan template berikut pada halaman.

```html
<section data-gitara-each="album">
  <template>
    <h2 data-gitara="judul"></h2>
    <div data-gitara-each="foto">
      <template><span data-gitara="caption"></span></template>
    </div>
  </template>
</section>
```

Di dalam repeater, gambar dan file menggunakan teks jalur aset. Upload langsung tersedia pada field media utama. Properti opsional `fields` pada entri konfigurasi menerima pengaturan per kunci, misalnya `"fields":{"judul":{"label":"Nama produk","type":"text"}}`.

## Framework dan CLI

Jalankan dari folder repo Gitara dengan Node.js 20+ untuk memakai perubahan terbaru.

```sh
node gitara.mjs list
node gitara.mjs init ../website --preset catalog --dry-run
node gitara.mjs init ../website --preset catalog
```

## Sinkronisasi fitur website dan Studio

[Simulasikan perubahan menu dan formulir](https://gitaracms.github.io/forms-demo.html). Buka **Simulasi fitur website dan menu Studio**, lalu matikan Stok atau Keranjang. Demo hanya mengubah tampilan lokal.

Studio dan CLI membuat properti `features` di tingkat teratas `data/schema.json` untuk situs baru. Preset menjadi titik awal. Sesuaikan kemampuan dengan frontend yang dipasang. Contoh bagian skema katalog berikut menyembunyikan stok di semua varian dan mengizinkan pesanan satu produk tanpa keranjang.

```json
{
  "features": {
    "products": true,
    "stock": false,
    "cart": false,
    "price": true,
    "variants": true,
    "products.variants.weight": false,
    "forms": true,
    "whatsappOrder": true,
    "emailOrder": false
  }
}
```

- Gunakan ID koleksi untuk menu, nama field untuk semua kemunculannya, atau jalur spesifik seperti `profile.resume`. Nilai `false` pada induk juga menyembunyikan turunannya. Fitur yang tidak dicantumkan mengikuti skema.
- Untuk mengelompokkan beberapa field atau koleksi, tambahkan misalnya `"feature": "rekrutmen"` pada setiap definisi terkait, lalu atur `features.rekrutmen`.
- `forms` menentukan dukungan formulir. Pemilik tetap perlu mengaktifkannya di Studio dan menyiapkan tujuan. `cart: false` memberi pilihan pesanan tunggal. `price: false` menyembunyikan harga, promo harga dan total. `whatsappOrder: false` menonaktifkan kanal WhatsApp termasuk nomor cabang di widget.
- Simpan skema di branch yang dibaca Studio, hubungkan ulang workspace dan muat ulang website setelah deploy. Field tersembunyi tetap berada di JSON publik. Gunakan hanya untuk konten publik.
- Situs lama tanpa `features` tetap memakai alur semula. Untuk ikut sinkronisasi, perbarui salinan `gitara-forms.js` dan tambahkan `features` pada skema yang ada. Periksa dulu field yang digunakan frontend. Saat aktif, modul hanya meneruskan data yang dideklarasikan di skema.

Widget `mountGitara` menerapkan aturan ini otomatis. Untuk komponen buatan sendiri, baca skema yang sama dan render hanya data aktif. Contoh untuk halaman di root situs:

```js
import { resolveSchema, visibleData } from './gitara-forms.js'
const schema = await fetch('./data/schema.json').then(r => r.json())
const products = resolveSchema(schema).collections.find(c => c.id === 'products')
if (products) {
  const rows = await fetch(products.file).then(r => r.json())
  for (const item of visibleData(schema, 'products', rows)) {
    const entry = document.createElement('p')
    entry.textContent = [item.title, item.stock == null ? '' : 'Stok ' + item.stock].filter(Boolean).join(' · ')
    document.body.append(entry)
  }
}
```

Gitara membaca deklarasi di repo. Menghapus elemen HTML manual tidak memperbarui skema. Flag aktif hanya mengizinkan fitur yang sudah didefinisikan dan diimplementasikan.

## Kontak dan formulir publik

Buka **Kontak & Formulir** di Studio. Tambahkan kontak publik, pilih tujuan utama, sesuaikan kolom dan aktifkan formulir. Untuk WhatsApp gunakan nomor internasional seperti 62812… . Atur template dengan `{store_name}`, `{items}`, `{total}`, `{weight}`, `{branch}`, `{fields}`, `{notes}` dan `{product_url}`. Simpan perubahan.

CLI menyalin modul ke situs baru. Jika memakai inisialisasi di Studio, salin `gitara-forms.js` dari repo ini ke root website. Pasang di halaman yang membutuhkan formulir.

```html
<div id="widget"></div>
<script type="module">
  import { mountGitara } from './gitara-forms.js'
  await mountGitara('#widget', { base: './' })
</script>
```

Sesuaikan jalur impor dan base ke root situs jika halaman berada di subfolder. Untuk situs lama, buat contoh di direktori terpisah. Gabungkan properti skema `gitara` dan koleksi ber-ID `gitara` ke `data/schema.json`, salin `data/gitara.json` dan modul, lalu cocokkan sumber dan nama kolom dengan contoh. Pertahankan koleksi asli. Migrasi ini opsional.

Pengunjung memeriksa pesan lalu mengirim sendiri melalui WhatsApp atau email. Salin pesan untuk media sosial. Keranjang dan isian hanya berada di memori halaman. Pesan bisa masuk ke URL aplikasi tujuan. Hindari data sensitif dan jangan masukkan PAT ke situs. Harga dan stok diperbarui pemilik. Tidak ada pengurangan stok otomatis, pembayaran, atau konfirmasi reservasi otomatis.

### Tampilan opsional

Impor fungsi sesuai kebutuhan dari `gitara-display.js` dan sertakan `DISPLAY-LICENSES.txt`. Gunakan `menuQR(node, url)` untuk menu, `resumePreview(node, path)` untuk PDF, `richText(node, value)` untuk konten berformat, serta `codeBlock(node, code, language)` untuk contoh kode. Lihat [sumber modul](gitara-display.src.js) untuk daftar isi, waktu baca, artikel terkait, RSS dan hitung mundur. Jalankan `node build-display.mjs` setelah memasang dependensi jika mengubah sumber.

## Editor opsional

Skema lama tetap menggunakan editor asal. Tambahkan koleksi berikut ke array `collections` di `data/schema.json` sesuai kebutuhan.

```json
[
  {
    "id": "profile", "type": "single", "file": "data/profile.json",
    "label": "Profil", "preview": true,
    "fields": [
      {"key":"name","type":"text","label":"Nama"},
      {"key":"intro","type":"markdown","label":"Pengantar"},
      {"key":"about","type":"richtext","label":"Tentang"}
    ]
  },
  {"id":"guide","label":"Panduan","type":"single","file":"content/guide.md"}
]
```

- `markdown` menyimpan teks Markdown, `richtext` menyimpan HTML. Keduanya didukung dalam objek maupun item daftar. Frontend harus merender format tersebut dan menyaring HTML sebelum ditampilkan.
- Satu koleksi `single` dapat menunjuk satu berkas `.md`. Studio mempertahankan blok front matter YAML dan mengedit bagian isi. Tidak ada parsing atau eksekusi MDX.
- Gunakan **Sumber** untuk HTML khusus, gambar, tabel, atau Markdown yang perlu dipertahankan persis. **Visual** terbuka otomatis untuk rich text dan Markdown. Editor menyaring HTML dan tidak memuat gambar eksternal. Preset baru memakai richtext untuk paragraf panjang. Untuk situs lama, ubah textarea menjadi richtext hanya setelah frontend mendukung HTML yang disanitasi. Mengedit di mode Visual dapat menormalkan Markdown dan menghapus elemen yang tidak didukung. Periksa sumber sebelum menyimpan.
- Untuk membangun ulang bundle editor di checkout, jalankan `npm install` lalu `npm run build:editor`. Lisensi dependensi ada di `EDITOR-LICENSES.txt`.

### Edit teks pada situs

Untuk koleksi JSON `single`, aktifkan `"preview":true`, isi Live URL HTTPS tepercaya di workspace dan pasang SDK pada situs yang mengizinkan iframe dari Studio. Gunakan origin berbeda dari Studio. Contoh untuk bundler setelah instalasi paket npm berikut menggunakan ID koleksi dan key field.

```html
<h1 data-gitara="profile.name">Nama</h1>
<script type="module">
  import { enableGitaraPreview } from 'gitara/preview';
  enableGitaraPreview();
</script>
```

Tanpa bundler, salin `preview.js` ke situs dan impor dari `./preview.js`. Untuk Studio yang di-host sendiri, berikan origin Studio sebagai argumen. Tombol **Edit di situs** membuka pratinjau setelah konfirmasi. Hanya teks pada elemen sederhana tanpa anak yang ditandai dan sesuai field `text` atau `textarea` yang disinkronkan. Klik **Simpan Perubahan** di Studio untuk commit. Gunakan form biasa jika embedding diblokir atau SDK belum dipasang.

## CLI lokal

Dari folder Gitara, jalankan salah satu contoh berikut. Ganti folder tujuan sesuai proyek.

```sh
node gitara.mjs list
node gitara.mjs init ../website --preset landing --dry-run
node gitara.mjs init ../website --preset landing
node gitara.mjs init ../agenda --preset custom --collections "Agenda,Galeri,Sponsor"
```

| Preset | ID | Contoh isi |
|---|---|---|
| Portfolio | `portfolio` | Profil, CV PDF, sertifikat, proyek, keahlian, pengalaman, organisasi, pendidikan |
| Landing Page | `landing` | Hero, fitur, harga, testimoni, FAQ, CTA |
| Company Profile | `company` | Profil, layanan, tim, klien, cabang, lowongan |
| Blog | `blog` | Artikel, kategori, tag, penulis |
| Product Catalog | `catalog` | Produk, varian, harga, promo, grosir, stok, berat, pesanan |
| Restaurant | `restaurant` | Menu, topping, cabang, jam buka, pesanan, reservasi |
| Documentation | `docs` | Panduan, tutorial, contoh kode API, versi, kontributor |
| Education | `education` | Profil, pengajar, program, biaya, kuota, fasilitas, prestasi, pengumuman |
| Custom | `custom` | Daftar koleksi sendiri, default Halaman |

Custom membuat koleksi daftar dengan judul, deskripsi dan gambar. Ubah field atau tipe koleksi di `data/schema.json`. CLI menulis JSON lokal tanpa push. Commit dan push berkas situs untuk membacanya di Studio. Skema yang sudah ada tetap menjadi sumber sidebar. Inisialisasi tidak membuat desain frontend atau mengubah skema lama.

## Mulai dengan Gitara

1. Jalankan `npm run dev` dan buka `http://localhost:3000` atau gunakan panel yang di-deploy melalui Pages.
2. Pilih **Tambah Website Pertama** lalu hubungkan repo dan branch situs. Gunakan token dengan akses hanya ke repo target.
3. Untuk repo tanpa skema, pilih salah satu dari sembilan preset di bawah. Periksa daftar file sebelum inisialisasi.
4. Untuk situs yang sudah ada, petakan data ke `data/schema.json`. Gunakan panduan migrasi agar tampilan dan animasi lama tetap utuh. Frontend harus membaca berkas JSON tersebut.

Preset di `core/starters.js` hanya membuat data awal. Untuk membuat jenis situs lain cukup definisikan koleksi sendiri. Skema ditulis terakhir setelah data. Setiap file dibuat dalam commit terpisah. Jika koneksi terputus, ulangi dengan preset yang sama. File lama yang bentuknya cocok akan dipakai kembali. Periksa kesesuaian field secara manual.

Jalankan `npm test` untuk menguji preset, kompatibilitas ekspor `GitCMS` dan perlindungan data lama. Impor baru juga dapat memakai `import { Gitara } from './core/git-cms.js'`.

## Tujuan

- **Menyediakan fondasi terstruktur** untuk membangun website di GitHub Pages: struktur folder baku, kontrak data (`data/schema.json`), dan mesin baca/tulis data (`core/git-cms.js`).
- **Memisahkan konten dari tampilan**: desain/UI website bebas dibuat sesuai keinginan, sementara konten dikelola lewat file JSON yang tervalidasi skema.
- **Satu panel untuk banyak website**: satu admin dapat mengelola beberapa repositori situs (mis. `nama.github.io`, `porto-desain.github.io`) hanya dengan berpindah *workspace*.
- **Tanpa server dan tanpa database**: seluruh operasi admin berjalan di browser menggunakan GitHub REST API dan Fine-Grained Personal Access Token (PAT).
- **Mengakomodasi konten yang berbeda-beda**: setiap koleksi boleh punya gambar atau tidak, boleh berisi PDF/dokumen, dan boleh berisi galeri banyak gambar. Semua field bersifat opsional.

---

## Arsitektur (One-to-Many)

Satu instalasi Studio dapat terhubung ke banyak repositori. Saat kamu berpindah website, Studio memuat skema dan data dari repo yang dipilih. Lihat [diagram alur kerja](#alur-kerja).

### Prinsip desain

1. **Zero-Coupling** — Panel admin tidak menyimpan tampilan atau data khusus portofolio mana pun. Form edit dirender otomatis dari `data/schema.json` milik repositori target.
2. **Schema-Driven** — Setiap repositori mendefinisikan koleksi kontennya sendiri (`single` atau `list`) beserta field-nya. Menambah koleksi baru cukup mengubah `schema.json` di repo target.
3. **Tidak Ada Autosave** — Semua perubahan konten (termasuk item daftar dan unggahan gambar/PDF) ditahan di layar sebagai draft dan hanya di-commit saat tombol **Simpan Perubahan** diklik. Ini mencegah commit dan build CI berulang kali (anti-spam GitHub Actions).
4. **Isolasi keamanan** — Setiap workspace memakai Fine-Grained PAT sendiri dengan izin minimal (`Contents` dan `Actions` Read & Write) yang dibatasi ke repositori target.
5. **Cross-Repo Preview** — Karena admin dan website berada di domain berbeda, setiap workspace menyimpan `liveUrl` untuk menampilkan gambar relatif dengan benar (fallback ke GitHub Raw jika belum ter-deploy).
6. **Git sebagai sumber kebenaran** - Simpan konten = commit ke repo target. Riwayat perubahan, rollback, dan deploy sepenuhnya mengikuti alur Git/GitHub.
7. **Tahan data kosong** - Semua field bersifat opsional. Panel tidak menghapus key yang tidak terdaftar di skema, dan website publik wajib menormalkan nilai kosong/salah tipe, melewati item daftar yang kosong, serta memakai fallback yang aman.

---

## Komponen di Repositori Ini

| Path | Peran |
| --- | --- |
| `index.html` | Aplikasi Admin Control Panel (single-page, CSS lokal). Berisi workspace manager, form dinamis berbasis skema, editor koleksi `single`/`list`, upload media (gambar, galeri, PDF/dokumen), trigger workflow, activity log, export/import backup. |
| `core/git-cms.js` | Mesin inti `GitCMS` (ES module tanpa dependensi). Dipakai admin (dengan PAT) dan dapat disalin ke repo portofolio sebagai *public reader* (tanpa PAT). |
| `server.mjs` | Dev server statis sederhana (`node server.mjs`) untuk menjalankan panel secara lokal. |
| `.github/workflows/deploy-pages.yml` | Workflow GitHub Actions untuk men-deploy panel ini ke GitHub Pages. |
| `Panduan lengkap (Jangan dihapus)/` | Dokumen spesifikasi arsitektur, panduan membuat portofolio baru, dan panduan migrasi tanpa mengubah tampilan. |

---

## Contoh Struktur Repositori Target

Agar dapat dikelola oleh panel ini, setiap repositori situs mengikuti struktur baku berikut:

```text
repo-portofolio/
├── index.html               # Halaman publik, merender konten dari data/*.json
├── core/
│   └── git-cms.js           # Public reader (membaca JSON lokal, tanpa PAT)
├── data/
│   ├── schema.json          # Kontrak struktur konten (dibaca otomatis oleh admin)
│   ├── profile.json         # Contoh koleksi single
│   └── projects.json        # Contoh koleksi list
└── assets/
    └── uploads/             # Tujuan unggahan default dari panel admin
```

- `data/schema.json` adalah satu-satunya path yang dibaca panel untuk menemukan skema.
- Setiap koleksi boleh menunjuk file JSON di path lain, mis. `src/content/data/works.json` pada proyek Next.js/Astro (lihat bagian [Migrasi Website yang Sudah Ada](#migrasi-website-yang-sudah-ada)).
- Field `folder` pada field media dapat mengarahkan unggahan ke folder lain (mis. `images/works`).

### Kontrak `data/schema.json`

Contoh lengkap yang menunjukkan koleksi dengan gambar, PDF, galeri, dan koleksi tanpa gambar:

```json
{
  "version": "1.0",
  "collections": [
    {
      "id": "profile",
      "label": "Profil & Bio",
      "file": "data/profile.json",
      "type": "single",
      "fields": [
        { "key": "name", "label": "Nama Lengkap", "type": "text" },
        { "key": "about", "label": "Tentang Saya", "type": "textarea" },
        { "key": "avatar", "label": "Foto Profil", "type": "image" },
        { "key": "resume", "label": "CV / Resume (PDF)", "type": "file", "accept": ".pdf,application/pdf", "folder": "assets/uploads" },
        { "key": "github", "label": "URL GitHub", "type": "url" }
      ]
    },
    {
      "id": "projects",
      "label": "Daftar Proyek",
      "file": "data/projects.json",
      "type": "list",
      "itemLabel": "title",
      "fields": [
        { "key": "title", "label": "Judul Proyek", "type": "text" },
        { "key": "description", "label": "Deskripsi", "type": "textarea" },
        { "key": "cover_image", "label": "Gambar Cover", "type": "image", "folder": "assets/uploads" },
        { "key": "gallery", "label": "Galeri Proyek", "type": "gallery", "folder": "assets/uploads" },
        { "key": "report", "label": "Laporan (PDF)", "type": "file", "accept": ".pdf,application/pdf" },
        { "key": "tags", "label": "Teknologi / Tags", "type": "tags" },
        { "key": "demo_url", "label": "Link Demo", "type": "url" }
      ]
    },
    {
      "id": "experience",
      "label": "Pengalaman",
      "file": "data/experience.json",
      "type": "list",
      "itemLabel": "role",
      "fields": [
        { "key": "role", "label": "Posisi", "type": "text" },
        { "key": "company", "label": "Perusahaan", "type": "text" },
        { "key": "period", "label": "Periode", "type": "text" },
        { "key": "description", "label": "Deskripsi", "type": "textarea" },
        { "key": "logo", "label": "Logo Perusahaan", "type": "image", "folder": "assets/uploads" }
      ]
    }
  ]
}
```

#### Properti koleksi

| Properti | Wajib | Keterangan |
| --- | --- | --- |
| `id` (atau `key`) | ya | ID unik koleksi, tampil di navigasi. |
| `label` | tidak | Nama koleksi di panel. |
| `file` | ya | Path file JSON di repo target, mis. `data/projects.json`. |
| `type` | ya | `single` (satu objek JSON) atau `list` (array objek, dengan tambah/edit/hapus/ubah urutan). |
| `itemLabel` | tidak | Key field yang dipakai sebagai judul item di daftar (mis. `title`, `role`). |
| `fields` | ya | Daftar field di bawah. |

#### Tipe field yang didukung

| Tipe | Disimpan sebagai | Kegunaan |
| --- | --- | --- |
| `text` | string | Teks satu baris. |
| `textarea` | string | Teks panjang. |
| `number` | number (atau string jika kosong) | Angka, mis. persentase keahlian. |
| `url` | string | Tautan; tampil tombol buka di daftar. |
| `tags` | array string | Dipisah koma di form, mis. teknologi proyek. |
| `image` | string (path/URL atau `""`) | Satu gambar: cover proyek, avatar, logo, foto pengalaman. |
| `gallery` | array string (path/URL) | Banyak gambar sekaligus: galeri proyek, halaman resume, foto editorial. |
| `file` | string (path/URL atau `""`) | Satu dokumen non-gambar, mis. PDF CV, proposal, laporan. |

#### Properti field

| Properti | Wajib | Keterangan |
| --- | --- | --- |
| `key` | ya | Nama properti di JSON. Harus sama dengan key yang dibaca website publik. |
| `label` | tidak | Label di form (default: `key`). |
| `type` | tidak | Salah satu tipe di atas (default: `text`). |
| `folder` | tidak | Hanya `image`, `gallery`, `file`. Folder tujuan unggahan di repo target (default `assets/uploads`). Path di JSON menjadi `<folder>/<nama-file>`. |
| `accept` | tidak | Hanya `file`. Atribut `accept` untuk pemilih file dan validasi di panel (default `.pdf,application/pdf`). Contoh lain: `.pdf,.doc,.docx,.ppt,.pptx`. |

#### Penting: gambar dan PDF bersifat opsional

- Semua field boleh kosong. Tidak ada field wajib.
- Jika `image` atau `file` dikosongkan, nilainya disimpan sebagai `""`. Jika `gallery` dikosongkan, nilainya `[]`.
- Koleksi `projects` boleh punya field `image`, boleh juga tidak. Koleksi `experience` boleh tanpa gambar sama sekali. Halaman root (`profile`) boleh tanpa avatar. Website publik cukup menangani nilai kosong (mis. sembunyikan elemen gambar atau pakai placeholder).
- Key yang ada di JSON tetapi tidak didaftarkan di `schema.json` **tidak dihapus**. Panel mempertahankan data asli objek/array tersebut saat menyimpan. Jadi struktur bersarang (mis. blok `body`, `coverVideo`, `socials`) tetap aman selama tidak diedit dari panel.

#### Judul item daftar & ketahanan data kosong

- `itemLabel` dipakai sebagai judul item di daftar admin. Jika field tersebut kosong, panel otomatis mencoba field pasangan bilingual (`_en`/`_id`), field umum (`title`, `name`, `judul`, `nama`), lalu field `text`/`textarea` lain yang terisi. Fallback `"Item N"` hanya muncul jika item benar-benar tidak punya teks.
- Subtitle item tidak menampilkan ulang field yang sudah dipakai sebagai judul.
- Website publik wajib memperlakukan semua field sebagai opsional: `""`, `[]`, `null`, atau key yang hilang harus aman. Normalisasi data di satu helper/modul batas konten sebelum dirender.
- Item daftar yang kosong (mis. hanya berisi `slug`/`id` tanpa konten) harus dilewati agar tidak menjadi kartu kosong. Field opsional yang kosong pada item valid disembunyikan.
- Jangan mengasumsikan array selalu punya panjang tertentu (galeri, fase, gambar, dsb.) dan jangan menampilkan section/elemen kosong.
- Website bilingual harus melakukan fallback `_en`/`_id` saat bahasa aktif kosong, termasuk ketika toggle bahasa.
- Validasi nilai khusus: angka di-clamp, boolean dibaca aman, serta email/URL/timezone kosong atau tidak valid tidak boleh membuat halaman crash.

---

## Alur Kerja

### 1. Manajemen Workspace

Pengguna menambahkan workspace (label, owner, repo, branch, `liveUrl`, PAT). Daftar workspace disimpan di `localStorage` browser (`gitcms_workspaces`) dan dapat dipindahkan antar perangkat lewat **Export / Import Backup JSON**. Saat workspace dipilih, panel memverifikasi koneksi dan hanya menampilkan owner/repo yang benar-benar dapat dibaca dan ditulis oleh PAT.

### 2. Schema Discovery & Auto-Bootstrap

- Admin membaca `data/schema.json` dari repo target.
- Jika belum ada (repo baru), panel menampilkan layar **Inisialisasi Repo Baru** yang menawarkan pilihan skema dan daftar file yang akan dibuat.
- Jika ada, navigasi koleksi dan form edit dibangun otomatis dari skema.

### 3. Operasi Konten (CRUD) & Media

- **Baca**: `getJSON(path)` mengambil file lewat GitHub Contents API dan menyimpan `sha` di memori (`shaCache`) untuk mencegah konflik update.
- **Tulis**: `saveJSON(path, data)` meng-encode Base64 (aman UTF-8) lalu melakukan commit via `PUT /contents/{path}`.
- **Draft & Simpan**: perubahan pada halaman `single` maupun `list` (tambah/edit/hapus/urutkan item, pilih gambar/PDF, tambah/hapus gambar galeri) mengubah data di layar dan draf perangkat jika diaktifkan. Commit terjadi sekali saat **Simpan Perubahan**.
- **Media**: file yang dipilih ditahan di memori (`pendingUploads`) dengan pratinjau lokal. Saat **Simpan Perubahan**, `flushPendingUploads(data)` hanya mengunggah file yang path-nya masih dipakai di data final, ke `<folder>/<timestamp>-<nama-aman>`. Jadi file yang dibatalkan/dihapus sebelum simpan tidak pernah masuk repo.
- **Batas ukuran**: gambar dan item galeri maks. 5 MB per file; dokumen (`file`) maks. 20 MB.
- **Hapus file**: `deleteFile(path)` menghapus file dari repo target (dipanggil manual, bukan otomatis dari form).

### 4. Workflow Dispatch (Opsional)

Panel menampilkan workflow GitHub Actions di repo target yang memiliki trigger `workflow_dispatch` di branch aktif (`getWorkflows`) dan dapat memicunya secara manual (`triggerWorkflow`). Workflow yang hanya punya trigger `push` (seperti workflow deploy bawaan) tidak ditampilkan; deploy tetap berjalan otomatis saat commit hasil **Simpan Perubahan** di-push.

### 5. Website Publik

Website portofolio target mengimpor `core/git-cms.js` dan memanggil `getJSON('data/profile.json', true)` (mode public, membaca file lokal `./` tanpa PAT dan tanpa terkena rate limit API). Halaman merender konten secara dinamis dengan aman dari XSS. Untuk halaman statis murni, cukup `fetch('./data/...')` atau import JSON langsung saat build (Next.js/Astro).

---

## Mode Penggunaan `GitCMS`

| Mode | Lokasi | PAT | Sumber Data |
| --- | --- | --- | --- |
| Admin | `Gitara Studio` | Ya (Fine-Grained) | GitHub Contents API |
| Public Reader | Website portofolio target | Tidak | File JSON lokal (`./data/...`) |

Method utama:

- `setWorkspace(...)` — berpindah konfigurasi workspace
- `verifyConnection()`, `getOwners()`, `getRepos(owner)` — verifikasi & eksplorasi akses PAT
- `getJSON(path, isPublic)`, `saveJSON(path, data, message)` — baca/tulis konten
- `uploadMedia(file, folder, fileName)` — unggah gambar/PDF/dokumen apa pun ke folder target
- `deleteFile(path)` — hapus aset
- `resolveAssetUrl(path)` — URL absolut aset untuk preview lintas-repo
- `getWorkflows()`, `triggerWorkflow(id, inputs)` — integrasi GitHub Actions

---

## Keamanan

- PAT disimpan di `localStorage` browser pengguna dan **tidak pernah dikirim ke server mana pun selain GitHub API**.
- Gunakan **Fine-Grained PAT** yang dibatasi hanya ke repositori situs terkait dengan izin `Contents` dan `Actions` (Read & Write).
- Jangan membagikan file **Export Backup JSON** karena berisi PAT.
- Panel ini adalah aplikasi statis; keamanan akses bergantung pada kerahasiaan PAT dan izin repositori.

---

## Menjalankan Secara Lokal

Gunakan Node.js 20+. Jalankan `npm install` sebelum sync, pengujian atau build.

```bash
npm run dev
# atau
npm start
```

Buka `http://localhost:3000` (ubah port lewat variabel lingkungan `PORT`). Panel juga dapat langsung dijalankan dengan membuka `index.html` melalui server statis apa pun.

---

## Membuat Portofolio Baru

1. Buat repositori baru (mis. `nama.github.io` atau `porto-baru`) dan aktifkan GitHub Pages.
2. Salin `core/git-cms.js` ke repo baru, lalu buat `data/schema.json` sesuai kebutuhan (gunakan contoh di atas).
3. Buat halaman `index.html` yang membaca file JSON koleksi (mode public `getJSON(path, true)` atau `fetch('./data/...')`) dan terapkan kontrak ketahanan data:
   - Normalisasi semua JSON di satu helper sebelum dirender (string, list, angka, boolean, record).
   - Lewati item daftar yang kosong; sembunyikan elemen/section kosong; jangan indeks array tanpa fallback.
   - Sediakan fallback judul/kategori dan fallback bilingual `_en`/`_id` jika mendukung dua bahasa.
   - Jangan hardcode jumlah item atau konten yang dikelola panel.
4. Ikuti langkah detail di `Panduan lengkap (Jangan dihapus)/panduan-create-porto-baru.md`.
5. Buat Fine-Grained PAT untuk repo tersebut (`Contents` & `Actions` Read & Write).
6. Tambahkan repo sebagai workspace di panel admin. Jika `data/schema.json` belum ada, panel menawarkan inisialisasi otomatis.
7. Jalankan checklist uji ketahanan data di bawah sebelum dianggap selesai.

### Checklist uji ketahanan data

- [ ] Tambah item list baru lewat admin lalu simpan tanpa mengisi field utama: item kosong tidak muncul sebagai kartu kosong di publik, dan daftar admin tidak menampilkan `"Item N"` jika masih ada field teks lain yang terisi.
- [ ] Kosongkan field opsional (gambar, file, galeri, tags, deskripsi): tidak ada `undefined`/`null` tampil, gambar rusak, atau error console.
- [ ] Hapus semua item pada salah satu koleksi list: section terkait hilang atau menampilkan empty state rapi, halaman tidak crash.
- [ ] Kurangi/kosongkan item galeri, fase, atau gambar: kode tidak mengasumsikan indeks array selalu ada.
- [ ] Jika bilingual: isi hanya salah satu bahasa (`_en` atau `_id`), toggle bahasa, lalu refresh; teks tetap tampil.
- [ ] Jalankan build/lint lokal dan cek console browser tanpa error.

---

## Migrasi Website yang Sudah Ada

Berlaku untuk website statis apa pun, termasuk proyek **Next.js (static export)** seperti `hann-personal-porto` yang JSON-nya berada di `src/content/data/` dan asetnya di `public/`.

### Langkah 1 — Inventarisasi konten ke koleksi

Petakan setiap file JSON yang sudah ada menjadi koleksi di `data/schema.json`. Panel boleh menunjuk file JSON di path mana pun, jadi file tidak perlu dipindah.

Contoh untuk `hann-personal-porto`:

| Koleksi | `file` | `type` | Field yang diedit panel |
| --- | --- | --- | --- |
| `site` | `src/content/data/site.json` | `single` | `name`, `shortName`, `role`, `tagline`, `location`, `email`, `resumeUrl` (`file`, folder `public`, accept `.pdf,application/pdf`), `githubUrl` (`url`) |
| `works` | `src/content/data/works.json` | `list`, `itemLabel: "title"` | `slug`, `title`, `category`, `date`, `year`, `client`, `duration`, `summary`, `cover` (`image`, folder `public/images/works`), `gallery` (`gallery`, folder `public/images/works`), `tags` (`tags`) |
| `experience` | `src/content/data/experience.json` | `list`, `itemLabel: "role"` | `role`, `company`, `period`, `description`, plus `logo` (`image`) jika suatu saat ada gambar |
| `clients` | `src/content/data/clients.json` | `list`, `itemLabel: "name"` | `name`, `sector` |
| `services` | `src/content/data/services.json` | `list`, `itemLabel: "title"` | `title`, `description` |
| `tools` | `src/content/data/tools.json` | `list`, `itemLabel: "name"` | `name`, `category`, `proficiency` (`number`), `description` |

Yang tidak ditangani panel tetap aman di file JSON:

- `works.json`: blok `body` (prose/image/demo), `coverVideo`, `links`, `livePreview`, dan properti lain yang tidak ada di `schema.json` dipertahankan karena panel menyalin objek asli sebelum menyimpan.
- `story.json`, `approach.json`: struktur bersarang (`quote`, `gallery` objek `{src, alt, ratio}`, `imageMarquee`, `phases`) tidak cocok untuk field datar. Biarkan di luar skema, atau ratakan menjadi koleksi `list`/`gallery` bila ingin dikelola panel.
- `home.ts`, `contact.ts`: teks UI statis, biarkan di kode.

Jika ingin gambar di dalam `body` atau `gallery` objek bisa diedit dari panel, ubah frontend agar membaca field datar dari skema, misalnya `gallery: string[]` (path gambar) atau koleksi `list` terpisah untuk setiap blok. Alternatif paling kecil: cukup daftarkan cover dan field teks; gambar isi artikel tetap dikelola langsung lewat repo.

### Langkah 2 — Sesuaikan field gambar dengan folder unggahan

- Untuk proyek dengan folder `public/` (Next.js), set `folder: "public/images/works"` pada field `image`/`gallery`. Panel menyimpan path di JSON sebagai `public/images/works/<nama-file>`.
- Website publik perlu memetakan path itu ke URL publik. Contoh helper Next.js:

```ts
export function asset(path: string): string {
  if (/^(?:https?:)?\/\//.test(path) || path.startsWith("data:")) return path;
  const clean = path.replace(/^\.?\//, "").replace(/^public\//, "");
  return `${basePath}/${clean}`;
}
```

- Jika memakai `liveUrl` di workspace, preview gambar di panel otomatis memakai URL tersebut.
- Path lama seperti `/images/works/foo.jpg` tetap valid dan ditampilkan di preview. Mengganti gambar dari panel akan menulis path baru sesuai `folder`.

### Langkah 3 — Buat/ubah `data/schema.json`

Salin contoh di bagian [Kontrak `data/schema.json`](#kontrak-dataschemajson), lalu daftarkan koleksi sesuai tabel Langkah 1. File `data/schema.json` wajib ada di root repo target (bukan di `src/`).

### Langkah 4 — Pastikan website membaca JSON yang sama

- Website harus membaca file JSON yang ditunjuk `file` pada skema (mis. `src/content/data/works.json`). Untuk Next.js, import JSON yang sudah ada (`import works from "./data/works.json"`) langsung memakai file tersebut saat `npm run build`.
- Pastikan frontend menormalkan dan menangani nilai kosong/salah tipe: `image`/`file` bisa `""`, `gallery` bisa `[]`, item list bisa kosong.
- Pastikan frontend tidak hardcode jumlah item; daftar mengikuti isi array, item kosong dilewati, dan section kosong disembunyikan.
- Jika bilingual, terapkan fallback `_en`/`_id` dan uji checklist ketahanan data di bagian [Membuat Portofolio Baru](#membuat-portofolio-baru).

### Langkah 5 — Uji dan hubungkan

1. Jalankan build lokal (`npm run build` / buka via Live Server) dan bandingkan tampilan dengan versi lama.
2. Tambahkan repo ke workspace panel, pilih koleksi, ubah satu teks, klik **Simpan Perubahan**.
3. Periksa commit masuk, lalu cek website (deploy `push` otomatis). Jika perlu, ubah gambar atau unggah PDF dan verifikasi path di JSON.
4. Jika tampilan berubah, perbaiki helper path/asset di website; skema dan panel tidak perlu diubah.

Untuk website HTML/CSS/JS murni, ikuti `Panduan lengkap (Jangan dihapus)/panduan-migrasi-zero-ui-change.md` agar tampilan, CSS, dan animasi tetap utuh.

---

## Deploy Panel ke GitHub Pages

Untuk alamat utama `https://<owner>.github.io/`, nama repo harus `<owner>.github.io`. Pada repo proyek, gunakan URL yang dilaporkan oleh job deploy. Aset panel menggunakan jalur relatif. Setelah pindah domain, workspace di localStorage lama tidak berpindah otomatis. Hubungkan kembali workspace di domain baru.

Sumber aktif adalah branch `main` pada folder root. Jika memakai workflow `.github/workflows/deploy-pages.yml`, pilih GitHub Actions sebagai sumber di Settings → Pages.

---

## Dokumen Referensi

- `Panduan lengkap (Jangan dihapus)/arsitektur-admin-portoupdater.md` — spesifikasi arsitektur dan alur panel admin.
- `Panduan lengkap (Jangan dihapus)/panduan-create-porto-baru.md` — langkah membuat portofolio baru yang kompatibel.
- `Panduan lengkap (Jangan dihapus)/panduan-migrasi-zero-ui-change.md` — migrasi website yang sudah ada tanpa mengubah tampilan.

## Fitur tampilan per preset

[Coba demo interaktif](https://gitaracms.github.io/forms-demo.html?v=work2). Pilih jenis website dan buka simulasi untuk menguji pengaruh setiap sakelar. CLI dan Studio mengaktifkan opsi berikut pada inisialisasi baru. Data tampilan tetap dapat dibaca ketika formulir pengunjung dimatikan.

| Preset | Sumber | Tampilan |
|---|---|---|
| Portfolio | projects | Peran dalam proyek, tahun, teknologi, tautan demo dan kode |
| Landing Page | pricing | Paket dan persentase hemat jika harga tahunan lebih murah dari 12 bulan |
| Company Profile | services | Harga mulai dan estimasi waktu pengerjaan |
| Blog | articles | Ringkasan, isi artikel yang dapat dibuka dan estimasi baca 200 kata per menit |
| Product Catalog | products | Harga efektif per kg dari berat dalam gram, varian, jumlah dan diskon |
| Restaurant | menu | Daftar alergen yang diisi pemilik per menu |
| Documentation | guides | Pencarian panduan, versi dan tombol salin kode |
| Education | programs | Tanggal mulai, durasi, kuota publik dan tautan pendaftaran |
| Custom | Koleksi pertama | Kartu konten dengan tautan tindakan HTTPS |

Untuk situs lama, perbarui salinan `gitara-forms.js` dan gunakan `mountGitara`. Bandingkan skema situs dengan hasil inisialisasi baru di folder sementara. Gabungkan hanya field yang dibutuhkan. Untuk kartu konten, isi `gitara.showcase` dengan ID koleksi daftar, gunakan `features.showcase` dan `features.search` untuk menyalakan atau mematikan tampilan dan pencarian. Kartu menampilkan teks biasa. Jangan pilih koleksi yang sudah dirender sendiri bila tidak ingin tampil dua kali.

Untuk katalog gunakan `features.perKg` bernilai `true`. Untuk restoran tambahkan field `allergens` bertipe `tags` pada menu. Field lain yang baru adalah `projects.role` dan `services.turnaround` bertipe `text`, `programs.startDate` bertipe `date`, serta `actionUrl` bertipe `url` untuk koleksi Custom. Semua data ini bersifat publik.

## Layout Editor

Layout bersifat opsional. Situs lama tetap memakai editor konten. Versi ini mengelola satu susunan halaman per repo. Gunakan ID stabil untuk section dan blok yang selalu tersedia. Untuk koleksi yang sering bertambah atau berkurang, gunakan pengurutan daftar di Visual Editor.

### 1. Daftarkan izin

Tambahkan properti `layout` di tingkat teratas `data/schema.json`, sejajar dengan `collections`. Contoh ini mempertahankan Hero di awal. Dua section berikutnya bisa bertukar posisi. Kartu Demo boleh berpindah ke Galeri dan kembali ke asalnya.

```json
{
  "layout": {
    "enabled": true,
    "route": "./",
    "sections": [
      {"id": "hero", "label": "Hero", "locked": true},
      {"id": "projects", "label": "Proyek", "movable": true, "zone": "main",
       "sortable": true, "group": "cards",
       "items": [{"id": "demo", "label": "Demo", "targets": ["gallery"], "animation": "inherit"}]},
      {"id": "gallery", "label": "Galeri", "movable": true, "zone": "main",
       "sortable": true, "group": "cards", "items": []}
    ]
  }
}
```

Section hanya boleh berpindah ke posisi dalam zona yang sama. Blok lintas section memerlukan dua wadah `sortable`, grup yang sama, izin `targets` dan mode animasi. Gunakan `locked: true` untuk mengunci indeks. ID blok harus unik di seluruh halaman. Studio menyimpan urutan dalam `data/layout.json`. Jangan daftarkan file itu sebagai koleksi.

### 2. Hubungkan halaman

```html
<main data-gitara-layout>
  <section data-gitara-section="hero"><h1>Halo</h1></section>
  <section data-gitara-section="projects">
    <h2>Proyek</h2>
    <div data-gitara-zone><article data-gitara-block="demo">Demo</article></div>
  </section>
  <section data-gitara-section="gallery">
    <h2>Galeri</h2>
    <div data-gitara-zone></div>
  </section>
</main>
<script type="module">
  import { mountGitaraLayout, enableGitaraVisual } from './preview.js'
  const root = document.querySelector('[data-gitara-layout]')
  const schema = await fetch('./data/schema.json').then(r => r.json())
  await mountGitaraLayout(root, schema.layout)
  enableGitaraVisual()
</script>
```

Pasang bridge sekali. Sesuaikan path untuk subhalaman. Pastikan semua anak langsung wadah utama terdaftar sebagai section, dan semua anak langsung zona terdaftar sebagai blok. Simpan navigasi dan elemen tetap lain di luar wadah. Jalankan inisialisasi animasi setelah susunan diterapkan. Dengarkan event `gitara:layout` pada root untuk menghitung ulang nomor, posisi scroll dan navigasi.

Gitara memindahkan node utuh. Untuk blok, gunakan atribut `data-gitara-animation-owner` di CSS atau JavaScript. Nilainya mengikuti ID tujuan untuk `inherit` dan ID asal untuk `preserve`. Animasi berbasis indeks, selector parent, GSAP, dan efek scroll khusus tetap perlu ditangani oleh frontend. Lewati inisialisasi efek JavaScript ketika iframe memakai `gitara-mode=layout` atau `edit`.

### 3. React atau Next.js

Render komponen dari registry lokal berdasarkan hasil `resolveLayout(schema.layout, saved)`. Baca saved dari JSON saat build atau saat halaman dimuat. Gunakan ID sebagai key. Untuk Studio, pasang adapter pada komponen klien. Hindari memindahkan DOM milik React secara langsung.

```jsx
const [order, setOrder] = useState(() => resolveLayout(schema.layout, saved))
useEffect(() => {
  enableGitaraVisual('https://gitaracms.github.io', {
    layout(next) { setOrder(next) }
  })
}, [])
return order.sections.map(id => {
  const Section = registry[id]
  return <Section key={id}>{order.items[id].map(key => {
    const Block = blocks[key]
    return <Block key={key} section={id} />
  })}</Section>
})
```

Setiap Section harus merender children di zona yang sesuai. Adapter bertanggung jawab atas animasi dan validasi komponen frontend. Pada situs statis, pastikan build menyertakan susunan terbaru.

### 4. Uji dan simpan

Jalankan `gitara validate .` dan `gitara doctor .`. Di Studio, buka **Visual Editor → Layout**, lalu seret pegangan, gunakan panah, atau pilih **Pindah ke…**. Gunakan ↶ dan ↷ untuk membatalkan atau mengulangi perubahan. **Pulihkan susunan awal** mengikuti urutan dalam skema. Cek **Preview animasi** pada lebar HP, tablet, dan desktop sebelum menekan **Simpan**.

Jika file susunan belum tersedia, halaman memakai urutan bawaan. Untuk susunan tidak valid, helper publik kembali ke urutan skema dan Studio menolak mengedit susunan tersebut. Perbarui ID di skema dan file susunan bersama ketika mengubah registry.

## Visual Editor

Buka **Visual Editor** dari koleksi mana pun. Izinkan pengiriman draf seluruh koleksi hanya ke situs yang kamu percaya. Di satu halaman kamu bisa mengubah beberapa bagian tanpa pindah koleksi. Klik teks atau paragraf untuk mengetik. Pilih teks rich text untuk menebalkan, memiringkan atau mencoret. Markdown bisa diedit langsung sebagai teks sumber. Klik gambar terhubung untuk memilih berkas dari perangkat.

Pada daftar dinamis, **＋** menambahkan kartu langsung ke draf. Gunakan **⋮** untuk memfokuskan teks, menduplikasi, mengurutkan atau menghapus kartu. Gunakan **Buka detail** jika tersedia atau masukkan alamat halaman dari situs yang sama. **Preview** menyembunyikan kontrol dan **← Form** kembali ke formulir. Gunakan Form untuk data bertingkat atau bidang tanpa penanda visual.

**Simpan** mengirim semua koleksi yang diubah dan media terkait dalam satu commit. Simpan sebelum memuat ulang Studio atau mengganti workspace. Jika sebuah berkas berubah di GitHub sejak dimuat, Studio menghentikan penyimpanan agar perubahan orang lain tetap aman.

### Integrasi situs

Gunakan `preview.js` terbaru dari Gitara. Jalankan modul sekali pada tiap halaman setelah situs siap. Jika sudah memanggil `enableGitaraPreview()` versi terbaru, integrasi visual sudah aktif.

```html
<h1 data-gitara="profile.name">Nama</h1>
<section data-gitara-collection="projects">
  <article data-gitara-item="toko">
    <h2 data-gitara="title">Toko</h2>
    <img data-gitara="cover" src="/toko.jpg" alt="Toko">
  </article>
</section>
<script type="module">
  import {enableGitaraVisual} from './preview.js'
  enableGitaraVisual()
</script>
```

Sesuaikan nama koleksi dan bidang dengan skema. Pasang penanda item di dalam perulangan dengan slug atau ID unik. Nilai kosong memakai urutan data jika daftar tampil lengkap tanpa filter. Untuk merender ulang daftar saat menambah atau menghapus, panggil `enableGitaraVisual('https://gitaracms.github.io', {render({key,rows}) { if (key === 'projects') renderProjects(rows) }})` dengan fungsi render milik situs. Gunakan textContent untuk teks draf. Studio mengirim bidang yang didukung dari seluruh koleksi aktif. Gunakan atribut `data-gitara-fixed` pada wadah daftar yang hanya mendukung pengeditan isi. Perbarui salinan `preview.js` di situs lama untuk mengaktifkan editor satu halaman.

Situs harus mengizinkan penyematan dari Studio dan menggunakan origin HTTPS berbeda. Tandai elemen yang menunggu animasi dengan `data-gitara-reveal` dan layar pemuatan dengan `data-gitara-preloader`. Untuk animasi JavaScript khusus, periksa mode `gitara-mode=edit` di iframe dan tampilkan keadaan akhir. Form Editor tetap tersedia untuk situs lama dan bidang tanpa penanda.

## Kompatibilitas dan migrasi opsional

Website lama tidak perlu menjalankan migrasi untuk tetap memakai Form Editor. Studio membaca koleksi yang sudah ada tanpa menyalin preset terbaru ke situs lama. Versi schema, versi integrasi dan protokol Visual Editor terpisah. Situs baru dari init dan sync pertama mendapat gitaraIntegration.version 1.0.0. Metadata ini mencatat format integrasi, bukan bukti bahwa modul tertentu terpasang.

Dari folder framework, gunakan Node 20+ dan ganti ../website dengan folder situs.

```sh
node gitara.mjs --version
node gitara.mjs validate ../website
node gitara.mjs doctor ../website
node gitara.mjs migrate ../website --dry-run
node gitara.mjs migrate ../website
```

Validate memeriksa struktur dasar schema, ID, field duplikat dan koleksi aktif. Doctor juga memeriksa keberadaan modul di root. Untuk bundler, periksa import di aplikasi. Migrasi hanya menambahkan metadata ke data/schema.json jika belum ada, membuat salinan data/schema.json.pre-gitara.bak dan menolak menimpa cadangan. Simpan cadangan di luar folder publik sebelum deploy. Migrasi tidak memasang modul, mengganti desain atau mengubah konten. Jalankan ulang tanpa perubahan untuk mengecek idempotensi.

### Fitur baru yang perlu diaktifkan

Untuk integrasi memakai gitara-forms.js terbaru, tambahkan optIn pada koleksi, field atau anak repeater. Contoh field pada projects berikut memakai nama sakelar unik.

```json
{"key":"demoUrl","label":"Demo","type":"url","optIn":"projects.demoLink"}
```

Tetapkan entri "projects.demoLink" dalam features ke false terlebih dahulu. Aktifkan lewat Struktur konten → Fitur website atau ubah nilainya ke true. Tanpa izin eksplisit, Studio dan renderer yang memakai resolveSchema serta visibleData terbaru menyembunyikannya. Aturan feature lama tetap berlaku. Jangan gunakan filter tampilan untuk menyimpan data privat. Frontend kustom perlu menggunakan hasil filter untuk merender komponen. Untuk helper lama, perbarui modul sebelum memakai optIn.

Studio mendeteksi dukungan Visual Editor saat membuka halaman tepercaya. Bridge lama yang merespons protokol 2 tanpa metadata masih diterima. Jika protokol berbeda atau halaman tidak merespons, kembali ke Form. Untuk situs khusus formulir, set studio.visual ke false di schema. Kemampuan bridge tidak menjamin setiap elemen halaman sudah diberi penanda.

Jalankan `node --test *.test.js` sebelum rilis. Perubahan yang menghapus dukungan schema lama memerlukan migrasi eksplisit dan dokumentasi terpisah.

## Ekstensi opsional untuk sembilan preset

Pada situs baru, buka **Struktur konten → Fitur website** di Studio. Centang fitur yang diperlukan, simpan struktur dan isi kontennya. Semua ekstensi di bawah ini nonaktif sampai dipilih. Gunakan mountGitara terbaru untuk menampilkan widget. Situs dengan renderer sendiri perlu membaca visibleData dan menyediakan komponen terkait.

| Preset | Sakelar | Penggunaan |
| --- | --- | --- |
| Portfolio | opt.projects.projectTeam | Tambah kontributor, peran, dan link profil per proyek |
| Landing | opt.pricing.trustBadges | Tampilkan jaminan per paket sebagai daftar tag |
| Company | opt.services.serviceOffices | Cantumkan alamat dan tautan peta untuk tiap cabang penyedia layanan |
| Blog | opt.articles.shareArticle | Bagikan artikel dengan link atau slug, atau salin URL |
| Catalog | opt.products.marketOffers | Bandingkan harga dan tautan antar marketplace pada kartu produk |
| Restaurant | opt.gitara.orderModes | Pilih metode pesanan lewat tag. Mengganti pilihan default pada formulir aktif dan tidak muncul saat reservasi |
| Docs | opt.guides.guideNavigation | Buka panduan sebelumnya atau berikutnya dalam versi yang sama sesuai urutan data |
| Education | opt.programs.studyCosts | Simulasikan biaya satu kali dan bulanan selama 1–120 bulan |
| Custom | opt.halaman.resourceList | Daftar unduhan dengan ukuran dan link. Ganti halaman dengan ID koleksi utama |

### Metadata dan bahasa

Aktifkan **SEO dan pilihan bahasa** (opt.gitara.pageLocales). Tambahkan satu baris untuk setiap bahasa. Gunakan grup halaman yang sama untuk URL terjemahan, misalnya home untuk / dan /en/, dan about untuk /tentang/ dan /en/about/. Isi kode bahasa, URL lengkap, judul, deskripsi dan URL gambar. Saat URL cocok, widget memasang pemilih bahasa, lang, canonical, hreflang dan Open Graph. Terjemahan disediakan pemilik. Untuk crawler tanpa JavaScript, sertakan metadata dalam HTML ketika build. Metadata runtime tidak mengubah HTML statis.

### Studio dan upgrade

- Di Visual Editor desktop, seret tombol ⋮ ke kartu lain dalam daftar yang sama. Pada layar sentuh atau integrasi lama gunakan Naik dan Turun. Perubahan tersimpan setelah klik Simpan.
- Di Pustaka media, pilih maksimal 10 file, masing-masing maksimal 20 MB. Unggah langsung membuat satu commit per file. Opsi WebP untuk foto statis JPG dan PNG membatasi sisi terpanjang ke 1920 px dan memakai hasil hanya bila lebih kecil. Hindari opsi ini untuk PNG animasi.
- Di Struktur konten, pilih + Koleksi, isi ID baru, pilih bentuk dan template, lalu Tambah koleksi. Template menyalin deklarasi field, termasuk aturan fitur. Data tidak ikut tersalin. Kolom repeater dapat berisi repeater lagi.

Jalankan dari checkout framework terbaru, dengan folder situs terpisah sebagai target.

```sh
node gitara.mjs upgrade ../website --dry-run
node gitara.mjs upgrade ../website
```

Upgrade hanya mengganti salinan root gitara-forms.js dan preview.js yang identik dengan versi 75e4b1f. Modul kustom, berkas di luar root, dan versi lama yang tidak dikenal dilewati. Deklarasi baru ditambahkan dalam keadaan mati ke schema preset terkelola jika modul forms kompatibel. Tidak ada penyalinan konten atau pengaktifan fitur secara otomatis. Pindahkan cadangan .pre-upgrade.bak ke luar folder publik sebelum commit atau deploy. Jika proses berhenti di tengah, periksa file dan pulihkan cadangan sebelum mencoba lagi. Review diff dan uji halaman sebelum publikasi.
