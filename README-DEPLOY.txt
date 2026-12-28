# Untuk Jane — paket deploy Vercel

## Deploy melalui GitHub
1. Ekstrak ZIP ini.
2. Upload **seluruh isi folder** ke root repository GitHub (bukan folder pembungkusnya).
3. Pastikan `index.html`, `admin.html`, `vercel.json`, `package.json`, folder `api/`, `assets/`, `data/`, dan `uploads/` berada langsung di root repository.
4. Commit dan tunggu Vercel selesai deploy.
5. Buka `https://DOMAIN-KAMU.vercel.app/admin`.

## Login admin
Password diatur lewat Environment Variable `ADMIN_PASSWORD` di Vercel (wajib diganti dari bawaan).

Setelah mengubahnya, lakukan redeploy.

## Penyimpanan perubahan admin (foto, lagu, dan isi surat)
Vercel menggunakan filesystem deployment yang tidak permanen. Agar perubahan dari panel admin tersimpan dan file upload tetap tersedia, buat **Vercel Blob Store** di project Vercel (Storage → Blob) dan hubungkan ke project. Pastikan environment variable `BLOB_READ_WRITE_TOKEN` tersedia di Production, lalu redeploy.

Tanpa Blob Store, halaman dan login admin tetap dapat dibuka, tetapi fitur simpan/upload akan menampilkan pesan bahwa storage belum terhubung.

## Catatan
- Endpoint API ditangani oleh `api/[...path].js`, sehingga seluruh endpoint `/api/*` diarahkan ke handler yang sama.
- Jangan mengunggah folder `node_modules`.

## Penting
- HAPUS file `server.js` lama dari repository GitHub. Server lokal sekarang bernama `local-server.js`.
- Di Vercel > Settings > Build and Deployment: Framework Preset = Other, Root Directory = kosong.
