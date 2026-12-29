"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Home,
  RotateCcw,
  Star,
  Volume2,
  X,
} from "lucide-react";
import Mascot from "@/components/shared/Mascot";
import { ConfettiOverlay } from "@/components/shared/ConfettiOverlay";
import { useAppStore } from "@/stores/appStore";
import { useSpeech } from "@/hooks/useSpeech";
import { useConfetti } from "@/hooks/useConfetti";
import { playSFX } from "@/utils/soundEffects";
import { getOptimizedImageSources } from "@/utils/imageSources";
import {
  buildImageChoices,
  buildLessonPlan,
  type LessonPlan,
  type LessonWord,
} from "@/utils/lessonPlan";
import type { VocabItem } from "@/data/vocabulary";

type Phase = "intro" | "teach" | "game" | "review" | "done";

function WordImage({
  item,
  className = "",
  eager = false,
}: {
  item: VocabItem;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const source = getOptimizedImageSources(
    item.photoUrl || item.illustrationUrl || "",
    "(max-width: 640px) 86vw, 420px"
  );

  if (!source || failed) {
    return (
      <div
        className={`flex items-center justify-center text-7xl sm:text-8xl bg-white/70 ${className}`}
        aria-label={item.vi}
        role="img"
      >
        {item.emoji}
      </div>
    );
  }

  return (
    <img
      src={source.src}
      srcSet={source.srcSet}
      sizes={source.sizes}
      alt={item.vi}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function SpeakerButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white/90 border border-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm hover:bg-white active:scale-95 transition-all"
    >
      <Volume2 size={16} className="text-primary" />
      <span>Nghe lại</span>
    </button>
  );
}

export default function LessonPage() {
  const {
    markWordLearned,
    awardDailyStars,
    reviewWord,
    recordSession,
    lifetimeStars,
  } = useAppStore();
  const { speak } = useSpeech();
  const { pieces, fire } = useConfetti();

  const [mounted, setMounted] = useState(false);
  const [plan, setPlan] = useState<LessonPlan | null>(null);
  const finishedRef = useRef(false);
  const reviewOnlyRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const [phase, setPhase] = useState<Phase>("intro");
  const [teachIndex, setTeachIndex] = useState(0);
  const [gameIndex, setGameIndex] = useState(0);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [choiceSet, setChoiceSet] = useState<VocabItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<"correct" | "retry" | null>(null);
  const [earnedStars, setEarnedStars] = useState(0);
  const [wordsLearned, setWordsLearned] = useState<string[]>([]);
  const [reviewedCount, setReviewedCount] = useState(0);

  const schedule = useCallback((fn: () => void, delay = 300) => {
    const id = window.setTimeout(fn, delay);
    timersRef.current.push(id);
    return id;
  }, []);

  const prepareQuestion = useCallback((word?: LessonWord) => {
    setChoiceSet(word ? buildImageChoices(word.item, 3) : []);
    setSelectedId(null);
    setSolved(false);
    setRevealed(false);
    setAttempts(0);
    setFeedback(null);
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const buildPlan = useCallback(() => {
    const state = useAppStore.getState();
    setPlan(
      buildLessonPlan({
        learnedWords: state.learnedWords,
        dueCards: state.getDueWords(),
        lifetimeStars: state.lifetimeStars ?? state.totalStars,
        newWordCount: 3,
        reviewCount: 3,
      })
    );
    setMounted(true);
  }, []);

  useEffect(() => {
    if (plan) return;
    if (useAppStore.persist.hasHydrated()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      buildPlan();
      return;
    }
    return useAppStore.persist.onFinishHydration(buildPlan);
  }, [buildPlan, plan]);

  const currentTeach: LessonWord | undefined = plan?.newWords[teachIndex];
  const currentGame: LessonWord | undefined = plan?.newWords[gameIndex];
  const currentReview: LessonWord | undefined = plan?.reviewWords[reviewIndex];

  const currentQuestion =
    phase === "teach"
      ? currentTeach
      : phase === "game"
      ? currentGame
      : phase === "review"
      ? currentReview
      : undefined;

  // Đọc to từ khi chuyển bước. Không tự đọc lặp vô hạn.
  useEffect(() => {
    if (!mounted || !currentQuestion) return;
    const id = schedule(
      () =>
        speak(
          currentQuestion.item.en,
          "en-US",
          phase === "teach" ? 0.8 : 0.82
        ),
      280
    );
    return () => window.clearTimeout(id);
  }, [phase, currentQuestion, mounted, schedule, speak]);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (!reviewOnlyRef.current) {
      recordSession();
      const bonus = awardDailyStars("lesson:done", 2);
      setEarnedStars((value) => value + bonus);
    }
    setPhase("done");
    playSFX("cheer");
    if (!reviewOnlyRef.current) fire();
    speak("Con học giỏi quá! Hôm nay mình đã học xong rồi. Nghỉ mắt một chút nhé!", "vi-VN");
  }, [awardDailyStars, fire, recordSession, speak]);

  const start = () => {
    playSFX("tap");
    const nextPlan = plan;
    if (!nextPlan) return;
    if (nextPlan.newWords.length > 0) {
      setPhase("teach");
      setTeachIndex(0);
      speak("Mình bắt đầu buổi học nhé! Con nhìn hình và nghe cô đọc từ tiếng Anh.", "vi-VN");
      return;
    }
    if (nextPlan.reviewWords.length > 0) {
      prepareQuestion(nextPlan.reviewWords[0]);
      setPhase("review");
      setReviewIndex(0);
      speak("Hôm nay mình ôn lại những từ đã học nhé!", "vi-VN");
      return;
    }
    finish();
  };

  const handleTeachNext = () => {
    if (!plan) return;
    playSFX("tap");
    if (teachIndex + 1 < plan.newWords.length) {
      setTeachIndex((index) => index + 1);
    } else {
      prepareQuestion(plan.newWords[0]);
      setPhase("game");
      setGameIndex(0);
      speak("Mình cùng chơi chọn hình nhé!", "vi-VN");
    }
  };

  const handleAnswer = (choice: VocabItem) => {
    if (!currentQuestion || solved) return;
    const isCorrect = choice.en === currentQuestion.item.en;

    if (isCorrect) {
      setSelectedId(choice.en);
      setSolved(true);
      setFeedback("correct");
      playSFX("correct");
      const gained = reviewOnlyRef.current
        ? 0
        : awardDailyStars(
            `lesson:answer:${currentQuestion.topicId}:${currentQuestion.item.en}`,
            1
          );
      setEarnedStars((value) => value + gained);

      if (phase === "game") {
        markWordLearned(currentQuestion.topicId, currentQuestion.item.en);
        setWordsLearned((words) =>
          words.includes(currentQuestion.item.en)
            ? words
            : [...words, currentQuestion.item.en]
        );
      } else if (phase === "review") {
        reviewWord(
          currentQuestion.item.en,
          attempts === 0 ? 4 : 3,
          currentQuestion.topicId
        );
        setReviewedCount((value) => value + 1);
      }

      const praise = phase === "review" ? "Đúng rồi! Con nhớ giỏi quá!" : "Đúng rồi! Giỏi quá!";
      speak(praise, "vi-VN");
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setSelectedId(choice.en);
    setFeedback("retry");
    playSFX("boop");
    speak("Thử lại nhé.", "vi-VN");

    if (nextAttempts >= 2) {
      setRevealed(true);
      schedule(() => {
        speak(`Đây là ${currentQuestion.item.vi}. ${currentQuestion.item.en}.`, "vi-VN", 0.7);
      }, 450);
    }

    schedule(() => {
      setFeedback(null);
      setSelectedId(null);
    }, 700);
  };

  const handleNextQuestion = () => {
    if (!plan) return;
    playSFX("tap");
    if (phase === "game") {
      if (gameIndex + 1 < plan.newWords.length) {
        prepareQuestion(plan.newWords[gameIndex + 1]);
        setGameIndex((index) => index + 1);
        return;
      }
      if (plan.reviewWords.length > 0) {
        prepareQuestion(plan.reviewWords[0]);
        setPhase("review");
        setReviewIndex(0);
        return;
      }
      finish();
      return;
    }

    if (phase === "review") {
      if (reviewIndex + 1 < plan.reviewWords.length) {
        prepareQuestion(plan.reviewWords[reviewIndex + 1]);
        setReviewIndex((index) => index + 1);
        return;
      }
      finish();
    }
  };

  const totalSteps = plan
    ? plan.newWords.length * 2 + plan.reviewWords.length
    : 0;
  const completedSteps =
    phase === "teach"
      ? teachIndex
      : phase === "game"
      ? (plan?.newWords.length || 0) + gameIndex
      : phase === "review"
      ? (plan?.newWords.length || 0) * 2 + reviewIndex
      : phase === "done"
      ? totalSteps
      : 0;

  if (!mounted || !plan) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-sky-50 to-pink-50 px-6">
        <Mascot mood="wave" message="Đang chuẩn bị buổi học cho con..." size={92} />
      </div>
    );
  }

  if (plan.newWords.length === 0 && plan.reviewWords.length === 0) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-sky-50 to-pink-50 px-6 text-center">
        <Mascot mood="love" message="Hôm nay con đã học hết từ rồi. Mình nghỉ mắt nhé!" size={100} />
        <Link
          href="/"
          className="rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-md active:scale-95"
        >
          Về nhà
        </Link>
      </div>
    );
  }

  const progressPercent =
    totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  return (
    <div className="min-h-dvh flex flex-col bg-gradient-to-b from-sky-50 via-white to-pink-50">
      <header
        className="w-full max-w-3xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-2 flex items-center gap-3"
        style={{ paddingTop: "max(env(safe-area-inset-top, 12px), 12px)" }}
      >
        <Link
          href="/"
          aria-label="Thoát buổi học"
          className="w-11 h-11 rounded-2xl bg-white/80 border border-white shadow-sm flex items-center justify-center text-slate-500 hover:text-slate-800 active:scale-95 transition-all"
        >
          <X size={22} />
        </Link>
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-sm font-black uppercase tracking-wider text-slate-500">
              Buổi học ngắn ~3–5 phút
            </span>
            <span className="text-sm font-bold text-slate-500">
              {phase === "done" ? "Hoàn thành" : `${completedSteps}/${totalSteps || 1}`}
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/80 overflow-hidden border border-white">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500"
              animate={{ width: `${Math.max(3, progressPercent)}%` }}
              transition={{ duration: 0.35 }}
            />
          </div>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center text-sm font-black text-amber-700">
          <Star size={16} fill="#F59E0B" className="text-amber-500" />
          <span className="ml-0.5">{earnedStars}</span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pb-8 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          {phase === "intro" && (
            <motion.section
              key="intro"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="glass-card p-5 sm:p-7 flex flex-col items-center text-center gap-4"
            >
              <Mascot
                mood="wave"
                message={plan.newWords.length > 0
                  ? `Hôm nay mình học ${plan.newWords.length} từ mới${plan.reviewWords.length > 0 ? ` và ôn ${plan.reviewWords.length} từ cũ` : ""} nhé!${plan.targetTopic ? ` Chủ đề: ${plan.targetTopic.emoji} ${plan.targetTopic.nameVi}.` : ""}`
                  : `Hôm nay mình ôn ${plan.reviewWords.length} từ cũ nhé!${plan.targetTopic ? ` Chủ đề: ${plan.targetTopic.emoji} ${plan.targetTopic.nameVi}.` : ""}`}
                size={104}
              />
              <h1
                className="text-2xl sm:text-3xl font-black"
                style={{ fontFamily: "var(--font-heading)", color: "var(--color-text)" }}
              >
                Buổi học hôm nay
              </h1>
              <div className="w-full max-w-md rounded-2xl bg-white/80 border border-white p-4 text-left">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold text-slate-600">
                  <div className="rounded-xl bg-emerald-50 px-3 py-2">🖼️ Nhìn hình</div>
                  <div className="rounded-xl bg-sky-50 px-3 py-2">🔊 Nghe phát âm</div>
                  <div className="rounded-xl bg-amber-50 px-3 py-2">🎯 Chọn hình</div>
                  <div className="rounded-xl bg-violet-50 px-3 py-2">🧠 Ôn từ cũ</div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-500">
                  Con được nghỉ hoặc thoát bất cứ lúc nào. Sai không bị phạt, cô sẽ gợi ý nhẹ nhàng.
                </p>
              </div>
              <button
                type="button"
                onClick={start}
                className="w-full max-w-md rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-4 text-base font-black text-white shadow-lg shadow-emerald-200 active:scale-[0.98] transition-transform"
              >
                Bắt đầu học ›
              </button>
              <p className="text-sm text-slate-400">
                Khoảng 3–5 phút • Không có đồng hồ đếm ngược
              </p>
            </motion.section>
          )}

          {phase === "teach" && currentTeach && (
            <motion.section
              key={`teach-${teachIndex}`}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="glass-card overflow-hidden"
            >
              <div className="relative bg-white/70">
                <WordImage
                  item={currentTeach.item}
                  eager
                  className="w-full h-[38vh] max-h-[340px] min-h-[210px] object-contain bg-white"
                />
                <div className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-sm font-black text-slate-600 shadow-sm">
                  {currentTeach.topicEmoji} {currentTeach.topicNameVi}
                </div>
              </div>
              <div className="p-4 sm:p-6">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2
                      className="text-4xl sm:text-5xl font-black text-slate-800 leading-none"
                      style={{ fontFamily: "var(--font-heading)" }}
                    >
                      {currentTeach.item.en}
                    </h2>
                    <p className="mt-1 text-sm font-bold text-primary">
                      {currentTeach.item.vi}
                      {currentTeach.item.phonetic ? (
                        <span className="ml-2 text-slate-400 font-medium">
                          {currentTeach.item.phonetic}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <SpeakerButton
                    label={`Nghe từ ${currentTeach.item.en}`}
                    onClick={() => speak(currentTeach.item.en, "en-US", 0.78)}
                  />
                </div>

                {currentTeach.item.exampleSentenceEn && (
                  <div className="mt-4 rounded-2xl bg-slate-50 border border-slate-100 p-3">
                    <p className="text-sm font-bold text-slate-700">
                      {currentTeach.item.exampleSentenceEn}
                    </p>
                    {currentTeach.item.exampleSentenceVi && (
                      <p className="mt-1 text-xs text-slate-500">
                        {currentTeach.item.exampleSentenceVi}
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleTeachNext}
                  className="mt-5 w-full rounded-2xl bg-primary px-5 py-3.5 text-sm font-black text-white shadow-md active:scale-[0.98] transition-transform"
                >
                  Con hiểu rồi, tiếp tục ›
                </button>
              </div>
            </motion.section>
          )}

          {(phase === "game" || phase === "review") && currentQuestion && (
            <motion.section
              key={`${phase}-${phase === "game" ? gameIndex : reviewIndex}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              className="glass-card p-4 sm:p-6"
            >
              <div className="text-center mb-3">
                <p className="text-sm font-black uppercase tracking-wider text-slate-400">
                  {phase === "game" ? "Chọn hình đúng" : "Ôn lại từ cũ"}
                </p>
                <h2
                  className="text-xl sm:text-2xl font-black text-slate-800 mt-1"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  Đâu là <span className="text-primary">{currentQuestion.item.en}</span>?
                </h2>
                <div className="mt-2 flex justify-center">
                  <SpeakerButton
                    label={`Nghe lại ${currentQuestion.item.en}`}
                    onClick={() => speak(currentQuestion.item.en, "en-US", 0.78)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {choiceSet.map((choice) => {
                  const isSelected = selectedId === choice.en;
                  const isCorrect = choice.en === currentQuestion.item.en;
                  const showCorrect = solved || revealed;
                  const stateClass = isCorrect && showCorrect
                    ? "border-emerald-500 bg-emerald-50 ring-4 ring-emerald-200"
                    : isSelected && feedback === "retry"
                    ? "border-amber-400 bg-amber-50 ring-4 ring-amber-200"
                    : "border-white bg-white/80 hover:border-primary/40";

                  return (
                    <motion.button
                      key={choice.en}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleAnswer(choice)}
                      disabled={solved}
                      aria-label={choice.vi}
                      className={`relative aspect-square rounded-3xl overflow-hidden border-2 shadow-sm transition-all ${stateClass} ${
                        solved && !isCorrect ? "opacity-60" : ""
                      }`}
                    >
                      <WordImage
                        item={choice}
                        className="w-full h-full object-contain p-2"
                      />
                      {showCorrect && isCorrect && (
                        <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md">
                          <Check size={16} strokeWidth={3} />
                        </span>
                      )}
                      {(showCorrect || isSelected) && (
                        <span className="absolute inset-x-1 bottom-1 rounded-xl bg-white/90 px-1.5 py-0.5 text-sm font-bold text-slate-600 text-center">
                          {choice.vi}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-4 min-h-[54px] flex flex-col items-center justify-center gap-2" aria-live="polite">
                {feedback === "correct" && (
                  <>
                    <p className="text-sm font-black text-emerald-600">
                      {phase === "review" ? "Con nhớ giỏi quá! 🌟" : "Đúng rồi! Giỏi quá! 🌟"}
                    </p>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="rounded-2xl bg-emerald-500 px-5 py-2.5 text-xs font-black text-white shadow-md active:scale-95"
                    >
                      Tiếp tục <ArrowRight size={14} className="inline" />
                    </button>
                  </>
                )}
                {feedback === "retry" && (
                  <p className="text-sm font-bold text-amber-600">
                    Thử lại nhé, cô ở đây với con 💛
                  </p>
                )}
                {revealed && !solved && (
                  <p className="text-xs font-semibold text-slate-500">
                    Gợi ý: hình có viền xanh là đáp án đúng. Con chạm thử nhé!
                  </p>
                )}
              </div>
            </motion.section>
          )}

          {phase === "done" && (
            <motion.section
              key="done"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card p-5 sm:p-8 flex flex-col items-center text-center gap-4"
            >
              <Mascot
                mood="cheer"
                message="Con đã hoàn thành buổi học! Mình nghỉ mắt và uống nước nhé!"
                size={112}
              />
              <h1
                className="text-2xl sm:text-3xl font-black"
                style={{ fontFamily: "var(--font-heading)", color: "var(--color-text)" }}
              >
                Học xong rồi! 🎉
              </h1>
              <div className="grid grid-cols-3 gap-2 w-full max-w-md">
                <div className="rounded-2xl bg-emerald-50 p-3 border border-emerald-100">
                  <p className="text-2xl font-black text-emerald-600">{wordsLearned.length}</p>
                  <p className="text-sm font-bold text-emerald-700">từ mới</p>
                </div>
                <div className="rounded-2xl bg-sky-50 p-3 border border-sky-100">
                  <p className="text-2xl font-black text-sky-600">{reviewedCount}</p>
                  <p className="text-sm font-bold text-sky-700">từ ôn</p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-3 border border-amber-100">
                  <p className="text-2xl font-black text-amber-600">{earnedStars}</p>
                  <p className="text-sm font-bold text-amber-700">sao</p>
                </div>
              </div>
              <p className="text-xs text-slate-500 max-w-sm">
                Mẹo nhỏ: nghỉ mắt 1 phút, nhìn ra xa và uống một ngụm nước. Ngày mai mình lại học tiếp nhé!
              </p>
              <div className="w-full max-w-md flex flex-col sm:flex-row gap-2">
                <Link
                  href="/"
                  className="flex-1 rounded-2xl bg-primary px-4 py-3 text-sm font-black text-white shadow-md text-center active:scale-95"
                >
                  <Home size={16} className="inline mr-1" /> Về nhà
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    playSFX("tap");
                    finishedRef.current = false;
                    reviewOnlyRef.current = true;
                    setPhase("intro");
                    setTeachIndex(0);
                    setGameIndex(0);
                    setReviewIndex(0);
                    setEarnedStars(0);
                    setWordsLearned([]);
                    setReviewedCount(0);
                  }}
                  className="flex-1 rounded-2xl bg-white border border-slate-200 px-4 py-3 text-sm font-black text-slate-600 shadow-sm active:scale-95"
                >
                  <RotateCcw size={16} className="inline mr-1" /> Xem lại
                </button>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <ConfettiOverlay pieces={pieces} />
    </div>
  );
}
