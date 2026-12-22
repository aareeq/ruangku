// =====================================================================
// Build frontend untuk production (dipakai Vercel: npm run build)
// 1. Membuat js/config.js dari environment variable (gen-config.js)
// 2. Menyalin file situs (HTML, CSS, JS) ke folder public/
//    sehingga yang di-deploy hanya file aplikasi, tanpa node_modules,
//    package.json, maupun script build.
// =====================================================================
const fs = require("fs");
const path = require("path");

require("./gen-config.js");

const root = path.join(__dirname, "..");
const out = path.join(root, "public");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);

for (const name of fs.readdirSync(root)) {
  if (name.endsWith(".html")) fs.copyFileSync(path.join(root, name), path.join(out, name));
}
for (const dir of ["css", "js"]) {
  fs.cpSync(path.join(root, dir), path.join(out, dir), { recursive: true });
}
console.log("[build] situs disalin ke public/:", fs.readdirSync(out).length, "item");
