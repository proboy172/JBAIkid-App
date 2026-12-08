"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { JuniorGameShell } from "@/components/junior/JuniorGameShell";
import { JuniorGameResult, type JuniorPlayProps } from "@/components/junior/JuniorGameSession";
import { useSpeech } from "@/hooks/useSpeech";
import { playSFX } from "@/utils/soundEffects";
import { getUniqueJuniorPool, VI_NUMBER_WORDS } from "@/data/juniorGames";

const ROUNDS = 4;
const COUNT_TOPICS = ["animals-basic", "fruits-basic"] as const;

interface CountRound {
  key: string;
  emoji: string;
  labelVi: string;
  n: number;
  choices: number[];
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function buildRound(level: number, roundIndex: number): CountRound {
  const pool = getUniqueJuniorPool(COUNT_TOPICS);
  const item = pool[(roundIndex * 3 + level) % pool.length];
  const range =
    level === 1 ? { min: 1, max: 5 } :
    level === 2 ? { min: 3, max: 8 } :
    { min: 6, max: 10 };

  const n = randomInt(range.min, range.max);
  const candidates = Array.from(
    { length: range.max - range.min + 1 },
    (_, i) => range.min + i
  ).filter((x) => x !== n);
  const distractors = shuffle(candidates).slice(0, 2);
  const choices = shuffle([n, ...distractors]);

  return {
    key: `count-${level}-${roundIndex}-${n}`,
    emoji: item.emoji,
    labelVi: item.vi,
    n,
    choices,
  };
}

export function CalmCountGame({
  level,
  onFinish,
  onReplay,
  onNextLevel,
  onChangeLevel,
  hasNextLevel,
  backHref = "/games",
}: Omit<JuniorPlayProps, "level"> & { level: number; backHref?: string }) {
  const { speak } = useSpeech();
  const [mounted, setMounted] = useState(false);
  const [roundIndex, setRoundIndex] = useState(0);
  const [counted, setCounted] = useState<number[]>([]);
  const [wrongChoice, setWrongChoice] = useState<number | null>(null);
  const [wrongTries, setWrongTries] = useState(0);
  const [solved, setSolved] = useState(false);
  const [earned, setEarned] = useState(0);
  const [finished, setFinished] = useState(false);

  const round = useMemo(() => buildRound(level, roundIndex), [level, roundIndex]);
  const allCounted = counted.length >= round.n;

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!mounted || finished) return;
    const t = setTimeout(
      () => speak("Chạm từng món để đếm. Đếm hết rồi chọn con số đúng nhé.", "vi-VN"),
      250
    );
    return () => clearTimeout(t);
  }, [mounted, finished, roundIndex, speak]);

  const handleCount = useCallback(
    (index: number) => {
      if (solved || counted.includes(index)) return;
      const nextCount = counted.length + 1;
      playSFX("pop");
      setCounted((prev) => [...prev, index]);
      speak(VI_NUMBER_WORDS[nextCount] ?? String(nextCount), "vi-VN");
      if (nextCount >= round.n) {
        window.setTimeout(() => speak("Đếm xong rồi! Có tất cả mấy?", "vi-VN"), 450);
      }
    },
    [solved, counted, round.n, speak]
  );

  const resetCount = useCallback(() => {
    playSFX("tap");
    setCounted([]);
    setWrongTries(0);
    speak("Đếm lại từ đầu nhé.", "vi-VN");
  }, [speak]);

  const handleChoice = useCallback(
    (value: number) => {
      if (solved) return;
      if (value === round.n) {
        playSFX("correct");
        setSolved(true);
        setEarned((e) => e + 1);
        speak(`Đúng rồi! Có ${VI_NUMBER_WORDS[round.n]}, ${round.n} ${round.labelVi}.`, "vi-VN");
      } else {
        playSFX("boop");
        setWrongChoice(value);
        setWrongTries((n) => n + 1);
        speak("Chưa đúng, đếm lại rồi thử nhé.", "vi-VN");
        window.setTimeout(() => setWrongChoice(null), 500);
      }
    },
    [solved, round.n, round.labelVi, speak]
  );

  const goNext = useCallback(() => {
    if (!solved) return;
    playSFX("tap");
    if (roundIndex + 1 >= ROUNDS) {
      const stars = earned + 1;
      onFinish({
        stars,
        total: ROUNDS,
        detailText: `Bé đã đếm đúng ${ROUNDS} lượt và nhận ${stars} ⭐.`,
      });
      setFinished(true);
    } else {
      setRoundIndex((i) => i + 1);
      setCounted([]);
      setSolved(false);
      setWrongChoice(null);
      setWrongTries(0);
    }
  }, [solved, roundIndex, earned, onFinish]);

  if (finished) {
    return (
      <JuniorGameResult
        title="Đếm Số 1-10"
        emoji="🔢"
        stars={earned + 1}
        total={ROUNDS}
        detailText={`Bé đã đếm đúng ${ROUNDS} lượt và nhận ${earned + 1} ⭐.`}
        level={level}
        hasNextLevel={hasNextLevel}
        onReplay={onReplay}
        onNextLevel={onNextLevel}
        onChangeLevel={onChangeLevel}
        backHref={backHref}
      />
    );
  }

  if (!mounted) return null;

  const gridCols =
    round.n <= 3 ? "grid-cols-3" :
    round.n <= 5 ? "grid-cols-3 sm:grid-cols-5" :
    round.n <= 8 ? "grid-cols-4" :
    "grid-cols-5";

  return (
    <JuniorGameShell
      title="Đếm Số 1-10"
      emoji="🔢"
      backHref={backHref}
      promptText="Chạm từng món để đếm. Đếm hết rồi chọn con số đúng nhé."
      progressCurrent={roundIndex + 1}
      progressTotal={ROUNDS}
      earnedStars={earned}
    >
      <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2">
        <p className="text-base sm:text-lg font-bold text-center" style={{ fontFamily: "var(--font-heading)" }}>
          Có tất cả mấy {round.labelVi}?
        </p>

        <div className="w-full max-w-xl glass-card rounded-3xl p-3 sm:p-4">
          <div className={`grid ${gridCols} gap-2 sm:gap-3 place-items-center`}>
            {Array.from({ length: round.n }).map((_, index) => {
              const order = counted.indexOf(index);
              const isCounted = order >= 0;
              return (
                <motion.button
                  key={index}
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleCount(index)}
                  disabled={isCounted || solved}
                  aria-label={isCounted ? `${round.labelVi} thứ ${order + 1}` : `Chạm để đếm ${round.labelVi}`}
                  className={[
                    "relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center transition-all",
                    isCounted ? "bg-emerald-50 border-2 border-emerald-300" : "bg-white/80 border-2 border-white/80 hover:border-amber-300",
                  ].join(" ")}
                >
                  <span className="text-3xl sm:text-4xl" aria-hidden>{round.emoji}</span>
                  {isCounted && (
                    <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-emerald-500 text-white text-xs font-black flex items-center justify-center shadow" aria-hidden>
                      {order + 1}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
          <div className="flex items-center justify-center gap-2 mt-3 min-h-[36px]">
            {counted.length > 0 && !solved ? (
              <button
                type="button"
                onClick={resetCount}
                className="text-xs font-bold text-text-light px-3 py-1.5 rounded-full bg-white/80 min-h-[36px]"
              >
                🔄 Đếm lại
              </button>
            ) : (
              <span className="text-xs text-text-light">Chạm từng món để đếm nhé 👆</span>
            )}
          </div>
        </div>

        <div className="w-full max-w-xl min-h-[132px] flex flex-col items-center justify-center gap-2">
          {allCounted ? (
            <>
              <p className="text-sm font-bold text-emerald-700">Đếm xong rồi! Chọn con số đúng nhé 👇</p>
              <div className="grid grid-cols-3 gap-2.5 w-full max-w-md">
                <AnimatePresence>
                  {round.choices.map((value) => {
                    const wrong = wrongChoice === value;
                    const correct = solved && value === round.n;
                    // Gợi ý sau 2 lần chọn sai: tô xanh số đúng.
                    const hint = !solved && !wrong && wrongTries >= 2 && value === round.n;
                    return (
                      <motion.button
                        key={value}
                        type="button"
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: hint ? 1.06 : 1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleChoice(value)}
                        disabled={solved}
                        aria-label={`Số ${value}`}
                        className={[
                          "relative rounded-3xl border-2 min-h-[76px] flex flex-col items-center justify-center bg-white/90 shadow-sm",
                          correct || hint ? "border-emerald-400 bg-emerald-50 ring-4 ring-emerald-200" :
                          wrong ? "border-amber-400 bg-amber-50" : "border-white/80 hover:border-amber-300",
                        ].join(" ")}
                      >
                        <span className="text-3xl sm:text-4xl font-extrabold" style={{ fontFamily: "var(--font-heading)", color: "#D97706" }}>
                          {value}
                        </span>
                        <span className="text-[11px] font-bold text-text-light">{VI_NUMBER_WORDS[value]}</span>
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <p className="text-sm text-text-light text-center">
              Đã đếm {counted.length}/{round.n}
            </p>
          )}
        </div>

        <div className="min-h-[52px] flex items-center justify-center">
          {solved ? (
            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              whileTap={{ scale: 0.96 }}
              onClick={goNext}
              className="px-7 py-3 rounded-2xl text-white font-bold shadow-md min-h-[52px]"
              style={{ background: "linear-gradient(135deg, #34D399, #10B981)", fontFamily: "var(--font-heading)" }}
            >
              {roundIndex + 1 >= ROUNDS ? "Xem kết quả 🎉" : "Tiếp theo →"}
            </motion.button>
          ) : (
            <span className="text-sm text-text-light">
              {allCounted ? "Chạm con số đúng nhé 👆" : "Đếm cùng giọng đọc nhé 🎧"}
            </span>
          )}
        </div>
      </div>
    </JuniorGameShell>
  );
}
