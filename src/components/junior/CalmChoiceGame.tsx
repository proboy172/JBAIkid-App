"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { ConfettiOverlay } from "@/components/shared/ConfettiOverlay";
import { JuniorGameShell, JuniorItemArt } from "@/components/junior/JuniorGameShell";
import { useSpeech } from "@/hooks/useSpeech";
import { useConfetti } from "@/hooks/useConfetti";
import { playSFX } from "@/utils/soundEffects";

export interface Choice {
  id: string;
  emoji: string;
  labelVi: string;
  photoUrl?: string;
  illustrationUrl?: string;
}

export interface ChoiceRound {
  key: string;
  /** Câu nhắc đọc + hiện (ngắn, không cần đọc để chơi). */
  promptText: string;
  /** Phần hình minh họa khu vực câu hỏi. */
  promptNode: ReactNode;
  choices: Choice[];
  correctId: string;
  /** Câu nói khi trả lời đúng. */
  correctSpeak?: string;
  /** Ẩn nhãn chữ dưới hình (mặc định hiện nhãn tiếng Việt nhỏ). */
  hideLabels?: boolean;
}

/**
 * Trò chơi chọn đáp án theo nguyên tắc "calm" cho trẻ 3-5:
 * - Không hẹn giờ, không phạt sai, không streak, không âm buzzer sai.
 * - Sai: nhẹ nhàng 'hmm', không tô đỏ X; sau 2 lần sai gợi ý chỗ đúng.
 * - Đúng: tô nhẹ + chime + nói khen; KHÔNG tự chuyển, chờ chạm "Tiếp theo".
 * - Thưởng cố định 1 sao/round + 1 sao hoàn thành; thoát 1 chạm.
 */
export function CalmChoiceGame({
  title,
  emoji,
  backHref = "/play/junior",
  rounds,
  choiceColumns = 2,
  choiceSizeClass,
  renderChoice,
  addStars,
  completeTitle = "Giỏi quá! 🎉",
  completeMessage,
}: {
  title: string;
  emoji: string;
  backHref?: string;
  rounds: ChoiceRound[];
  choiceColumns?: number;
  choiceSizeClass?: string;
  renderChoice?: (choice: Choice, state: { correct: boolean; revealed: boolean; chosen: boolean }) => ReactNode;
  addStars: (count: number) => void;
  completeTitle?: string;
  completeMessage?: string;
}) {
  const { speak } = useSpeech();
  const { pieces, fire } = useConfetti();
  const router = useRouter();

  const total = rounds.length;
  const [index, setIndex] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [earned, setEarned] = useState(0);
  const [finished, setFinished] = useState(false);
  const [mounted, setMounted] = useState(false);

  const round = rounds[index];

  // Chỉ render sau khi mount (tránh hydration mismatch vì nội dung random tạo client-side).
  useEffect(() => { setMounted(true); }, []);

  // Đọc câu nhắc khi vào round (chậm, có pause do useSpeech rate; không tự lặp).
  useEffect(() => {
    if (!round || finished) return;
    const t = setTimeout(() => speak(round.promptText, "vi-VN"), 250);
    return () => clearTimeout(t);
  }, [round, finished, speak]);

  const resetForRound = useCallback(() => {
    setAttempts(0);
    setChosenId(null);
    setSolved(false);
  }, []);

  const handleChoice = useCallback(
    (choice: Choice) => {
      if (!round || solved) return;
      setChosenId(choice.id);
      const isCorrect = choice.id === round.correctId;

      if (isCorrect) {
        playSFX("correct");
        setSolved(true);
        const nextEarned = earned + 1;
        setEarned(nextEarned);
        speak(round.correctSpeak ?? "Đúng rồi! Giỏi quá!", "vi-VN");
      } else {
        // Không phạt; âm nhẹ; không tô sai đỏ.
        playSFX("boop");
        speak("Thử lại nhé.", "vi-VN");
        setAttempts((a) => {
          const next = a + 1;
          // Không reset chosenId để trẻ thấy chỗ vừa chạm; gợi ý chỗ đúng sau 2 lần sai.
          return next;
        });
        // Cho phép chạm tiếp sau một nhịp nhỏ.
        setTimeout(() => setChosenId(null), 450);
      }
    },
    [round, solved, earned, speak]
  );

  const goNext = useCallback(() => {
    if (!solved) return;
    playSFX("tap");
    if (index + 1 >= total) {
      // Thưởng cố định: 1 sao/round đã cộng + 1 sao hoàn thành.
      addStars(earned + 1);
      playSFX("cheer");
      fire();
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      resetForRound();
    }
  }, [solved, index, total, earned, addStars, fire, resetForRound]);

  const replayAll = useCallback(() => {
    playSFX("tap");
    setIndex(0);
    setEarned(0);
    setFinished(false);
    resetForRound();
  }, [resetForRound]);

  const revealed = !solved && attempts >= 2; // gợi ý chỗ đúng sau 2 lần sai

  const gridCols = useMemo(() => {
    if (choiceColumns === 3) return "grid-cols-3";
    if (choiceColumns === 4) return "grid-cols-2 sm:grid-cols-4";
    return "grid-cols-2";
  }, [choiceColumns]);

  // ---- Màn hoàn thành ----
  if (finished) {
    return (
      <JuniorGameShell title={title} emoji={emoji} backHref={backHref} earnedStars={earned + 1} backLabel="Khu Vui Chơi">
        <ConfettiOverlay pieces={pieces} />
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-6">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }} className="text-6xl" aria-hidden>
            🏆
          </motion.div>
          <h2 className="text-2xl sm:text-3xl font-extrabold" style={{ fontFamily: "var(--font-heading)" }}>{completeTitle}</h2>
          <p className="text-text-light text-sm sm:text-base max-w-md">
            {completeMessage ?? `Bé hoàn thành ${total} vòng! Thêm ${earned + 1} ⭐.`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={replayAll}
              className="px-6 py-3 rounded-2xl text-white font-bold shadow-md min-h-[52px]"
              style={{ background: "linear-gradient(135deg, #FF6B9D, #C084FC)", fontFamily: "var(--font-heading)" }}
            >
              Chơi lại 🔄
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => { playSFX("tap"); router.push(backHref); }}
              className="px-6 py-3 rounded-2xl glass-card font-bold min-h-[52px]"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Về Khu Vui Chơi
            </motion.button>
          </div>
        </div>
      </JuniorGameShell>
    );
  }

  if (!mounted || !round) return null;

  return (
    <JuniorGameShell
      title={title}
      emoji={emoji}
      backHref={backHref}
      promptText={round.promptText}
      progressCurrent={index + 1}
      progressTotal={total}
      earnedStars={earned}
    >
      <ConfettiOverlay pieces={pieces} />

      {/* Câu hỏi */}
      <div className="flex-1 flex flex-col items-center justify-center gap-4 py-3">
        <p className="text-base sm:text-lg font-bold text-center" style={{ fontFamily: "var(--font-heading)" }}>
          {round.promptText}
        </p>

        <div className="w-full flex items-center justify-center">{round.promptNode}</div>

        {/* Đáp án */}
        <div className={`w-full max-w-2xl grid gap-3 sm:gap-4 ${gridCols}`}>
          <AnimatePresence mode="popLayout">
            {round.choices.map((choice) => {
              const isCorrect = choice.id === round.correctId;
              const chosen = chosenId === choice.id;
              const showCorrect = solved ? isCorrect : revealed && isCorrect;
              const state = { correct: isCorrect, revealed: showCorrect, chosen };
              return (
                <motion.button
                  key={choice.id}
                  type="button"
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: chosen && !solved ? 0.97 : 1 }}
                  exit={{ opacity: 0 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleChoice(choice)}
                  disabled={solved}
                  aria-label={choice.labelVi}
                  className={[
                    "relative rounded-3xl p-3 sm:p-4 flex flex-col items-center justify-center gap-1.5",
                    "bg-white/85 border-2 shadow-sm transition-colors min-h-[120px] sm:min-h-[140px]",
                    showCorrect ? "border-emerald-400 bg-emerald-50" : "border-white/70",
                    solved && isCorrect ? "ring-4 ring-emerald-300" : "",
                    chosen && !isCorrect && !solved ? "border-amber-300 bg-amber-50" : "",
                    solved && !isCorrect ? "opacity-50" : "",
                    solved ? "cursor-default" : "cursor-pointer hover:border-primary/60 active:scale-95",
                  ].join(" ")}
                >
                  {renderChoice ? (
                    renderChoice(choice, state)
                  ) : (
                    <>
                      <JuniorItemArt
                        emoji={choice.emoji}
                        photoUrl={choice.photoUrl}
                        illustrationUrl={choice.illustrationUrl}
                        alt={choice.labelVi}
                        sizeClass={choiceSizeClass ?? "w-20 h-20 sm:w-24 sm:h-24"}
                      />
                      {!round.hideLabels && (
                        <span className="text-xs sm:text-sm font-bold text-text-light leading-tight text-center">{choice.labelVi}</span>
                      )}
                    </>
                  )}

                  {/* Gợi ý không dùng đỏ X; dùng dấu check nhẹ khi đúng */}
                  {showCorrect && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-2 -right-2 bg-emerald-500 text-white text-xs font-black w-6 h-6 rounded-full flex items-center justify-center shadow"
                      aria-hidden
                    >
                      ✓
                    </motion.span>
                  )}
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Phản hồi + nút tiếp theo (không tự chuyển) */}
        <div className="min-h-[52px] flex items-center justify-center">
          <AnimatePresence>
            {solved ? (
              <motion.button
                key="next"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                whileTap={{ scale: 0.96 }}
                onClick={goNext}
                className="px-7 py-3 rounded-2xl text-white font-bold shadow-md min-h-[52px]"
                style={{ background: "linear-gradient(135deg, #34D399, #10B981)", fontFamily: "var(--font-heading)" }}
              >
                {index + 1 >= total ? "Xem kết quả 🎉" : "Tiếp theo →"}
              </motion.button>
            ) : revealed ? (
              <motion.span key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm font-bold text-emerald-600">
                Chỗ sáng là đáp án nhé! 💡
              </motion.span>
            ) : (
              <motion.span key="idle" className="text-sm text-text-light">
                Chạm vào đáp án nhé 👆
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
    </JuniorGameShell>
  );
}
