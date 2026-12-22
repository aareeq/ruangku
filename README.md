# RuangKu – Aplikasi Booking Ruangan Kampus

Tugas 11–13 Komputasi Awan dan Terdistribusi (CAK3EAB3), Kelompok **joinkan**, kelas IF-48PJJ-01.

- Syachariq Mohammad Firzy (103042310056)
- Faisal Ramadhani (103042310033)

RuangKu membantu mahasiswa mengecek ruangan kampus yang kosong, mengajukan booking, dan memantau status persetujuan admin, sehingga tidak terjadi double-booking.

## Arsitektur

```
Browser ──HTTP──> Frontend (HTML/CSS/JS statis)
                    │  fetch() JSON lewat HTTP
                    ▼
                  Backend (Python Flask REST API, port 5000)
                    │
                    ▼
                  Data in-memory (dict Python, tanpa database)
```

## Entitas dan CRUD

| Entitas | Create | Read | Update | Delete |
|---|---|---|---|---|
| User | `POST /api/users`, `POST /api/auth/register` | `GET /api/users`, `GET /api/users/<id>` | `PUT /api/users/<id>` | `DELETE /api/users/<id>` |
| Room | `POST /api/rooms` | `GET /api/rooms`, `GET /api/rooms/<id>` | `PUT /api/rooms/<id>` | `DELETE /api/rooms/<id>` |
| Booking | `POST /api/bookings` | `GET /api/bookings`, `GET /api/bookings/<id>` | `PUT /api/bookings/<id>` (edit / approve / reject / cancel) | `DELETE /api/bookings/<id>` |

Fitur yang melibatkan 2 entitas atau lebih:
- **Ajukan booking** (User + Room + Booking): mengecek user dan ruangan ada, kapasitas cukup, dan jadwal tidak bentrok.
- **Daftar ruangan + status ketersediaan** (Room + Booking).
- **Dashboard** (`GET /api/dashboard`): ringkasan dari ketiga entitas.

## Twelve-Factor App (Tugas 13)

| Prinsip | Penerapan di RuangKu |
|---|---|
| **I. Codebase** | Satu repository Git (`aareeq/ruangku`) untuk frontend dan backend. Dari codebase yang sama dibuat beberapa deploy: lokal (development), Vercel (frontend production), dan VM (backend, Tugas 11). Perbedaan antar deploy hanya di config, bukan di kode. |
| **II. Dependencies** | Backend: semua library dideklarasikan dengan versi pasti di `backend/requirements.txt` dan diinstal di virtual environment (`venv`). Frontend: `frontend/package.json` + `package-lock.json`. Folder `venv/` dan `node_modules/` tidak di-commit. |
| **III. Config** | Nilai yang berbeda antar environment dibaca dari environment variable. Backend: `backend/config.py` (`APP_ENV`, `HOST`, `PORT`, `DEBUG`, `CORS_ORIGINS`, `SECRET_KEY`); saat development diambil dari `.env` (contoh di `.env.example`). Frontend: `scripts/gen-config.js` membuat `js/config.js` dari `RUANGKU_API_URL` dan `RUANGKU_ENV`. File `.env` tidak di-commit. |

## Cara Menjalankan (development)

**1. Backend**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # sesuaikan bila perlu
python app.py                   # http://127.0.0.1:5000
```

**2. Frontend** (terminal baru, butuh Node.js 18+)
```bash
cd frontend
npm install
cp .env.example .env            # RUANGKU_API_URL=http://localhost:5000/api
npm run dev                     # buat js/config.js lalu jalan di http://localhost:8000
```

Tanpa Node.js, frontend tetap bisa dibuka dengan `python3 -m http.server 8000` (memakai `js/config.js` bawaan).

Akun demo:
- Admin: `admin@telkomuniversity.ac.id` / `admin123`
- User: `syachariq@student.telkomuniversity.ac.id` / `user123`

Data tersimpan di memori. Setiap kali backend di-restart, data kembali ke data awal.

## Production

**Backend (VM / IaaS)**: set environment variable di server, lalu jalankan dengan gunicorn:
```bash
export APP_ENV=production DEBUG=false PORT=5000
export CORS_ORIGINS=https://ruangku-joinkan.vercel.app
gunicorn -w 2 -b 0.0.0.0:$PORT app:app
```

**Frontend (Vercel / PaaS)**: Root Directory `frontend`, Framework Preset `Other`. Vercel menjalankan `npm run build` (`scripts/build.js`) yang membuat `js/config.js` dari Environment Variables project, lalu menyalin file situs ke folder `public/` yang di-deploy. Isi `RUANGKU_API_URL` dengan alamat backend; jika kosong, aplikasi memakai **mode demo** (`js/mock.js`, data di localStorage browser).

Live: https://ruangku-joinkan.vercel.app — halaman profil anggota ada di `anggota.html` (menu **Tim Kami**).

## Struktur Folder

```
ruangku/
├── backend/
│   ├── app.py              # REST API Flask + data dict
│   ├── config.py           # baca config dari environment variable
│   ├── .env.example        # contoh config development
│   └── requirements.txt    # dependencies (versi dikunci)
└── frontend/
    ├── package.json        # dependencies + script (dev, build)
    ├── package-lock.json
    ├── .env.example        # contoh config frontend
    ├── scripts/gen-config.js  # membuat js/config.js dari env
    ├── scripts/build.js    # build production ke public/ (Vercel)
    ├── index.html          # redirect ke login / dashboard
    ├── login.html, register.html
    ├── dashboard.html, rooms.html, booking.html, my-bookings.html
    ├── admin-dashboard.html, admin-requests.html, admin-rooms.html, admin-users.html
    ├── anggota.html        # profil anggota kelompok (Tim Kami)
    ├── css/style.css
    ├── js/config.js        # dibuat otomatis (alamat API, env)
    ├── js/app.js           # helper fetch API, session, layout
    └── js/mock.js          # mode demo (backend tiruan di browser)
```
