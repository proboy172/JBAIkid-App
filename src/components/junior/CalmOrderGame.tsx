"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { JuniorGameShell, JuniorItemArt } from "@/components/junior/JuniorGameShell";
import { JuniorGameResult, type JuniorPlayResult } from "@/components/junior/JuniorGameSession";
import { useSpeech } from "@/hooks/useSpeech";
import { playSFX } from "@/utils/soundEffects";

export interface OrderItem {
  id: string;
  emoji: string;
  labelVi: string;
  photoUrl?: string;
  illustrationUrl?: string;
}
export interface OrderRound {
  key: string;
  promptText: string;
  /** Các món hiển thị (đã xáo trộn). */
  items: OrderItem[];
  /** Thứ tự đúng (danh sách id). */
  sequence: string[];
}

/**
 * Sắp xếp thứ tự cho trẻ 3-5: không hẹn giờ, không phạt; sau 2 lần sai gợi ý món kế tiếp;
 * không tự chuyển; thưởng cố định; thoát 1 chạm.
 */
export function CalmOrderGame({
  title,
  emoji,
  backHref = "/games",
  rounds,
  level,
  onFinish,
  onReplay,
  onNextLevel,
  onChangeLevel,
  hasNextLevel,
}: {
  title: string;
  emoji: string;
  backHref?: string;
  rounds: OrderRound[];
  level: number;
  onFinish: (result: JuniorPlayResult) => void;
  onReplay: () => void;
  onNextLevel: () => void;
  onChangeLevel: () => void;
  hasNextLevel: boolean;
}) {
  const { speak } = useSpeech();

  const total = rounds.length;
  const [mounted, setMounted] = useState(false);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [wrongTries, setWrongTries] = useState(0);
  const [earned, setEarned] = useState(0);
  const [finished, setFinished] = useState(false);

  const round = rounds[index];
  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!round || finished) return;
    const t = setTimeout(() => speak(round.promptText, "vi-VN"), 250);
    return () => clearTimeout(t);
  }, [round, finished, speak]);

  const expected = round ? round.sequence[picked.length] : undefined;
  const revealed = !solved && wrongTries >= 2;

  const handlePick = useCallback((id: string) => {
    if (!round || solved) return;
    if (picked.includes(id)) return;
    if (id === expected) {
      playSFX("pop");
      const nextPicked = [...picked, id];
      setPicked(nextPicked);
      const label = round.items.find((i) => i.id === id)?.labelVi ?? id;
      speak(label, "vi-VN");
      if (nextPicked.length >= round.sequence.length) {
        playSFX("correct");
        setSolved(true);
        setEarned((e) => e + 1);
        speak("Đúng rồi! Sắp xếp đúng!", "vi-VN");
      }
    } else {
      playSFX("boop");
      speak("Thử lại nhé.", "vi-VN");
      setWrongTries((w) => w + 1);
    }
  }, [round, solved, picked, expected, speak]);

  const goNext = useCallback(() => {
    if (!solved) return;
    playSFX("tap");
    if (index + 1 >= total) {
      const stars = earned + 1;
      onFinish({ stars, total, detailText: `Bé đã sắp xếp đúng ${total} lượt và nhận ${stars} ⭐.` });
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setPicked([]);
      setSolved(false);
      setWrongTries(0);
    }
  }, [solved, index, total, earned, onFinish]);

  if (finished) {
    return (
      <JuniorGameResult
        title={title}
        emoji={emoji}
        stars={earned + 1}
        total={total}
        detailText={`Bé đã sắp xếp đúng ${total} lượt và nhận ${earned + 1} ⭐.`}
        level={level}
        hasNextLevel={hasNextLevel}
        onReplay={onReplay}
        onNextLevel={onNextLevel}
        onChangeLevel={onChangeLevel}
        backHref={backHref}
      />
    );
  }

  if (!mounted || !round) return null;

  return (
    <JuniorGameShell title={title} emoji={emoji} backHref={backHref} promptText={round.promptText} progressCurrent={index + 1} progressTotal={total} earnedStars={earned}>
      <div className="flex-1 flex flex-col items-center justify-center gap-4 py-3">
        <p className="text-base sm:text-lg font-bold text-center" style={{ fontFamily: "var(--font-heading)" }}>{round.promptText}</p>

        {/* Thứ tự đã chọn */}
        <div className="glass-card rounded-2xl px-3 py-2 flex items-center gap-2 min-h-[56px] flex-wrap justify-center w-full max-w-2xl">
          {picked.length === 0 ? <span className="text-sm text-text-light">Chạm theo thứ tự nhé 👆</span> : round.items.filter((i) => picked.includes(i.id)).sort((a, b) => picked.indexOf(a.id) - picked.indexOf(b.id)).map((i, idx) => (
            <span key={i.id} className="px-2 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-sm font-bold">{idx + 1}. {i.emoji} {i.labelVi}</span>
          ))}
        </div>

        {/* Các món */}
        <div className="w-full max-w-2xl grid grid-cols-3 sm:grid-cols-5 gap-3 sm:gap-4">
          {round.items.map((item) => {
            const used = picked.includes(item.id);
            const isNext = revealed && item.id === expected;
            return (
              <motion.button key={item.id} type="button" whileTap={{ scale: 0.95 }} onClick={() => handlePick(item.id)} disabled={solved || used}
                aria-label={item.labelVi}
                className={["relative rounded-3xl p-3 flex flex-col items-center justify-center gap-1.5 bg-white/85 border-2 shadow-sm transition-colors min-h-[110px]",
                  isNext ? "border-emerald-400 bg-emerald-50" : "border-white/70",
                  used ? "opacity-40 cursor-default" : "cursor-pointer hover:border-primary/60 active:scale-95"].join(" ")}>
                {item.illustrationUrl || item.photoUrl ? (
                  <JuniorItemArt
                    emoji={item.emoji}
                    photoUrl={item.photoUrl}
                    illustrationUrl={item.illustrationUrl}
                    alt={item.labelVi}
                    sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                  />
                ) : (
                  <span className="text-4xl sm:text-5xl" aria-hidden>{item.emoji}</span>
                )}
                <span className="text-xs sm:text-sm font-bold text-text-light">{item.labelVi}</span>
                {used && <span className="absolute -top-2 -right-2 bg-emerald-500 text-white text-xs font-black w-6 h-6 rounded-full flex items-center justify-center" aria-hidden>✓</span>}
              </motion.button>
            );
          })}
        </div>

        <div className="min-h-[52px] flex items-center justify-center">
          {solved ? (
            <motion.button initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} whileTap={{ scale: 0.96 }} onClick={goNext}
              className="px-7 py-3 rounded-2xl text-white font-bold shadow-md min-h-[52px]" style={{ background: "linear-gradient(135deg, #34D399, #10B981)", fontFamily: "var(--font-heading)" }}>
              {index + 1 >= total ? "Xem kết quả 🎉" : "Tiếp theo →"}
            </motion.button>
          ) : revealed ? <span className="text-sm font-bold text-emerald-600">Món kế tiếp đang sáng nhé! 💡</span> : <span className="text-sm text-text-light">Sắp xếp theo thứ tự nhé 👆</span>}
        </div>
      </div>
    </JuniorGameShell>
  );
}
