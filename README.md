# Listo — Wishlist Organizer & Katalog

Branding **Falko Mineia**. Semua data dan foto disimpan di laptop ini, di dalam
folder `data/`, dan aplikasi berjalan tanpa internet setelah terpasang.

## Menjalankan

Sekali saja (butuh internet untuk mengunduh paket):

```bash
npm install
```

Setelah itu, sepenuhnya offline:

```bash
npm run dev        # http://127.0.0.1:3100
# atau versi produksi:
npm run build
npm start
```

Node 24 dipakai karena menyediakan modul `node:sqlite`, jadi database tidak
memerlukan MySQL atau kompilasi native apa pun.

## Tipografi

Font diambil dari folder `font/` milik proyek, disalin ke `public/fonts/`, dan
dimuat lokal lewat `next/font/local` (`app/fonts.ts`) — tanpa CDN.

| Peran | Font | Berkas |
|---|---|---|
| Judul hero `WISHLIST` | Hello Paris Sans 300/400/500 | `helloparis-light/regular/medium.ttf` |
| Nama barang, judul bagian | TT Ramillas 400/500 | `ramillas-regular.ttf`, `ramillas-medium.ttf` |
| `Stuff`, subjudul italic, kutipan *Why I want this* | TT Ramillas Italic | `ramillas-italic.ttf` |
| Navigasi, label, harga, tombol, isi tabel | Aileron 400/600 | `aileron-regular.otf`, `aileron-semibold.otf` |
| Logo monogram `L` + sparkle (sidebar, rail, favicon) | dari gambar pemilik proyek, dibersihkan & diwarnai tan oleh `scripts/make-mark.mjs` | `public/listo-mark.png`, `app/icon.png`, `app/apple-icon.png` |
| Tagline `Falko Mineia` di bawah logo | Anaktoria | `anaktoria.otf` |

`Hello Paris Sans` dipakai untuk kata `WISHLIST` di hero — bentuknya berornamen
swash, jadi dipakai sebagai wordmark display, bukan untuk teks panjang. `Stuff`
tetap TT Ramillas Italic dan diletakkan bertumpuk di bawah judul (bukan
menimpa), dengan jarak 48px di mobile dan 64px di desktop.

## Arsitektur lokal

```
Browser (React 19, Tailwind v4, font bundel lokal)
        │  server components  → baca data
        │  server actions     → tulis data
        ▼
Next.js server (Node, satu proses di 127.0.0.1)
        │
        ├── data/listo.db        SQLite (node:sqlite, WAL)
        └── data/uploads/        foto hasil upload, disajikan /api/files/<nama>
```

- **Frontend** — `app/layout.tsx` membaca seluruh koleksi dari SQLite lalu
  merender `AppShell` (sidebar, filter, modal, seleksi). Halaman: `/`,
  `/search`, `/category`.
- **Backend/API lokal** — server actions di `app/actions.ts` (semua tulis),
  ditambah dua route handler: `/api/files/[name]` (menyajikan foto) dan
  `/api/backup` (GET ekspor, POST impor).
- **Database** — dibuat otomatis saat pertama dijalankan (`data/listo.db`),
  termasuk contoh kategori Shopee / Tokopedia / Offline Store dan beberapa board.

### Kenapa SQLite, bukan MySQL / PHP

Ini pilihan sadar: syarat aplikasi adalah **100% offline setelah terpasang**,
jadi database ikut di dalam folder proyek.

- **Tanpa server database.** MySQL/MariaDB adalah proses terpisah yang harus
  dipasang, dinyalakan, dan diberi kata sandi di tiap komputer. SQLite cukup
  satu berkas `data/listo.db`, dan modul `node:sqlite` sudah ada di Node 24.
- **Backup portabel.** Ekspor `.zip` membawa `listo.db` + foto; tinggal salin
  folder `data/`, tanpa ekspor/impor SQL.
- **PHP tidak dipakai.** PHP 8.4 memang terpasang di komputer ini, tetapi UI,
  server actions, upload, dan backup sudah berjalan di Next.js. Menulis ulang ke
  PHP + MySQL menambah proses install tanpa menambah fitur.
- Kalau nanti perlu MySQL (mis. hosting bersama), yang berubah hanya lapisan
  data (`lib/db.ts` + query); skema tabel dan backup JSON tetap sama.

## Skema tabel

| Tabel | Kolom | Guna |
|---|---|---|
| `categories` | `id, name, sort_order, created_at` | Platform/aplikasi: Shopee, Tokopedia, Offline Store |
| `boards` | `id, category_id, name, sort_order, created_at` | Koleksi di dalam kategori: Pakaian, Tech, Books, Room Decor |
| `tags` | `id, name, sort_order, created_at` | Filter yang bisa kamu tambah/hapus sendiri di sidebar |
| `item_tags` | `item_id, tag_id` | Tag yang menempel di barang (banyak-ke-banyak) |
| `items` | `id, board_id, name, note, store_url, priority, target_date, pin, pin_rank, acquired, acquired_on, archived, archived_on, purchased, purchased_on, sort_order, created_at, updated_at` | Satu keinginan; `note` = *Why I want this*, `pin` = Featured Showcase, `archived` = disembunyikan dari katalog tapi tetap tersimpan, `purchased` = sudah dibeli (pindah ke tampilan Sudah Terbeli) |
| `variants` | `id, item_id, label, color, size, store, url, price, is_chosen, sort_order, created_at` | Multi-varian dengan harga sendiri; satu varian `is_chosen` jadi target |
| `photos` | `id, item_id, file, position` | Galeri foto; `file` berisi `/api/files/...` atau tautan luar |
| `price_history` | `id, variant_id, price, recorded_at` | Otomatis dicatat saat varian dibuat dan saat harganya berubah |
| `savings` | `id, item_id, amount, source, saved_on, created_at` | Log tabungan: nominal, sumber dana, tanggal |

`PRAGMA user_version` menjaga skema (v2 menambah tabel tag, v3 menambah kolom
arsip, v4 menambah kolom terbeli);
`PRAGMA foreign_keys = ON` membuat hapus kategori/board/barang/tag ikut
membersihkan turunannya.

Tag dibuat dan dihapus di sidebar (Filter → Tag → Tambah, atau tombol ×), lalu
dipasang di form barang. Di detail barang, tag tampil sebagai chip; menekan chip
menyaring katalog dengan tag itu.

## Fitur

| Fitur | Di mana |
|---|---|
| Editorial grid & compact list | `components/LayoutSwitch.tsx`, `ItemCard.tsx`, `ItemTable.tsx` |
| Filter, sortir, pencarian instan (termasuk tag) | `lib/savings.ts` (`filterItems`, `sortItems`), sidebar + `/search` |
| Detail modal (galeri, varian, riwayat harga, riwayat tabungan) | `components/ItemModal.tsx` |
| Ringkasan finansial + seleksi barang | `components/SummaryBar.tsx` |
| Progress bar & quick add tabungan | `components/ProgressBar.tsx`, `QuickAdd.tsx` |
| Kalkulator target waktu (per hari/minggu) | `paceOf` di `lib/savings.ts` |
| Simulasi prioritas belanja | `components/SimulationModal.tsx`, `simulatePurchases` |
| Pin Featured Showcase (tanpa batas) | `togglePin` di `lib/mutations.ts` |
| Arsip barang (sembunyikan tanpa hapus) | `setArchived` di `lib/mutations.ts`, tombol di sidebar (Tampilan → Arsip) dan detail barang |
| Sudah Terbeli + konfirmasi “are you sure” | `setPurchased` di `lib/mutations.ts`, tombol di setiap kartu, tampilan di sidebar (Tampilan → Sudah Terbeli) |
| Tag filter bisa ditambah/dihapus, menempel di barang | `tags` + `item_tags`, `createTag`/`deleteTag`, sidebar → Filter → Tag |
| Kelola kategori & board | `components/CategoryManager.tsx` |
| Backup/restore `.zip` & `.json` | `lib/backup.ts`, `components/BackupControls.tsx` |

## Backup

- **Ekspor ZIP** — `GET /api/backup` → `listo-backup-<tanggal>.zip` berisi
  `listo.json` + seluruh foto di `uploads/`.
- **Ekspor JSON** — `GET /api/backup?format=json` (data saja).
- **Impor** — `POST /api/backup` dengan `FormData` berisi berkas `backup`.

Impor ZIP memulihkan data dan foto sekaligus (foto lokal diganti dengan isi
arsip); impor JSON hanya memulihkan data dan membiarkan foto yang ada.

## Catatan

- Foto yang di-upload disalin ke `data/uploads/` supaya tetap tampil walau
  tautan toko berubah. Foto dari tautan dicoba diunduh; jika gagal, tautannya
  disimpan apa adanya.
- `data/` di-ignore git karena berisi data pribadi.
- Hapus `data/listo.db` untuk memulai katalog dari nol (kategori contoh akan
  dibuat ulang saat server dijalankan lagi).
