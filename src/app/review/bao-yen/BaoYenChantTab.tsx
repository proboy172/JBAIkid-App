"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Play, Square, Volume2 } from "lucide-react";
import {
  BAO_YEN_CHANT_LINES,
  type BaoYenChantLine,
} from "@/data/baoYenReview";
import { useSpeech } from "@/hooks/useSpeech";
import { playSFX } from "@/utils/soundEffects";

interface BaoYenChantTabProps {
  onPracticeWord: (wordId: string) => void;
}

const FULL_CHANT_TEXT = BAO_YEN_CHANT_LINES.map((line) => line.en).join(" ");

export default function BaoYenChantTab({ onPracticeWord }: BaoYenChantTabProps) {
  const { speak } = useSpeech();
  const [activeId, setActiveId] = useState<string | null>(null);

  // Dừng giọng đọc khi bé chuyển sang phần khác
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // bỏ qua lỗi trình duyệt cũ
        }
      }
    };
  }, []);

  const handleLineTap = (line: BaoYenChantLine) => {
    playSFX("pop");
    setActiveId(line.id);
    speak(line.en, "en-US");
    if (line.wordId) onPracticeWord(line.wordId);
  };

  const handlePlayAll = () => {
    playSFX("star");
    setActiveId(null);
    speak(FULL_CHANT_TEXT, "en-US", 0.8);
  };

  const handleStop = () => {
    playSFX("tap");
    setActiveId(null);
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // bỏ qua lỗi trình duyệt cũ
      }
    }
  };

  return (
    <section aria-label="Bài chant Scratch and Sniff Bear">
      <div className="glass-card p-4 sm:p-5 border-2 border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-white/80 to-rose-50/80">
        <div className="flex items-start gap-3">
          <motion.span
            animate={{ rotate: [0, -7, 7, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            className="text-4xl sm:text-5xl shrink-0 select-none"
            aria-hidden
          >
            🐻
          </motion.span>
          <div className="flex-1 min-w-0">
            <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
              🎵 Luyện chant theo từ vựng của trường
            </span>
            <h2
              className="text-xl sm:text-2xl font-black mt-1 leading-tight"
              style={{ fontFamily: "var(--font-heading)", color: "#B45309" }}
            >
              Scratch and Sniff Bear
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-semibold mt-1.5 leading-relaxed">
              Mình vừa đọc chant vừa làm động tác cùng chú gấu nhé! Bấm từng câu để nghe cô đọc mẫu,
              hoặc nghe cả bài rồi bắt chước theo.
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={handlePlayAll}
                className="px-4 py-2.5 rounded-2xl text-white text-sm font-extrabold shadow-md flex items-center gap-1.5 cursor-pointer"
                style={{
                  background: "linear-gradient(135deg, #F59E0B, #F97316)",
                  fontFamily: "var(--font-heading)",
                }}
              >
                <Play size={16} fill="currentColor" /> Nghe cả bài
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={handleStop}
                className="px-4 py-2.5 rounded-2xl bg-white/90 border border-amber-200 text-amber-700 text-sm font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Square size={13} fill="currentColor" /> Dừng
              </motion.button>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-amber-800/80 font-medium mt-3 leading-relaxed">
          📝 Lời chant được biên soạn theo 13 từ hành động cô gửi để Bảo Yến luyện nói và làm động
          tác tại nhà. Bố mẹ có thể linh hoạt đổi động tác minh họa cho bé nhé!
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
        {BAO_YEN_CHANT_LINES.map((line, index) => {
          const active = activeId === line.id;
          return (
            <motion.button
              key={line.id}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => handleLineTap(line)}
              aria-label={`Nghe câu ${index + 1}: ${line.en}`}
              className={`flex items-center gap-2.5 sm:gap-3 rounded-2xl px-3 py-2.5 sm:px-3.5 sm:py-3 text-left border-2 transition-all cursor-pointer ${
                active
                  ? "bg-amber-50 border-amber-400 shadow-md"
                  : "glass-card border-white/70 hover:border-amber-200"
              }`}
            >
              <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/85 text-[10px] sm:text-[11px] font-black text-amber-600 flex items-center justify-center shrink-0 shadow-sm">
                {index + 1}
              </span>
              <motion.span
                key={active ? `${line.id}-active` : line.id}
                initial={active ? { scale: 1 } : false}
                animate={active ? { scale: [1, 1.22, 1], rotate: [0, -8, 8, 0] } : { scale: 1 }}
                transition={{ duration: 0.5 }}
                className="text-3xl shrink-0 select-none"
                aria-hidden
              >
                {line.emoji}
              </motion.span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm sm:text-base font-extrabold text-slate-800 leading-snug">
                  {line.en}
                </span>
                <span className="block text-[11px] sm:text-xs text-text-light font-semibold mt-0.5">
                  {line.vi}
                </span>
              </span>
              <Volume2
                size={17}
                className={`shrink-0 ${active ? "text-amber-500" : "text-slate-300"}`}
                aria-hidden
              />
            </motion.button>
          );
        })}
      </div>

      <p className="text-[11px] sm:text-xs text-text-light font-semibold mt-3 leading-relaxed">
        🤸 Bố mẹ làm mẫu thật biểu cảm: ngáp, vươn vai, ngửi, nhảy lò cò... Bé sẽ nhớ từ nhanh hơn
        khi vừa nói vừa vận động đấy ạ!
      </p>
    </section>
  );
}
