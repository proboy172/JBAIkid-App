"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { JuniorGameShell } from "@/components/junior/JuniorGameShell";
import { JuniorGameResult, type JuniorPlayProps } from "@/components/junior/JuniorGameSession";
import { useSpeech } from "@/hooks/useSpeech";
import { playSFX } from "@/utils/soundEffects";
import { COLOR_HEX, getJuniorTopicItems } from "@/data/juniorGames";

const ROUNDS = 4;

type ShapeKind = "circle" | "square" | "triangle" | "star" | "heart" | "hexagon";
const SHAPES: ShapeKind[] = ["circle", "square", "triangle", "star", "heart", "hexagon"];

interface ColorTile {
  id: string;
  colorVi: string;
  hex: string;
  shape: ShapeKind;
}

interface ColorRound {
  key: string;
  targetVi: string;
  targetHex: string;
  tiles: ColorTile[];
  targetCount: number;
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function buildRound(level: number, roundIndex: number): ColorRound {
  const all = getJuniorTopicItems("colors-basic").filter((c) => COLOR_HEX[c.vi]);
  const palette = level === 1
    ? all.filter((c) => ["Màu đỏ", "Màu xanh dương", "Màu vàng", "Màu xanh lá", "Màu hồng", "Màu cam"].includes(c.vi))
    : level === 2
      ? all.slice(0, 8)
      : all;

  const target = palette[(roundIndex * 2 + level) % palette.length];
  const targetCount = level === 1 ? 2 : 3;
  const tileCount = level === 1 ? 6 : level === 2 ? 9 : 12;
  const others = palette.filter((c) => c.vi !== target.vi);

  const tiles: ColorTile[] = [];
  for (let i = 0; i < targetCount; i++) {
    tiles.push({
      id: `r${roundIndex}-t${i}`,
      colorVi: target.vi,
      hex: COLOR_HEX[target.vi],
      shape: SHAPES[(roundIndex + i) % SHAPES.length],
    });
  }
  for (let i = 0; tiles.length < tileCount; i++) {
    const color = others[i % others.length];
    tiles.push({
      id: `r${roundIndex}-d${i}`,
      colorVi: color.vi,
      hex: COLOR_HEX[color.vi],
      shape: SHAPES[(roundIndex + i + 2) % SHAPES.length],
    });
  }

  return {
    key: `color-${level}-${roundIndex}`,
    targetVi: target.vi,
    targetHex: COLOR_HEX[target.vi],
    tiles: shuffle(tiles),
    targetCount,
  };
}

function ColorShape({ shape, hex, className = "" }: { shape: ShapeKind; hex: string; className?: string }) {
  const stroke = hex === "#F8FAFC" ? "#CBD5E1" : "#FFFFFF";
  const common = { fill: hex, stroke, strokeWidth: 5, strokeLinejoin: "round" as const };

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {shape === "circle" && <circle cx="50" cy="50" r="41" {...common} />}
      {shape === "square" && <rect x="11" y="11" width="78" height="78" rx="15" {...common} />}
      {shape === "triangle" && <polygon points="50,9 91,89 9,89" {...common} />}
      {shape === "star" && <polygon points="50,7 61,37 94,37 67,56 78,88 50,68 22,88 33,56 6,37 39,37" {...common} />}
      {shape === "heart" && (
        <path
          d="M50 88 C18 64 8 45 20 29 C31 14 46 20 50 32 C54 20 69 14 80 29 C92 45 82 64 50 88 Z"
          {...common}
        />
      )}
      {shape === "hexagon" && <polygon points="50,7 87,28 87,72 50,93 13,72 13,28" {...common} />}
    </svg>
  );
}

export function CalmColorHuntGame({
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
  const [found, setFound] = useState<string[]>([]);
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [wrongTries, setWrongTries] = useState(0);
  const [solved, setSolved] = useState(false);
  const [earned, setEarned] = useState(0);
  const [finished, setFinished] = useState(false);

  const round = useMemo(() => buildRound(level, roundIndex), [level, roundIndex]);
  const allFound = found.length >= round.targetCount;

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!mounted || finished) return;
    const t = setTimeout(
      () => speak(`Tìm tất cả hình có ${round.targetVi.toLowerCase()}.`, "vi-VN"),
      250
    );
    return () => clearTimeout(t);
  }, [mounted, finished, roundIndex, round.targetVi, speak]);

  const handleTile = useCallback(
    (tile: ColorTile) => {
      if (solved || found.includes(tile.id)) return;
      if (tile.colorVi === round.targetVi) {
        playSFX("pop");
        const nextFound = [...found, tile.id];
        setFound(nextFound);
        setWrongTries(0);
        speak(`Đúng rồi, ${round.targetVi.toLowerCase()}.`, "vi-VN");
        if (nextFound.length >= round.targetCount) {
          playSFX("correct");
          setSolved(true);
          setEarned((e) => e + 1);
          speak("Tìm đủ rồi! Giỏi quá!", "vi-VN");
        }
      } else {
        playSFX("boop");
        setWrongId(tile.id);
        setWrongTries((n) => n + 1);
        speak("Hình này khác màu, tìm tiếp nhé.", "vi-VN");
        window.setTimeout(() => setWrongId(null), 500);
      }
    },
    [solved, found, round.targetVi, round.targetCount, speak]
  );

  const goNext = useCallback(() => {
    if (!solved) return;
    playSFX("tap");
    if (roundIndex + 1 >= ROUNDS) {
      const stars = earned + 1;
      onFinish({
        stars,
        total: ROUNDS,
        detailText: `Bé đã tìm đúng ${ROUNDS} lượt màu và nhận ${stars} ⭐.`,
      });
      setFinished(true);
    } else {
      setRoundIndex((i) => i + 1);
      setFound([]);
      setSolved(false);
      setWrongId(null);
      setWrongTries(0);
    }
  }, [solved, roundIndex, earned, onFinish]);

  if (finished) {
    return (
      <JuniorGameResult
        title="Săn Màu Sắc"
        emoji="🎨"
        stars={earned + 1}
        total={ROUNDS}
        detailText={`Bé đã tìm đúng ${ROUNDS} lượt màu và nhận ${earned + 1} ⭐.`}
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

  const gridCols = round.tiles.length <= 6 ? "grid-cols-3" : "grid-cols-3 sm:grid-cols-4";

  return (
    <JuniorGameShell
      title="Săn Màu Sắc"
      emoji="🎨"
      backHref={backHref}
      promptText={`Tìm tất cả hình có ${round.targetVi.toLowerCase()}.`}
      progressCurrent={roundIndex + 1}
      progressTotal={ROUNDS}
      earnedStars={earned}
    >
      <div className="flex-1 flex flex-col items-center justify-center gap-3 py-2">
        <div className="flex items-center gap-3 px-4 py-2 rounded-3xl bg-white/85 border-2 border-white/80 shadow-sm">
          <div
            className="w-10 h-10 rounded-full border-2 border-slate-300 shadow-inner shrink-0"
            style={{ background: round.targetHex }}
            aria-hidden
          />
          <div>
            <p className="text-sm sm:text-base font-extrabold" style={{ fontFamily: "var(--font-heading)" }}>
              Tìm tất cả hình {round.targetVi.toLowerCase()}
            </p>
            <p className="text-[11px] font-bold text-text-light">
              Đã tìm {found.length}/{round.targetCount} hình
            </p>
          </div>
        </div>

        <div className={`w-full max-w-xl grid ${gridCols} gap-2 sm:gap-3`}>
          {round.tiles.map((tile) => {
            const isFound = found.includes(tile.id);
            const isWrong = wrongId === tile.id;
            // Gợi ý sau 2 lần chạm sai: làm nổi các hình đúng màu còn lại.
            const hint = !solved && !isFound && wrongTries >= 2 && tile.colorVi === round.targetVi;
            return (
              <motion.button
                key={tile.id}
                type="button"
                whileTap={{ scale: 0.92 }}
                animate={hint ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                transition={hint ? { repeat: Infinity, duration: 0.9 } : undefined}
                onClick={() => handleTile(tile)}
                disabled={solved || isFound}
                aria-label={`Hình ${tile.shape} màu ${tile.colorVi.replace("Màu ", "")}`}
                className={[
                  "relative aspect-square rounded-3xl flex items-center justify-center transition-all border-2 min-h-[76px]",
                  isFound ? "bg-emerald-50 border-emerald-300" : "bg-slate-100 border-slate-200 hover:bg-white",
                  isWrong ? "border-amber-400 bg-amber-50" : "",
                  hint ? "border-emerald-400 ring-4 ring-emerald-200" : "",
                ].join(" ")}
              >
                <ColorShape shape={tile.shape} hex={tile.hex} className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-sm" />
                {isFound && (
                  <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-emerald-500 text-white text-xs font-black flex items-center justify-center shadow" aria-hidden>
                    ✓
                  </span>
                )}
              </motion.button>
            );
          })}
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
              {allFound ? "Tìm đủ rồi! 🎉" : "Chạm vào hình đúng màu nhé 👆"}
            </span>
          )}
        </div>
      </div>
    </JuniorGameShell>
  );
}
