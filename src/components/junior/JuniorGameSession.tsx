"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import BackButton from "@/components/layout/BackButton";
import { ConfettiOverlay } from "@/components/shared/ConfettiOverlay";
import { ALL_BADGES } from "@/components/shared/BadgesModal";
import { JuniorGameShell } from "@/components/junior/JuniorGameShell";
import { useSpeech } from "@/hooks/useSpeech";
import { useConfetti } from "@/hooks/useConfetti";
import { playSFX, speakCheer } from "@/utils/soundEffects";
import { useAppStore } from "@/stores/appStore";
import {
  JUNIOR_GAMES,
  JUNIOR_LEVEL_OPTIONS,
  JUNIOR_SKILLS,
  getJuniorLevelOption,
  type JuniorGame,
} from "@/data/juniorGames";

// Truyền số sao thực sự được cộng hôm nay xuống màn kết quả để không hiển thị sao "ảo" khi chơi lại.
const JuniorAwardContext = createContext<{ awarded: number; stars: number } | null>(null);

export interface JuniorPlayResult {
  /** Sao thưởng khi hoàn thành (đã gồm 1 sao hoàn thành). */
  stars: number;
  /** Số vòng / cặp thẻ / nhóm món đã hoàn thành. */
  total: number;
  /** Câu mô tả ngắn hiện ở màn kết quả. */
  detailText?: string;
}

export interface JuniorPlayProps {
  level: number;
  onFinish: (result: JuniorPlayResult) => void;
  onReplay: () => void;
  onNextLevel: () => void;
  onChangeLevel: () => void;
  hasNextLevel: boolean;
}

export function JuniorGameSession({
  game,
  children,
  backHref = "/games",
}: {
  game: JuniorGame;
  children: (props: JuniorPlayProps) => ReactNode;
  backHref?: string;
}) {
  const { speak } = useSpeech();
  const totalStars = useAppStore((s) => s.totalStars);
  const lifetimeStars = useAppStore((s) => s.lifetimeStars);
  const gameProgress = useAppStore((s) => s.gameProgress);
  const awardDailyStars = useAppStore((s) => s.awardDailyStars);
  const recordGamePlay = useAppStore((s) => s.recordGamePlay);

  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<"intro" | "play">("intro");
  const [level, setLevel] = useState(1);
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [showGuide, setShowGuide] = useState(false);
  const [starToast, setStarToast] = useState<number | null>(null);
  const [badgeToast, setBadgeToast] = useState<string | null>(null);
  const [awardInfo, setAwardInfo] = useState<{ awarded: number; stars: number } | null>(null);
  const [runId, setRunId] = useState(0);
  // Lượt chơi (runId) đã được ghi kết quả, để không cộng sao 2 lần.
  const [recordedRun, setRecordedRun] = useState(-1);
  const starTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const badgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoPicked = useRef(false);

  useEffect(() => {
    return () => {
      if (starTimerRef.current) clearTimeout(starTimerRef.current);
      if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
    };
  }, []);

  useEffect(() => setMounted(true), []);

  // Gợi ý mức tiếp theo dựa trên tiến trình đã lưu (chỉ chọn 1 lần sau khi mount).
  useEffect(() => {
    if (!mounted || autoPicked.current) return;
    autoPicked.current = true;
    const saved = useAppStore.getState().gameProgress || {};
    let nextLevel = 1;
    for (const lv of [1, 2, 3]) {
      if ((saved[`${game.id}:${lv}`]?.completed || 0) > 0) {
        nextLevel = Math.min(3, lv + 1);
      }
    }
    setSelectedLevel(nextLevel);
  }, [mounted, game.id]);

  const startAt = useCallback((lv: number) => {
    playSFX("tap");
    setLevel(lv);
    setRunId((n) => n + 1);
    setPhase("play");
  }, []);

  const handleFinish = useCallback(
    (result: JuniorPlayResult) => {
      if (recordedRun === runId) return;
      setRecordedRun(runId);
      const before = useAppStore.getState().unlockedBadges || [];
      // Mỗi mức mỗi trò chỉ cộng sao 1 lần/ngày; vẫn ghi thống kê lượt chơi đầy đủ.
      const awarded = awardDailyStars(`game:${game.id}:${level}`, result.stars);
      recordGamePlay(game.id, level, result.stars, true);
      setAwardInfo({ awarded, stars: result.stars });
      if (awarded > 0) {
        setStarToast(awarded);
        if (starTimerRef.current) clearTimeout(starTimerRef.current);
        starTimerRef.current = setTimeout(() => setStarToast(null), 3000);
      }
      const newBadgeId = (useAppStore.getState().unlockedBadges || []).find(
        (id) => !before.includes(id)
      );
      if (newBadgeId) {
        const badge = ALL_BADGES.find((b) => b.id === newBadgeId);
        setBadgeToast(
          badge ? `${badge.emoji} Mở khóa huy hiệu: ${badge.title}!` : "🎉 Mở khóa huy hiệu mới!"
        );
        if (badgeTimerRef.current) clearTimeout(badgeTimerRef.current);
        badgeTimerRef.current = setTimeout(() => setBadgeToast(null), 3500);
        speakCheer("Chúc mừng bé nhận được huy hiệu mới!");
      }
    },
    [awardDailyStars, recordGamePlay, game.id, level, recordedRun, runId]
  );

  const onReplay = useCallback(() => {
    playSFX("tap");
    setRunId((n) => n + 1);
  }, []);

  const onNextLevel = useCallback(() => {
    if (level < 3) {
      startAt(level + 1);
    } else {
      setPhase("intro");
    }
  }, [level, startAt]);

  const onChangeLevel = useCallback(() => {
    playSFX("tap");
    setSelectedLevel(level);
    setPhase("intro");
  }, [level]);

  const progressFor = useCallback(
    (lv: number) => (gameProgress || {})[`${game.id}:${lv}`],
    [gameProgress, game.id]
  );

  if (phase === "play") {
    return (
      <div key={`${level}-${runId}`}>
        <JuniorAwardContext.Provider value={awardInfo}>
          {children({
            level,
            onFinish: handleFinish,
            onReplay,
            onNextLevel,
            onChangeLevel,
            hasNextLevel: level < 3,
          })}
        </JuniorAwardContext.Provider>
        <AnimatePresence>
          {starToast !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.6, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -12 }}
              className="fixed top-16 left-1/2 -translate-x-1/2 z-[1200] px-5 py-2 rounded-full bg-amber-400 text-amber-950 font-extrabold text-lg shadow-xl"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              +{starToast}⭐
            </motion.div>
          )}
        </AnimatePresence>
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
      </div>
    );
  }

  const skill = JUNIOR_SKILLS.find((s) => s.id === game.skill) ?? JUNIOR_SKILLS[0];
  const completedLevels = JUNIOR_LEVEL_OPTIONS.filter(
    (lv) => (progressFor(lv.level)?.completed || 0) > 0
  ).length;

  return (
    <div className="min-h-dvh flex flex-col">
      <div className="pt-3 sm:pt-5 pb-2 px-5 relative z-10 flex items-center justify-between max-w-2xl mx-auto w-full">
        <BackButton label="Khu Vui Chơi" href={backHref} />
        <div className="flex items-center gap-2">
          <div
            className="glass-card px-3 py-1.5 text-sm font-bold flex items-center gap-1"
            title="Tổng sao đã tích lũy (dùng để mở khóa)"
          >
            <span aria-hidden>🏆</span>
            <span style={{ color: "var(--color-primary)", fontFamily: "var(--font-heading)" }}>
              {mounted ? lifetimeStars : 0}
            </span>
          </div>
          <div className="glass-card px-3 py-1.5 text-sm font-bold flex items-center gap-1">
            <span aria-hidden>⭐</span>
            <span style={{ color: "var(--color-primary)", fontFamily: "var(--font-heading)" }}>
              {mounted ? totalStars : 0}
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pb-10 relative z-10 w-full max-w-xl mx-auto">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-5 sm:p-6 rounded-3xl border-2 w-full text-center"
          style={{ borderColor: `${game.color}33` }}
        >
          <div
            className={`w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-3xl flex items-center justify-center text-6xl sm:text-7xl shadow-sm ${game.bg}`}
            aria-hidden
          >
            {game.emoji}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
            <span className="text-sm font-bold px-3 py-1 rounded-full bg-white/80" style={{ color: game.color }}>
              {skill.emoji} {skill.label}
            </span>
            <span className="text-sm font-bold px-3 py-1 rounded-full bg-pink-100 text-pink-700">👶 3-5 tuổi</span>
            {game.isNew && (
              <span className="text-sm font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-800">✨ Mới</span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight mt-2" style={{ fontFamily: "var(--font-heading)" }}>
            {game.title}
          </h1>
          <p className="text-sm sm:text-base text-text-light mt-1">{game.desc}</p>

          {/* Chọn mức gọn nhẹ, mức phù hợp đã được chọn sẵn */}
          <div className="mt-5 grid grid-cols-3 gap-2" role="group" aria-label="Chọn mức chơi">
            {JUNIOR_LEVEL_OPTIONS.map((opt) => {
              const p = progressFor(opt.level);
              const active = selectedLevel === opt.level;
              return (
                <motion.button
                  key={opt.level}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  aria-pressed={active}
                  onClick={() => {
                    playSFX("tap");
                    setSelectedLevel(opt.level);
                  }}
                  className={[
                    "relative rounded-2xl border-2 px-2 py-2.5 text-center transition-all min-h-[64px] flex flex-col items-center justify-center",
                    active ? "bg-white shadow-md" : "bg-white/60 hover:bg-white/85",
                  ].join(" ")}
                  style={{ borderColor: active ? game.color : "rgba(255,255,255,0.8)" }}
                >
                  <span className="text-xl block" aria-hidden>{opt.emoji}</span>
                  <span className="block text-sm font-extrabold" style={{ fontFamily: "var(--font-heading)" }}>
                    {opt.label}
                  </span>
                  {p && <span className="block text-sm font-bold" style={{ color: game.color }}>✓</span>}
                </motion.button>
              );
            })}
          </div>
          <p className="text-sm text-text-light mt-2">
            Mức đã gợi ý: {getJuniorLevelOption(selectedLevel).label} · 🏅 {completedLevels}/3 mức
          </p>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => startAt(selectedLevel)}
            className="w-full min-h-[60px] mt-4 rounded-2xl text-white font-extrabold text-xl shadow-lg flex items-center justify-center gap-2"
            style={{ background: "linear-gradient(135deg, #FF6B9D, #C084FC)", fontFamily: "var(--font-heading)" }}
          >
            Chơi ngay ▶
          </motion.button>

          {/* Hướng dẫn & gợi ý cho ba mẹ: thu gọn, không chặn lượt chơi */}
          <div className="mt-3">
            <button
              type="button"
              onClick={() => {
                playSFX("tap");
                setShowGuide((v) => !v);
              }}
              className="w-full min-h-[44px] rounded-2xl bg-white/70 border border-white/80 text-sm font-bold text-text-light px-4 flex items-center justify-center gap-1.5"
            >
              {showGuide ? "Ẩn hướng dẫn ▲" : "📖 Hướng dẫn & gợi ý cho ba mẹ ▼"}
            </button>
            <AnimatePresence>
              {showGuide && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-2 rounded-2xl bg-white/70 p-3 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-extrabold" style={{ fontFamily: "var(--font-heading)" }}>🧭 Cách chơi</h2>
                      <span className="text-sm font-bold text-text-light">⏱ {game.minutes}</span>
                    </div>
                    <ol className="mt-2 space-y-1.5">
                      {game.howTo.map((step, i) => (
                        <li key={step} className="flex items-start gap-2 text-sm text-text-light">
                          <span
                            className="w-6 h-6 rounded-full text-white text-sm font-black flex items-center justify-center shrink-0"
                            style={{ background: game.color }}
                            aria-hidden
                          >
                            {i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                    <button
                      type="button"
                      onClick={() => {
                        playSFX("tap");
                        speak(`${game.title}. ${game.howTo.join(" ")}`, "vi-VN");
                      }}
                      className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white border border-white/80 text-sm font-bold text-text-light min-h-[44px]"
                    >
                      🔊 Nghe hướng dẫn
                    </button>
                    <p className="text-sm text-amber-900 mt-3">
                      <span className="font-extrabold">👨‍👩‍👧 Gợi ý cho ba mẹ: </span>
                      {game.tip}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>
      </div>
    </div>
  );
}

export function JuniorGameResult({
  title,
  emoji,
  stars,
  total,
  detailText,
  level,
  hasNextLevel,
  onReplay,
  onNextLevel,
  onChangeLevel,
  backHref = "/games",
  heading,
}: {
  title: string;
  emoji: string;
  stars: number;
  total: number;
  detailText?: string;
  level: number;
  hasNextLevel: boolean;
  onReplay: () => void;
  onNextLevel: () => void;
  onChangeLevel: () => void;
  backHref?: string;
  /** Tiêu đề động viên ở màn kết quả (mặc định "Hoàn thành rồi! 🎉"). */
  heading?: string;
}) {
  const router = useRouter();
  const { pieces, fire } = useConfetti();
  const awardInfo = useContext(JuniorAwardContext);
  const displayStars = awardInfo ? awardInfo.awarded : stars;
  const levelOption = getJuniorLevelOption(level);

  useEffect(() => {
    fire();
    playSFX("cheer");
  }, [fire]);

  return (
    <JuniorGameShell title={title} emoji={emoji} backHref={backHref} earnedStars={stars} backLabel="Khu Vui Chơi">
      <ConfettiOverlay pieces={pieces} />
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-6">
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 14 }}
          className="text-7xl"
          aria-hidden
        >
          🏆
        </motion.div>
        <h2 className="text-2xl sm:text-3xl font-extrabold" style={{ fontFamily: "var(--font-heading)" }}>
          {heading ?? "Hoàn thành rồi! 🎉"}
        </h2>
        <p className="text-sm sm:text-base text-text-light max-w-md">
          {detailText ?? `Bé đã hoàn thành ${total} vòng ở mức ${levelOption.label}.`}
        </p>
        <div className="flex items-center gap-2 px-5 py-2 rounded-full bg-amber-100 text-amber-900 font-extrabold text-xl">
          <span aria-hidden>⭐</span>
          <span>+{displayStars}</span>
        </div>
        <p className="text-sm text-text-light">
          {displayStars > 0
            ? "Sao đã được cộng vào tổng điểm của bé."
            : "Bé đã nhận sao của mức này hôm nay rồi, chơi thêm để giỏi hơn nhé!"}
        </p>

        <div className="w-full max-w-md flex flex-col gap-2.5 mt-2">
          {hasNextLevel && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={onNextLevel}
              className="w-full min-h-[52px] rounded-2xl text-white font-bold shadow-md"
              style={{ background: "linear-gradient(135deg, #34D399, #10B981)", fontFamily: "var(--font-heading)" }}
            >
              Thử mức tiếp theo →
            </motion.button>
          )}
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onReplay}
            className="w-full min-h-[52px] rounded-2xl text-white font-bold shadow-md"
            style={{ background: "linear-gradient(135deg, #FF6B9D, #C084FC)", fontFamily: "var(--font-heading)" }}
          >
            Chơi lại 🔄
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => { playSFX("tap"); router.push(backHref); }}
            className="w-full min-h-[52px] rounded-2xl glass-card font-bold"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            Về Khu Vui Chơi
          </motion.button>
          <button
            type="button"
            onClick={onChangeLevel}
            className="text-sm font-bold text-text-light underline underline-offset-2 min-h-[44px]"
          >
            Đổi mức chơi
          </button>
        </div>
      </div>
    </JuniorGameShell>
  );
}

/** Tiện ích tra cứu game theo id (dùng khi cần metadata ở trang con). */
export function getJuniorGame(id: string): JuniorGame {
  return JUNIOR_GAMES.find((g) => g.id === id) ?? JUNIOR_GAMES[0];
}
