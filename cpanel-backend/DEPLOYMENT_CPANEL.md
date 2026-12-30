# Panduan Deploy TravelersPapua di Shared Hosting cPanel (Flaz Cloud)

Proyek ini terdiri dari dua bagian terpisah sesuai PRD:
1. **Frontend (React + Vite + Tailwind CSS)** — di-build menjadi file statis di folder `dist/`.
2. **Backend Produksi (`cpanel-backend/`)** — **PHP Native REST API + MySQL** siap diunggah ke cPanel.

## Langkah 1 — Build Frontend Statis
1. Pastikan variabel environment `VITE_API_BASE_URL` di `.env` mengarah ke domain API Anda jika backend PHP sudah aktif:
   ```env
   VITE_API_BASE_URL="https://domainanda.com/api/v1"
   ```
   *(Biarkan kosong bila masih ingin menampilkan mode prototipe/demo lokal di browser.)*
2. Jalankan build produksi:
   ```bash
   npm install
   npm run build
   ```
3. Unggah seluruh **isi** folder `dist/` ke `public_html/` di cPanel File Manager.

## Langkah 2 — Setup Database MySQL di cPanel Flaz Cloud
1. Buka **cPanel → MySQL® Databases**.
2. Buat database baru (misal `user_travelerspapua`) dan user database dengan password kuat.
3. Hubungkan user ke database dengan **ALL PRIVILEGES**.
4. Buka **phpMyAdmin**, pilih database tersebut, lalu **Import** file:
   `cpanel-backend/sql/schema.sql`.

## Langkah 3 — Unggah API PHP Native & Konfigurasi
1. Unggah folder `cpanel-backend/api/` ke `public_html/api/`.
2. Unggah file `cpanel-backend/.htaccess` ke `public_html/.htaccess`.
3. Di dalam `public_html/api/`, salin `config.example.php` menjadi `config.php`, lalu isi kredensial database, domain CORS, dan path folder upload bukti transfer (**di luar `public_html`** agar tidak dapat diakses publik).
4. Pastikan versi PHP di **Select PHP Version** adalah **PHP 8.1 / 8.2 / 8.3** dengan ekstensi `pdo_mysql`, `fileinfo`, `mbstring`, dan `json` aktif.
5. Aktifkan SSL gratis (**AutoSSL**) di cPanel.

## Catatan Keamanan Penting
- Jangan menyimpan kredensial database di kode frontend.
- Bukti transfer & dokumen verifikasi operator harus disimpan di luar `public_html` atau dilindungi `.htaccess`.
- Lakukan backup berkala database MySQL dan folder upload melalui menu **Backup** di cPanel.
