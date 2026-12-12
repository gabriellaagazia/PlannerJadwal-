# Planner Chat

Web planner kuliah: ketik tugas/jadwal pakai bahasa biasa, otomatis tampil di **daftar** dan **kalender bulanan**. Ada kartu **bio**, dan layout bisa diatur kapan saja. Tanpa Google Calendar, tanpa server, tanpa API key.

## Cara jalanin

1. Buka folder ini di VS Code.
2. Install ekstensi **Live Server**, klik kanan `index.html` lalu **Open with Live Server**.
   (Atau cukup double-click `index.html`, tetap jalan.)

Data tersimpan di `localStorage` browser, jadi aman walau tab ditutup. Data tidak ikut pindah antar perangkat/browser.

## Fitur

**Tugas & jadwal (lewat chat)**
- `besok jam 10 kuis statistika`
- `tugas basdat deadline jumat prioritas tinggi`
- `ujian kalkulus 20 desember jam 1 siang`
- `pindah kuis statistika ke senin`
- `tugas basdat udah selesai`
- `hapus kuis statistika`, `hapus yang selesai`

**Kalender**
- Tampilan bulanan, minggu mulai Senin, tanggal hari ini ditandai.
- Klik tanggal untuk lihat isinya. Selama tanggal terpilih, tugas yang kamu ketik tanpa tanggal masuk ke tanggal itu. Klik lagi untuk melepas.
- Navigasi: tombol ‹ ›, atau chat `bulan depan`, `bulan lalu`, `bulan ini`, `buka januari 2027`.

**Atur layout (tombol "Atur tampilan" di kanan atas, atau lewat chat)**
- Tampilan: daftar / kalender / keduanya → `tampilan kalender`
- Posisi chat: kiri / kanan / atas / bawah → `chat di atas`
- Kepadatan: nyaman / padat → `tampilan padat`
- Tampilkan/sembunyikan bio dan chat → `sembunyikan bio`
- Warna aksen → `warna hijau` atau `warna #ff8800`
- Tombol "Reset tampilan" mengembalikan ke bawaan (bio tidak ikut terhapus)

**Catatan per tugas** (bisa sepanjang apa pun, banyak baris)
- Klik tombol **+ Catatan** di tugasnya, lalu ketik. Tersimpan otomatis. Baris pertama catatan tampil sebagai preview di bawah judul tugas.
- Lewat chat:
  - Saat menambah tugas: `besok jam 10 kuis analitik catatan: bab 3-5, bawa kalkulator` (semua setelah `catatan:` jadi catatan)
  - `catatan kuis analitik: isi baru` (menimpa)
  - `tambah catatan kuis analitik: satu poin lagi` (menambah di baris baru)
  - `hapus catatan kuis analitik`
- Kotak chat multi-baris: **Enter** kirim, **Shift+Enter** baris baru.

**Bio**
- Klik **Edit** pada kartu bio, atau lewat chat: `namaku Budi`, `kampus: UNESA`, `jurusan: Informatika`, `semester: 5`, `bio: suka ngoding sambil ngopi`.

## Isi file

| File | Fungsi |
|---|---|
| `index.html` | Kerangka halaman |
| `style.css` | Tampilan dan variasi layout (otomatis ikut mode gelap/terang) |
| `parser.js` | Otak chat: ubah kalimat jadi perintah. **Edit di sini kalau mau nambah kata kunci** (kategori baru di `KATEGORI`, perintah baru di `parseCommand`) |
| `app.js` | Penyimpanan data, render daftar/kalender/bio, pengaturan layout, logika perintah |

## Ide pengembangan

- Tambah field baru (mis. mata kuliah, lokasi) di `parseCommand` dan `taskEl`.
- Kalau mau chat yang jauh lebih fleksibel (kalimat bebas apa pun), ganti `parseCommand` dengan panggilan ke API Claude yang mengembalikan JSON. Perlu backend kecil supaya API key tidak bocor di browser.
- Kalau mau data sinkron antar HP dan laptop, simpan ke Supabase/Firebase sebagai pengganti `localStorage`.
