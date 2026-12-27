"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Volume2 } from "lucide-react";
import {
  BAO_YEN_SENTENCE_PATTERNS,
  type BaoYenSentencePattern,
} from "@/data/baoYenReview";
import { useSpeech } from "@/hooks/useSpeech";
import { playSFX } from "@/utils/soundEffects";

export default function BaoYenSentencesTab() {
  const { speak } = useSpeech();
  const [openId, setOpenId] = useState<string | null>(BAO_YEN_SENTENCE_PATTERNS[0]?.id ?? null);

  const togglePattern = (id: string) => {
    playSFX("tap");
    setOpenId((current) => (current === id ? null : id));
  };

  const speakExample = (pattern: BaoYenSentencePattern, index: number) => {
    const example = pattern.examples[index];
    if (!example) return;
    playSFX("pop");
    speak(`${pattern.question} ${example.a}`, "en-US");
  };

  const speakFirstExample = (pattern: BaoYenSentencePattern) => {
    const example = pattern.examples[0];
    if (!example) return;
    playSFX("pop");
    speak(`${pattern.question} ${example.a}`, "en-US");
  };

  return (
    <section aria-label="Mẫu câu cô giao">
      <h2
        className="text-lg sm:text-xl font-black text-slate-800"
        style={{ fontFamily: "var(--font-heading)" }}
      >
        💬 Mẫu câu cô giao <span className="text-purple-500">(4 mẫu)</span>
      </h2>
      <p className="text-xs sm:text-sm text-text-light font-semibold mt-1 leading-relaxed">
        Chạm vào từng mẫu câu để xem ví dụ. Bấm vào câu ví dụ để nghe cô đọc câu hỏi và câu trả lời nhé!
      </p>

      <div className="space-y-3 mt-3">
        {BAO_YEN_SENTENCE_PATTERNS.map((pattern) => {
          const open = openId === pattern.id;
          return (
            <motion.div
              key={pattern.id}
              layout="position"
              className="glass-card border-2 overflow-hidden"
              style={{ borderColor: open ? `${pattern.accent}55` : "rgba(255,255,255,0.7)" }}
            >
              <button
                type="button"
                onClick={() => togglePattern(pattern.id)}
                aria-expanded={open}
                className="w-full flex items-center gap-3 p-3.5 sm:p-4 text-left cursor-pointer"
              >
                <span
                  className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-inner"
                  style={{ backgroundColor: pattern.soft }}
                  aria-hidden
                >
                  {pattern.emoji}
                </span>
                <span className="flex-1 min-w-0">
                  <span
                    className="block text-base sm:text-lg font-black text-slate-800 leading-snug"
                    style={{ fontFamily: "var(--font-heading)" }}
                  >
                    {pattern.question}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5">
                    <span
                      className="text-sm sm:text-base font-extrabold"
                      style={{ fontFamily: "var(--font-heading)", color: pattern.accent }}
                    >
                      {pattern.frame}
                    </span>
                    <span className="text-[11px] sm:text-xs text-text-light font-semibold">
                      {pattern.meaningVi}
                    </span>
                  </span>
                </span>
                <ChevronDown
                  size={20}
                  className={`shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>

              <AnimatePresence initial={false}>
                {open && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="px-3.5 sm:px-4 pb-4 pt-0.5 space-y-2">
                      {pattern.tip && (
                        <p className="text-[11px] sm:text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2 font-semibold leading-relaxed">
                          💡 {pattern.tip}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <p className="text-[11px] sm:text-xs font-extrabold text-slate-500">
                          🗣️ Bố mẹ hỏi – Bảo Yến trả lời to rõ nhé!
                        </p>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.93 }}
                          onClick={() => speakFirstExample(pattern)}
                          className="shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold text-white flex items-center gap-1 shadow-sm cursor-pointer"
                          style={{ backgroundColor: pattern.accent }}
                        >
                          <Volume2 size={14} /> Nghe mẫu
                        </motion.button>
                      </div>

                      <div className="space-y-2">
                        {pattern.examples.map((example, index) => (
                          <motion.button
                            key={`${pattern.id}-${example.a}`}
                            type="button"
                            whileTap={{ scale: 0.98 }}
                            onClick={() => speakExample(pattern, index)}
                            aria-label={`Nghe: ${pattern.question} ${example.a}`}
                            className="w-full flex items-center gap-2.5 rounded-2xl bg-white/85 border border-slate-100 hover:border-pink-200 px-3 py-2.5 text-left transition-colors cursor-pointer"
                          >
                            <span className="text-2xl sm:text-3xl shrink-0" aria-hidden>
                              {example.emoji}
                            </span>
                            <span className="flex-1 min-w-0">
                              <span className="block text-[11px] font-bold text-slate-400 leading-snug">
                                {pattern.question}
                              </span>
                              <span
                                className="block text-sm sm:text-[15px] font-extrabold text-slate-800 leading-snug mt-0.5"
                                style={{ fontFamily: "var(--font-heading)" }}
                              >
                                {example.a}
                              </span>
                              <span className="block text-[11px] sm:text-xs text-text-light font-semibold mt-0.5">
                                {example.aVi}
                              </span>
                            </span>
                            <span
                              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-white shadow-sm"
                              style={{ backgroundColor: pattern.accent }}
                              aria-hidden
                            >
                              <Volume2 size={15} />
                            </span>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      <p className="text-[11px] sm:text-xs text-text-light font-semibold mt-3 leading-relaxed">
        💡 Mẹo nhỏ: Hỏi bé thật chậm, khen khi bé nói to. Bé chưa nói kịp thì bố mẹ nói mẫu rồi mời bé nhắc lại nhé!
      </p>
    </section>
  );
}
