"use client";

import { motion } from "framer-motion";
import { ExternalLink } from "lucide-react";
import { BAO_YEN_EXTERNAL_GAMES } from "@/data/baoYenReview";
import { BAO_YEN_LISTENING_ROUNDS } from "@/utils/baoYenQuiz";
import { playSFX } from "@/utils/soundEffects";
import BaoYenListeningGame from "./BaoYenListeningGame";

interface BaoYenGamesTabProps {
  bestScore: number;
  plays: number;
  onPracticeWord: (wordId: string) => void;
  onFinishGame: (score: number) => void;
}

export default function BaoYenGamesTab({
  bestScore,
  plays,
  onPracticeWord,
  onFinishGame,
}: BaoYenGamesTabProps) {
  return (
    <section aria-label="Trò chơi ôn tập">
      <h2
        className="text-lg sm:text-xl font-black text-slate-800"
        style={{ fontFamily: "var(--font-heading)" }}
      >
        🎮 Trò chơi ôn tập
      </h2>
      <p className="text-xs sm:text-sm text-text-light font-semibold mt-1 leading-relaxed">
        Chơi nhanh một trò nghe - chọn hình trên JBAIkid, rồi thử thêm 3 trò chơi cô giáo gửi kèm nhé!
      </p>

      {/* Trò chơi nghe chọn hình có sẵn trong app */}
      <div className="mt-3">
        <BaoYenListeningGame
          bestScore={bestScore}
          plays={plays}
          onPracticeWord={onPracticeWord}
          onFinish={onFinishGame}
        />
      </div>

      {/* 3 trò chơi cô giao */}
      <h3
        className="text-base sm:text-lg font-black text-slate-800 mt-5 flex items-center gap-1.5"
        style={{ fontFamily: "var(--font-heading)" }}
      >
        🎯 Trò chơi cô giao <span className="text-[11px] sm:text-xs font-bold text-text-light">(mở tab mới)</span>
      </h3>
      <div className="space-y-2.5 mt-2.5">
        {BAO_YEN_EXTERNAL_GAMES.map((game, index) => (
          <motion.a
            key={game.id}
            href={game.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playSFX("tap")}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.04 * index, duration: 0.2 }}
            whileTap={{ scale: 0.98 }}
            className="glass-card flex items-center gap-3 p-3.5 sm:p-4 border-2 hover:shadow-md transition-all group cursor-pointer"
            style={{ borderColor: `${game.accent}33` }}
            aria-label={`Mở trò chơi ${game.title} từ ${game.source} ở tab mới`}
          >
            <span
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl shrink-0 shadow-inner select-none"
              style={{ backgroundColor: game.soft }}
              aria-hidden
            >
              {game.emoji}
            </span>
            <span className="flex-1 min-w-0">
              <span className="flex flex-wrap items-center gap-1.5">
                <span
                  className="text-sm sm:text-base font-black text-slate-800 leading-tight"
                  style={{ fontFamily: "var(--font-heading)" }}
                >
                  {game.title}
                </span>
                <span
                  className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full"
                  style={{ backgroundColor: game.soft, color: game.accent }}
                >
                  {game.source}
                </span>
              </span>
              <span className="block text-xs text-text-light font-semibold mt-0.5 leading-snug">
                {game.desc}
              </span>
            </span>
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-white shadow-sm group-hover:scale-105 transition-transform"
              style={{ backgroundColor: game.accent }}
              aria-hidden
            >
              <ExternalLink size={15} />
            </span>
          </motion.a>
        ))}
      </div>

      <p className="text-[11px] sm:text-xs text-text-light font-semibold mt-3 leading-relaxed">
        🌐 3 trò chơi của cô mở ở tab mới. Bố mẹ chơi cùng bé nhé; nếu trang có quảng cáo hoặc yêu
        cầu đăng nhập, bố mẹ bỏ qua giúp bé ạ!
      </p>
      <p className="text-[11px] sm:text-xs text-text-light font-semibold mt-1.5 leading-relaxed">
        🎧 Trò “Nghe và chọn hình đúng” chơi {BAO_YEN_LISTENING_ROUNDS} câu, mỗi câu đúng nhận 1 ⭐,
        bé có thể chơi lại thoải mái.
      </p>
    </section>
  );
}
