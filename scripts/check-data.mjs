/* Kiểm tra nhanh dữ liệu tĩnh trước khi build/deploy.
   Chạy: npm run check-data
   Không sửa file; chỉ đọc và báo lỗi/cảnh báo. */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const errors = [];
const warnings = [];

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
  } catch (error) {
    errors.push(`${file}: không đọc/parse được JSON (${error.message})`);
    return null;
  }
}

function checkFileExists(publicPath, label) {
  if (!publicPath || !publicPath.startsWith("/")) return;
  if (!fs.existsSync(path.join(root, "public", publicPath))) {
    errors.push(`${label}: thiếu file ${publicPath}`);
  }
}

// 1. Kho video giáo dục
const videos = readJson("src/data/educationalVideos.json");
if (Array.isArray(videos)) {
  const ids = new Set();
  const youtubeIds = new Set();
  const titles = new Set();
  const required = [
    "id",
    "title",
    "channel",
    "youtubeId",
    "duration",
    "category",
    "description",
    "parentTip",
    "keyVocab",
    "recommendedAge",
  ];
  for (const video of videos) {
    for (const field of required) {
      if (video[field] === undefined || video[field] === "" || (Array.isArray(video[field]) && video[field].length === 0)) {
        errors.push(`video ${video.id || "?"}: thiếu trường ${field}`);
      }
    }
    if (ids.has(video.id)) errors.push(`video: trùng id ${video.id}`);
    if (youtubeIds.has(video.youtubeId)) errors.push(`video: trùng youtubeId ${video.youtubeId}`);
    if (titles.has(video.title)) errors.push(`video: trùng tiêu đề "${video.title}"`);
    ids.add(video.id);
    youtubeIds.add(video.youtubeId);
    titles.add(video.title);
  }
  console.log(`✓ Video: ${videos.length} mục, ${ids.size} id duy nhất, ${youtubeIds.size} youtubeId duy nhất, ${titles.size} tiêu đề duy nhất`);
}

// 2. Bài hát
for (const file of ["src/data/songs-en.json", "src/data/songs-vi.json"]) {
  const songs = readJson(file);
  if (!Array.isArray(songs)) continue;
  let badTimes = 0;
  let badWords = 0;
  let missingLyrics = 0;
  for (const song of songs) {
    if (!song.id || !song.title || !song.youtubeId) {
      errors.push(`${file}: bài hát thiếu id/title/youtubeId`);
    }
    if (!Array.isArray(song.lyrics) || song.lyrics.length === 0) {
      missingLyrics += 1;
      continue;
    }
    let last = -1;
    for (const line of song.lyrics) {
      if (typeof line.time !== "number" || line.time < last) badTimes += 1;
      last = line.time;
      if (!Array.isArray(line.words) || line.words.length === 0) continue;
      for (const word of line.words) {
        if (typeof word.duration !== "number" || word.duration <= 0) badWords += 1;
      }
    }
  }
  if (missingLyrics) errors.push(`${file}: ${missingLyrics} bài không có lời`);
  if (badTimes) errors.push(`${file}: ${badTimes} dòng lời bị sai thứ tự thời gian`);
  if (badWords) warnings.push(`${file}: ${badWords} từ có duration <= 0`);
  console.log(`✓ Bài hát ${file}: ${songs.length} bài`);
}

// 3. Từ vựng và ảnh
const vocabPath = path.join(root, "src/data/vocabulary.ts");
const vocab = fs.readFileSync(vocabPath, "utf8");
const refs = [...vocab.matchAll(/(?:photoUrl|illustrationUrl):\s*"([^"]+)"/g)].map(
  (match) => match[1]
);
for (const ref of new Set(refs)) {
  checkFileExists(ref, "vocabulary");
  if (/\.webp$/i.test(ref)) {
    checkFileExists(ref.replace(/\.webp$/i, ".thumb.webp"), "vocabulary thumbnail");
  }
}
console.log(`✓ Từ vựng: ${new Set(refs).size} ảnh được tham chiếu, đã kiểm tra file + thumbnail`);

// 4. Tổng kết
if (warnings.length) {
  console.warn(`\n⚠ Cảnh báo (${warnings.length}):`);
  warnings.forEach((message) => console.warn(`  - ${message}`));
}
if (errors.length) {
  console.error(`\n❌ Lỗi dữ liệu (${errors.length}):`);
  errors.slice(0, 50).forEach((message) => console.error(`  - ${message}`));
  process.exit(1);
}
console.log("\n✅ Dữ liệu hợp lệ.");
