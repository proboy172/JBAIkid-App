"use client";

import { useCallback, useEffect, useState } from "react";
import { BAO_YEN_VOCAB } from "@/data/baoYenReview";
import { BAO_YEN_LISTENING_ROUNDS } from "@/utils/baoYenQuiz";

export const BAO_YEN_PROGRESS_STORAGE_KEY = "jbaikid-baoyen-progress-v1";

const STORY_IDS = ["friend", "seagull"];
const WORD_IDS = new Set(BAO_YEN_VOCAB.map((word) => word.id));

export interface BaoYenProgress {
  practicedWords: string[];
  storiesViewed: string[];
  gamePlays: number;
  gameBest: number;
}

const EMPTY_PROGRESS: BaoYenProgress = {
  practicedWords: [],
  storiesViewed: [],
  gamePlays: 0,
  gameBest: 0,
};

function sanitizeProgress(raw: unknown): BaoYenProgress {
  if (!raw || typeof raw !== "object") return EMPTY_PROGRESS;
  const data = raw as Record<string, unknown>;
  const practicedWords = Array.isArray(data.practicedWords)
    ? Array.from(
        new Set(
          data.practicedWords.filter(
            (id): id is string => typeof id === "string" && WORD_IDS.has(id)
          )
        )
      )
    : [];
  const storiesViewed = Array.isArray(data.storiesViewed)
    ? Array.from(
        new Set(
          data.storiesViewed.filter(
            (id): id is string => typeof id === "string" && STORY_IDS.includes(id)
          )
        )
      )
    : [];
  const gamePlays =
    typeof data.gamePlays === "number" && Number.isFinite(data.gamePlays)
      ? Math.max(0, Math.floor(data.gamePlays))
      : 0;
  const gameBest =
    typeof data.gameBest === "number" && Number.isFinite(data.gameBest)
      ? Math.max(0, Math.min(BAO_YEN_LISTENING_ROUNDS, Math.floor(data.gameBest)))
      : 0;
  return { practicedWords, storiesViewed, gamePlays, gameBest };
}

function readProgress(): BaoYenProgress {
  if (typeof window === "undefined") return EMPTY_PROGRESS;
  try {
    const raw = window.localStorage.getItem(BAO_YEN_PROGRESS_STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return EMPTY_PROGRESS;
  }
}

function writeProgress(progress: BaoYenProgress) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BAO_YEN_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Trình duyệt chặn localStorage: bỏ qua, tiến độ chỉ lưu trong phiên hiện tại
  }
}

// Lưu tiến độ luyện tập của Bảo Yến trên máy (localStorage), tách riêng khỏi
// dữ liệu SRS chung để không ảnh hưởng tiến trình học hiện có của bé.
export function useBaoYenProgress() {
  const [progress, setProgress] = useState<BaoYenProgress>(EMPTY_PROGRESS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setProgress(readProgress());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) writeProgress(progress);
  }, [progress, loaded]);

  const markWord = useCallback((wordId: string) => {
    if (!WORD_IDS.has(wordId)) return;
    setProgress((previous) =>
      previous.practicedWords.includes(wordId)
        ? previous
        : { ...previous, practicedWords: [...previous.practicedWords, wordId] }
    );
  }, []);

  const markStory = useCallback((storyId: string) => {
    if (!STORY_IDS.includes(storyId)) return;
    setProgress((previous) =>
      previous.storiesViewed.includes(storyId)
        ? previous
        : { ...previous, storiesViewed: [...previous.storiesViewed, storyId] }
    );
  }, []);

  const recordGame = useCallback((score: number) => {
    const safeScore = Math.max(
      0,
      Math.min(BAO_YEN_LISTENING_ROUNDS, Math.round(Number.isFinite(score) ? score : 0))
    );
    setProgress((previous) => ({
      ...previous,
      gamePlays: previous.gamePlays + 1,
      gameBest: Math.max(previous.gameBest, safeScore),
    }));
  }, []);

  return { progress, loaded, markWord, markStory, recordGame };
}
