Implementasikan integrasi penyimpanan dan berbagi file menggunakan **Nextcloud (WebDAV API & OCS Share API)** di sisi server (backend).

## 1. Pertanyaan Konfigurasi (Tanyakan ke saya sebelum mulai coding)
Sebelum menulis kode, tanyakan hal-hal berikut agar sesuai kebutuhan proyek ini:
1. **Struktur & Penamaan Folder/File**: Seperti apa pola penamaan folder penyimpanan yang diinginkan, serta zona waktu apa yang dipakai untuk timestamp?
2. **Jenis & Batas File**: Tipe file apa saja yang diunggah (misalnya JPG/PNG/PDF) dan berapa batas ukuran per file?
3. **Public Share Link**: Apakah perlu membuat tautan berbagi publik (view-only / QR Code) untuk folder sesi atau per file, dan apakah link perlu dibuat di awal sesi (sebelum file final jadi)?
4. **Mode Upload**: Apakah ingin upload sekaligus di akhir, atau **upload bertahap (background per-item)** saat user membuat/menambah file (dan langsung hapus di Nextcloud jika user menghapus item)?
5. **Penyimpanan Cadangan Lokal (Fail-Safe)**: Apakah setiap file juga perlu disimpan ke disk/volume lokal sebagai cadangan bila Nextcloud sedang tidak dapat dijangkau?
6. **Diagnostik & Admin UI**: Apakah perlu tombol/endpoint cek status koneksi, ping latensi (`status.php` + WebDAV), dan uji upload ke folder `_test/`?
7. **Koneksi Server Nextcloud**: Apakah Nextcloud memakai HTTPS publik normal atau sertifikat self-signed (LAN/lokal)?

---

## 2. Arsitektur & Standar Implementasi Nextcloud

### A. Environment Variables (Server-Side Only)
Definisikan variabel berikut di `.env.example` (jangan pernah hardcode atau ekspos kredensial ke client/frontend):
- `NEXTCLOUD_URL` — Base URL Nextcloud (tanpa trailing slash saat diproses).
- `NEXTCLOUD_USERNAME` — Username akun Nextcloud.
- `NEXTCLOUD_APP_PASSWORD` — **App Password** khusus dari Nextcloud (*Personal Settings > Security > Devices & sessions*), bukan password utama.
- `NEXTCLOUD_UPLOAD_FOLDER` — Folder root tujuan di Nextcloud (opsional).
- `DATA_DIR` — Direktori penyimpanan lokal fail-safe (jika cadangan lokal diaktifkan).
- `NODE_TLS_REJECT_UNAUTHORIZED=0` — Opsional (dikomentari di `.env.example`), hanya bila memakai HTTPS self-signed di jaringan lokal.

### B. Helper Keamanan Path & WebDAV
- **Autentikasi**: Gunakan HTTP Basic Auth (`Authorization: Basic base64(username:appPassword)`).
- **Encoding Path**: Encode setiap segmen path secara terpisah dengan `encodeURIComponent(segment)` lalu gabungkan dengan `/` agar aman terhadap spasi dan karakter khusus (`#`, `%`, `&`).
- **Sanitasi Nama**: Bersihkan karakter terlarang (`<>:"/\|?*` & control chars) serta cegah path traversal (`..`).
- **Anti-Duplikasi Prefix**: Saat menggabungkan `NEXTCLOUD_UPLOAD_FOLDER` dengan relative path, hindari duplikasi jika segmen terakhir base folder sama dengan segmen pertama relative path.
- **Pembuatan Folder Bertingkat (`MKCOL`)**:
  - Endpoint: `MKCOL {baseUrl}/remote.php/dav/files/{username}/{encodedPath}`
  - Buat segmen folder satu per satu dari atas ke bawah.
  - Terima status `200`, `201`, atau `405` (sudah ada) sebagai sukses, lalu simpan path ke in-memory `Set` cache agar tidak mengirim `MKCOL` berulang.
- **Upload File (`PUT`)**:
  - Pastikan parent directory sudah dibuat via `MKCOL`.
  - Endpoint: `PUT {baseUrl}/remote.php/dav/files/{username}/{encodedFullPath}` dengan header `Content-Type` sesuai MIME file.
  - Terima status `200`, `201`, atau `204` sebagai sukses.
- **Hapus File (`DELETE`)**:
  - Endpoint: `DELETE {baseUrl}/remote.php/dav/files/{username}/{encodedFullPath}`.
  - Terima status `200`, `204`, atau `404` (sudah tidak ada) sebagai sukses idempoten.

### C. Public Share Link (OCS Share API) — Jika Diaktifkan
- Endpoint: `POST {baseUrl}/ocs/v2.php/apps/files_sharing/api/v1/shares?format=json`
- Header wajib: `OCS-APIRequest: true`, `Accept: application/json`, `Authorization: Basic ...`, `Content-Type: application/x-www-form-urlencoded`.
- Body: `path=/{normalizedPath}`, `shareType=3` (Public Link), `permissions=1` (Read/View only).
- Ambil URL dari `data.ocs.data.url`.
- **Fallback Idempoten**: Jika `POST` tidak mengembalikan URL (misal link untuk path tersebut sudah pernah dibuat), lakukan `GET` ke endpoint yang sama dengan query `&path={encodedPath}` dan gunakan share publik yang sudah ada.

### D. Fail-Safe Penyimpanan Lokal — Jika Diaktifkan
- Simpan file ke disk lokal (`DATA_DIR`) lebih dulu dengan validasi confinement (`path.resolve(dataDir, relPath)` harus tetap berada di dalam `dataDir + path.sep`).
- Lanjutkan upload ke Nextcloud dalam blok `try/catch`; jika Nextcloud gagal/offline, jangan gagalkan seluruh proses—kembalikan status `{ local: true, nextcloud: false, nextcloudError }`.
- Saat menghapus file, hapus dari disk lokal dan Nextcloud secara bersamaan (abaikan `ENOENT` pada disk lokal).

### E. Upload Bertahap & Sinkronisasi Hapus (Session-Based) — Jika Diaktifkan
- **`POST /api/session/prepare`**:
  - Buat folder sesi di Nextcloud dan (opsional) langsung buat public share link agar bisa dipakai sejak awal (mis. untuk QR Code).
  - Kembalikan `sessionToken` acak (`crypto.randomBytes(16).toString("hex")`) dan simpan metadata sesi di `Map` in-memory dengan TTL & pruning otomatis.
- **`POST /api/session/item`** (upload latar belakang per item):
  - Validasi `sessionToken`, `itemId`, format, dan batas ukuran/jumlah file.
  - Simpan di Nextcloud (+ lokal) di background segera setelah item dibuat di client (gunakan single-flight `ensurePrepared()` di client).
  - Tangani race condition: jika user menghapus item saat upload sedang berlangsung, cek `deletedIds` setelah upload selesai lalu langsung hapus filenya via `DELETE`.
- **`DELETE /api/session/item`**:
  - Tandai `itemId` pada `deletedIds` sesi, lalu hapus file terkait dari Nextcloud dan disk lokal.
- **`POST /api/upload`** (finalisasi sesi):
  - Tunggu antrean upload background yang masih berjalan (dengan timeout wajar), lalu unggah file final dan hanya kirim ulang item yang gagal terunggah sebagai fallback.

### F. Endpoint & Fitur Diagnostik — Jika Diaktifkan
1. **Cek Koneksi WebDAV**: `PROPFIND {baseUrl}/remote.php/dav/files/{username}/` dengan header `Depth: 0` (terhubung jika status `200` atau `207`).
2. **Ping Nextcloud (`POST /api/admin/storage/ping`)**:
   - Request `GET {baseUrl}/status.php` (timeout 8 detik) untuk ukur latensi (ms), versi Nextcloud (`versionstring`), dan status `maintenance`.
   - Request `PROPFIND` WebDAV (timeout 8 detik) untuk verifikasi kredensial dan ukur latensi WebDAV.
3. **Uji Upload (`POST /api/admin/storage/test-upload`)**:
   - Terima pilihan target (`local`, `nextcloud`, atau `both`), simpan file uji ke subfolder khusus `_test/` agar tidak tercampur data pengguna, lalu kembalikan status sukses/error, durasi (ms), path, dan share URL uji.