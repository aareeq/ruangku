"""
RuangKu Backend - REST API booking ruangan kampus
Tugas 11 Komputasi Awan - Kelompok joinkan

Data disimpan in-memory (dict / list Python), tanpa database,
sesuai ketentuan Tugas 9. Data akan kembali ke kondisi awal saat server restart.

Konfigurasi (host, port, debug, CORS) dibaca dari environment variable
melalui config.py (Twelve-Factor: Config). Lihat .env.example.
"""
from datetime import datetime

from flask import Flask, jsonify, request
from flask_cors import CORS

from config import config

app = Flask(__name__)
app.config["SECRET_KEY"] = config.SECRET_KEY
# izinkan frontend (beda origin/port) memanggil API lewat HTTP; origin diatur lewat env CORS_ORIGINS
CORS(app, origins=config.CORS_ORIGINS)

# ---------------------------------------------------------------------------
# DATA IN-MEMORY (hardcoded JSON/dict)
# ---------------------------------------------------------------------------
users = {
    1: {"id": 1, "name": "Admin TU", "email": "admin@telkomuniversity.ac.id", "password": "admin123", "role": "admin"},
    2: {"id": 2, "name": "Syachariq M. Firzy", "email": "syachariq@student.telkomuniversity.ac.id", "password": "user123", "role": "user"},
    3: {"id": 3, "name": "Faisal Ramadhani", "email": "faisal@student.telkomuniversity.ac.id", "password": "user123", "role": "user"},
}

rooms = {
    1: {"id": 1, "name": "Ruang A101", "location": "Gedung A, Lt 1", "capacity": 40, "facilities": "Proyektor, AC"},
    2: {"id": 2, "name": "Lab Komputer 2", "location": "Gedung TULT, Lt 6", "capacity": 30, "facilities": "30 PC, Proyektor, AC"},
    3: {"id": 3, "name": "Aula Utama", "location": "Gedung Rektorat", "capacity": 200, "facilities": "Sound system, Panggung"},
    4: {"id": 4, "name": "Ruang B204", "location": "Gedung B, Lt 2", "capacity": 35, "facilities": "Proyektor, Whiteboard"},
    5: {"id": 5, "name": "Lab Jaringan", "location": "Gedung TULT, Lt 7", "capacity": 25, "facilities": "Router, Switch, 25 PC"},
    6: {"id": 6, "name": "Ruang Diskusi 3", "location": "Perpustakaan, Lt 2", "capacity": 10, "facilities": "TV, Whiteboard"},
}

# status: pending | approved | rejected | cancelled
bookings = {
    1: {"id": 1, "user_id": 2, "room_id": 2, "date": "2026-12-22", "start": "09:00", "end": "11:00",
        "participants": 25, "purpose": "Praktikum Komputasi Awan", "status": "approved"},
    2: {"id": 2, "user_id": 2, "room_id": 1, "date": "2026-12-23", "start": "13:00", "end": "15:00",
        "participants": 6, "purpose": "Rapat Kelompok", "status": "pending"},
    3: {"id": 3, "user_id": 3, "room_id": 5, "date": "2026-12-24", "start": "08:00", "end": "10:00",
        "participants": 20, "purpose": "Praktikum Jaringan", "status": "pending"},
}

next_id = {"users": 4, "rooms": 7, "bookings": 4}


# ---------------------------------------------------------------------------
# HELPER
# ---------------------------------------------------------------------------
def error(message, code=400):
    return jsonify({"error": message}), code


def public_user(u):
    """Jangan pernah kirim password ke frontend."""
    return {k: v for k, v in u.items() if k != "password"}


def booking_detail(b):
    """Gabungkan Booking + User + Room (fitur yang melibatkan >= 2 entitas)."""
    d = dict(b)
    u = users.get(b["user_id"])
    r = rooms.get(b["room_id"])
    d["user_name"] = u["name"] if u else "(user dihapus)"
    d["room_name"] = r["name"] if r else "(ruangan dihapus)"
    return d


def is_room_available(room_id, date, start, end, exclude_id=None):
    """Cek bentrok jadwal: ruangan sama, tanggal sama, jam beririsan, status aktif."""
    for b in bookings.values():
        if b["id"] == exclude_id or b["room_id"] != room_id or b["date"] != date:
            continue
        if b["status"] not in ("pending", "approved"):
            continue
        if start < b["end"] and b["start"] < end:
            return False
    return True


def today():
    return datetime.now().strftime("%Y-%m-%d")


# ---------------------------------------------------------------------------
# AUTH
# ---------------------------------------------------------------------------
@app.post("/api/auth/register")
def register():
    data = request.get_json() or {}
    name, email, password = data.get("name", "").strip(), data.get("email", "").strip().lower(), data.get("password", "")
    if not name or not email or not password:
        return error("Nama, email, dan password wajib diisi")
    if len(password) < 6:
        return error("Password minimal 6 karakter")
    if any(u["email"] == email for u in users.values()):
        return error("Email sudah terdaftar", 409)
    uid = next_id["users"]; next_id["users"] += 1
    users[uid] = {"id": uid, "name": name, "email": email, "password": password, "role": "user"}
    return jsonify(public_user(users[uid])), 201


@app.post("/api/auth/login")
def login():
    data = request.get_json() or {}
    email, password = data.get("email", "").strip().lower(), data.get("password", "")
    for u in users.values():
        if u["email"] == email and u["password"] == password:
            return jsonify(public_user(u))
    return error("Email atau password salah", 401)


# ---------------------------------------------------------------------------
# CRUD USERS
# ---------------------------------------------------------------------------
@app.get("/api/users")
def list_users():
    result = []
    for u in users.values():
        pu = public_user(u)
        pu["total_bookings"] = sum(1 for b in bookings.values() if b["user_id"] == u["id"])
        result.append(pu)
    return jsonify(result)


@app.get("/api/users/<int:uid>")
def get_user(uid):
    u = users.get(uid)
    return jsonify(public_user(u)) if u else error("User tidak ditemukan", 404)


@app.post("/api/users")
def create_user():
    data = request.get_json() or {}
    for f in ("name", "email", "password"):
        if not data.get(f):
            return error(f"Field '{f}' wajib diisi")
    if any(u["email"] == data["email"].lower() for u in users.values()):
        return error("Email sudah terdaftar", 409)
    uid = next_id["users"]; next_id["users"] += 1
    users[uid] = {"id": uid, "name": data["name"], "email": data["email"].lower(),
                  "password": data["password"], "role": data.get("role", "user")}
    return jsonify(public_user(users[uid])), 201


@app.put("/api/users/<int:uid>")
def update_user(uid):
    u = users.get(uid)
    if not u:
        return error("User tidak ditemukan", 404)
    data = request.get_json() or {}
    for f in ("name", "email", "role", "password"):
        if data.get(f):
            u[f] = data[f]
    return jsonify(public_user(u))


@app.delete("/api/users/<int:uid>")
def delete_user(uid):
    if uid not in users:
        return error("User tidak ditemukan", 404)
    del users[uid]
    # hapus juga booking milik user tsb agar data konsisten
    for bid in [b["id"] for b in bookings.values() if b["user_id"] == uid]:
        del bookings[bid]
    return jsonify({"message": "User dihapus"})


# ---------------------------------------------------------------------------
# CRUD ROOMS
# ---------------------------------------------------------------------------
@app.get("/api/rooms")
def list_rooms():
    """Daftar ruangan + status ketersediaan hari ini (Room + Booking)."""
    date = request.args.get("date", today())
    q = request.args.get("q", "").lower()
    result = []
    for r in rooms.values():
        if q and q not in r["name"].lower() and q not in r["location"].lower():
            continue
        d = dict(r)
        booked = any(b["room_id"] == r["id"] and b["date"] == date and b["status"] == "approved"
                     for b in bookings.values())
        d["status"] = "booked" if booked else "available"
        result.append(d)
    return jsonify(result)


@app.get("/api/rooms/<int:rid>")
def get_room(rid):
    r = rooms.get(rid)
    return jsonify(r) if r else error("Ruangan tidak ditemukan", 404)


@app.post("/api/rooms")
def create_room():
    data = request.get_json() or {}
    if not data.get("name") or not data.get("location"):
        return error("Nama dan lokasi ruangan wajib diisi")
    rid = next_id["rooms"]; next_id["rooms"] += 1
    rooms[rid] = {"id": rid, "name": data["name"], "location": data["location"],
                  "capacity": int(data.get("capacity") or 0), "facilities": data.get("facilities", "")}
    return jsonify(rooms[rid]), 201


@app.put("/api/rooms/<int:rid>")
def update_room(rid):
    r = rooms.get(rid)
    if not r:
        return error("Ruangan tidak ditemukan", 404)
    data = request.get_json() or {}
    for f in ("name", "location", "facilities"):
        if f in data:
            r[f] = data[f]
    if "capacity" in data:
        r["capacity"] = int(data["capacity"] or 0)
    return jsonify(r)


@app.delete("/api/rooms/<int:rid>")
def delete_room(rid):
    if rid not in rooms:
        return error("Ruangan tidak ditemukan", 404)
    del rooms[rid]
    for bid in [b["id"] for b in bookings.values() if b["room_id"] == rid]:
        del bookings[bid]
    return jsonify({"message": "Ruangan dihapus"})


# ---------------------------------------------------------------------------
# CRUD BOOKINGS (fitur yang melibatkan User + Room + Booking)
# ---------------------------------------------------------------------------
@app.get("/api/bookings")
def list_bookings():
    user_id = request.args.get("user_id", type=int)
    status = request.args.get("status")
    result = [booking_detail(b) for b in bookings.values()
              if (user_id is None or b["user_id"] == user_id) and (not status or b["status"] == status)]
    result.sort(key=lambda b: (b["date"], b["start"]), reverse=True)
    return jsonify(result)


@app.get("/api/bookings/<int:bid>")
def get_booking(bid):
    b = bookings.get(bid)
    return jsonify(booking_detail(b)) if b else error("Booking tidak ditemukan", 404)


@app.post("/api/bookings")
def create_booking():
    data = request.get_json() or {}
    for f in ("user_id", "room_id", "date", "start", "end"):
        if not data.get(f):
            return error(f"Field '{f}' wajib diisi")
    user_id, room_id = int(data["user_id"]), int(data["room_id"])
    if user_id not in users:
        return error("User tidak ditemukan", 404)
    room = rooms.get(room_id)
    if not room:
        return error("Ruangan tidak ditemukan", 404)
    if data["start"] >= data["end"]:
        return error("Jam selesai harus setelah jam mulai")
    participants = int(data.get("participants") or 0)
    if participants > room["capacity"]:
        return error(f"Peserta melebihi kapasitas ruangan ({room['capacity']} orang)")
    if not is_room_available(room_id, data["date"], data["start"], data["end"]):
        return error("Ruangan sudah dibooking pada jam tersebut", 409)
    bid = next_id["bookings"]; next_id["bookings"] += 1
    bookings[bid] = {"id": bid, "user_id": user_id, "room_id": room_id, "date": data["date"],
                     "start": data["start"], "end": data["end"], "participants": participants,
                     "purpose": data.get("purpose", ""), "status": "pending"}
    return jsonify(booking_detail(bookings[bid])), 201


@app.put("/api/bookings/<int:bid>")
def update_booking(bid):
    """Ubah detail booking, atau ubah status (approve / reject / cancel)."""
    b = bookings.get(bid)
    if not b:
        return error("Booking tidak ditemukan", 404)
    data = request.get_json() or {}
    if "status" in data:
        if data["status"] not in ("pending", "approved", "rejected", "cancelled"):
            return error("Status tidak valid")
        if data["status"] == "approved" and not is_room_available(b["room_id"], b["date"], b["start"], b["end"], bid):
            return error("Tidak bisa approve: jadwal bentrok dengan booking lain", 409)
        b["status"] = data["status"]
    for f in ("date", "start", "end", "purpose", "participants"):
        if f in data:
            b[f] = data[f]
    return jsonify(booking_detail(b))


@app.delete("/api/bookings/<int:bid>")
def delete_booking(bid):
    if bid not in bookings:
        return error("Booking tidak ditemukan", 404)
    del bookings[bid]
    return jsonify({"message": "Booking dihapus"})


# ---------------------------------------------------------------------------
# DASHBOARD (agregasi dari 3 entitas)
# ---------------------------------------------------------------------------
@app.get("/api/dashboard")
def dashboard():
    user_id = request.args.get("user_id", type=int)
    date = today()
    booked_today = {b["room_id"] for b in bookings.values() if b["date"] == date and b["status"] == "approved"}
    mine = [b for b in bookings.values() if user_id is None or b["user_id"] == user_id]
    return jsonify({
        "total_rooms": len(rooms),
        "available_rooms": len(rooms) - len(booked_today),
        "my_active_bookings": sum(1 for b in mine if b["status"] in ("pending", "approved")),
        "pending": sum(1 for b in mine if b["status"] == "pending"),
        "approved": sum(1 for b in mine if b["status"] == "approved"),
        "rejected": sum(1 for b in mine if b["status"] == "rejected"),
        "total_users": len(users),
    })


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "ruangku-backend", "env": config.APP_ENV})


if __name__ == "__main__":
    # Development: python app.py (nilai dari .env)
    # Production : gunicorn -w 2 -b 0.0.0.0:$PORT app:app (nilai dari env server)
    print(f"RuangKu backend [{config.APP_ENV}] berjalan di http://{config.HOST}:{config.PORT}")
    app.run(host=config.HOST, port=config.PORT, debug=config.DEBUG)
