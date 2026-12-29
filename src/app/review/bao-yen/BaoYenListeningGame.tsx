"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Play, Volume2 } from "lucide-react";
import { ConfettiOverlay } from "@/components/shared/ConfettiOverlay";
import { useConfetti } from "@/hooks/useConfetti";
import { useSpeech } from "@/hooks/useSpeech";
import { useAppStore } from "@/stores/appStore";
import {
  BAO_YEN_LISTENING_ROUNDS,
  buildListeningQuestions,
  type BaoYenListeningQuestion,
} from "@/utils/baoYenQuiz";
import { playSFX } from "@/utils/soundEffects";

type GamePhase = "idle" | "playing" | "done";

interface BaoYenListeningGameProps {
  bestScore: number;
  plays: number;
  onPracticeWord: (wordId: string) => void;
  onFinish: (score: number) => void;
}

export default function BaoYenListeningGame({
  bestScore,
  plays,
  onPracticeWord,
  onFinish,
}: BaoYenListeningGameProps) {
  const { speak } = useSpeech();
  const { pieces, fire } = useConfetti();
  const awardDailyStars = useAppStore((state) => state.awardDailyStars);

  const [phase, setPhase] = useState<GamePhase>("idle");
  const [questions, setQuestions] = useState<BaoYenListeningQuestion[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [correctId, setCorrectId] = useState<string | null>(null);

  const lockedRef = useRef(false);

  // Dừng giọng đọc khi rời phần trò chơi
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

  const currentQuestion = questions[roundIndex];
  const isLastQuestion = roundIndex === questions.length - 1;

  const startGame = () => {
    playSFX("tap");
    const nextQuestions = buildListeningQuestions(BAO_YEN_LISTENING_ROUNDS);
    lockedRef.current = false;
    setQuestions(nextQuestions);
    setRoundIndex(0);
    setScore(0);
    setWrongIds([]);
    setCorrectId(null);
    setPhase("playing");
    // Đọc câu hỏi đầu tiên ngay trong cú chạm để trình duyệt cho phép phát tiếng
    if (nextQuestions[0]) speak(nextQuestions[0].target.en, "en-US", 0.78);
  };

  const handleReplay = () => {
    if (!currentQuestion) return;
    playSFX("tap");
    speak(currentQuestion.target.en, "en-US", 0.72);
  };

  const handlePick = (optionId: string) => {
    if (!currentQuestion || lockedRef.current) return;
    if (optionId === currentQuestion.target.id) {
      lockedRef.current = true;
      playSFX("correct");
      awardDailyStars(`baoyen:listen:${currentQuestion.target.id}`, 1);
      setScore((previous) => previous + 1);
      setCorrectId(optionId);
      onPracticeWord(optionId);
      const target = currentQuestion.target;
      speak(`Yes! ${target.en}.`, "en-US");
      return;
    }
    if (wrongIds.includes(optionId)) return;
    playSFX("boop");
    setWrongIds((previous) => [...previous, optionId]);
  };

  const handleNext = () => {
    if (!currentQuestion || !correctId) return;
    if (isLastQuestion) {
      playSFX("cheer");
      fire();
      setPhase("done");
      onFinish(score);
      speak("Great job! You are a star!", "en-US");
      return;
    }
    const nextIndex = roundIndex + 1;
    const nextQuestion = questions[nextIndex];
    playSFX("tap");
    lockedRef.current = false;
    setRoundIndex(nextIndex);
    setCorrectId(null);
    setWrongIds([]);
    if (nextQuestion) speak(nextQuestion.target.en, "en-US", 0.78);
  };

  const handleExit = () => {
    playSFX("tap");
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // bỏ qua lỗi trình duyệt cũ
      }
    }
    setPhase("idle");
    setQuestions([]);
    setRoundIndex(0);
    setScore(0);
    setWrongIds([]);
    setCorrectId(null);
    lockedRef.current = false;
  };

  // ===== Màn hình chờ =====
  if (phase === "idle") {
    return (
      <div className="glass-card p-4 sm:p-5 border-2 border-violet-200/80 bg-gradient-to-br from-violet-50/90 via-white/85 to-sky-50/80">
        <div className="flex items-start gap-3">
          <div
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/95 shadow-inner flex items-center justify-center text-2xl sm:text-3xl shrink-0"
            aria-hidden
          >
            🎧
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm sm:text-sm font-extrabold uppercase tracking-wide text-violet-700 bg-violet-100 px-2 py-0.5 rounded-full">
                🎮 Chơi nhanh trên JBAIkid
              </span>
              {bestScore > 0 && (
                <span className="text-sm sm:text-sm font-extrabold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                  🏆 Lần tốt nhất: {bestScore}/{BAO_YEN_LISTENING_ROUNDS}
                </span>
              )}
            </div>
            <h3
              className="text-base sm:text-lg font-black text-slate-800 mt-1"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Nghe và chọn hình đúng
            </h3>
            <p className="text-xs sm:text-sm text-text-light font-semibold mt-1 leading-relaxed">
              Cô đọc một từ tiếng Anh, Bảo Yến nghe kỹ rồi chọn hình đúng trong 4 ô nhé! Chơi{" "}
              {BAO_YEN_LISTENING_ROUNDS} câu, mỗi câu đúng nhận 1 ⭐.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={startGame}
                className="px-5 py-2.5 rounded-2xl text-white text-sm font-extrabold shadow-md flex items-center gap-1.5 cursor-pointer"
                style={{
                  background: "linear-gradient(135deg, #8B5CF6, #6366F1)",
                  fontFamily: "var(--font-heading)",
                }}
              >
                <Play size={16} fill="currentColor" aria-hidden /> Bắt đầu chơi
              </motion.button>
              {plays > 0 && (
                <span className="text-sm sm:text-xs text-slate-500 font-bold">
                  Bé đã chơi {plays} lần
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== Màn hình kết quả =====
  if (phase === "done") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card p-5 sm:p-6 border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/90 via-white/90 to-amber-50/80 text-center"
      >
        <ConfettiOverlay pieces={pieces} />
        <div className="text-5xl sm:text-6xl mb-1" aria-hidden>
          🏆
        </div>
        <h3
          className="text-xl sm:text-2xl font-black text-emerald-700"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          Bảo Yến giỏi quá!
        </h3>
        <p className="text-sm sm:text-base font-extrabold text-slate-700 mt-1">
          Nghe đúng {score}/{questions.length} câu
        </p>
        <p className="text-xs sm:text-sm text-text-light font-semibold mt-1">
          Bé vừa nhận +{score} ⭐ · Lần tốt nhất: {Math.max(bestScore, score)}/{questions.length}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={startGame}
            className="px-5 py-2.5 rounded-2xl text-white text-sm font-extrabold shadow-md cursor-pointer"
            style={{
              background: "linear-gradient(135deg, #10B981, #0EA5E9)",
              fontFamily: "var(--font-heading)",
            }}
          >
            🔁 Chơi lại
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={handleExit}
            className="px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-600 text-sm font-extrabold shadow-sm cursor-pointer"
          >
            Về trang chọn
          </motion.button>
        </div>
      </motion.div>
    );
  }

  // ===== Đang chơi =====
  if (!currentQuestion) return null;

  return (
    <div className="glass-card p-4 sm:p-5 border-2 border-violet-200/80 bg-white/90">
      <ConfettiOverlay pieces={pieces} />

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs sm:text-sm font-extrabold text-violet-700 bg-violet-100 px-2.5 py-1 rounded-full">
          Câu {roundIndex + 1}/{questions.length}
        </span>
        <span className="text-xs sm:text-sm font-extrabold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
          ⭐ {score}
        </span>
      </div>

      <div className="h-2 bg-violet-100 rounded-full overflow-hidden mt-2.5">
        <motion.div
          className="h-full rounded-full"
          style={{ background: "linear-gradient(90deg, #8B5CF6, #38BDF8)" }}
          animate={{
            width: `${((roundIndex + (correctId ? 1 : 0)) / questions.length) * 100}%`,
          }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Loa đọc từ tiếng Anh */}
      <div className="flex flex-col items-center mt-4">
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          onClick={handleReplay}
          aria-label="Nghe lại từ tiếng Anh"
          className="w-20 h-20 rounded-full text-white flex items-center justify-center cursor-pointer"
          style={{
            background: "linear-gradient(135deg, #8B5CF6, #6366F1)",
            boxShadow: "0 10px 24px -8px rgba(99, 102, 241, 0.75)",
          }}
        >
          <motion.span
            animate={{ scale: [1, 1.12, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            className="flex items-center justify-center"
            aria-hidden
          >
            <Volume2 size={34} />
          </motion.span>
        </motion.button>
        <p className="text-xs sm:text-sm font-extrabold text-slate-600 mt-2 text-center">
          🔊 Bấm để nghe lại từ tiếng Anh
        </p>
      </div>

      {/* 4 hình để chọn */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 mt-4">
        {currentQuestion.options.map((option, index) => {
          const isWrong = wrongIds.includes(option.id);
          const isCorrect = correctId === option.id;
          const isLocked = !!correctId;
          return (
            <motion.button
              key={option.id}
              type="button"
              whileTap={isLocked || isWrong ? undefined : { scale: 0.95 }}
              disabled={isLocked || isWrong}
              onClick={() => handlePick(option.id)}
              aria-label={
                isWrong
                  ? `Hình ${index + 1} – bé đã chọn chưa đúng`
                  : isCorrect
                  ? `Hình ${index + 1} – chính xác: ${currentQuestion.target.en}`
                  : `Chọn hình ${index + 1}`
              }
              className={`relative h-28 sm:h-32 rounded-2xl border-2 overflow-hidden flex items-center justify-center transition-all ${
                isCorrect
                  ? "border-emerald-400 bg-emerald-50 ring-4 ring-emerald-200 shadow-md cursor-default"
                  : isWrong
                  ? "border-slate-200 bg-slate-100 opacity-30 grayscale cursor-not-allowed"
                  : isLocked
                  ? "border-white/80 bg-white/80 opacity-55 cursor-default"
                  : "border-white/80 bg-white/90 hover:border-violet-300 shadow-sm cursor-pointer"
              }`}
            >
              {option.photoUrl ? (
                <img
                  src={option.photoUrl}
                  alt=""
                  draggable={false}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-5xl sm:text-6xl select-none" aria-hidden>
                  {option.emoji}
                </span>
              )}

              {isCorrect && (
                <motion.span
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-sm sm:text-xs font-extrabold px-2.5 py-1 rounded-full shadow whitespace-nowrap"
                >
                  ✓ {currentQuestion.target.en}
                </motion.span>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Phản hồi */}
      <div className="min-h-[76px] flex items-center justify-center mt-3 text-center" aria-live="polite">
        {correctId ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full"
          >
            <p className="text-sm sm:text-base font-black text-emerald-700">
              🎉 Chính xác! “{currentQuestion.target.en}” – {currentQuestion.target.vi}
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={handleNext}
              className="mt-2 px-5 py-2.5 rounded-2xl text-white text-sm font-extrabold shadow-md inline-flex items-center gap-1.5 cursor-pointer"
              style={{
                background: "linear-gradient(135deg, #10B981, #0EA5E9)",
                fontFamily: "var(--font-heading)",
              }}
            >
              {isLastQuestion ? "Xem kết quả 🏆" : "Câu tiếp theo ›"}
            </motion.button>
          </motion.div>
        ) : wrongIds.length > 0 ? (
          <p className="text-xs sm:text-sm font-bold text-amber-600">
            Suýt đúng rồi! Bé bấm nghe lại rồi chọn hình khác nhé!
          </p>
        ) : (
          <p className="text-xs sm:text-sm font-semibold text-text-light">
            Bé nghe kỹ rồi chạm vào hình đúng nhé!
          </p>
        )}
      </div>
    </div>
  );
}
