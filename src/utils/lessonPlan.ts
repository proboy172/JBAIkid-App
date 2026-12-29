import { curriculum, getAllTopics, type Topic, type VocabItem } from "@/data/vocabulary";
import type { SRSCard } from "@/stores/appStore";

/**
 * Buổi học ngắn ~3–5 phút cho trẻ 3–5 tuổi.
 *
 * Thiết kế dựa trên các nguyên tắc:
 * - Ít từ mới (3 từ) để không quá tải nhận thức.
 * - Học qua nhiều giác quan: nhìn hình, nghe phát âm, chọn hình, ôn từ cũ.
 * - Ôn tập ngắt quãng (spaced repetition) bằng các từ đến hạn.
 * - Học không lỗi (errorless): sai không bị phạt, sau 2 lần sẽ gợi ý.
 * - Kết thúc nhẹ nhàng, không tự động lặp vô hạn.
 */

export interface LessonWord {
  item: VocabItem;
  topicId: string;
  topicNameVi: string;
  topicEmoji: string;
  isNew: boolean;
  srsCard?: SRSCard;
}

export interface LessonPlan {
  newWords: LessonWord[];
  reviewWords: LessonWord[];
  targetTopic?: Topic;
  estimatedMinutes: number;
}

interface BuildLessonPlanArgs {
  learnedWords: Record<string, string[]>;
  dueCards: SRSCard[];
  /** Unlock progression uses lifetimeStars (never decreases when spending). */
  lifetimeStars?: number;
  /** @deprecated kept for older callers/tests; prefer lifetimeStars */
  totalStars?: number;
  newWordCount?: number;
  reviewCount?: number;
}

function toLessonWord(
  topic: Topic,
  item: VocabItem,
  isNew: boolean,
  srsCard?: SRSCard
): LessonWord {
  return {
    item,
    topicId: topic.id,
    topicNameVi: topic.nameVi,
    topicEmoji: topic.emoji,
    isNew,
    srsCard,
  };
}

function uniqueByEnglish(words: LessonWord[]): LessonWord[] {
  const seen = new Set<string>();
  const result: LessonWord[] = [];
  for (const word of words) {
    const key = word.item.en.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(word);
  }
  return result;
}

export function findLessonWord(wordEn: string, srsCard?: SRSCard): LessonWord | undefined {
  const normalized = wordEn.toLowerCase();
  const topics = getAllTopics();
  if (srsCard?.categoryId) {
    const exactTopic = topics.find((topic) => topic.id === srsCard.categoryId);
    const exactItem = exactTopic?.items.find((entry) => entry.en.toLowerCase() === normalized);
    if (exactTopic && exactItem) return toLessonWord(exactTopic, exactItem, false, srsCard);
  }
  for (const topic of topics) {
    const item = topic.items.find((entry) => entry.en.toLowerCase() === normalized);
    if (item) return toLessonWord(topic, item, false, srsCard);
  }
  return undefined;
}

/**
 * Chọn 3 từ mới + 3 từ ôn.
 * - Ưu tiên chủ đề đang học (chủ đề đầu tiên còn từ chưa học trong cấp đã mở).
 * - Từ ôn ưu tiên các thẻ SRS đến hạn; nếu thiếu, lấy từ đã học ở chủ đề khác.
 */
export function buildLessonPlan({
  learnedWords,
  dueCards,
  lifetimeStars,
  totalStars,
  newWordCount = 3,
  reviewCount = 3,
}: BuildLessonPlanArgs): LessonPlan {
  const allTopics = getAllTopics();
  const unlockStars = lifetimeStars ?? totalStars ?? 0;
  const unlockedTopics = curriculum
    .filter((level) => unlockStars >= level.requiredStars)
    .flatMap((level) => level.topics);
  const topicsPool = unlockedTopics.length > 0 ? unlockedTopics : allTopics;
  // Khóa theo từng chủ đề (topicId:wordEn) để từ trùng giữa các chủ đề không làm lệch tiến độ
  const learned = new Set(
    Object.entries(learnedWords || {}).flatMap(([topicId, words]) =>
      words.map((word) => `${topicId}:${word.toLowerCase()}`)
    )
  );
  const isLearnedInTopic = (topicId: string, wordEn: string) =>
    learned.has(`${topicId}:${wordEn.toLowerCase()}`);

  // Chủ đề đang học: chủ đề đầu tiên còn từ chưa học.
  const activeTopic =
    topicsPool.find((topic) => topic.items.some((item) => !isLearnedInTopic(topic.id, item.en))) ??
    topicsPool[0];

  // Gom từ mới từ chủ đề đang học trước, sau đó mới đến các chủ đề khác.
  const topicOrder = activeTopic
    ? [activeTopic, ...topicsPool.filter((topic) => topic.id !== activeTopic.id)]
    : topicsPool;

  const newCandidates: LessonWord[] = [];
  for (const topic of topicOrder) {
    for (const item of topic.items) {
      if (!isLearnedInTopic(topic.id, item.en)) {
        newCandidates.push(toLessonWord(topic, item, true));
      }
    }
  }
  const newWords = uniqueByEnglish(newCandidates).slice(0, newWordCount);

  const newEnglishKeys = new Set(newWords.map((word) => word.item.en.toLowerCase()));

  // Từ ôn: ưu tiên thẻ đến hạn.
  const dueWords: LessonWord[] = [];
  for (const card of dueCards || []) {
    const word = findLessonWord(card.wordEn, card);
    if (word && !newEnglishKeys.has(word.item.en.toLowerCase())) {
      dueWords.push(word);
    }
  }

  // Nếu chưa đủ 3 từ ôn, lấy thêm từ đã học (không trùng từ mới).
  const familiarCandidates: LessonWord[] = [];
  for (const topic of allTopics) {
    for (const item of topic.items) {
      if (!isLearnedInTopic(topic.id, item.en)) continue;
      const key = item.en.toLowerCase();
      if (newEnglishKeys.has(key)) continue;
      if (dueWords.some((word) => word.item.en.toLowerCase() === key)) continue;
      familiarCandidates.push(toLessonWord(topic, item, false));
    }
  }

  const reviewWords = uniqueByEnglish([...dueWords, ...familiarCandidates]).slice(
    0,
    reviewCount
  );

  return {
    newWords,
    reviewWords,
    targetTopic: activeTopic,
    estimatedMinutes: 4,
  };
}

/**
 * Tạo 3 lựa chọn hình ảnh: 1 đáp án đúng + 2 nhiễu cùng chủ đề/khác chủ đề.
 * Luôn đảm bảo có ảnh để trẻ 3–5 tuổi không cần đọc chữ.
 */
export function buildImageChoices(correct: VocabItem, count = 3): VocabItem[] {
  const topics = getAllTopics();
  const allItems = topics.flatMap((topic) => topic.items);
  const correctTopic = topics.find((topic) =>
    topic.items.some((item) => item.en === correct.en)
  );
  const sameTopicItems = correctTopic?.items ?? [];
  const orderedItems = [
    ...sameTopicItems,
    ...allItems.filter((item) => !sameTopicItems.includes(item)),
  ];
  const seen = new Set<string>([correct.en.toLowerCase()]);
  const seenImages = new Set<string>();
  const correctImage = correct.photoUrl || correct.illustrationUrl || "";
  if (correctImage) seenImages.add(correctImage);
  const pool: VocabItem[] = [];

  for (const item of orderedItems) {
    const key = item.en.toLowerCase();
    if (seen.has(key)) continue;
    const image = item.photoUrl || item.illustrationUrl;
    if (!image) continue;
    if (seenImages.has(image)) continue;
    seen.add(key);
    seenImages.add(image);
    pool.push(item);
  }

  // Ưu tiên 2 nhiễu cùng chủ đề để bé phân biệt khái niệm gần nhau,
  // sau đó mới bổ sung từ chủ đề khác nếu chủ đề đó không đủ.
  const sameTopicPool = pool.filter((item) => sameTopicItems.includes(item));
  const otherPool = pool.filter((item) => !sameTopicItems.includes(item));
  for (let i = sameTopicPool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [sameTopicPool[i], sameTopicPool[j]] = [sameTopicPool[j], sameTopicPool[i]];
  }
  for (let i = otherPool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [otherPool[i], otherPool[j]] = [otherPool[j], otherPool[i]];
  }

  const distractors = [
    ...sameTopicPool,
    ...otherPool,
  ].slice(0, Math.max(0, count - 1));
  const choices = [correct, ...distractors];
  for (let i = choices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return choices;
}
