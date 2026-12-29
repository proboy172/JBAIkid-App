"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import BottomNav from "@/components/layout/BottomNav";
import Mascot from "@/components/shared/Mascot";
import DailyRewardPopup, { notifyActivityComplete } from "@/components/shared/DailyRewardPopup";
import BgmPlayer from "@/components/shared/BgmPlayer";
import BadgesModal from "@/components/shared/BadgesModal";
import TreasureChestPopup from "@/components/shared/TreasureChestPopup";
import PwaPrompt from "@/components/shared/PwaPrompt";
import ParentalGateModal from "@/components/shared/ParentalGateModal";
import { useAppStore } from "@/stores/appStore";
import { getLocalDateStr } from "@/utils/dateUtils";
import { playSFX } from "@/utils/soundEffects";
import { Trophy, Smartphone, Globe } from "lucide-react";

/** 4 lựa chọn lớn, rõ ràng cho bé 3-5 tuổi */
const mainChoices = [
  {
    id: "learn",
    href: "/learn",
    emoji: "📚",
    title: "Học",
    titleEn: "Learn",
    subtitle: "Từ vựng & thẻ tranh",
    subtitleEn: "Words & Flashcards",
    gradientClass: "gradient-learn",
    shadow: "0 8px 20px -4px rgba(255, 107, 139, 0.4), 0 4px 0 #E0486D",
    delay: 0.05,
  },
  {
    id: "sing",
    href: "/videos?tab=sing_en",
    emoji: "🎵",
    title: "Hát",
    titleEn: "Sing",
    subtitle: "Bài hát vui nhộn",
    subtitleEn: "Fun Songs",
    gradientClass: "gradient-sing",
    shadow: "0 8px 20px -4px rgba(168, 85, 247, 0.4), 0 4px 0 #7C3AED",
    delay: 0.08,
  },
  {
    id: "videos",
    href: "/videos?tab=edu",
    emoji: "📺",
    title: "Xem",
    titleEn: "Watch",
    subtitle: "Video bé học",
    subtitleEn: "Learning Videos",
    gradientClass: "gradient-videos",
    shadow: "0 8px 20px -4px rgba(6, 182, 212, 0.4), 0 4px 0 #0891B2",
    delay: 0.11,
  },
  {
    id: "play",
    href: "/games",
    emoji: "🎮",
    title: "Chơi",
    titleEn: "Play",
    subtitle: "11 trò cho bé 3–5 tuổi",
    subtitleEn: "11 Junior Games",
    gradientClass: "gradient-play",
    shadow: "0 8px 20px -4px rgba(16, 185, 129, 0.4), 0 4px 0 #059669",
    delay: 0.14,
  },
];

/** Các lựa chọn phụ, gọn gàng bên dưới */
const secondaryChoices = [
  {
    id: "review",
    href: "/review",
    emoji: "📝",
    title: "Ôn tập",
    titleEn: "Review",
    subtitle: "Luyện từ đã học",
    subtitleEn: "Practice Words",
    gradientClass: "gradient-review",
    shadow: "0 5px 14px -4px rgba(245, 158, 11, 0.4), 0 3px 0 #C2410C",
    delay: 0.18,
  },
  {
    id: "stickers",
    href: "/play/stickers",
    emoji: "🎨",
    title: "Sáng tạo",
    titleEn: "Create",
    subtitle: "Nhãn dán & tranh vẽ",
    subtitleEn: "Stickers & Drawing",
    gradientClass: "gradient-stickers",
    shadow: "0 5px 14px -4px rgba(236, 72, 153, 0.4), 0 3px 0 #BE185D",
    delay: 0.2,
  },
  {
    id: "stories",
    href: "/review/bao-yen",
    emoji: "🐻",
    title: "Truyện thiếu nhi",
    titleEn: "Kids Stories",
    subtitle: "Truyện, bài thơ & bạn bè",
    subtitleEn: "Stories & Chants",
    gradientClass: "gradient-baoyen",
    shadow: "0 5px 14px -4px rgba(139, 92, 246, 0.45), 0 3px 0 #6D28D9",
    delay: 0.22,
  },
  {
    id: "english-play",
    href: "/play",
    emoji: "🧩",
    title: "Trung tâm trò chơi",
    titleEn: "Game Center",
    subtitle: "Quiz, lật thẻ, nối hình & tô nét",
    subtitleEn: "Quiz, Memory, Match & Tracing",
    gradientClass: "gradient-learn",
    shadow: "0 5px 14px -4px rgba(255, 107, 139, 0.4), 0 3px 0 #E0486D",
    delay: 0.24,
  },
];

const ACTIVITY_SNAPSHOT_KEY = "kidstar:activity-snapshot";

interface ActivitySnapshot {
  words: number;
  sessions: number;
  completions: number;
}

function getActivitySnapshot(): ActivitySnapshot {
  const s = useAppStore.getState();
  const today = getLocalDateStr();
  return {
    words: (s.dailyWordsLearned?.[today] || []).length,
    sessions: s.lastSessionDate === today ? s.sessionsCompleted : 0,
    completions: Object.values(s.gameProgress || {}).reduce((n, p) => n + (p.completed || 0), 0),
  };
}

function saveActivitySnapshot(snapshot?: ActivitySnapshot) {
  try {
    sessionStorage.setItem(ACTIVITY_SNAPSHOT_KEY, JSON.stringify(snapshot || getActivitySnapshot()));
  } catch {
    // Trình duyệt có thể chặn sessionStorage: bỏ qua an toàn
  }
}

function readActivitySnapshot(): ActivitySnapshot | null {
  try {
    const raw = sessionStorage.getItem(ACTIVITY_SNAPSHOT_KEY);
    return raw ? (JSON.parse(raw) as ActivitySnapshot) : null;
  } catch {
    return null;
  }
}

export default function HomePage() {
  const router = useRouter();
  const {
    streak,
    lifetimeStars,
    updateStreak,
    getDueWords,
    dailyWordsLearned,
    hasClaimedDailyChest,
    unlockedBadges,
    immersionMode,
    toggleImmersionMode,
  } = useAppStore();
  const [isMounted, setIsMounted] = useState(false);
  const [showBadges, setShowBadges] = useState(false);
  const [showChest, setShowChest] = useState(false);
  const [showPwa, setShowPwa] = useState(false);
  const [showParentGate, setShowParentGate] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
    updateStreak();

    // Chỉ báo "đã hoàn thành hoạt động" khi quay lại trang chủ sau khi bé học/chơi xong
    const prev = readActivitySnapshot();
    const now = getActivitySnapshot();
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (
      prev &&
      (now.words > prev.words || now.sessions > prev.sessions || now.completions > prev.completions)
    ) {
      timer = setTimeout(() => notifyActivityComplete(), 600);
    }
    saveActivitySnapshot(now);
    return () => {
      if (timer) clearTimeout(timer);
      saveActivitySnapshot();
    };
  }, [updateStreak]);

  const dueCount = isMounted ? getDueWords().length : 0;
  const today = getLocalDateStr();
  const todayWords = isMounted ? (dailyWordsLearned?.[today] || []) : [];
  const todayWordsCount = todayWords.length;
  const isChestClaimed = isMounted ? !!hasClaimedDailyChest?.[today] : false;
  const canClaimChest = todayWordsCount >= 3 && !isChestClaimed;
  const starsEarned = isMounted ? lifetimeStars : 0;
  const nextUnlockStars = starsEarned < 15 ? 15 : starsEarned < 40 ? 40 : null;

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Top Utility Bar */}
      <div className="safe-top pb-2 px-4 sm:px-5 relative z-20 flex items-center justify-between gap-2 max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-2 flex-wrap">
          <BgmPlayer />

          {/* Immersion Mode Toggle */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              playSFX("tap");
              toggleImmersionMode();
            }}
            className={`glass-card min-h-[44px] px-3 py-1.5 rounded-full flex items-center gap-1.5 text-sm font-bold border transition-all cursor-pointer ${
              immersionMode
                ? "bg-indigo-100 text-indigo-800 border-indigo-300 shadow-sm"
                : "text-gray-700 hover:text-primary border-gray-200"
            }`}
            title="Chuyển chế độ tiếng Anh đắm chìm"
          >
            <Globe size={16} className={immersionMode ? "text-indigo-600" : "text-gray-500"} />
            <span>{immersionMode ? "🇬🇧 English" : "🇻🇳 Song ngữ"}</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              playSFX("tap");
              setShowPwa(true);
            }}
            className="glass-card min-h-[44px] px-3 py-1.5 rounded-full flex items-center gap-1.5 text-sm font-bold text-gray-700 hover:text-primary transition-colors border border-gray-200 cursor-pointer"
            title="Cài đặt ứng dụng về màn hình chính"
          >
            <Smartphone size={16} className="text-primary" />
            <span className="hidden sm:inline">Cài App</span>
          </motion.button>
        </div>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            playSFX("tap");
            setShowBadges(true);
          }}
          className="glass-card min-h-[44px] px-3 py-1.5 rounded-full flex items-center gap-1.5 text-sm font-bold text-amber-700 border border-amber-200 shadow-sm hover:border-amber-300 transition-colors cursor-pointer shrink-0"
          title="Xem bộ sưu tập huy hiệu"
        >
          <Trophy size={16} className="text-amber-500" />
          <span>Huy Hiệu</span>
          <span className="bg-amber-100 text-amber-800 text-sm px-2 py-0.5 rounded-full font-black">
            {isMounted ? (unlockedBadges?.length || 0) : 0}
          </span>
        </motion.button>
      </div>

      {/* Main Responsive Body */}
      <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-2 pb-32 sm:pb-36 lg:pb-40 relative z-10 flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row items-center justify-center gap-5 lg:gap-8 w-full">
          {/* Left Panel: Hero & Daily Progress */}
          <div className="w-full lg:w-[350px] xl:w-[380px] shrink-0 flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0, y: -20 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}
              className="mb-1 flex justify-center"
            >
              <Mascot
                mood="wave"
                message={
                  canClaimChest
                    ? (immersionMode ? "Yay! Treasure chest unlocked, claim your stars! 🎁" : "Bé ơi! Hòm kho báu đã mở, bấm nhận sao nào! 🎁")
                    : dueCount > 0
                    ? (immersionMode ? `You have ${dueCount} words to review today!` : `Có ${dueCount} từ cần ôn tập nè!`)
                    : (immersionMode ? "Hello star! Tap JB-Bot to play! ✨" : "Chào con! Chạm vào JB-Bot để chơi nhé! ✨")
                }
                size={85}
              />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-3xl lg:text-4xl font-bold tracking-tight"
              style={{ fontFamily: "var(--font-heading)", color: "var(--color-primary)" }}
            >
              JBAIkid
            </motion.h1>

            {/* Stats Row: dùng lifetimeStars (sao đã kiếm, không bao giờ giảm) */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="flex justify-center gap-2.5 mt-2 flex-wrap"
            >
              <div className="glass-card px-3 py-1.5 flex items-center gap-2 min-h-[44px]">
                <span className="text-base">🔥</span>
                <div className="text-left">
                  <div className="text-sm text-text-light font-medium">Chuỗi ngày</div>
                  <div className="text-base font-bold leading-tight" style={{ fontFamily: "var(--font-heading)" }}>
                    {isMounted ? streak : 0} ngày
                  </div>
                </div>
              </div>
              <div className="glass-card px-3 py-1.5 flex items-center gap-2 min-h-[44px]">
                <span className="text-base">⭐</span>
                <div className="text-left">
                  <div className="text-sm text-text-light font-medium">Sao đã kiếm</div>
                  <div className="text-base font-bold leading-tight" style={{ fontFamily: "var(--font-heading)" }}>
                    {starsEarned}
                  </div>
                </div>
              </div>
              {isMounted && dueCount > 0 && (
                <Link href="/review">
                  <motion.div
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    className="glass-card px-3 py-1.5 flex items-center gap-2 border-2 border-purple-300 min-h-[44px]"
                  >
                    <span className="text-base">📝</span>
                    <div className="text-left">
                      <div className="text-sm text-text-light font-medium">Ôn tập</div>
                      <div
                        className="text-base font-bold leading-tight"
                        style={{ fontFamily: "var(--font-heading)", color: "var(--color-secondary)" }}
                      >
                        {dueCount} từ
                      </div>
                    </div>
                  </motion.div>
                </Link>
              )}
            </motion.div>

            {/* Daily Quest Chest Banner */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              onClick={() => {
                playSFX("tap");
                setShowChest(true);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  playSFX("tap");
                  setShowChest(true);
                }
              }}
              className={`w-full max-w-sm mx-auto mt-2.5 p-3 rounded-2xl glass-card border-2 cursor-pointer flex items-center gap-2.5 transition-all min-h-[64px] ${
                canClaimChest
                  ? "border-amber-400 bg-amber-50/95 shadow-lg shadow-amber-200/60"
                  : "border-purple-200/60 hover:border-purple-300"
              }`}
            >
              <div className="text-2xl shrink-0">
                <span className={canClaimChest ? "block animate-chest-wobble" : ""}>
                  {isChestClaimed ? "👑" : canClaimChest ? "🎁" : "📦"}
                </span>
              </div>

              <div className="flex-1 text-left min-w-0">
                <div className="flex items-center justify-between gap-1 mb-1 flex-wrap">
                  <span className="text-sm font-bold text-gray-800 wrap-safe" style={{ fontFamily: "var(--font-heading)" }}>
                    {canClaimChest ? "🎉 Mở Hòm Nhận 10 ⭐!" : "Mục tiêu ngày: Học 3 từ"}
                  </span>
                  <span className="text-sm font-extrabold text-amber-600 shrink-0">
                    {Math.min(todayWordsCount, 3)}/3 từ
                  </span>
                </div>

                <div className="w-full bg-gray-200/80 h-1.5 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full"
                    animate={{ width: `${Math.min(100, (todayWordsCount / 3) * 100)}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              </div>

              <span className="text-sm font-black text-amber-500 shrink-0">
                {canClaimChest ? "MỞ" : "›"}
              </span>
            </motion.div>

            {/* Guided 10-minute lesson */}
            <Link
              href="/lesson"
              onClick={() => playSFX("tap")}
              className="w-full max-w-sm mx-auto mt-2.5 block"
            >
              <motion.div
                whileTap={{ scale: 0.98 }}
                className="rounded-2xl px-3.5 py-3 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-lg shadow-emerald-200/50 border border-white/20 flex items-center gap-2.5 min-h-[64px]"
              >
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-xl shrink-0">
                  🧠
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="text-base font-black leading-tight" style={{ fontFamily: "var(--font-heading)" }}>
                    Buổi học hôm nay
                  </div>
                  <div className="text-sm text-white/95 font-medium wrap-safe">
                    ~3–5 phút • 3 từ mới • ôn từ cũ
                  </div>
                </div>
                <span className="text-sm font-black bg-white/20 px-2.5 py-1 rounded-full shrink-0">
                  Bắt đầu ›
                </span>
              </motion.div>
            </Link>

            {isMounted && nextUnlockStars && (
              <p className="text-sm font-bold text-text-light mt-2 wrap-safe">
                ⭐ {starsEarned}/{nextUnlockStars} sao để mở thêm chủ đề mới!
              </p>
            )}
          </div>

          {/* Right Panel: 4 BIG Kid Choices */}
          <div className="flex-1 w-full max-w-2xl lg:max-w-none">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full">
              {mainChoices.map((mode, idx) => (
                <Link
                  key={mode.id}
                  href={mode.href}
                  prefetch={false}
                  onClick={() => playSFX("tap")}
                  className="w-full"
                >
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: mode.delay, type: "spring", stiffness: 300, damping: 24 }}
                    whileHover={{ translateY: -3 }}
                    whileTap={{ scale: 0.98 }}
                    className={`mode-card-3d ${mode.gradientClass} min-h-[150px] sm:min-h-[165px] px-3 py-4 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer group`}
                    style={{ boxShadow: mode.shadow }}
                    id={`mode-${mode.id}`}
                  >
                    <motion.span
                      className="text-4xl sm:text-5xl block drop-shadow-sm"
                      animate={{ rotate: [0, 4, -4, 0] }}
                      transition={{ duration: 3.5, repeat: Infinity, delay: idx * 0.5 }}
                      aria-hidden
                    >
                      {mode.emoji}
                    </motion.span>
                    <h2
                      className="text-xl sm:text-2xl font-black text-white leading-tight"
                      style={{ fontFamily: "var(--font-heading)" }}
                    >
                      {immersionMode ? mode.titleEn : mode.title}
                    </h2>
                    <p className="text-sm text-white/95 font-semibold leading-snug wrap-safe">
                      {immersionMode ? mode.subtitleEn : mode.subtitle}
                    </p>
                    {mode.id === "learn" && isMounted && (
                      <span className="mt-1 rounded-full bg-white/25 border border-white/35 px-2.5 py-0.5 text-sm font-bold text-white">
                        {nextUnlockStars ? `🔒 Mở cấp mới ở ${nextUnlockStars} ⭐` : "✨ Đã mở mọi chủ đề"}
                      </span>
                    )}
                  </motion.div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Secondary Row: gọn gàng, không lấn át 4 lựa chọn chính */}
        <div className="w-full max-w-4xl mx-auto">
          <h2
            className="text-base sm:text-lg font-extrabold text-text mb-2"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            Thêm cho bé ✨
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {secondaryChoices.map((mode, idx) => {
              const showReviewBadge = mode.id === "review" && isMounted && dueCount > 0;
              const currentSubtitle = showReviewBadge
                ? (immersionMode ? `${dueCount} words to review!` : `${dueCount} từ cần ôn hôm nay!`)
                : (immersionMode ? mode.subtitleEn : mode.subtitle);

              return (
                <Link
                  key={mode.id}
                  href={mode.href}
                  prefetch={false}
                  onClick={() => playSFX("tap")}
                  className="w-full"
                >
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: mode.delay, type: "spring", stiffness: 300, damping: 24 }}
                    whileTap={{ scale: 0.98 }}
                    className={`mode-card-3d ${mode.gradientClass} min-h-[76px] px-3 py-2.5 flex items-center gap-2.5 cursor-pointer group`}
                    style={{ boxShadow: mode.shadow }}
                    id={`mode-${mode.id}`}
                  >
                    <div
                      className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-2xl shrink-0 border border-white/30 group-hover:scale-105 transition-transform"
                      aria-hidden
                    >
                      <motion.span
                        animate={{ rotate: [0, 4, -4, 0] }}
                        transition={{ duration: 3.5, repeat: Infinity, delay: idx * 0.4 }}
                      >
                        {mode.emoji}
                      </motion.span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3
                          className="text-base font-black text-white leading-tight"
                          style={{ fontFamily: "var(--font-heading)" }}
                        >
                          {immersionMode ? mode.titleEn : mode.title}
                        </h3>
                        {showReviewBadge && (
                          <span className="bg-red-500 text-white text-sm font-black px-2 py-0.5 rounded-full shadow-md shrink-0">
                            {dueCount}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-white/95 font-medium leading-snug wrap-safe mt-0.5">
                        {currentSubtitle}
                      </p>
                    </div>
                    <span className="text-base font-black text-white/90 shrink-0" aria-hidden>›</span>
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Parent Area */}
        <div className="w-full max-w-4xl mx-auto">
          <button
            type="button"
            onClick={() => {
              playSFX("tap");
              setShowParentGate(true);
            }}
            className="w-full min-h-[64px] glass-card px-4 py-3 flex items-center gap-3 text-left cursor-pointer border border-slate-200/70 hover:border-slate-300 transition-colors"
            id="mode-parent"
          >
            <span className="text-2xl shrink-0" aria-hidden>👨‍👩‍👧</span>
            <span className="flex-1 min-w-0">
              <span className="block text-base font-extrabold text-slate-800" style={{ fontFamily: "var(--font-heading)" }}>
                Góc Phụ Huynh
              </span>
              <span className="block text-sm text-text-light">Báo cáo &amp; Cài đặt PIN</span>
            </span>
            <span className="text-xl shrink-0" aria-hidden>🔒</span>
          </button>
        </div>
      </div>

      <BottomNav />
      <DailyRewardPopup />
      <TreasureChestPopup isOpen={showChest} onClose={() => setShowChest(false)} />
      <BadgesModal isOpen={showBadges} onClose={() => setShowBadges(false)} />
      <PwaPrompt isOpen={showPwa} onClose={() => setShowPwa(false)} />
      <ParentalGateModal
        isOpen={showParentGate}
        onClose={() => setShowParentGate(false)}
        onSuccess={() => router.push("/parent")}
      />
    </div>
  );
}
