# Panduan Deploy TravelersPapua dengan Database MySQL cPanel (Flaz Cloud)

Proyek ini terdiri dari dua bagian:
1. **Frontend (React + Vite + Tailwind CSS)** — di-build menjadi file statis di folder `dist/`.
2. **Backend Produksi (`cpanel-backend/`)** — **PHP 8.1+ Native REST API + MySQL** yang menyimpan **semua database dan setiap perubahan secara otomatis** ke MySQL cPanel.

## Langkah 1 — Buat Database MySQL di cPanel
1. Buka **cPanel → MySQL® Databases**.
2. Buat database baru (contoh: `cpaneluser_travelerspapua`).
3. Buat user database baru dengan password kuat.
4. Hubungkan user ke database dengan **ALL PRIVILEGES**.
5. Buka **phpMyAdmin**, pilih database tersebut, lalu **Import** file:
   `cpanel-backend/sql/schema.sql`.
   *(Opsional: Anda juga dapat mengunduh backup `.sql` langsung dari Dashboard Super Admin → Pengaturan → Database cPanel MySQL lalu mengimpornya ke phpMyAdmin.)*

## Langkah 2 — Unggah API PHP Native & Konfigurasi
1. Unggah folder `cpanel-backend/api/` ke `public_html/api/`.
2. Unggah file `cpanel-backend/.htaccess` ke `public_html/.htaccess`.
3. Di dalam `public_html/api/`, salin `config.example.php` menjadi `config.php`.
4. Isi kredensial database MySQL cPanel Anda dan daftarkan domain resmi pada `allowed_origins`.
5. Pastikan versi PHP di **Select PHP Version** adalah **PHP 8.1 / 8.2 / 8.3** dengan ekstensi `pdo_mysql`, `mbstring`, dan `json` aktif.
6. Aktifkan SSL gratis (**AutoSSL**) di cPanel.

## Langkah 3 — Build & Unggah Frontend
1. Jika frontend & API berada di **domain yang sama** (`https://domainanda.com` dan `https://domainanda.com/api/v1`), frontend otomatis mendeteksi `/api/v1` dan langsung tersambung ke MySQL cPanel.
2. Jika frontend berada di **domain berbeda**, set variabel `.env` sebelum build:
   ```env
   VITE_API_BASE_URL="https://domainanda.com/api/v1"
   ```
3. Jalankan:
   ```bash
   npm install
   npm run build
   ```
4. Unggah seluruh **isi** folder `dist/` ke `public_html/` di cPanel File Manager.

## Langkah 4 — Verifikasi Penyimpanan Otomatis
1. Buka `https://domainanda.com/api/v1/health` — pastikan tampil `"ok": true, "engine": "mysql"`.
2. Login ke Dashboard Super Admin → **Pengaturan → Database cPanel MySQL**.
3. Saat terhubung, **semua perubahan** (paket tours, harga IDR/USD, kategori, destinasi, operator, artikel blog, FAQ, user, booking, bukti transfer, pesan kontak, log aktivitas, dan pengaturan SEO) otomatis tersimpan ke MySQL cPanel.

## Catatan Keamanan
- Jangan pernah menaruh password database di kode frontend atau `.env` berawalan `VITE_`.
- File `config.php` dan `schema.sql` otomatis diblokir dari akses publik oleh `.htaccess`.
- Semua query SQL menggunakan prepared statements PDO, dan endpoint tulis admin wajib autentikasi.
