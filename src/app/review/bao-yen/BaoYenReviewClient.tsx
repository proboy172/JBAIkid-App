"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Star } from "lucide-react";
import BackButton from "@/components/layout/BackButton";
import BottomNav from "@/components/layout/BottomNav";
import Mascot from "@/components/shared/Mascot";
import { BAO_YEN_TOTAL_WORDS, BAO_YEN_VOCAB } from "@/data/baoYenReview";
import { useBaoYenProgress } from "@/hooks/useBaoYenProgress";
import { useAppStore } from "@/stores/appStore";
import { BAO_YEN_LISTENING_ROUNDS } from "@/utils/baoYenQuiz";
import { playSFX } from "@/utils/soundEffects";
import BaoYenChantTab from "./BaoYenChantTab";
import BaoYenGamesTab from "./BaoYenGamesTab";
import BaoYenParentGuide from "./BaoYenParentGuide";
import BaoYenSentencesTab from "./BaoYenSentencesTab";
import BaoYenStoriesTab from "./BaoYenStoriesTab";
import BaoYenVocabTab from "./BaoYenVocabTab";

type BaoYenTabId = "vocab" | "sentences" | "chant" | "stories" | "games";

const TABS: { id: BaoYenTabId; label: string; emoji: string }[] = [
  { id: "vocab", label: "Từ vựng", emoji: "🐾" },
  { id: "sentences", label: "Mẫu câu", emoji: "💬" },
  { id: "chant", label: "Chant", emoji: "🎵" },
  { id: "stories", label: "Truyện", emoji: "📖" },
  { id: "games", label: "Trò chơi", emoji: "🎮" },
];

function stopSpeech() {
  if (typeof window !== "undefined" && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // bỏ qua lỗi trình duyệt cũ
    }
  }
}

export default function BaoYenReviewClient() {
  const [activeTab, setActiveTab] = useState<BaoYenTabId>("vocab");
  const [isMounted, setIsMounted] = useState(false);
  const totalStars = useAppStore((state) => state.totalStars);
  const { progress, markWord, markStory, recordGame } = useBaoYenProgress();
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMounted(true);
    return () => stopSpeech();
  }, []);

  const practicedCount = useMemo(
    () => BAO_YEN_VOCAB.filter((word) => progress.practicedWords.includes(word.id)).length,
    [progress.practicedWords]
  );
  const storiesCount = progress.storiesViewed.filter(
    (id) => id === "friend" || id === "seagull"
  ).length;

  const handleTabChange = (nextTab: BaoYenTabId) => {
    if (nextTab === activeTab) return;
    playSFX("tap");
    stopSpeech();
    setActiveTab(nextTab);
    if (typeof window !== "undefined" && window.scrollY > 260) {
      window.requestAnimationFrame(() => {
        contentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  };

  const progressChips = [
    {
      key: "words",
      emoji: "📚",
      label: `${practicedCount}/${BAO_YEN_TOTAL_WORDS} từ đã luyện`,
      done: practicedCount === BAO_YEN_TOTAL_WORDS,
    },
    {
      key: "stories",
      emoji: "📖",
      label: `${storiesCount}/2 truyện`,
      done: storiesCount === 2,
    },
    ...(progress.gamePlays > 0
      ? [
          {
            key: "game",
            emoji: "🎧",
            label: `Nghe đúng ${progress.gameBest}/${BAO_YEN_LISTENING_ROUNDS}`,
            done: progress.gameBest === BAO_YEN_LISTENING_ROUNDS,
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Header + Hero */}
      <div className="w-full max-w-3xl mx-auto px-4 sm:px-5 pt-3 sm:pt-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <BackButton label="Home" href="/" />
          <div
            className="glass-card px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-extrabold text-amber-700 border border-amber-200"
            title="Tổng số sao bé đã nhận"
          >
            <Star size={14} className="fill-amber-400 text-amber-400" aria-hidden />
            <span>{isMounted ? totalStars : 0} sao</span>
          </div>
        </div>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="glass-card p-4 sm:p-5 border-2 border-white/80 relative overflow-hidden"
          aria-label="Giới thiệu nội dung ôn tập của Bảo Yến"
        >
          <span
            className="absolute -right-8 -top-10 w-36 h-36 rounded-full bg-pink-200/40 blur-2xl pointer-events-none"
            aria-hidden
          />
          <span
            className="absolute -left-8 -bottom-10 w-32 h-32 rounded-full bg-sky-200/40 blur-2xl pointer-events-none"
            aria-hidden
          />

          <div className="relative z-10 flex items-center gap-3 sm:gap-4">
            <motion.div
              initial={{ scale: 0, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="shrink-0 w-[70px] h-[70px] sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br from-rose-100 via-amber-100 to-sky-100 flex items-center justify-center shadow-inner border-2 border-white/80"
            >
              <Mascot mood="cheer" size={54} showMessage={false} />
            </motion.div>
            <div className="flex-1 min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide text-pink-700 bg-pink-100/90 px-2 py-0.5 rounded-full">
                📌 Nội dung cô giao
              </span>
              <h1
                className="text-xl sm:text-2xl lg:text-[28px] font-black leading-tight mt-1"
                style={{ fontFamily: "var(--font-heading)", color: "var(--color-text)" }}
              >
                Bảo Yến ôn tập:{" "}
                <span style={{ color: "var(--color-primary)" }}>Animals</span>
              </h1>
              <p className="text-xs sm:text-sm text-text-light font-semibold mt-1 leading-snug">
                Thế giới động vật • 35 từ vựng • 4 mẫu câu • Chant • 2 truyện • Trò chơi
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-3.5">
            <div className="flex items-center justify-between text-[11px] sm:text-xs font-extrabold text-slate-600 mb-1">
              <span>🌟 Tiến độ luyện tập của Bảo Yến</span>
              <span className="text-emerald-600">
                {practicedCount}/{BAO_YEN_TOTAL_WORDS} từ
              </span>
            </div>
            <div
              className="w-full h-2.5 bg-white/75 rounded-full overflow-hidden shadow-inner"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={BAO_YEN_TOTAL_WORDS}
              aria-valuenow={practicedCount}
              aria-label="Số từ Bảo Yến đã luyện"
            >
              <motion.div
                className="h-full rounded-full"
                style={{ background: "linear-gradient(90deg, #FF6B9D, #C084FC, #38BDF8)" }}
                initial={false}
                animate={{ width: `${(practicedCount / BAO_YEN_TOTAL_WORDS) * 100}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {progressChips.map((chip) => (
                <span
                  key={chip.key}
                  className={`px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-extrabold border ${
                    chip.done
                      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                      : "bg-white/75 text-slate-600 border-white/90"
                  }`}
                >
                  {chip.emoji} {chip.label}
                </span>
              ))}
            </div>
          </div>
        </motion.section>
      </div>

      {/* Thanh chọn phần ôn tập */}
      <nav className="sticky top-1 z-30 px-3 sm:px-5 mt-3 sm:mt-4" aria-label="Các phần ôn tập">
        <div
          className="max-w-3xl mx-auto glass-card p-1.5 flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Chọn phần ôn tập"
        >
          {TABS.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                id={`baoyen-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="baoyen-tab-panel"
                onClick={() => handleTabChange(tab.id)}
                className={`relative flex-1 min-w-[62px] px-1.5 sm:px-3 py-2 rounded-2xl text-[11px] sm:text-sm font-extrabold whitespace-nowrap flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? "text-white" : "text-slate-500 hover:text-slate-800"
                }`}
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {active && (
                  <motion.span
                    layoutId="baoyen-active-tab"
                    className="absolute inset-0 rounded-2xl shadow-sm"
                    style={{ background: "linear-gradient(135deg, #FF6B9D, #C084FC)" }}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    aria-hidden
                  />
                )}
                <span className="relative z-10 text-sm sm:text-base" aria-hidden>
                  {tab.emoji}
                </span>
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Nội dung từng phần */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-5 pt-4 pb-36">
        <div
          ref={contentRef}
          id="baoyen-tab-panel"
          role="tabpanel"
          aria-labelledby={`baoyen-tab-${activeTab}`}
          className="scroll-mt-24"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
            >
              {activeTab === "vocab" && (
                <BaoYenVocabTab practicedIds={progress.practicedWords} onPracticeWord={markWord} />
              )}
              {activeTab === "sentences" && <BaoYenSentencesTab />}
              {activeTab === "chant" && <BaoYenChantTab onPracticeWord={markWord} />}
              {activeTab === "stories" && (
                <BaoYenStoriesTab
                  viewedStories={progress.storiesViewed}
                  onStoryViewed={markStory}
                  onPracticeWord={markWord}
                />
              )}
              {activeTab === "games" && (
                <BaoYenGamesTab
                  bestScore={progress.gameBest}
                  plays={progress.gamePlays}
                  onPracticeWord={markWord}
                  onFinishGame={recordGame}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <BaoYenParentGuide />
      </main>

      <BottomNav />
    </div>
  );
}
