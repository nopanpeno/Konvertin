// Memeriksa daftar tool di scripts/tools.json dan angka di README.md.
// Jalankan: node scripts/check-tools.mjs. Dipakai di pr-check.yml.
// Ini cek konsistensi, bukan tes konversi: file tetap perlu diuji manual.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");

const data = JSON.parse(read("scripts/tools.json"));
const tools = data.tools;
const categories = data.categories;
const errors = [];

const categoryIds = new Set(categories.map((c) => c.id));
const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const seenSlugs = new Set();

for (const tool of tools) {
  if (!slugPattern.test(tool.slug)) errors.push(`slug tidak valid: "${tool.slug}"`);
  if (seenSlugs.has(tool.slug)) errors.push(`slug ganda: "${tool.slug}"`);
  seenSlugs.add(tool.slug);
  if (!categoryIds.has(tool.cat)) errors.push(`${tool.slug}: kategori "${tool.cat}" tidak ada di categories`);
  if (tool.side !== "browser" && tool.side !== "server") errors.push(`${tool.slug}: side "${tool.side}" tidak dikenal`);
  if (!tool.op) errors.push(`${tool.slug}: op kosong`);
}

// Setiap op tool browser harus muncul sebagai string di app.js. Handler app.js punya beberapa bentuk,
// jadi ini hanya memastikan nama op ada di sana, bukan bahwa handler-nya benar.
const app = read("frontend/js/app.js");
const browserOps = [...new Set(tools.filter((t) => t.side === "browser").map((t) => t.op))];
for (const op of browserOps) {
  if (!app.includes(`"${op}"`)) errors.push(`op "${op}" tidak ditemukan di frontend/js/app.js`);
}

// Angka di README harus sama dengan isi tools.json: baris Total dan tiap kategori (kolom Total, Browser, Server).
const readme = read("README.md");
const readmeRows = readme.split("\n").map((line) => line.split("|").map((cell) => cell.trim()));

const total = readmeRows.find((cells) => cells[1] === "**Total**");
if (!total) {
  errors.push("baris Total tidak ditemukan di tabel README");
} else {
  const expected = tools.length;
  if (total[2] !== `**${expected}**`) errors.push(`README Total ${total[2]}, seharusnya **${expected}**`);
}

for (const category of categories) {
  const row = readmeRows.find((cells) => {
    const name = (cells[1] || "").toLowerCase();
    return name === category.id || name === category.label.toLowerCase();
  });
  if (!row) {
    errors.push(`kategori "${category.label}" tidak ada di tabel README`);
    continue;
  }
  const inCat = tools.filter((t) => t.cat === category.id);
  const browser = inCat.filter((t) => t.side === "browser").length;
  const server = inCat.filter((t) => t.side === "server").length;
  const want = [inCat.length, browser, server].map(String);
  const got = [row[2], row[3], row[4]];
  if (want.join(",") !== got.join(",")) {
    errors.push(`README "${category.label}" tertulis ${got.join(" / ")}, seharusnya ${want.join(" / ")}`);
  }
}

if (errors.length) {
  console.error(`Pemeriksaan tool gagal (${errors.length}):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(`OK: ${tools.length} tool, ${categories.length} kategori, ${browserOps.length} op browser, README sesuai.`);
