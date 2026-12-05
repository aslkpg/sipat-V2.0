# Panduan Instalasi SiPAT (Tahap Inti)

SiPAT = **Frontend PWA di GitHub Pages** + **Backend Google Apps Script (REST API)** + **Google Sheets/Drive**.

## A. Backend (Google Apps Script)
1. Buka https://script.google.com → **Proyek baru**, beri nama `SiPAT`.
2. Ganti nama `Code.gs` menjadi `Kode`, tempel isi **Kode.gs**; lalu **＋ File → Script** dua kali: `Admin` (isi **Admin.gs**) dan `Migrasi` (isi **Migrasi.gs**).
3. ⚙️ **Setelan Proyek** → centang **Tampilkan file manifes "appsscript.json"** → buka `appsscript.json` → ganti seluruh isinya dengan **appsscript.json** yang diberikan.
4. Pilih fungsi `setupAppEnvironment` → **Jalankan** → izinkan akses Drive & Sheets.
5. Buka **Log eksekusi**: catat `admin / <password>` (hanya tampil sekali). Folder `📁 SiPAT` dan spreadsheet `🗃️ Database — SiPAT` terbuat otomatis di Drive Anda. Setup aman diulang (tidak menimpa data/rahasia).
6. **Deploy → Deployment baru → Aplikasi web** · *Jalankan sebagai*: **Saya** · *Yang memiliki akses*: **Siapa saja** → salin URL berakhiran `/exec`.
7. Tes: buka `URL/exec?ping` → harus tampil `{"success":true,"app":"SiPAT"...}`.
8. Setiap mengubah kode: **Deploy → Kelola deployment → ✏️ → Versi: Versi baru → Deploy** (URL tetap).

## B. Isi data awal lewat menu Admin (di aplikasi)
Masuk sebagai `admin` → grup **Pengaturan** di sidebar. Urutan yang disarankan:
1. **Master PD** dan **Master Golongan** (urutan = angka; makin besar makin tinggi, dipakai untuk validasi Golongan Baru ≥ Golongan Lama).
2. **Batas Waktu & Kuota** → tambah Periode (pilih **tanggal & jam** lewat kalender, aktif = YA) dan atur batas perbaikan.
3. **Persyaratan Dokumen** → tiap dokumen: Layanan, **Berlaku untuk** (KP: centang satu atau banyak Jenis KP dan Golongan Baru · Gelar: Jabatan + Universitas · dikosongkan = semua), Nama Dokumen, Wajib/Opsional. Contoh: *Sertifikat Uji Kompetensi* untuk KP Fungsional + KP Fungsional Guru, golongan baru III/c dan IV/a cukup **satu baris**.
4. **Manajemen User** → buat akun User (wajib pilih PD), Verifikator (wilayah `*` = semua atau nama PD dipisah `;`), Admin.
5. **Menu Dinamis** (opsional) → tautan eksternal https, tampil di Modal atau Tab Baru. Sebagian situs menolak dibuka di dalam Modal; pakai Tab Baru.

> Jika sebelumnya sudah menjalankan `setupAppEnvironment` versi lama: hapus sheet `Syarat_Dokumen` (kini punya kolom `id`), lalu jalankan `setupAppEnvironment` lagi. Setup aman diulang dan tidak menimpa data lain.

## C. Frontend (GitHub Pages)
1. Ekstrak ZIP → folder **`sipat-frontend`**. **Folder inilah yang di-`git init`** (di dalamnya langsung terlihat `index.html`).
2. Buka `js/config.js` → ganti `GANTI_DENGAN_ID_DEPLOYMENT` dengan URL `/exec` dari langkah A6, lalu simpan.
3. Buat repository **Public** baru di GitHub, lalu dari terminal di folder `sipat-frontend`:
```bash
git init
git add .
git commit -m "SiPAT v1"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```
4. GitHub → **Settings → Pages** → *Deploy from a branch* → `main` / `/ (root)` → Save. Situs: `https://USERNAME.github.io/NAMA-REPO/`.

## D. Masuk pertama & PWA
- Masuk `admin` + password dari log setup → menu **Profil** → **ganti password**.
- Android/Chrome: menu ⋮ → **Pasang aplikasi** (atau tombol “Pasang aplikasi” di halaman login). iPhone: Safari → Bagikan → **Tambah ke Layar Utama**.

## E. Keamanan
- Password disimpan sebagai hash+salt; token sesi HMAC 12 jam; rahasia hanya di Script Properties. `config.js` hanya berisi URL `/exec`.
- Jangan membagikan spreadsheet database dan jangan menambah editor proyek Apps Script sembarangan.
- Berkas dokumen tidak dibagikan publik; dibuka lewat API setelah login.

<<<<<<< HEAD
## E0000. Kelengkapan PRD (v1.2)
**Hitung mundur periode** di dashboard operator PD (“dapat dimulai dalam N hari lagi” / “berakhir dalam N hari” + bilah kemajuan) · **Unduh per dokumen dan Unduh Semua (ZIP)** di modal verifikasi (ZIP disusun di browser, tanpa library) · **batas masa edit KP**: operator PD tidak dapat mengunggah/mengirim perbaikan setelah periode usulannya berakhir (Admin tidak dibatasi) · **wajib ganti password saat login pertama** dipaksa oleh server (semua aksi ditolak dengan kode GANTI sampai sandi diganti; akun baru, hasil migrasi, dan admin awal) · penghitung “Perbaikan ke N dari maks M” juga tampil di modal Edit operator.

=======
>>>>>>> 751e795dd8a8e45bf4cdc3b6cd55fa5391fa5832
## E000. Email pemberitahuan status (opsional)
Menu **Batas Waktu & Kuota** → kartu **Notifikasi Email ke Operator PD**: centang aktifkan, isi alamat aplikasi, **Simpan**, lalu **Kirim Email Uji ke Saya**. Isi kolom **Email** pada akun User di Manajemen User. Email dikirim saat status menjadi **Perbaikan Dokumen, Batal Usul, atau ACC** ke semua akun User aktif di PD usulan itu yang punya email (berisi nama, status, catatan verifikator, tautan). **Dimatikan secara default.** Kegagalan kirim tidak menggagalkan penyimpanan verifikasi. **Saat memperbarui:** ganti `appsscript.json` (izin baru `script.send_mail`), jalankan `setupAppEnvironment` sekali lagi (menambah kolom `email` pada sheet Users lama) dan setujui izin, lalu buat versi deploy baru. Kuota harian Gmail: ±100 email/hari (akun biasa) atau ±1.500 (Workspace).

## E00. Pembagian otomatis merata (PRD 5.2)
Beri user **Verifikator** (atau **Admin**) wilayah **`AUTO`** di Manajemen User → mereka menjadi anggota pembagian. Setiap usulan yang **dikirim** otomatis diberikan ke anggota dengan **beban aktif terkecil** (merata), dan menjadi tanggung jawab orang itu; verifikator lain hanya dapat melihat, Admin tetap berwenang penuh. Tombol **Bagikan Otomatis** (halaman Manajemen User) membagikan usulan aktif lama yang belum punya penanggung jawab (mis. hasil migrasi). Nama penanggung jawab tampil di kolom Status (`PJ: …`). Verifikator berwilayah `*` atau daftar PD tidak ikut pembagian otomatis: usulan menjadi milik yang pertama membukanya.

## E0. Peningkatan antarmuka (v1.1)
Halaman login baru (tata letak dua kolom + ikon mata pada password) · filter & paginasi di Master PD, Master Golongan, Manajemen User, dan Persyaratan Dokumen · semua konfirmasi memakai **modal konfirmasi** dan semua pemberitahuan memakai **mini sweet-alert** (bukan dialog bawaan browser) · tanggal & jam periode dipilih lewat kalender · navigasi lebih cepat (data tersimpan langsung tampil lalu diperbarui di latar belakang, halaman lain dimuat lebih dulu) · pembaruan data **realtime**: tampilan yang datanya berubah dimuat ulang otomatis dalam ±10 detik saat Anda aktif (±45 detik saat diam), tanpa mengganggu isian yang sedang diketik.

## E1. Pembersihan Draft otomatis
`setupAppEnvironment` memasang **trigger harian** (jam 02.00) yang membatalkan Draft usulan yang ditinggalkan > 24 jam sehingga NIP-nya bebas lagi. Draft > 24 jam juga langsung tidak menahan NIP saat ada operator lain mengusulkan. **Jika memperbarui dari versi lama:** ganti isi `appsscript.json` (ada izin baru `script.scriptapp`), lalu jalankan `setupAppEnvironment` sekali lagi dan setujui izin yang diminta.

## E2. Matriks Hak Akses (Admin → Matriks Hak Akses)
Pilih user Verifikator/User → centang **Menu** (Dashboard, KP, PMK, Gelar) dan **tombol per layanan** (Tambah, Edit, Hapus, Verifikasi, Buka Paksa, Log Aktivitas). **Admin selalu akses penuh.** Tanpa pengaturan khusus, berlaku default: Verifikator = Verifikasi + Log; User = Tambah + Edit + Log (Hapus **tidak** diberikan default). Verifikator tidak bisa diberi Tambah/Edit; User tidak bisa diberi Verifikasi/Buka Paksa. Izin dicek di **server**, bukan hanya disembunyikan di layar. Perubahan berlaku saat user login/muat ulang. *Hapus usulan* tidak menghapus berkas di Drive.

## F. Migrasi Data dari Aplikasi Lama (menu Admin → Migrasi Data)
**Persiapan:** (1) Master PD/Golongan boleh dibiarkan kosong (ikut diimpor dari sheet `PD` lama). (2) Isi **Persyaratan Dokumen** baru (nama dokumen final). (3) Spreadsheet lama harus **Google Sheets** (bukan `.xlsx`): jika hanya punya Excel, unggah ke Drive → buka dengan Google Sheets → *Simpan sebagai Google Sheets*. (4) Pakai **akun Google yang sama** dengan aplikasi lama agar tautan dokumen tetap terbuka.
**Langkah:** Sumber → *Baca* → pilih data → **Pemetaan Dokumen** (dropdown per kolom lama; hanya nama yang sama persis diterima otomatis, lainnya harus dikonfirmasi) → **Pemetaan Nilai** (mis. nama PD yang tidak cocok) → **Pindai (Dry-run)** → periksa hasil & Karantina → **Jalankan Import**.
**Aturan:** sumber hanya dibaca · aman diulang (tidak ada data ganda) · status dibaca dari awalan kolom Alasan (kosong = *Usulan Baru*/menunggu verifikasi) · NIP bukan 18 digit atau berformat angka masuk **Karantina** (perbaiki di sumber, lalu ulangi) · duplikat NIP+Periode diambil baris terlengkap · penanggung jawab dari sheet Verifikasi* sehingga verifikator melanjutkan usulannya · password lama langsung di-hash (tidak disimpan polos) dan akun diminta ganti password · log lama tidak dibawa (tiap usulan mendapat satu catatan status terakhir).
**Cutover:** setelah uji, hentikan input di aplikasi lama → **Jalankan Import sekali lagi** (delta: hanya memperbarui usulan yang belum diubah di SiPAT) → umumkan alamat baru → arsipkan deployment lama. Sesi login lama tidak ikut pindah (semua login ulang). Verifikator hasil import diberi wilayah `*` (semua PD); batasi di Manajemen User bila perlu. Impor 100+ akun memerlukan ±1 menit karena hash password.

> **Ekspor:** Excel memakai library SheetJS dari CDN (butuh internet saat klik; jika gagal, file CSV diunduh). PDF memakai dialog cetak browser → *Simpan sebagai PDF* (orientasi landscape A4 otomatis).

## G. Sudah ada · Belum ada
**Sudah:** login & peran · dashboard · daftar KP/PMK/PG · tambah usulan 2 langkah (cegah NIP ganda) · unggah PDF ≤ 1 MB · perbaikan dokumen · verifikasi (kunci, penanggung jawab, kuota, Buka Paksa) · menu Admin (Master, Periode & kuota, Persyaratan Dokumen, User, Menu Dinamis) · Migrasi Data · ekspor Excel (.xlsx) & PDF · Matriks Hak Akses per tombol, Log Aktivitas, Hapus usulan · **pembersihan Draft otomatis (>24 jam) & grafik tren per bulan** (mengikuti filter, semua baris sesuai hak akses) · sinkron otomatis · mode gelap · PWA.
<<<<<<< HEAD
**Berikutnya:** tidak ada modul PRD yang tersisa. Disarankan menjalankan pemasangan sungguhan dan uji penerimaan per peran.
=======
**Berikutnya:** semua modul PRD tersedia. Disarankan menjalankan pemasangan sungguhan dan uji penerimaan per peran.
>>>>>>> 751e795dd8a8e45bf4cdc3b6cd55fa5391fa5832
