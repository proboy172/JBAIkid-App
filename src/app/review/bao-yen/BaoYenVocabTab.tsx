"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Check, Volume2 } from "lucide-react";
import {
  BAO_YEN_TOTAL_WORDS,
  BAO_YEN_VOCAB,
  BAO_YEN_WORD_GROUPS,
  type BaoYenVocabItem,
  type BaoYenWordGroupId,
} from "@/data/baoYenReview";
import { useSpeech } from "@/hooks/useSpeech";
import { playRealLifeSound, playSFX } from "@/utils/soundEffects";

type VocabFilter = "all" | BaoYenWordGroupId;

const ALL_FILTER = { id: "all" as const, label: "Tất cả", emoji: "✨", accent: "#FF6B9D", soft: "#FFE4EC" };

interface BaoYenVocabTabProps {
  practicedIds: string[];
  onPracticeWord: (wordId: string) => void;
}

export default function BaoYenVocabTab({ practicedIds, onPracticeWord }: BaoYenVocabTabProps) {
  const { speak } = useSpeech();
  const [filter, setFilter] = useState<VocabFilter>("all");
  const [lastSpokenId, setLastSpokenId] = useState<string | null>(null);

  const practicedSet = useMemo(() => new Set(practicedIds), [practicedIds]);

  const filters = useMemo(() => {
    const groups = BAO_YEN_WORD_GROUPS.map((group) => {
      const count = BAO_YEN_VOCAB.filter((word) => word.group === group.id).length;
      return { id: group.id as VocabFilter, label: group.label, emoji: group.emoji, accent: group.accent, soft: group.soft, count };
    });
    return [
      { ...ALL_FILTER, count: BAO_YEN_VOCAB.length },
      ...groups,
    ];
  }, []);

  const filteredWords = useMemo(
    () => (filter === "all" ? BAO_YEN_VOCAB : BAO_YEN_VOCAB.filter((word) => word.group === filter)),
    [filter]
  );

  const handleWordTap = (word: BaoYenVocabItem) => {
    playSFX("pop");
    speak(word.en, "en-US");
    onPracticeWord(word.id);
    setLastSpokenId(word.id);
  };

  const handleRealSound = (event: React.MouseEvent, word: BaoYenVocabItem) => {
    event.stopPropagation();
    playSFX("tap");
    playRealLifeSound(word.soundType, word.soundSrc);
  };

  return (
    <section aria-label="Từ vựng cô giao">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            className="text-lg sm:text-xl font-black text-slate-800"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            🐾 Từ vựng cô giao <span className="text-pink-500">({BAO_YEN_TOTAL_WORDS} từ)</span>
          </h2>
          <p className="text-xs sm:text-sm text-text-light font-semibold mt-1 leading-relaxed">
            Chạm vào từng thẻ để nghe cô đọc và nhắc lại nhé! Thẻ có dấu{" "}
            <span className="text-emerald-600 font-black">✓</span> là Bảo Yến đã luyện rồi.
          </p>
        </div>
      </div>

      {/* Nhóm từ */}
      <div className="flex items-center gap-1.5 sm:flex-wrap mt-3 overflow-x-auto sm:overflow-visible pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Lọc từ vựng theo nhóm">
        {filters.map((item) => {
          const active = filter === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                playSFX("tap");
                setFilter(item.id);
              }}
              className="shrink-0 px-2 py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold flex items-center gap-1 border transition-all cursor-pointer"
              style={
                active
                  ? {
                      backgroundColor: item.accent,
                      color: "#FFFFFF",
                      borderColor: item.accent,
                      boxShadow: `0 4px 12px -4px ${item.accent}99`,
                    }
                  : {
                      backgroundColor: "rgba(255,255,255,0.78)",
                      color: "#475569",
                      borderColor: "rgba(255,255,255,0.9)",
                    }
              }
            >
              <span>{item.emoji}</span>
              <span>{item.label}</span>
              <span
                className="text-[10px] font-black px-1.5 py-0.5 rounded-full leading-none"
                style={
                  active
                    ? { backgroundColor: "rgba(255,255,255,0.25)", color: "#FFFFFF" }
                    : { backgroundColor: item.soft, color: item.accent }
                }
              >
                {item.count}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Thẻ từ vựng */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3 mt-3">
        {filteredWords.map((word, index) => {
          const practiced = practicedSet.has(word.id);
          const isSpeaking = lastSpokenId === word.id;
          return (
            <motion.div
              key={`${filter}-${word.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index, 9) * 0.025, duration: 0.2 }}
              className="relative"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => handleWordTap(word)}
                aria-label={`Nghe từ ${word.en}, nghĩa là ${word.vi}`}
                className={`w-full h-full glass-card p-2.5 sm:p-3 flex flex-col items-center gap-1.5 border-2 transition-colors cursor-pointer ${
                  practiced
                    ? "border-emerald-300/80 bg-emerald-50/70"
                    : "border-white/70 hover:border-pink-200"
                } ${isSpeaking ? "ring-2 ring-pink-300/70" : ""}`}
              >
                <div
                  className={`relative w-full h-20 sm:h-24 rounded-2xl flex items-center justify-center overflow-hidden shadow-inner ${
                    practiced ? "bg-emerald-100/60" : "bg-gradient-to-b from-white/90 to-slate-50/80"
                  }`}
                >
                  {word.photoUrl ? (
                    <img
                      src={word.photoUrl}
                      alt={word.vi}
                      loading="lazy"
                      draggable={false}
                      className="w-full h-full object-cover rounded-2xl"
                    />
                  ) : (
                    <span className="text-4xl sm:text-5xl drop-shadow-sm select-none" aria-hidden>
                      {word.emoji}
                    </span>
                  )}
                </div>
                <div className="text-center leading-tight">
                  <p
                    className="text-sm sm:text-base font-extrabold text-slate-800 break-words"
                    style={{ fontFamily: "var(--font-heading)" }}
                  >
                    {word.en}
                  </p>
                  <p className="text-[11px] sm:text-xs text-text-light font-semibold mt-0.5">{word.vi}</p>
                </div>
              </motion.button>

              {(word.soundSrc || word.soundType) && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  onClick={(event) => handleRealSound(event, word)}
                  aria-label={`Nghe tiếng kêu của ${word.vi}`}
                  title="Nghe tiếng kêu"
                  className="absolute top-3.5 left-3.5 w-7 h-7 rounded-full bg-white/95 border border-emerald-200 shadow-sm flex items-center justify-center text-emerald-600 cursor-pointer"
                >
                  <Volume2 size={13} />
                </motion.button>
              )}

              {practiced && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute top-3.5 right-3.5 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md ring-2 ring-white pointer-events-none"
                  aria-label="Bảo Yến đã luyện từ này"
                >
                  <Check size={14} strokeWidth={3.5} />
                </motion.span>
              )}
            </motion.div>
          );
        })}
      </div>

      <p className="text-[11px] sm:text-xs text-text-light font-semibold mt-3 leading-relaxed">
        💡 Bố mẹ có thể chỉ vào hình và hỏi{" "}
        <span className="font-extrabold text-purple-700">What animal is it?</span> – Bảo Yến trả lời{" "}
        <span className="font-extrabold text-purple-700">It&apos;s a ...</span> nhé!
      </p>
    </section>
  );
}
