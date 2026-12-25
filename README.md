# ERP Laporan Keuangan (Single-User)

Aplikasi web ERP Keuangan full-stack **Single-User** (tanpa sistem login, langsung masuk ke Dashboard dengan database awal bersih / Rp 0) yang dibangun menggunakan **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, dan **PostgreSQL + Prisma ORM** (siap deploy di **Vercel**).

## Fitur Utama

- **Dashboard & Rekapitulasi Real-Time (Rp 0 saat pertama kali dijalankan)**:
  - Filter rentang tanggal laporan + tombol **preset periode cepat** (*Semua*, *Minggu Ini*, *Bulan Ini*, *Bulan Lalu*), **pencarian teks**, dan **filter kategori** real-time.
  - **Grafik Distribusi Pengeluaran per Kategori** yang interaktif (klik kategori untuk langsung memfilter tabel).
  - 4 Kartu Ringkasan Utama: **Total Dana Tersedia**, **Total Pengeluaran**, **Saldo Sisa dari Belanja**, dan **Sisa Saldo Akhir (Tunai/Rekening)**.
  - Pratinjau laporan lengkap dalam satu layar yang terbagi menjadi 3 bagian: **Ringkasan Dana Masuk**, **Rincian Pengeluaran**, dan **Rekapitulasi Saldo Akhir**.
- **Form Input Transaksi Cepat, Auto-Scan AI Gemini, Kompresi Otomatis, & Upload Bukti**:
  - **Scan Struk Otomatis (Gemini AI — `gemini-3.5-flash-lite` + fallback `gemini-3.1-flash-lite`)** di formulir **Dana Masuk** & **Catat Pengeluaran**: cukup unggah foto struk/transfer (JPG, PNG, WEBP) atau PDF, AI otomatis membaca & mengisi tanggal, keterangan, sumber akun, nominal, biaya admin, kategori, nomor referensi/QRIS, rincian barang (`itemsJson`), serta langsung melampirkan file bukti.
  - **+ Tambah Dana Masuk** dengan toggle khusus *Sisa Uang Sebelumnya (Saldo Awal)* (otomatis mengisi tanggal `-`).
  - **+ Catat Pengeluaran** dengan nominal utama, biaya admin VA/Bank, rincian item barang, dan drag-and-drop upload bukti gambar/PDF (**auto-kompresi foto kamera HP di browser** sebelum diunggah ke database PostgreSQL).
  - **Modal Viewer Bukti Transaksi** (side-by-side antara foto/PDF struk dan tabel detail audit) saat baris pengeluaran diklik.
- **Keamanan & Cadangan Data (Cloud-Ready)**:
  - **Kunci PIN / Password Opsional (`APP_PASSWORD`)** via Next.js 16 `proxy.ts` dan cookie `HttpOnly` untuk mengamankan dashboard online di Vercel.
  - **Backup & Restore JSON 1-Klik** (`/api/backup`) mencakup seluruh transaksi, sub-wallet, dan file bukti struk.
- **Modul Rekonsiliasi / Sub-Wallet (`/sub-wallets`)**:
  - Pelacakan alokasi tunai, top-up bertahap e-wallet (OVO/ShopeePay), pemakaian riil, potongan admin, dan refund ke rekening utama yang otomatis menyetor nilai sisa ke **Saldo Sisa dari Belanja**.
- **Ekspor Laporan 1-Klik**:
  - **Export CSV** (`/api/export/csv`) dan **Export Excel `.xlsx`** (`/api/export/excel`) dengan struktur 3 bagian standar.
  - **Cetak / Export PDF Buku Bukti** (`/print`) berisi halaman Rekapitulasi Laporan diikuti halaman lampiran **"Bukti 1 dari N"** lengkap dengan foto struk dan tabel audit.

## Arsitektur OOP MVC

Proyek ini disusun dengan pola **OOP MVC (Model–View–Controller)** modular:

- `src/models/` — Kelas OOP Model (`CashInModel`, `CashOutModel`, `SubWalletModel`, `ReportModel`) untuk validasi domain, kalkulasi saldo, dan akses Prisma ORM.
- `src/controllers/` — Kelas OOP Controller (`BaseController`, `CashInController`, `CashOutController`, `SubWalletController`, `ReportController`, `UploadController`, `CsvExportController`, `ExcelExportController`) untuk menangani request HTTP, penyimpanan file bukti di PostgreSQL (`UploadedFile`), dan ekspor file.
- `src/services/` — Layanan API client OOP (`FinanceApiService`) yang memisahkan pemanggilan HTTP dari komponen tampilan.
- `src/views/` — Komponen UI modular terpisah per domain (`layout/`, `dashboard/`, `modals/`, `sub-wallets/`, `print/`).
- `src/app/` — Next.js App Router (route API & halaman tipis yang langsung mendelegasikan ke Controller/Model/View).

## Deploy ke Vercel + PostgreSQL

1. Buat database **PostgreSQL** gratis (misalnya **Neon** melalui Vercel Marketplace Storage, **Supabase**, atau penyedia PostgreSQL lain) lalu salin connection string-nya.
2. Buka [Vercel](https://vercel.com/new) → **Import Git Repository** → pilih `FahmiFellany/LaporanKeuangan`.
3. Pada bagian **Environment Variables**, tambahkan:
   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
   GEMINI_API_KEY=your-gemini-api-key
   APP_PASSWORD=ganti-dengan-pin-atau-password-pribadi
   ```
   *(Jika menghubungkan database Neon/Supabase langsung lewat tab **Storage** di proyek Vercel, `DATABASE_URL` akan terisi otomatis. `GEMINI_API_KEY` mengaktifkan fitur Auto-Scan struk AI, dan `APP_PASSWORD` opsional untuk mengunci akses dashboard.)*
4. Klik **Deploy**. Vercel akan otomatis menjalankan `npm run build` (`prisma generate && prisma db push && next build`) untuk membuat seluruh tabel di database Neon secara otomatis.

## Panduan Instalasi & Menjalankan di Lokal

1. **Install dependensi**:
   ```bash
   npm install
   ```

2. **Siapkan environment file** (salin `.env.example` menjadi `.env`):
   ```bash
   cp .env.example .env
   ```
   Isi `DATABASE_URL` di `.env` dengan connection string PostgreSQL lokal atau cloud (Neon/Supabase).

3. **Sinkronkan skema Prisma ke database**:
   ```bash
   npx prisma db push
   ```

4. **Jalankan server pengembangan**:
   ```bash
   npm run dev
   ```

5. Buka browser ke [http://localhost:3000](http://localhost:3000).
