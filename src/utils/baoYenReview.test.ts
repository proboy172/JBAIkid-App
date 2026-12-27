import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BAO_YEN_CHANT_LINES,
  BAO_YEN_EXTERNAL_GAMES,
  BAO_YEN_FRIEND_STORY,
  BAO_YEN_SEAGULL_STORY,
  BAO_YEN_SENTENCE_PATTERNS,
  BAO_YEN_TEACHER_LETTER,
  BAO_YEN_TOTAL_WORDS,
  BAO_YEN_VOCAB,
  BAO_YEN_WORD_GROUPS,
} from "@/data/baoYenReview";
import {
  BAO_YEN_LISTENING_OPTIONS,
  BAO_YEN_LISTENING_ROUNDS,
  buildListeningQuestions,
} from "./baoYenQuiz";

// Danh sách từ vựng đúng theo thư cô giáo gửi phụ huynh.
const SCHOOL_VOCAB = [
  "Hello",
  "Bye",
  "help us",
  "clean-up",
  "beach",
  "bear",
  "seagull",
  "mountain",
  "fishing",
  "honey",
  "yawning",
  "scratching",
  "sniffing",
  "stretching",
  "itching",
  "stuffing",
  "sticking",
  "picking",
  "licking",
  "hopping",
  "skipping",
  "humming",
  "singing",
  "mouse",
  "horse",
  "alligator",
  "lion",
  "hippo",
  "seal",
  "monkey",
  "peacock",
  "fox",
  "kangaroo",
  "giraffe",
  "snake",
];

const ACTION_WORDS = [
  "yawning",
  "scratching",
  "sniffing",
  "stretching",
  "itching",
  "stuffing",
  "sticking",
  "picking",
  "licking",
  "hopping",
  "skipping",
  "humming",
  "singing",
];

const SCHOOL_GAME_URLS = [
  "https://wordwall.net/resource/105637136/seagull-matching",
  "https://www.tinytap.com/activities/g31f4/play/down-in-the-jungle",
  "https://wordwall.net/resource/107171950?wwmethod=link&wwref=kokcc15sgo5tirmr3agw",
];

function makeRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe("baoYenReview data", () => {
  it("giữ đúng 35 từ vựng cô giao, đúng thứ tự và đủ thông tin", () => {
    expect(BAO_YEN_TOTAL_WORDS).toBe(35);
    expect(BAO_YEN_VOCAB.map((word) => word.en)).toEqual(SCHOOL_VOCAB);

    const ids = BAO_YEN_VOCAB.map((word) => word.id);
    expect(new Set(ids).size).toBe(BAO_YEN_VOCAB.length);

    const emojis = BAO_YEN_VOCAB.map((word) => word.emoji);
    expect(new Set(emojis).size).toBe(BAO_YEN_VOCAB.length);

    const groupIds = new Set(BAO_YEN_WORD_GROUPS.map((group) => group.id));
    for (const word of BAO_YEN_VOCAB) {
      expect(groupIds.has(word.group)).toBe(true);
      expect(word.vi.length).toBeGreaterThan(0);
      expect(word.emoji.length).toBeGreaterThan(0);
    }
    for (const group of BAO_YEN_WORD_GROUPS) {
      expect(BAO_YEN_VOCAB.some((word) => word.group === group.id)).toBe(true);
    }
  });

  it("mọi ảnh và âm thanh được tham chiếu đều có trong thư mục public", () => {
    for (const word of BAO_YEN_VOCAB) {
      for (const asset of [word.photoUrl, word.soundSrc]) {
        if (!asset) continue;
        const filePath = path.join(process.cwd(), "public", asset.replace(/^\//, ""));
        expect(existsSync(filePath), `thiếu file ${asset} cho từ ${word.en}`).toBe(true);
      }
    }
  });

  it("có đủ 4 mẫu câu cô giao kèm ví dụ", () => {
    expect(BAO_YEN_SENTENCE_PATTERNS.map((pattern) => pattern.question)).toEqual([
      "How can we help?",
      "What can you do?",
      "What animal is it?",
      "Do you want to be my friend?",
    ]);
    expect(BAO_YEN_SENTENCE_PATTERNS.map((pattern) => pattern.frame)).toEqual([
      "We can ___ .",
      "I can ___ .",
      "It's a ___ .",
      "Yes! / No!",
    ]);
    for (const pattern of BAO_YEN_SENTENCE_PATTERNS) {
      expect(pattern.examples.length).toBeGreaterThan(0);
      expect(pattern.meaningVi.length).toBeGreaterThan(0);
      for (const example of pattern.examples) {
        expect(example.a.length).toBeGreaterThan(0);
        expect(example.aVi.length).toBeGreaterThan(0);
      }
    }
    const animalPattern = BAO_YEN_SENTENCE_PATTERNS.find((pattern) => pattern.id === "what-animal");
    expect(animalPattern?.tip).toContain("It's an alligator");
  });

  it("bài chant luyện tập bao phủ đủ 13 từ hành động của trường", () => {
    const vocabIds = new Set(BAO_YEN_VOCAB.map((word) => word.id));
    for (const wordId of ACTION_WORDS) {
      const line = BAO_YEN_CHANT_LINES.find((item) => item.wordId === wordId);
      expect(line, `chant thiếu từ ${wordId}`).toBeDefined();
      expect(line?.en.toLowerCase()).toContain(wordId);
    }
    expect(BAO_YEN_CHANT_LINES[0].en).toContain("Scratch and sniff");
    for (const line of BAO_YEN_CHANT_LINES) {
      expect(line.en.length).toBeGreaterThan(0);
      expect(line.vi.length).toBeGreaterThan(0);
      if (line.wordId) expect(vocabIds.has(line.wordId)).toBe(true);
    }
  });

  it("truyện Do you want to be my friend dùng video YouTube đã kiểm tra và đủ các con vật", () => {
    expect(BAO_YEN_FRIEND_STORY.youtubeId).toBe("9h_q_uIqqDY");
    expect(BAO_YEN_FRIEND_STORY.animals.length).toBe(11);
    expect(BAO_YEN_FRIEND_STORY.animals[0].label).toBe("mouse");

    const vocabIds = new Set(BAO_YEN_VOCAB.map((word) => word.id));
    const keys = BAO_YEN_FRIEND_STORY.animals.map((animal) => animal.key);
    expect(new Set(keys).size).toBe(keys.length);

    for (const animal of BAO_YEN_FRIEND_STORY.animals) {
      expect(vocabIds.has(animal.wordId)).toBe(true);
      expect(animal.article).toBe(animal.label === "alligator" ? "an" : "a");
    }
  });

  it("truyện Seagull luyện đọc có đủ trang và dùng đúng mẫu câu của trường", () => {
    const slides = BAO_YEN_SEAGULL_STORY.slides;
    expect(slides.length).toBe(8);
    for (const slide of slides) {
      expect(slide.scene.length).toBeGreaterThan(0);
      expect(slide.en.length).toBeGreaterThan(0);
      expect(slide.vi.length).toBeGreaterThan(0);
      expect(slide.bg).toContain("linear-gradient");
    }
    const allEnglish = slides.flatMap((slide) => slide.en).join(" ");
    expect(allEnglish).toContain("It's a seagull.");
    expect(allEnglish).toContain("How can we help?");
    expect(allEnglish).toContain("We can clean up!");
    expect(allEnglish).toContain("Do you want to be my friend?");
    expect(allEnglish).toContain("Bye-bye, seagull!");
  });

  it("có đúng 3 trò chơi cô gửi kèm với đường dẫn gốc", () => {
    expect(BAO_YEN_EXTERNAL_GAMES.map((game) => game.url)).toEqual(SCHOOL_GAME_URLS);
    const ids = BAO_YEN_EXTERNAL_GAMES.map((game) => game.id);
    expect(new Set(ids).size).toBe(3);
    for (const game of BAO_YEN_EXTERNAL_GAMES) {
      expect(game.title.length).toBeGreaterThan(0);
      expect(game.source.length).toBeGreaterThan(0);
      expect(game.url.startsWith("https://")).toBe(true);
    }
  });

  it("thư cô giáo được lưu đầy đủ nội dung chính", () => {
    expect(BAO_YEN_TEACHER_LETTER).toContain("Animals – Thế giới động vật");
    expect(BAO_YEN_TEACHER_LETTER).toContain("Scratch and Sniff Bear");
    expect(BAO_YEN_TEACHER_LETTER).toContain("How can we help? We can _");
    for (const url of SCHOOL_GAME_URLS) {
      expect(BAO_YEN_TEACHER_LETTER).toContain(url);
    }
  });
});

describe("buildListeningQuestions", () => {
  it("tạo đủ 8 câu, mỗi câu 4 đáp án khác nhau và có đáp án đúng", () => {
    const questions = buildListeningQuestions(undefined, BAO_YEN_VOCAB, makeRng(42));
    expect(questions.length).toBe(BAO_YEN_LISTENING_ROUNDS);
    expect(new Set(questions.map((question) => question.target.id)).size).toBe(
      BAO_YEN_LISTENING_ROUNDS
    );

    for (const question of questions) {
      expect(question.options.length).toBe(BAO_YEN_LISTENING_OPTIONS);
      const optionIds = question.options.map((option) => option.id);
      expect(new Set(optionIds).size).toBe(BAO_YEN_LISTENING_OPTIONS);
      expect(optionIds).toContain(question.target.id);
    }
  });

  it("với bộ từ ít hơn 4 từ vẫn không lặp đáp án", () => {
    const tinyVocab = BAO_YEN_VOCAB.slice(0, 3);
    const questions = buildListeningQuestions(2, tinyVocab, makeRng(7));
    expect(questions.length).toBe(2);
    for (const question of questions) {
      const optionIds = question.options.map((option) => option.id);
      expect(new Set(optionIds).size).toBe(3);
      expect(optionIds).toContain(question.target.id);
    }
  });
});
