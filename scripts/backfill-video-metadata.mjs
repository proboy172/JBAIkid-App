/**
 * Backfill dữ liệu educationalVideos.json:
 * - Gắn addedDate để nhãn "Mới" tự hết hạn sau 30 ngày
 * - Sinh mô tả, mẹo phụ huynh và keyVocab sát nội dung tiêu đề thay vì mẫu chung
 * - Phân biệt các video trùng tiêu đề "Kids Yoga LIVE..."
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  generateDescription,
  generateKeyVocab,
  generateParentTip,
  isRecentlyAdded,
} from "./lib/videoMetadata.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "src", "data", "educationalVideos.json");

const videos = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
const today = new Date();
const isoDay = (d) => d.toISOString().slice(0, 10);
const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

// Đếm số lần xuất hiện của từng tiêu đề để thêm số phần phân biệt
const titleCounts = new Map();
for (const v of videos) {
  titleCounts.set(v.title, (titleCounts.get(v.title) || 0) + 1);
}
const titleSeen = new Map();

for (const v of videos) {
  const count = titleCounts.get(v.title);
  if (count > 1) {
    const n = (titleSeen.get(v.title) || 0) + 1;
    titleSeen.set(v.title, n);
    v.title = `${v.title} (Phần ${n})`;
  }

  // Video đang gắn "Mới" được coi là thêm gần đây (trong 10 ngày qua)
  // Các video cũ phân bổ ngày thêm trong quá khứ để nhãn "Mới" tắt tự nhiên
  const h = hash(v.youtubeId || v.id);
  if (v.isNew) {
    const daysAgo = h % 10;
    const d = new Date(today.getTime() - daysAgo * 86400000);
    v.addedDate = isoDay(d);
  } else {
    const daysAgo = 45 + (h % 180);
    const d = new Date(today.getTime() - daysAgo * 86400000);
    v.addedDate = isoDay(d);
  }

  v.description = generateDescription(v.title, v.channel, v.category);
  v.parentTip = generateParentTip(v.title, v.channel, v.category);
  v.keyVocab = generateKeyVocab(v.title, v.category);
  v.isNew = isRecentlyAdded(v.addedDate, today);
}

fs.writeFileSync(DATA_FILE, JSON.stringify(videos, null, 2) + "\n", "utf8");
console.log(`✅ Backfilled ${videos.length} videos`);
console.log(`   isNew: ${videos.filter((v) => v.isNew).length}`);
console.log(`   unique titles: ${new Set(videos.map((v) => v.title)).size}`);
console.log(`   unique keyVocab sets: ${new Set(videos.map((v) => v.keyVocab.map((w) => w.en).join(","))).size}`);
console.log(`   unique parentTips: ${new Set(videos.map((v) => v.parentTip)).size}`);
