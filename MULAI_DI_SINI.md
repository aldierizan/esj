# Cara memakai versi revisi ini

## 1. Buka website

Ekstrak ZIP, lalu buka folder Website di VS Code seperti biasa. Jalankan melalui
Live Server yang sudah kamu gunakan. File gallery.js dan favicon.ico harus ikut
berada di folder yang sama dengan index.html.

## 2. Cek perubahan

- Enam ikon industri memakai SVG dari ZIP yang kamu kirim.
- Gallery berisi 9 foto dengan proporsi asli, tanpa ruang kosong di samping foto portrait.
- Klik foto untuk membuka tampilan besar. Panah, Escape, swipe, dan tombol tutup tersedia.
- Semua 9 kolom data pelamar dan CV wajib diisi. Pas Foto (3 × 4 cm), SKCK, dan Pertanyaan opsional. Pengalaman kerja boleh diisi
  "Belum ada pengalaman" jika pelamar belum pernah bekerja.
- Favicon memakai logo dari base Website.zip pada homepage dan halaman signup.

## 3. Update Apps Script sebelum memakai form

Backend juga berubah, bukan hanya HTML. Buka Google Sheet > Extensions > Apps Script,
ganti kode dengan isi google-apps-script.gs dari ZIP ini, lalu simpan.
Jalankan setup() lagi meskipun sudah pernah dijalankan; fungsi ini membuat folder Pas Foto dan SKCK serta kolom baru tanpa menghapus data lama.
Lakukan Deploy > Manage deployments > Edit > New version > Deploy pada deployment
web app yang sudah ada. Mengedit deployment yang sama mempertahankan URL-nya.

URL /exec dari repo yang dikirim sudah dipertahankan. Ubah data-endpoint di signup.html hanya jika URL deployment berubah.
Jangan menggunakan URL /dev. Jangan menghapus deployment lama sebelum memastikan
URL yang dipakai website sesuai.

Saat URL /exec dibuka, respons status harus menunjukkan schemaVersion 4 dan
validationVersion 5. Form tidak menganggap respons backend versi sebelumnya
sebagai konfirmasi sukses.

Lengkapi 9 kolom wajib dan CV, kosongkan Pas Foto, SKCK dan Pertanyaan, lalu kirim data uji berlabel TEST. Uji juga ketiga dokumen terisi.
Pastikan baris dan link dokumen benar-benar muncul di Sheet dan file masuk ke folder Drive yang benar. Setelah itu hapus baris dan file uji tersebut.
Panduan lengkap ada di RESUME_SETUP.md dan GOOGLE_SHEETS_SETUP.md.

## 4. Upload ke repo yang sama

Salin ISI folder Website ke folder publikasi website yang sudah ada, bukan
membuat folder Website tambahan di dalamnya. Upload index.html, signup.html,
style.css, main.js, gallery.js, signup.js, language.js, favicon.ico dan seluruh folder assets.
Pertahankan file CNAME/konfigurasi domain yang mungkin sudah ada di repo live.
CNAME dari repo yang dikirim tetap dipertahankan.

Kode Apps Script tetap harus dipasang di editor Apps Script. Meng-upload file .gs
ke GitHub saja tidak akan mengubah backend form.

Versi ini tidak otomatis mengubah repo GitHub atau deployment Google Apps Script.
Pengujian tampilan dan logika dilakukan secara lokal/offline serta menggunakan
respons backend simulasi. Uji penyimpanan ke Google Sheet asli tetap diperlukan.

Referensi update deployment:
https://developers.google.com/apps-script/concepts/deployments
