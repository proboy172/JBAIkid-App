"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import BackButton from "@/components/layout/BackButton";
import { ConfettiOverlay } from "@/components/shared/ConfettiOverlay";
import { JuniorGameShell } from "@/components/junior/JuniorGameShell";
import { useSpeech } from "@/hooks/useSpeech";
import { useConfetti } from "@/hooks/useConfetti";
import { playSFX } from "@/utils/soundEffects";
import { useAppStore } from "@/stores/appStore";
import {
  JUNIOR_GAMES,
  JUNIOR_LEVEL_OPTIONS,
  JUNIOR_SKILLS,
  getJuniorLevelOption,
  type JuniorGame,
} from "@/data/juniorGames";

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
  const gameProgress = useAppStore((s) => s.gameProgress);
  const addStars = useAppStore((s) => s.addStars);
  const recordGamePlay = useAppStore((s) => s.recordGamePlay);

  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<"intro" | "play">("intro");
  const [level, setLevel] = useState(1);
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [runId, setRunId] = useState(0);
  // Lượt chơi (runId) đã được ghi kết quả, để không cộng sao 2 lần.
  const [recordedRun, setRecordedRun] = useState(-1);
  const autoPicked = useRef(false);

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
      addStars(result.stars);
      recordGamePlay(game.id, level, result.stars, true);
    },
    [addStars, recordGamePlay, game.id, level, recordedRun, runId]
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
        {children({
          level,
          onFinish: handleFinish,
          onReplay,
          onNextLevel,
          onChangeLevel,
          hasNextLevel: level < 3,
        })}
      </div>
    );
  }

  const skill = JUNIOR_SKILLS.find((s) => s.id === game.skill) ?? JUNIOR_SKILLS[0];
  const selectedProgress = progressFor(selectedLevel);
  const completedLevels = JUNIOR_LEVEL_OPTIONS.filter(
    (lv) => (progressFor(lv.level)?.completed || 0) > 0
  ).length;

  return (
    <div className="min-h-dvh flex flex-col">
      <div className="pt-3 sm:pt-5 pb-2 px-5 relative z-10 flex items-center justify-between max-w-2xl mx-auto w-full">
        <BackButton label="Khu Vui Chơi" href={backHref} />
        <div className="glass-card px-3 py-1 text-sm font-bold flex items-center gap-1">
          <span aria-hidden>⭐</span>
          <span style={{ color: "var(--color-primary)", fontFamily: "var(--font-heading)" }}>
            {mounted ? totalStars : 0}
          </span>
        </div>
      </div>

      <div className="flex-1 px-4 sm:px-6 pb-10 relative z-10 w-full max-w-2xl mx-auto">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 sm:p-5 rounded-3xl border-2"
          style={{ borderColor: `${game.color}33` }}
        >
          <div className="flex items-start gap-3 sm:gap-4">
            <div
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-3xl flex items-center justify-center text-5xl sm:text-6xl shadow-sm shrink-0 ${game.bg}`}
              aria-hidden
            >
              {game.emoji}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/80" style={{ color: game.color }}>
                  {skill.emoji} {skill.label}
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-pink-100 text-pink-700">👶 3-5 tuổi</span>
                {game.isNew && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">✨ Mới</span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold leading-tight" style={{ fontFamily: "var(--font-heading)" }}>
                {game.title}
              </h1>
              <p className="text-sm text-text-light mt-1">{game.desc}</p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-white/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold" style={{ fontFamily: "var(--font-heading)" }}>🧭 Cách chơi</h2>
              <span className="text-[11px] font-bold text-text-light">⏱ {game.minutes}</span>
            </div>
            <ol className="mt-2 space-y-1.5">
              {game.howTo.map((step, i) => (
                <li key={step} className="flex items-start gap-2 text-xs sm:text-sm text-text-light">
                  <span
                    className="w-5 h-5 rounded-full text-white text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: game.color }}
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                playSFX("tap");
                speak(`${game.title}. ${game.howTo.join(" ")}`, "vi-VN");
              }}
              className="mt-3 inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-white border border-white/80 text-xs sm:text-sm font-bold text-text-light min-h-[44px]"
            >
              🔊 Nghe hướng dẫn
            </motion.button>
          </div>
        </motion.section>

        <section className="mt-4">
          <div className="flex items-end justify-between gap-2 mb-2 px-1">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold" style={{ fontFamily: "var(--font-heading)" }}>
                Chọn mức chơi
              </h2>
              <p className="text-[11px] sm:text-xs text-text-light">Mỗi mức có số lựa chọn và thử thách riêng.</p>
            </div>
            <span className="text-[11px] font-bold text-text-light shrink-0">
              🏅 {completedLevels}/3 mức
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Chọn mức chơi">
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
                    "relative rounded-2xl border-2 p-2.5 sm:p-3 text-center transition-all min-h-[112px]",
                    active ? "bg-white shadow-md" : "bg-white/60 hover:bg-white/85",
                  ].join(" ")}
                  style={{ borderColor: active ? game.color : "rgba(255,255,255,0.8)" }}
                >
                  {active && (
                    <span
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full text-white text-xs font-black flex items-center justify-center shadow"
                      style={{ background: game.color }}
                      aria-hidden
                    >
                      ✓
                    </span>
                  )}
                  <span className="text-2xl block" aria-hidden>{opt.emoji}</span>
                  <span className="block text-sm font-extrabold mt-0.5" style={{ fontFamily: "var(--font-heading)" }}>{opt.label}</span>
                  <span className="block text-[10px] font-bold text-text-light">{opt.age}</span>
                  <span className="block text-[10px] text-text-light leading-tight mt-1">{opt.hint}</span>
                  <span className="block mt-1.5 text-[10px] font-bold" style={{ color: game.color }}>
                    {p ? `⭐ ${p.bestStars} · ${p.plays} lần` : "Chưa chơi"}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </section>

        <div className="mt-4 space-y-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => startAt(selectedLevel)}
            className="w-full min-h-[56px] rounded-2xl text-white font-extrabold text-lg shadow-lg flex items-center justify-center gap-2"
            style={{ background: "linear-gradient(135deg, #FF6B9D, #C084FC)", fontFamily: "var(--font-heading)" }}
          >
            Bắt đầu chơi ▶
          </motion.button>
          <p className="text-[11px] text-text-light text-center">
            {selectedProgress
              ? `Mức ${getJuniorLevelOption(selectedLevel).label}: đã chơi ${selectedProgress.plays} lần, nhận ${selectedProgress.starsEarned} ⭐`
              : "Không hẹn giờ, không phạt sai. Bé chơi theo nhịp của mình."}
          </p>
        </div>

        <div className="mt-4 rounded-2xl bg-amber-50/80 border border-amber-200 p-3">
          <p className="text-xs text-amber-900">
            <span className="font-extrabold">👨‍👩‍👧 Gợi ý cho ba mẹ: </span>
            {game.tip}
          </p>
        </div>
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
          <span>+{stars}</span>
        </div>
        <p className="text-[11px] text-text-light">Sao đã được cộng vào tổng điểm của bé.</p>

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
            className="text-xs font-bold text-text-light underline underline-offset-2 min-h-[44px]"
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
