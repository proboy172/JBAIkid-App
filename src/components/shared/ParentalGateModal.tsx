"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, X } from "lucide-react";
import { playSFX } from "@/utils/soundEffects";

interface ParentalGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  title?: string;
}

const VIETNAMESE_NUMBERS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"];

function generateMathChallenge() {
  const num1 = Math.floor(Math.random() * 8) + 2; // 2 to 9
  const num2 = Math.floor(Math.random() * 8) + 2; // 2 to 9
  const isMultiplication = Math.random() > 0.5;

  let questionText = "";
  let correctAnswer = 0;

  if (isMultiplication) {
    correctAnswer = num1 * num2;
    questionText = `${VIETNAMESE_NUMBERS[num1] || num1} nhân ${VIETNAMESE_NUMBERS[num2] || num2} bằng bao nhiêu?`;
  } else {
    correctAnswer = num1 + num2;
    questionText = `${VIETNAMESE_NUMBERS[num1] || num1} cộng ${VIETNAMESE_NUMBERS[num2] || num2} bằng bao nhiêu?`;
  }

  // Generate 4 options
  const optionsSet = new Set<number>([correctAnswer]);
  while (optionsSet.size < 4) {
    const delta = Math.floor(Math.random() * 9) - 4;
    const fake = Math.max(1, correctAnswer + delta);
    optionsSet.add(fake);
  }

  const options = Array.from(optionsSet).sort(() => Math.random() - 0.5);

  return {
    questionText,
    correctAnswer,
    options,
  };
}

export default function ParentalGateModal({
  isOpen,
  onClose,
  onSuccess,
  title = "Dành Riêng Cho Phụ Huynh",
}: ParentalGateModalProps) {
  const [challenge, setChallenge] = useState(generateMathChallenge);
  const [errorShake, setErrorShake] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setChallenge(generateMathChallenge());
      setErrorShake(false);
    }
  }, [isOpen]);

  const handleSelectOption = (selected: number) => {
    playSFX("tap");
    if (selected === challenge.correctAnswer) {
      playSFX("correct");
      onSuccess();
      onClose();
    } else {
      playSFX("boop");
      setErrorShake(true);
      setTimeout(() => {
        setErrorShake(false);
        setChallenge(generateMathChallenge());
      }, 500);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1300] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1, x: errorShake ? [-10, 10, -10, 10, 0] : 0 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border-2 border-slate-200 text-center relative"
      >
        {/* Close Button */}
        <button
          onClick={() => {
            playSFX("tap");
            onClose();
          }}
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors"
        >
          <X size={16} />
        </button>

        {/* Icon & Title */}
        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 mx-auto flex items-center justify-center mb-2 shadow-inner">
          <ShieldCheck size={26} />
        </div>

        <h3 className="text-lg font-black text-slate-800" style={{ fontFamily: "var(--font-heading)" }}>
          {title}
        </h3>
        <p className="text-sm text-text-light mt-0.5">
          Vui lòng giải phép tính bằng chữ dưới đây để xác nhận bạn là phụ huynh:
        </p>

        {/* Math Question Box */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 my-3.5">
          <p className="text-base sm:text-lg font-extrabold text-slate-800 capitalize leading-snug">
            "{challenge.questionText}"
          </p>
        </div>

        {/* 4 Choices Grid */}
        <div className="grid grid-cols-2 gap-3 mb-2">
          {challenge.options.map((opt, idx) => (
            <button
              key={idx}
              onClick={() => handleSelectOption(opt)}
              className="py-4 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 font-black text-lg transition-all border border-slate-200/80"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              {opt}
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
