// =====================================================================
// RuangKu – Mode Demo (mock backend di browser)
// Dipakai otomatis jika backend Flask tidak dapat dihubungi, misalnya saat
// frontend di-deploy sendirian di Vercel (PaaS). Logika sama dengan
// backend/app.py, data disimpan di localStorage browser.
// =====================================================================
const MockAPI = (() => {
  const KEY = "ruangku_demo_db";
  const today = () => new Date().toISOString().slice(0, 10);
  const seed = () => ({
    next: { users: 4, rooms: 7, bookings: 4 },
    users: [
      { id: 1, name: "Admin TU", email: "admin@telkomuniversity.ac.id", password: "admin123", role: "admin" },
      { id: 2, name: "Syachariq M. Firzy", email: "syachariq@student.telkomuniversity.ac.id", password: "user123", role: "user" },
      { id: 3, name: "Faisal Ramadhani", email: "faisal@student.telkomuniversity.ac.id", password: "user123", role: "user" },
    ],
    rooms: [
      { id: 1, name: "Ruang A101", location: "Gedung A, Lt 1", capacity: 40, facilities: "Proyektor, AC" },
      { id: 2, name: "Lab Komputer 2", location: "Gedung TULT, Lt 6", capacity: 30, facilities: "30 PC, Proyektor, AC" },
      { id: 3, name: "Aula Utama", location: "Gedung Rektorat", capacity: 200, facilities: "Sound system, Panggung" },
      { id: 4, name: "Ruang B204", location: "Gedung B, Lt 2", capacity: 35, facilities: "Proyektor, Whiteboard" },
      { id: 5, name: "Lab Jaringan", location: "Gedung TULT, Lt 7", capacity: 25, facilities: "Router, Switch, 25 PC" },
      { id: 6, name: "Ruang Diskusi 3", location: "Perpustakaan, Lt 2", capacity: 10, facilities: "TV, Whiteboard" },
    ],
    bookings: [
      { id: 1, user_id: 2, room_id: 2, date: today(), start: "09:00", end: "11:00", participants: 25, purpose: "Praktikum Komputasi Awan", status: "approved" },
      { id: 2, user_id: 2, room_id: 1, date: today(), start: "13:00", end: "15:00", participants: 6, purpose: "Rapat Kelompok", status: "pending" },
      { id: 3, user_id: 3, room_id: 5, date: today(), start: "08:00", end: "10:00", participants: 20, purpose: "Praktikum Jaringan", status: "pending" },
    ],
  });

  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { db = seed(); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };

  class HttpError extends Error { constructor(msg, status) { super(msg); this.status = status; } }
  const fail = (msg, status = 400) => { throw new HttpError(msg, status); };
  const pub = (u) => { const { password, ...rest } = u; return rest; };
  const findUser = (id) => db.users.find((u) => u.id === id);
  const findRoom = (id) => db.rooms.find((r) => r.id === id);
  const detail = (b) => ({ ...b,
    user_name: findUser(b.user_id)?.name || "(user dihapus)",
    room_name: findRoom(b.room_id)?.name || "(ruangan dihapus)" });
  const available = (roomId, date, start, end, exclude) => !db.bookings.some((b) =>
    b.id !== exclude && b.room_id === roomId && b.date === date &&
    ["pending", "approved"].includes(b.status) && start < b.end && b.start < end);

  function handle(method, path, body = {}) {
    const url = new URL(path, "http://x");
    const p = url.pathname.split("/").filter(Boolean); // e.g. ["rooms","3"]
    const q = url.searchParams;
    const id = p[1] ? Number(p[1]) : null;

    // ---------- auth ----------
    if (p[0] === "auth" && p[1] === "login") {
      const u = db.users.find((u) => u.email === (body.email || "").toLowerCase() && u.password === body.password);
      return u ? pub(u) : fail("Email atau password salah", 401);
    }
    if (p[0] === "auth" && p[1] === "register") {
      if (!body.name || !body.email || !body.password) fail("Nama, email, dan password wajib diisi");
      if (body.password.length < 6) fail("Password minimal 6 karakter");
      if (db.users.some((u) => u.email === body.email.toLowerCase())) fail("Email sudah terdaftar", 409);
      const u = { id: db.next.users++, name: body.name, email: body.email.toLowerCase(), password: body.password, role: "user" };
      db.users.push(u); save(); return pub(u);
    }

    // ---------- users ----------
    if (p[0] === "users") {
      if (method === "GET" && !id) return db.users.map((u) => ({ ...pub(u), total_bookings: db.bookings.filter((b) => b.user_id === u.id).length }));
      if (method === "POST") {
        if (db.users.some((u) => u.email === (body.email || "").toLowerCase())) fail("Email sudah terdaftar", 409);
        const u = { id: db.next.users++, name: body.name, email: body.email.toLowerCase(), password: body.password, role: body.role || "user" };
        db.users.push(u); save(); return pub(u);
      }
      const u = findUser(id) || fail("User tidak ditemukan", 404);
      if (method === "GET") return pub(u);
      if (method === "PUT") { ["name", "email", "role", "password"].forEach((f) => body[f] && (u[f] = body[f])); save(); return pub(u); }
      if (method === "DELETE") {
        db.users = db.users.filter((x) => x.id !== id);
        db.bookings = db.bookings.filter((b) => b.user_id !== id); save(); return { message: "User dihapus" };
      }
    }

    // ---------- rooms ----------
    if (p[0] === "rooms") {
      if (method === "GET" && !id) {
        const date = q.get("date") || today(), s = (q.get("q") || "").toLowerCase();
        return db.rooms.filter((r) => !s || r.name.toLowerCase().includes(s) || r.location.toLowerCase().includes(s))
          .map((r) => ({ ...r, status: db.bookings.some((b) => b.room_id === r.id && b.date === date && b.status === "approved") ? "booked" : "available" }));
      }
      if (method === "POST") {
        if (!body.name || !body.location) fail("Nama dan lokasi ruangan wajib diisi");
        const r = { id: db.next.rooms++, name: body.name, location: body.location, capacity: Number(body.capacity) || 0, facilities: body.facilities || "" };
        db.rooms.push(r); save(); return r;
      }
      const r = findRoom(id) || fail("Ruangan tidak ditemukan", 404);
      if (method === "GET") return r;
      if (method === "PUT") { Object.assign(r, body, { id: r.id, capacity: Number(body.capacity ?? r.capacity) }); save(); return r; }
      if (method === "DELETE") {
        db.rooms = db.rooms.filter((x) => x.id !== id);
        db.bookings = db.bookings.filter((b) => b.room_id !== id); save(); return { message: "Ruangan dihapus" };
      }
    }

    // ---------- bookings ----------
    if (p[0] === "bookings") {
      if (method === "GET" && !id) {
        const uid = q.get("user_id") ? Number(q.get("user_id")) : null, st = q.get("status");
        return db.bookings.filter((b) => (uid === null || b.user_id === uid) && (!st || b.status === st))
          .map(detail).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
      }
      if (method === "POST") {
        const room = findRoom(Number(body.room_id)) || fail("Ruangan tidak ditemukan", 404);
        if (!findUser(Number(body.user_id))) fail("User tidak ditemukan", 404);
        if (!body.date || !body.start || !body.end) fail("Tanggal dan jam wajib diisi");
        if (body.start >= body.end) fail("Jam selesai harus setelah jam mulai");
        if (Number(body.participants) > room.capacity) fail(`Peserta melebihi kapasitas ruangan (${room.capacity} orang)`);
        if (!available(room.id, body.date, body.start, body.end)) fail("Ruangan sudah dibooking pada jam tersebut", 409);
        const b = { id: db.next.bookings++, user_id: Number(body.user_id), room_id: room.id, date: body.date, start: body.start,
          end: body.end, participants: Number(body.participants) || 0, purpose: body.purpose || "", status: "pending" };
        db.bookings.push(b); save(); return detail(b);
      }
      const b = db.bookings.find((x) => x.id === id) || fail("Booking tidak ditemukan", 404);
      if (method === "GET") return detail(b);
      if (method === "PUT") {
        if (body.status === "approved" && !available(b.room_id, b.date, b.start, b.end, b.id)) fail("Tidak bisa approve: jadwal bentrok dengan booking lain", 409);
        Object.assign(b, body, { id: b.id }); save(); return detail(b);
      }
      if (method === "DELETE") { db.bookings = db.bookings.filter((x) => x.id !== id); save(); return { message: "Booking dihapus" }; }
    }

    // ---------- dashboard ----------
    if (p[0] === "dashboard") {
      const uid = q.get("user_id") ? Number(q.get("user_id")) : null;
      const booked = new Set(db.bookings.filter((b) => b.date === today() && b.status === "approved").map((b) => b.room_id));
      const mine = db.bookings.filter((b) => uid === null || b.user_id === uid);
      return {
        total_rooms: db.rooms.length, available_rooms: db.rooms.length - booked.size,
        my_active_bookings: mine.filter((b) => ["pending", "approved"].includes(b.status)).length,
        pending: mine.filter((b) => b.status === "pending").length,
        approved: mine.filter((b) => b.status === "approved").length,
        rejected: mine.filter((b) => b.status === "rejected").length,
        total_users: db.users.length,
      };
    }
    if (p[0] === "health") return { status: "ok", service: "ruangku-demo" };
    fail("Endpoint tidak ditemukan", 404);
  }

  return {
    request(method, path, body) {
      return new Promise((resolve, reject) => setTimeout(() => {
        try { resolve(JSON.parse(JSON.stringify(handle(method, path, body)))); } catch (e) { reject(e); }
      }, 120));
    },
    reset() { db = seed(); save(); },
  };
})();
