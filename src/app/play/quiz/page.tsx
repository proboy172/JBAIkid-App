"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import BackButton from "@/components/layout/BackButton";
import { ConfettiOverlay } from "@/components/shared/ConfettiOverlay";
import { ALL_BADGES } from "@/components/shared/BadgesModal";
import { curriculum, type VocabItem } from "@/data/vocabulary";
import { useSpeech } from "@/hooks/useSpeech";
import { useConfetti } from "@/hooks/useConfetti";
import { useAppStore } from "@/stores/appStore";
import { playSFX, speakCheer } from "@/utils/soundEffects";
import { getLocalDateStr } from "@/utils/dateUtils";
import { getLearnedGameData } from "@/utils/gameLearnedHelper";
import GameLockedLearnPrompt from "@/components/shared/GameLockedLearnPrompt";
import NextLessonBanner from "@/components/shared/NextLessonBanner";

const TOTAL = 8;

function pickChoices(correct: VocabItem, pool: VocabItem[]): VocabItem[] {
  const seen = new Set<string>([correct.en]);
  const uniquePool = pool.filter((w) => {
    if (seen.has(w.en)) return false;
    seen.add(w.en);
    return true;
  });
  const others = uniquePool.sort(() => Math.random() - 0.5).slice(0, 2);
  return [correct, ...others].sort(() => Math.random() - 0.5);
}

export default function PlayPage() {
  const [questionPool, setQuestionPool] = useState<VocabItem[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [earnedStars, setEarnedStars] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [badgeToast, setBadgeToast] = useState<string | null>(null);
  const badgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { speak } = useSpeech();
  const { pieces, fire } = useConfetti();
  const { awardDailyStars, setQuizHighScore, quizHighScore, learnedWords } = useAppStore();

  // Extract learned words & next lesson to recommend
  const { learnedItems, learnedCount, nextTopic, hasEnoughForQuiz } = useMemo(
    () => getLearnedGameData(learnedWords),
    [learnedWords]
  );

  // Từ dự phòng Cấp độ 1 để luôn đủ 8 câu (khớp hiển thị /8 & huy hiệu 8/8)
  const level1Pool = useMemo(() => {
    const seen = new Set<string>();
    return (curriculum.find((l) => l.id === "level-1")?.topics || [])
      .flatMap((t) => t.items)
      .filter((item) => {
        if (seen.has(item.en)) return false;
        seen.add(item.en);
        return true;
      });
  }, []);

  useEffect(() => {
    return () => {
      if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
    };
  }, []);

  const startGame = useCallback(() => {
    playSFX("tap");
    const shuffledLearned = [...learnedItems].sort(() => Math.random() - 0.5);
    const pool: VocabItem[] = [];
    const seen = new Set<string>();
    // Ưu tiên từ bé đã học, lặp lại theo chu kỳ nếu chưa đủ 8
    for (let i = 0; i < TOTAL && shuffledLearned.length > 0; i++) {
      const item = shuffledLearned[i % shuffledLearned.length];
      if (seen.has(item.en)) break;
      pool.push(item);
      seen.add(item.en);
    }
    // Bù từ Cấp độ 1 cho đủ 8 câu, không trùng câu trong cùng lượt
    for (const item of [...level1Pool].sort(() => Math.random() - 0.5)) {
      if (pool.length >= TOTAL) break;
      if (seen.has(item.en)) continue;
      pool.push(item);
      seen.add(item.en);
    }
    setQuestionPool(pool.slice(0, TOTAL));
    setQIndex(0);
    setScore(0);
    setSelected(null);
    setEarnedStars(0);
    setIsNewRecord(false);
    setGameOver(false);
    setStarted(true);
  }, [learnedItems, level1Pool]);

  const current = questionPool[qIndex];
  const choices = useMemo(() => {
    if (!current) return [];
    return pickChoices(current, [...learnedItems, ...level1Pool]);
  }, [current, learnedItems, level1Pool]);

  useEffect(() => {
    if (started && current) {
      const timer = setTimeout(() => speak(current.en, "en-US"), 400);
      return () => clearTimeout(timer);
    }
  }, [qIndex, started, current, speak]);

  const handleAnswer = useCallback(
    (item: VocabItem) => {
      if (selected) return;
      setSelected(item.en);

      const isCorrect = item.en === current.en;
      if (isCorrect) {
        playSFX("correct");
        setScore((s) => s + 1);
        fire();
      } else {
        playSFX("boop");
      }

      setTimeout(() => {
        setSelected(null);
        if (qIndex + 1 >= TOTAL) {
          const finalScore = isCorrect ? score + 1 : score;
          const stars = finalScore >= 7 ? 3 : finalScore >= 5 ? 2 : finalScore >= 3 ? 1 : 0;
          const before = useAppStore.getState().unlockedBadges || [];
          const prevHighScore = useAppStore.getState().quizHighScore;
          // Chỉ cộng sao 1 lần/ngày cho bài quiz; điểm & kỷ lục vẫn được cập nhật mỗi lượt
          const gained = awardDailyStars(`quiz:${getLocalDateStr()}`, stars);
          setQuizHighScore(finalScore);
          setIsNewRecord(finalScore > prevHighScore);
          setEarnedStars(gained);
          setGameOver(true);
          playSFX("cheer");
          const newBadgeId = (useAppStore.getState().unlockedBadges || []).find(
            (id) => !before.includes(id)
          );
          if (newBadgeId) {
            const badge = ALL_BADGES.find((b) => b.id === newBadgeId);
            setBadgeToast(
              badge
                ? `${badge.emoji} Mở khóa huy hiệu: ${badge.title}!`
                : "🎉 Mở khóa huy hiệu mới!"
            );
            if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
            badgeTimerRef.current = setTimeout(() => setBadgeToast(null), 3500);
            speakCheer("Chúc mừng bé nhận được huy hiệu mới!");
          }
        } else {
          setQIndex((i) => i + 1);
        }
      }, 1200);
    },
    [selected, current, qIndex, score, fire, awardDailyStars, setQuizHighScore, TOTAL]
  );

  // If child hasn't learned enough words (needs at least 3)
  if (!hasEnoughForQuiz) {
    return (
      <GameLockedLearnPrompt
        gameTitle="Nghe & Chọn"
        gameIcon="🎧"
        minWordsRequired={3}
        currentLearnedCount={learnedCount}
        nextTopic={nextTopic}
      />
    );
  }

  // Start screen
  if (!started) {
    return (
      <div className="h-dvh max-h-dvh w-full overflow-hidden flex flex-col justify-between select-none">
        <div className="pt-2 sm:pt-4 pb-1 px-4 sm:px-5 relative z-10 max-w-xl mx-auto w-full shrink-0">
          <BackButton label="Game Center" />
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-2 relative z-10 overflow-hidden w-full max-w-md mx-auto">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200 }}
            className="text-center w-full flex flex-col items-center"
          >
            <span className="text-4xl sm:text-5xl block mb-1">🎧</span>
            <h1
              className="text-xl sm:text-3xl font-extrabold mb-0.5"
              style={{ fontFamily: "var(--font-heading)", color: "var(--color-accent-dark)" }}
            >
              Nghe & Chọn
            </h1>
            <p className="text-text-light mb-1 text-sm sm:text-base">
              Nghe phát âm tiếng Anh, chọn đúng hình ảnh!
            </p>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold mb-2 shadow-xs">
              <span>🎯 Chơi với {learnedCount} từ bé đã học xong</span>
            </div>

            <p className="text-sm text-text-light mb-2">🏆 Kỷ lục: {quizHighScore}/{TOTAL}</p>

            <motion.button
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              onClick={startGame}
              className="px-7 min-h-[48px] py-2.5 sm:px-8 sm:py-3 rounded-2xl sm:rounded-3xl text-white text-base sm:text-lg font-bold shadow-xl cursor-pointer mb-3"
              style={{ background: "linear-gradient(135deg, #34D399, #38BDF8)", fontFamily: "var(--font-heading)" }}
              id="btn-start-game"
            >
              Bắt Đầu! 🚀
            </motion.button>

            {/* Next lesson recommendation to expand game */}
            <div className="w-full mt-1">
              <NextLessonBanner nextTopic={nextTopic} learnedCount={learnedCount} compact />
            </div>
          </motion.div>
        </div>
        <div className="h-2 shrink-0" />
      </div>
    );
  }

  // Game Over screen
  if (gameOver) {
    const stars = score >= 7 ? 3 : score >= 5 ? 2 : score >= 3 ? 1 : 0;
    return (
      <div className="h-dvh max-h-dvh w-full overflow-hidden flex flex-col justify-between select-none">
        <ConfettiOverlay pieces={pieces} />
        <AnimatePresence>
          {badgeToast && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[1200] px-5 py-2.5 rounded-2xl bg-white border-2 border-amber-300 text-text font-bold text-sm shadow-xl max-w-[90vw] text-center"
            >
              {badgeToast}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-2 relative z-10 overflow-hidden w-full max-w-sm mx-auto">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200 }}
            className="glass-card p-4 sm:p-6 rounded-3xl text-center w-full mx-4 flex flex-col items-center"
          >
            <span className="text-3xl sm:text-4xl block mb-0.5">{stars >= 2 ? "🎉" : "💪"}</span>
            <h2
              className="text-lg sm:text-2xl font-extrabold mb-0.5"
              style={{ fontFamily: "var(--font-heading)", color: "var(--color-accent-dark)" }}
            >
              {stars === 3 ? "Xuất sắc!" : stars === 2 ? "Giỏi lắm!" : "Cố lên nhé!"}
            </h2>
            <div className="flex justify-center gap-1 mb-1.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <motion.span
                  key={i}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.2 }}
                  className="text-2xl"
                >
                  {i < stars ? "⭐" : "☆"}
                </motion.span>
              ))}
            </div>
            <p className="text-sm sm:text-base font-bold mb-1">
              {score} / {TOTAL} câu đúng
            </p>
            <p className="text-sm text-amber-800 font-bold mb-1">
              {earnedStars > 0
                ? `+${earnedStars} ⭐ đã cộng hôm nay!`
                : "⭐ Sao hôm nay bé đã nhận rồi, chơi thêm để phá kỷ lục nhé!"}
            </p>
            {isNewRecord && (
              <p className="text-sm text-accent-dark font-bold mb-1.5">🏆 Kỷ lục mới!</p>
            )}

            <div className="flex items-center gap-2 w-full mb-2">
              <motion.button
                whileTap={{ scale: 0.9 }}
                whileHover={{ scale: 1.05 }}
                onClick={startGame}
                className="flex-1 min-h-[44px] py-2 rounded-2xl text-white text-sm font-bold shadow-md cursor-pointer"
                style={{ background: "linear-gradient(135deg, #34D399, #38BDF8)", fontFamily: "var(--font-heading)" }}
                id="btn-play-again"
              >
                Chơi Lại 🔄
              </motion.button>
              <BackButton label="Thoát" />
            </div>

            {/* Next lesson recommendation to expand game */}
            <div className="w-full mt-1">
              <NextLessonBanner nextTopic={nextTopic} learnedCount={learnedCount} compact />
            </div>
          </motion.div>
        </div>
        <div className="h-2 shrink-0" />
      </div>
    );
  }

  // Quiz screen
  return (
    <div className="h-dvh max-h-dvh w-full overflow-hidden flex flex-col justify-between select-none">
      <ConfettiOverlay pieces={pieces} />

      {/* Header */}
      <div className="pt-2 sm:pt-3 pb-1 px-4 sm:px-5 relative z-10 max-w-2xl mx-auto w-full shrink-0">
        <div className="flex items-center justify-between">
          <BackButton />
          <span className="text-sm sm:text-base font-bold px-3 py-1.5 rounded-full glass-card text-accent-dark">
            {qIndex + 1} / {TOTAL} &nbsp;|&nbsp; ⭐ {score}
          </span>
        </div>

        {/* Progress bar */}
        <div className="mt-1.5 h-2 bg-white/50 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-accent"
            animate={{ width: `${((qIndex + 1) / TOTAL) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Main Quiz Area */}
      <div className="flex-1 flex flex-col items-center justify-center px-3 sm:px-4 py-1 overflow-hidden relative z-10 w-full max-w-2xl mx-auto">
        {/* Prompt */}
        <motion.div
          key={qIndex}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center mb-2 landscape:mb-1 shrink-0"
        >
          <p className="text-text-light text-sm sm:text-base mb-1 font-semibold">🔊 Nghe và chọn đáp án đúng:</p>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              playSFX("tap");
              speak(current.en, "en-US");
            }}
            className="px-5 min-h-[44px] py-1.5 sm:px-7 sm:py-2 rounded-2xl sm:rounded-3xl text-white text-sm sm:text-base font-bold shadow-md cursor-pointer"
            style={{ background: "linear-gradient(135deg, #C084FC, #818CF8)", fontFamily: "var(--font-heading)" }}
            id="btn-repeat"
          >
            🔊 Nghe lại
          </motion.button>
        </motion.div>

        {/* Choices Grid */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full max-w-lg mx-auto shrink-0">
          {choices.map((item) => {
            const isCorrect = item.en === current.en;
            const isSelected = selected === item.en;
            let bg = "bg-white";
            if (selected) {
              if (isCorrect) bg = "bg-accent/20";
              else if (isSelected) bg = "bg-danger/20";
            }

            return (
              <motion.button
                key={item.en}
                whileTap={!selected ? { scale: 0.92 } : {}}
                onClick={() => handleAnswer(item)}
                disabled={!!selected}
                className={`${bg} rounded-2xl p-2 sm:p-3 flex flex-col items-center gap-1 sm:gap-1.5 shadow-md border-3 transition-colors cursor-pointer ${
                  isSelected && isCorrect
                    ? "border-accent"
                    : isSelected && !isCorrect
                    ? "border-danger"
                    : selected && isCorrect
                    ? "border-accent"
                    : "border-transparent"
                }`}
                id={`choice-${item.en.toLowerCase()}`}
              >
                <div className="w-14 h-14 sm:w-20 sm:h-20 landscape:w-14 landscape:h-14 rounded-xl sm:rounded-2xl overflow-hidden flex items-center justify-center bg-slate-50/80 shadow-inner border border-slate-100">
                  {item.photoUrl || item.illustrationUrl ? (
                    <img
                      src={item.photoUrl || item.illustrationUrl}
                      alt={item.en}
                      className="w-full h-full object-cover rounded-xl"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = "none";
                        const fallback = e.currentTarget.parentElement?.querySelector(".emoji-fallback") as HTMLElement;
                        if (fallback) fallback.style.display = "block";
                      }}
                    />
                  ) : null}
                  <span
                    className="emoji-fallback text-3xl sm:text-4xl landscape:text-3xl"
                    style={{ display: item.photoUrl || item.illustrationUrl ? "none" : "block" }}
                  >
                    {item.emoji}
                  </span>
                </div>
                <span className="text-sm font-bold text-text-light text-center leading-tight truncate max-w-full px-0.5">
                  {item.vi}
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Feedback message */}
        <div className="min-h-[28px] flex items-center justify-center mt-1.5">
          <AnimatePresence>
            {selected && (
              <motion.p
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`text-sm sm:text-base font-bold text-center ${
                  selected === current.en ? "text-accent-dark" : "text-danger"
                }`}
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {selected === current.en ? "Đúng rồi! 🎉" : `Sai rồi! Đáp án: ${current.emoji} ${current.vi}`}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Safe bottom spacer */}
      <div className="h-1 sm:h-2 shrink-0" />
    </div>
  );
}
