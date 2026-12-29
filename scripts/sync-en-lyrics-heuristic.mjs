/* Gán mốc thời gian từng chữ (words) cho các bài hát tiếng Anh chưa có.
   Dùng ước lượng theo độ dài chữ & khoảng cách giữa các câu (không phải Whisper AI),
   nên đánh dấu syncMethod = "heuristic" để phân biệt với bản aiSynced.
   Chạy: node scripts/sync-en-lyrics-heuristic.mjs */
import fs from "node:fs";
import path from "node:path";

const file = path.join(process.cwd(), "src/data/songs-en.json");
const songs = JSON.parse(fs.readFileSync(file, "utf8"));

function buildWords(words, availableDuration) {
  const weights = words.map((wordText, index) => {
    const letters = wordText.replace(/[^a-zA-Z]/g, "").length || 1;
    let w = letters * 0.5 + 2.0;
    if (index === words.length - 1) w *= 2.5;
    else if (/[,.;!?]/.test(wordText)) w *= 1.5;
    return w;
  });
  const total = weights.reduce((sum, w) => sum + w, 0);
  return words.map((text, index) => ({
    text,
    duration: Math.round((weights[index] / total) * availableDuration * 100) / 100,
  }));
}

let filledSongs = 0;
let filledLines = 0;

for (const song of songs) {
  let changed = false;
  const lyrics = song.lyrics || [];
  for (let i = 0; i < lyrics.length; i++) {
    const line = lyrics[i];
    if (Array.isArray(line.words) && line.words.length > 0) continue;
    const words = String(line.text || "").trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    const nextLine = lyrics[i + 1];
    let availableDuration;
    if (nextLine) {
      const gap = nextLine.time - line.time;
      const maxRealistic = words.length * 0.6;
      if (gap > maxRealistic + 1.0) {
        availableDuration = Math.max(1.5, words.length * 0.5);
      } else {
        availableDuration = Math.max(0.5, gap - 0.2);
      }
    } else {
      availableDuration = words.length * 0.8;
    }

    line.words = buildWords(words, availableDuration);
    filledLines += 1;
    changed = true;
  }
  if (changed) {
    song.aiSynced = false;
    song.syncMethod = "heuristic";
    filledSongs += 1;
  }
}

fs.writeFileSync(file, JSON.stringify(songs, null, 2) + "\n", "utf8");
console.log(`✅ Đã gán words cho ${filledLines} dòng lời thuộc ${filledSongs} bài hát tiếng Anh.`);
