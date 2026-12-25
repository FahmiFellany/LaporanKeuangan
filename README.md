# ERP Laporan Keuangan (Single-User)

Aplikasi web ERP Keuangan full-stack **Single-User** (tanpa sistem login, langsung masuk ke Dashboard dengan database awal bersih / Rp 0) yang dibangun menggunakan **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, dan **SQLite + Prisma ORM**.

## Fitur Utama

- **Dashboard & Rekapitulasi Real-Time (Rp 0 saat pertama kali dijalankan)**:
  - Filter rentang tanggal laporan (misalnya `19 – 24 Desember 2026`).
  - 4 Kartu Ringkasan Utama: **Total Dana Tersedia**, **Total Pengeluaran**, **Saldo Sisa dari Belanja**, dan **Sisa Saldo Akhir (Tunai/Rekening)**.
  - Pratinjau laporan lengkap dalam satu layar yang terbagi menjadi 3 bagian: **1. Ringkasan Dana Masuk**, **2. Rincian Pengeluaran**, dan **3. Rekapitulasi Saldo Akhir**.
- **Form Input Transaksi Cepat & Upload Bukti**:
  - **+ Tambah Dana Masuk** dengan toggle khusus *Sisa Uang Sebelumnya (Saldo Awal)* (otomatis mengisi tanggal `-`).
  - **+ Catat Pengeluaran** dengan nominal utama, biaya admin VA/Bank, rincian item barang, dan drag-and-drop upload bukti gambar/PDF ke `/public/uploads`.
  - **Modal Viewer Bukti Transaksi** (side-by-side antara foto/PDF struk dan tabel detail audit) saat baris pengeluaran diklik.
- **Modul Rekonsiliasi / Sub-Wallet (`/sub-wallets`)**:
  - Pelacakan alokasi tunai, top-up bertahap e-wallet (OVO/ShopeePay), pemakaian riil, potongan admin, dan refund ke rekening utama yang otomatis menyetor nilai sisa ke **Saldo Sisa dari Belanja**.
- **Ekspor Laporan 1-Klik**:
  - **Export CSV** (`/api/export/csv`) dan **Export Excel `.xlsx`** (`/api/export/excel`) dengan struktur 3 bagian standar.
  - **Cetak / Export PDF Buku Bukti** (`/print`) berisi halaman Rekapitulasi Laporan diikuti halaman lampiran **"Bukti 1 dari N"** lengkap dengan foto struk dan tabel audit.

## Panduan Instalasi & Menjalankan Proyek

1. **Install dependensi**:
   ```bash
   npm install
   ```

2. **Siapkan environment file** (salin `.env.example` menjadi `.env` jika belum ada):
   ```bash
   cp .env.example .env
   ```
   Pastikan isi `.env`:
   ```env
   DATABASE_URL="file:./dev.db"
   ```

3. **Jalankan migrasi Prisma untuk membuat database SQLite bersih**:
   ```bash
   npx prisma migrate dev
   ```

4. **Jalankan server pengembangan**:
   ```bash
   npm run dev
   ```

5. Buka browser ke [http://localhost:3000](http://localhost:3000).
