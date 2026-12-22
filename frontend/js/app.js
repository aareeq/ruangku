// =====================================================================
// RuangKu Frontend - helper bersama semua halaman
// Komunikasi ke backend memakai HTTP (fetch) ke REST API Flask.
// =====================================================================

// Alamat backend Flask. Saat backend di-deploy (mis. VM/IaaS), isi window.RUANGKU_API
// sebelum memuat app.js, contoh: <script>window.RUANGKU_API="http://34.101.x.x:5000/api"</script>
const API_BASE = window.RUANGKU_API || "http://localhost:5000/api";

// Mode demo: dipakai jika frontend berjalan tanpa backend (mis. di Vercel/PaaS)
// atau backend tidak dapat dihubungi. Data demo disimpan di localStorage (js/mock.js).
const IS_LOCAL = ["localhost", "127.0.0.1", ""].includes(location.hostname);
function isDemo() {
  return (!window.RUANGKU_API && !IS_LOCAL) || sessionStorage.getItem("ruangku_demo") === "1";
}

async function api(path, options = {}) {
  const method = options.method || "GET";
  if (isDemo()) return MockAPI.request(method, path, options.body);
  let res;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    res = await fetch(API_BASE + path, {
      method, signal: ctrl.signal,
      headers: { "Content-Type": "application/json" },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    clearTimeout(timer);
  } catch (e) {
    // backend tidak bisa dihubungi -> pindah ke mode demo
    sessionStorage.setItem("ruangku_demo", "1");
    return MockAPI.request(method, path, options.body);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Terjadi kesalahan (" + res.status + ")");
  return data;
}

// ---------- session (disimpan di localStorage browser) ----------
function getUser() {
  try { return JSON.parse(localStorage.getItem("ruangku_user")); } catch { return null; }
}
function setUser(u) { localStorage.setItem("ruangku_user", JSON.stringify(u)); }
function logout() { localStorage.removeItem("ruangku_user"); location.href = "login.html"; }

// Wajib login; jika adminOnly true, hanya admin yang boleh masuk
function requireLogin(adminOnly = false) {
  const u = getUser();
  if (!u) { location.href = "login.html"; return null; }
  if (adminOnly && u.role !== "admin") { location.href = "dashboard.html"; return null; }
  return u;
}

// ---------- layout: sidebar + topbar ----------
const USER_MENU = [
  ["dashboard.html", "Dashboard"], ["rooms.html", "Rooms"],
  ["booking.html", "Booking"], ["my-bookings.html", "My Bookings"],
  ["anggota.html", "Tim Kami"],
];
const ADMIN_MENU = [
  ["admin-dashboard.html", "Dashboard"], ["admin-users.html", "Manage Users"],
  ["admin-rooms.html", "Manage Rooms"], ["admin-requests.html", "Booking Requests"],
  ["anggota.html", "Tim Kami"],
];

function renderLayout(title, subtitle) {
  const u = getUser();
  const menu = u.role === "admin" ? ADMIN_MENU : USER_MENU;
  const page = location.pathname.split("/").pop();
  const links = menu.map(([href, label]) =>
    `<a href="${href}" class="${page === href ? "active" : ""}">${label}</a>`).join("");
  const content = document.getElementById("content").innerHTML;
  document.body.innerHTML = `
    <div class="layout">
      <aside class="sidebar">
        <div class="brand"><span class="logo">R</span>RuangKu</div>
        <div class="menu-label">${u.role === "admin" ? "ADMIN PANEL" : "MENU"}</div>
        <nav class="menu">${links}</nav>
        <div class="profile"><span class="avatar">${u.name[0]}</span>
          <div><b>${esc(u.name.split(" ")[0])}</b><small>${u.role}</small></div></div>
      </aside>
      <main class="main">
        <div class="topbar"><h1>${title}</h1><button class="btn secondary" onclick="logout()">Logout</button></div>
        <div class="content"><p class="subtitle">${subtitle}</p><div id="content">${content}</div></div>
      </main>
    </div>
    <div class="toast" id="toast"></div>`;
}

// ---------- util ----------
const $ = (id) => document.getElementById(id);
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function badge(status) { return `<span class="badge ${status}">${status}</span>`; }
function fmtDate(d) {
  return new Date(d + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}
function toast(msg, isError = false) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.className = "toast show" + (isError ? " error" : "");
  setTimeout(() => (t.className = "toast"), 2500);
}
function openModal(id) { document.getElementById(id).classList.add("open"); }
function closeModal(id) { document.getElementById(id).classList.remove("open"); }
