import { BAO_YEN_VOCAB, type BaoYenVocabItem } from "@/data/baoYenReview";

export interface BaoYenListeningQuestion {
  target: BaoYenVocabItem;
  options: BaoYenVocabItem[];
}

export const BAO_YEN_LISTENING_ROUNDS = 8;
export const BAO_YEN_LISTENING_OPTIONS = 4;

export function shuffleItems<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Tạo các câu hỏi nghe - chọn hình: mỗi câu gồm 1 từ đích và 3 hình nhiễu khác hình.
export function buildListeningQuestions(
  count: number = BAO_YEN_LISTENING_ROUNDS,
  words: readonly BaoYenVocabItem[] = BAO_YEN_VOCAB,
  rng: () => number = Math.random
): BaoYenListeningQuestion[] {
  const safeCount = Math.max(0, Math.min(count, words.length));
  const targets = shuffleItems(words, rng).slice(0, safeCount);

  return targets.map((target) => {
    const distractors = shuffleItems(
      words.filter((word) => word.id !== target.id && word.emoji !== target.emoji),
      rng
    ).slice(0, BAO_YEN_LISTENING_OPTIONS - 1);
    return {
      target,
      options: shuffleItems([target, ...distractors], rng),
    };
  });
}
