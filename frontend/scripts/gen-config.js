// =====================================================================
// Twelve-Factor: III. Config (frontend)
// Membuat file js/config.js dari environment variable, sehingga alamat
// backend tidak ditulis langsung di kode.
//   - Development : nilai dibaca dari frontend/.env (lihat .env.example)
//   - Production  : nilai dari environment variable di Vercel
//                   (Project Settings > Environment Variables)
// Jalankan: npm run config  (otomatis dijalankan oleh npm run dev / build)
// =====================================================================
const fs = require("fs");
const path = require("path");

// Baca file .env sederhana (KEY=VALUE) bila ada; env asli tetap diutamakan.
const envFile = path.join(__dirname, "..", ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const config = {
  apiUrl: process.env.RUANGKU_API_URL || null,           // null = mode demo (tanpa backend)
  env: process.env.RUANGKU_ENV || process.env.VERCEL_ENV || "development",
};

const out = `// File ini DIBUAT OTOMATIS oleh scripts/gen-config.js. Jangan diedit manual.
// Nilai berasal dari environment variable (RUANGKU_API_URL, RUANGKU_ENV).
window.RUANGKU_API = ${JSON.stringify(config.apiUrl)};
window.RUANGKU_ENV = ${JSON.stringify(config.env)};
`;
fs.writeFileSync(path.join(__dirname, "..", "js", "config.js"), out);
console.log("[config] js/config.js dibuat:", config);
