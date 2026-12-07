import { describe, expect, it } from "vitest";
import { getAllTopics } from "@/data/vocabulary";
import type { SRSCard } from "@/stores/appStore";
import { buildImageChoices, buildLessonPlan } from "./lessonPlan";

const dueCard = (wordEn: string, categoryId = "animals-basic"): SRSCard => ({
  wordEn,
  categoryId,
  nextReview: "2026-12-07",
  interval: 1,
  easeFactor: 2.5,
  repetitions: 0,
});

describe("buildLessonPlan", () => {
  it("buổi đầu tiên có 3 từ mới, không trùng", () => {
    const plan = buildLessonPlan({
      learnedWords: {},
      dueCards: [],
      totalStars: 0,
    });
    expect(plan.newWords).toHaveLength(3);
    expect(plan.reviewWords).toHaveLength(0);
    const keys = plan.newWords.map((word) => word.item.en.toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
    expect(plan.newWords.every((word) => word.isNew)).toBe(true);
  });

  it("ưu tiên từ SRS đến hạn và không lặp với từ mới", () => {
    const plan = buildLessonPlan({
      learnedWords: { "animals-basic": ["Dog"] },
      dueCards: [dueCard("Dog")],
      totalStars: 0,
    });
    const newKeys = plan.newWords.map((word) => word.item.en.toLowerCase());
    expect(newKeys).not.toContain("dog");
    expect(plan.reviewWords[0]?.item.en).toBe("Dog");
    expect(plan.reviewWords.length).toBeLessThanOrEqual(3);
  });

  it("khi đã học hết vẫn có từ ôn, không có từ mới", () => {
    const learnedWords: Record<string, string[]> = {};
    for (const topic of getAllTopics()) {
      learnedWords[topic.id] = topic.items.map((item) => item.en);
    }
    const plan = buildLessonPlan({
      learnedWords,
      dueCards: [],
      totalStars: 999,
    });
    expect(plan.newWords).toHaveLength(0);
    expect(plan.reviewWords.length).toBeGreaterThan(0);
    expect(plan.reviewWords.length).toBeLessThanOrEqual(3);
  });
});

describe("buildImageChoices", () => {
  it("tạo 3 lựa chọn khác nhau, có đáp án đúng và đều có ảnh", () => {
    const correct = getAllTopics()[0].items[0];
    const choices = buildImageChoices(correct, 3);
    expect(choices).toHaveLength(3);
    expect(choices.some((item) => item.en === correct.en)).toBe(true);
    expect(new Set(choices.map((item) => item.en)).size).toBe(3);
    expect(choices.every((item) => item.photoUrl || item.illustrationUrl)).toBe(true);
  });
});
