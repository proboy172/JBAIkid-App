#!/usr/bin/env node
// Tạo biến thể ảnh nhẹ cho app tĩnh (không dùng next/image vì output:"export" + images.unoptimized).
// Với mỗi .jpg/.jpeg/.png trong public/images/vocab/{real,3d} tạo:
//   <name>.thumb.webp  -> 320px, WebP q78 (thumbnail cho srcset/sizes, tải nhanh)
//   <name>.webp        -> 768px, WebP q82 (fallback hiện tại, nhỏ hơn ảnh gốc hàng MB)
// Giữ nguyên ảnh gốc để tương thích/pháp lý; không xóa.
import sharp from "sharp";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const ROOTS = [
  path.join(ROOT, "public/images/vocab/real"),
  path.join(ROOT, "public/images/vocab/3d"),
];

const EXTS = new Set([".jpg", ".jpeg", ".png"]);
const THUMB_WIDTH = 320;
const WEB_WIDTH = 768;

async function* walk(dir) {
  let entries = [];
  try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

let made = 0, skipped = 0, failed = 0;

for (const root of ROOTS) {
  for await (const file of walk(root)) {
    const ext = path.extname(file).toLowerCase();
    if (!EXTS.has(ext)) { skipped++; continue; }
    // Bỏ qua biến thể đã tạo.
    if (/\.(thumb|webp)\.(jpg|jpeg|png)$/i.test(file)) { skipped++; continue; }

    const base = file.slice(0, file.length - ext.length);
    const thumbOut = `${base}.thumb.webp`;
    const webOut = `${base}.webp`;

    try {
      const img = sharp(file, { failOn: "none" }).rotate();
      const meta = await img.metadata();
      // Không phóng to ảnh nhỏ; chỉ thu nhỏ.
      await img.clone()
        .resize({ width: THUMB_WIDTH, height: THUMB_WIDTH, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 78 })
        .toFile(thumbOut);
      await img.clone()
        .resize({ width: WEB_WIDTH, height: WEB_WIDTH, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toFile(webOut);
      made++;
      if (process.env.VERBOSE) console.log("✓", path.relative(ROOT, file), `${meta.width}x${meta.height}`);
    } catch (err) {
      failed++;
      console.warn("✗", path.relative(ROOT, file), err?.message || err);
    }
  }
}

console.log(`optimize-images: made=${made} skipped=${skipped} failed=${failed}`);
if (failed > 0 && process.env.STRICT) process.exit(1);
