# RuangKu – Aplikasi Booking Ruangan Kampus

Tugas 11 Komputasi Awan dan Terdistribusi (CAK3EAB3), Kelompok **joinkan**, kelas IF-48PJJ-01.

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

## Cara Menjalankan (lokal)

**1. Backend**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py                   # jalan di http://localhost:5000
```

**2. Frontend** (buka terminal baru)
```bash
cd frontend
python3 -m http.server 8080     # buka http://localhost:8080
```

Akun demo:
- Admin: `admin@telkomuniversity.ac.id` / `admin123`
- User: `syachariq@student.telkomuniversity.ac.id` / `user123`

Data tersimpan di memori. Setiap kali backend di-restart, data kembali ke data awal.

## Deploy Frontend ke Vercel (PaaS)

Frontend dapat di-deploy sendiri ke Vercel. Di Vercel, *Root Directory* diisi `frontend`, *Framework Preset* `Other`, dan build command dikosongkan karena frontend berupa file statis.

Jika backend tidak dapat dihubungi, misalnya saat frontend berjalan di Vercel tanpa backend, aplikasi otomatis memakai **mode demo** (`frontend/js/mock.js`). Logika mode demo sama dengan backend, dan datanya disimpan di localStorage browser. Untuk memakai backend asli, isi `window.RUANGKU_API` dengan alamat backend sebelum `js/app.js` dimuat.

Halaman profil anggota kelompok ada di `anggota.html` (menu **Tim Kami**).

## Deploy ke VM / IaaS (gambaran singkat)

Isi `window.RUANGKU_API` (atau ubah `API_BASE` di `frontend/js/app.js`) dengan IP publik VM, misalnya `http://<IP-EC2>:5000/api`. Di security group, buka port 5000 (API) dan 8080 atau 80 (frontend).

## Struktur Folder

```
ruangku/
├── backend/
│   ├── app.py              # REST API Flask + data dict
│   └── requirements.txt
└── frontend/
    ├── index.html          # redirect ke login / dashboard
    ├── login.html, register.html
    ├── dashboard.html, rooms.html, booking.html, my-bookings.html
    ├── admin-dashboard.html, admin-requests.html, admin-rooms.html, admin-users.html
    ├── anggota.html        # profil anggota kelompok (Tim Kami)
    ├── css/style.css
    ├── js/app.js           # helper fetch API, session, layout
    └── js/mock.js          # mode demo (backend tiruan di browser)
```
