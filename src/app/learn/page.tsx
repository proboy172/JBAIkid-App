"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import BackButton from "@/components/layout/BackButton";
import BottomNav from "@/components/layout/BottomNav";
import Mascot from "@/components/shared/Mascot";
import { curriculum } from "@/data/vocabulary";
import { useAppStore } from "@/stores/appStore";
import { playSFX } from "@/utils/soundEffects";
import { MapPin, Grid, Lock, Star } from "lucide-react";

export default function LearnPage() {
  const { learnedWords, totalStars, lifetimeStars } = useAppStore();
  const unlockStars = lifetimeStars ?? totalStars;
  const [viewMode, setViewMode] = useState<"map" | "grid">("map");

  // Determine which topic is currently active (first unlocked topic not yet completed)
  let activeTopicId: string | null = null;
  for (const level of curriculum) {
    if (unlockStars >= level.requiredStars) {
      for (const topic of level.topics) {
        const learned = (learnedWords[topic.id] || []).length;
        if (learned < topic.items.length) {
          activeTopicId = topic.id;
          break;
        }
      }
      if (activeTopicId) break;
    }
  }

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Top Bar */}
      <div className="pt-10 pb-3 px-5 relative z-10 flex items-center justify-between">
        <BackButton label="Trang chủ" />

        <div className="flex items-center gap-2">
          {/* Mode Switcher */}
          <div className="bg-white/60 backdrop-blur-md p-1 rounded-2xl border border-white/60 flex items-center gap-1 shadow-sm">
            <button
              onClick={() => {
                playSFX("tap");
                setViewMode("map");
              }}
              className={`px-3 py-1.5 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-all ${
                viewMode === "map"
                  ? "bg-primary text-white shadow-md"
                  : "text-text-light hover:text-text hover:bg-white/40"
              }`}
            >
              <MapPin size={16} />
              <span>Bản đồ</span>
            </button>
            <button
              onClick={() => {
                playSFX("tap");
                setViewMode("grid");
              }}
              className={`px-3 py-1.5 rounded-xl text-sm font-bold flex items-center gap-1.5 transition-all ${
                viewMode === "grid"
                  ? "bg-primary text-white shadow-md"
                  : "text-text-light hover:text-text hover:bg-white/40"
              }`}
            >
              <Grid size={16} />
              <span>Lưới</span>
            </button>
          </div>

          {/* Stars Counter */}
          <div className="glass-card px-3 py-1.5 text-sm font-bold flex items-center gap-1 shadow-sm">
            <span>⭐</span>
            <span style={{ color: "var(--color-primary)", fontFamily: "var(--font-heading)" }}>
              {totalStars}
            </span>
          </div>
        </div>
      </div>

      {/* Page Title */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center px-5 relative z-10 mb-2"
      >
        <h1
          className="text-2xl sm:text-3xl font-extrabold flex items-center justify-center gap-2"
          style={{ fontFamily: "var(--font-heading)", color: "var(--color-text)" }}
        >
          {viewMode === "map" ? "🗺️ Bản Đồ Thám Hiểm" : "📚 Lộ Trình Học"}
        </h1>
        <p className="text-sm sm:text-sm text-text-light mt-0.5">
          {viewMode === "map"
            ? "Học từng chủ đề để tích sao mở thế giới mới!"
            : "Học từ vựng theo từng cấp độ nhé!"}
        </p>
      </motion.div>

      {/* Guided short lesson */}
      <div className="px-4 sm:px-5 relative z-10 mb-3">
        <Link
          href="/lesson"
          onClick={() => playSFX("tap")}
          className="max-w-md mx-auto flex items-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 px-4 py-3 text-white shadow-lg shadow-emerald-200/50 border border-white/20 active:scale-[0.99] transition-transform"
        >
          <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-xl shrink-0">
            🧠
          </span>
          <span className="flex-1 min-w-0 text-left">
            <span className="block text-sm font-black leading-tight" style={{ fontFamily: "var(--font-heading)" }}>
              Buổi học ngắn ~3–5 phút
            </span>
            <span className="block text-sm text-white/90">
              3 từ mới • ôn từ cũ, không áp lực thời gian
            </span>
          </span>
          <span className="text-sm font-black bg-white/20 px-2.5 py-1.5 rounded-full shrink-0">
            Bắt đầu ›
          </span>
        </Link>
      </div>

      {/* Content Area */}
      <main className="flex-1 px-4 sm:px-5 pb-36 sm:pb-40 lg:pb-44 pt-1 scroll-area relative z-10 w-full">
        {viewMode === "map" ? (
          /* ================= ADVENTURE MAP VIEW ================= */
          <div className="max-w-md mx-auto flex flex-col items-center gap-6 sm:gap-8 w-full py-2">
            {curriculum.map((level, levelIdx) => {
              const isUnlocked = unlockStars >= level.requiredStars;
              const biomeEmojis = ["🏝️", "🌲", "🏰"];
              const biomeColors = ["from-sky-400 to-indigo-500", "from-emerald-400 to-teal-600", "from-purple-400 to-pink-500"];

              return (
                <div key={level.id} className="w-full flex flex-col items-center relative">
                  {/* Biome Portal Header */}
                  <div className="w-full mb-4 sm:mb-6 relative">
                    <div
                      className={`w-full bg-gradient-to-r ${biomeColors[levelIdx % biomeColors.length]} text-white p-3 sm:p-4 rounded-2xl sm:rounded-3xl shadow-lg flex items-center justify-between relative overflow-hidden`}
                    >
                      <div className="relative z-10">
                        <span className="text-sm sm:text-sm uppercase tracking-widest font-extrabold opacity-80">
                          Thế giới {levelIdx + 1}
                        </span>
                        <h2 className="text-base sm:text-lg font-bold" style={{ fontFamily: "var(--font-heading)" }}>
                          {level.name}
                        </h2>
                        <p className="text-sm sm:text-sm opacity-90 mt-0.5">{level.description}</p>
                      </div>
                      <span className="text-3xl sm:text-4xl relative z-10">{biomeEmojis[levelIdx % biomeEmojis.length]}</span>
                      {!isUnlocked && (
                        <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-[2px] z-20 flex items-center justify-center gap-2">
                          <Lock size={16} className="text-amber-300" />
                          <span className="text-sm font-bold text-amber-200">
                            Cần {level.requiredStars} ⭐ để mở
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Stepping-Stone Road */}
                  <div className="w-full flex flex-col items-center relative">
                    {level.topics.map((topic, topicIdx) => {
                      const learned = (learnedWords[topic.id] || []).length;
                      const total = topic.items.length;
                      const isComplete = learned >= total;
                      const isCurrent = isUnlocked && topic.id === activeTopicId;

                      // S-Curve horizontal offset pattern: center -> right -> center -> left
                      const offsets = [0, 45, 0, -45];
                      const xOffset = offsets[topicIdx % offsets.length];

                      return (
                        <div
                          key={topic.id}
                          className="relative flex flex-col items-center my-1.5 sm:my-2 w-full"
                          style={{ transform: `translateX(${xOffset}px)` }}
                        >
                          {/* Stepping Stone Node */}
                          <Link
                            href={isUnlocked ? `/learn/${topic.id}/` : "#"}
                            onClick={() => {
                              if (isUnlocked) {
                                playSFX("pop");
                              } else {
                                playSFX("boop");
                              }
                            }}
                            className={isUnlocked ? "relative group" : "relative group cursor-not-allowed"}
                            prefetch={false}
                          >
                            <motion.div
                              whileHover={isUnlocked ? { scale: 1.08 } : {}}
                              whileTap={isUnlocked ? { scale: 0.92 } : { x: [-4, 4, -4, 4, 0] }}
                              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full p-1.5 sm:p-2 flex flex-col items-center justify-center shadow-lg relative transition-all ${
                                !isUnlocked
                                  ? "bg-slate-200/90 border-4 border-slate-300 text-slate-400"
                                  : isComplete
                                  ? "bg-gradient-to-br from-amber-200 via-amber-300 to-yellow-400 border-4 border-amber-400 text-amber-950 shadow-amber-300/50"
                                  : isCurrent
                                  ? "bg-gradient-to-br from-white to-pink-50 border-4 border-primary shadow-[0_0_25px_rgba(255,107,157,0.7)] animate-pulse"
                                  : "bg-white/90 border-4 border-white text-slate-700 shadow-md"
                              }`}
                            >
                              {/* Station Emoji */}
                              <span className="text-2xl sm:text-3xl drop-shadow-md mb-0.5">
                                {!isUnlocked ? "🔒" : topic.emoji}
                              </span>

                              {/* Station Label */}
                              <span
                                className="text-sm sm:text-sm font-black truncate max-w-[72px] text-center"
                                style={{ fontFamily: "var(--font-heading)" }}
                              >
                                {topic.nameVi}
                              </span>

                              {/* Progress Badge */}
                              {isUnlocked && (
                                <div className="absolute -bottom-2 bg-white/90 px-1.5 py-0.5 rounded-full border border-gray-200 shadow-sm flex items-center gap-1">
                                  {isComplete ? (
                                    <span className="text-sm font-bold text-amber-600 flex items-center gap-0.5">
                                      <Star size={9} fill="#D97706" /> 100%
                                    </span>
                                  ) : (
                                    <span
                                      className="text-sm font-bold"
                                      style={{ color: topic.color }}
                                    >
                                      {learned}/{total}
                                    </span>
                                  )}
                                </div>
                              )}
                            </motion.div>

                            {/* Mascot Companion at Current Station */}
                            {isCurrent && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ type: "spring", stiffness: 300, damping: 15 }}
                                className={`absolute top-0 z-30 pointer-events-none ${
                                  xOffset > 0 ? "-left-28 sm:-left-32" : "-right-28 sm:-right-32"
                                } flex items-center gap-2`}
                              >
                                <div className="bg-white/95 px-3 py-1.5 rounded-2xl border border-primary/30 shadow-lg text-sm font-bold text-primary whitespace-nowrap">
                                  Học bài này nè! ✨
                                </div>
                                <Mascot mood="wave" size={50} />
                              </motion.div>
                            )}
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* ================= GRID VIEW ================= */
          <div className="max-w-4xl mx-auto flex flex-col gap-8 w-full">
            {curriculum.map((level, i) => {
              const isUnlocked = unlockStars >= level.requiredStars;

              return (
                <div key={level.id} className="relative">
                  {/* Level Header */}
                  <div className="mb-3">
                    <h2
                      className="text-xl font-bold flex items-center gap-2"
                      style={{ fontFamily: "var(--font-heading)" }}
                    >
                      <span className="bg-primary/20 text-primary w-8 h-8 rounded-full flex items-center justify-center text-sm">
                        {i + 1}
                      </span>
                      {level.name}
                      {!isUnlocked && (
                        <span className="text-sm ml-auto opacity-70">🔒 Cần {level.requiredStars} ⭐</span>
                      )}
                    </h2>
                    <p className="text-sm text-text-light mt-1">{level.description}</p>
                  </div>

                  {/* Level Topics */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 relative max-w-4xl mx-auto">
                    {!isUnlocked && (
                      <div className="absolute inset-0 z-20 rounded-3xl bg-white/40 backdrop-blur-[2px] flex items-center justify-center">
                        <div className="glass-card p-3 text-center shadow-lg">
                          <span className="text-3xl block mb-1">🔒</span>
                          <p className="text-sm font-bold text-text-light">
                            Cần thêm {Math.max(0, level.requiredStars - unlockStars)} sao để mở
                          </p>
                        </div>
                      </div>
                    )}

                    {level.topics.map((topic, j) => {
                      const learned = (learnedWords[topic.id] || []).length;
                      const total = topic.items.length;
                      const pct = Math.round((learned / total) * 100);

                      return (
                        <Link
                          key={topic.id}
                          href={isUnlocked ? `/learn/${topic.id}/` : "#"}
                          onClick={() => {
                            if (isUnlocked) playSFX("pop");
                            else playSFX("boop");
                          }}
                          className={isUnlocked ? "block" : "pointer-events-none block"}
                          prefetch={false}
                        >
                          <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.1 + j * 0.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="glass-card p-4 flex flex-col items-center text-center gap-2 h-full"
                            style={{ borderBottom: `4px solid ${topic.color}44` }}
                          >
                            <span className="text-4xl drop-shadow-md mb-1">{topic.emoji}</span>
                            <div>
                              <h3 className="font-bold text-sm" style={{ fontFamily: "var(--font-heading)" }}>
                                {topic.nameVi}
                              </h3>
                              <p className="text-sm text-text-light">{topic.nameEn}</p>
                            </div>

                            <div className="w-full mt-auto pt-2">
                              <div className="flex justify-between text-sm font-bold text-text-light mb-1">
                                <span>Tiến độ</span>
                                <span style={{ color: topic.color }}>
                                  {learned}/{total}
                                </span>
                              </div>
                              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <motion.div
                                  className="h-full rounded-full"
                                  style={{ backgroundColor: topic.color }}
                                  initial={{ width: 0 }}
                                  animate={{ width: `${pct}%` }}
                                  transition={{ duration: 0.5, delay: 0.2 }}
                                />
                              </div>
                            </div>
                          </motion.div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
