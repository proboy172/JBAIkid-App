"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Play,
  RotateCcw,
  Volume2,
} from "lucide-react";
import {
  BAO_YEN_FRIEND_STORY,
  BAO_YEN_SEAGULL_STORY,
  type BaoYenFriendAnimal,
} from "@/data/baoYenReview";
import { useSpeech } from "@/hooks/useSpeech";
import { playSFX } from "@/utils/soundEffects";

type StoryId = "friend" | "seagull";

interface BaoYenStoriesTabProps {
  viewedStories: string[];
  onStoryViewed: (storyId: string) => void;
  onPracticeWord: (wordId: string) => void;
}

function readSlide(slideIndex: number) {
  return BAO_YEN_SEAGULL_STORY.slides[slideIndex] ?? BAO_YEN_SEAGULL_STORY.slides[0];
}

export default function BaoYenStoriesTab({
  viewedStories,
  onStoryViewed,
  onPracticeWord,
}: BaoYenStoriesTabProps) {
  const { speak } = useSpeech();
  const [activeStoryId, setActiveStoryId] = useState<StoryId>("friend");
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeAnimalKey, setActiveAnimalKey] = useState<string | null>(null);

  const friendViewed = viewedStories.includes("friend");
  const seagullViewed = viewedStories.includes("seagull");
  const slides = BAO_YEN_SEAGULL_STORY.slides;
  const slide = readSlide(slideIndex);
  const isLastSlide = slideIndex === slides.length - 1;

  // Dừng giọng đọc khi rời phần truyện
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

  const switchStory = (storyId: StoryId) => {
    if (storyId === activeStoryId) return;
    playSFX("tap");
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // bỏ qua
      }
    }
    setVideoLoaded(false);
    setActiveAnimalKey(null);
    setActiveStoryId(storyId);
  };

  const handlePlayVideo = () => {
    playSFX("tap");
    setVideoLoaded(true);
    onStoryViewed("friend");
  };

  const handleAnimalTap = (animal: BaoYenFriendAnimal) => {
    playSFX("pop");
    setActiveAnimalKey(animal.key);
    speak(`It's ${animal.article} ${animal.label}.`, "en-US");
    onPracticeWord(animal.wordId);
  };

  const handleAskQuestion = () => {
    playSFX("tap");
    speak("What animal is it?", "en-US");
  };

  const goToSlide = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= slides.length) return;
    playSFX("tap");
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // bỏ qua
      }
    }
    setSlideIndex(nextIndex);
    if (nextIndex === slides.length - 1) onStoryViewed("seagull");
  };

  const handleReadSlide = () => {
    playSFX("tap");
    speak(slide.en.join(" "), "en-US", 0.78);
  };

  const handleReadSlideVi = () => {
    playSFX("tap");
    speak(slide.vi, "vi-VN");
  };

  return (
    <section aria-label="Hai câu chuyện cô giao">
      <h2
        className="text-lg sm:text-xl font-black text-slate-800"
        style={{ fontFamily: "var(--font-heading)" }}
      >
        📚 Hai câu chuyện cô giao
      </h2>
      <p className="text-xs sm:text-sm text-text-light font-semibold mt-1 leading-relaxed">
        Bé chọn một câu chuyện để xem hoặc luyện đọc nhé!
      </p>

      {/* Chọn truyện */}
      <div className="grid grid-cols-2 gap-2.5 mt-3" role="tablist" aria-label="Chọn truyện">
        <button
          type="button"
          role="tab"
          aria-selected={activeStoryId === "friend"}
          onClick={() => switchStory("friend")}
          className={`relative rounded-2xl p-3 border-2 text-left transition-all cursor-pointer flex items-start gap-2 sm:gap-2.5 ${
            activeStoryId === "friend"
              ? "bg-white border-pink-300 shadow-md"
              : "glass-card border-white/70 hover:border-pink-200"
          }`}
        >
          <span className="text-2xl sm:text-3xl shrink-0 select-none" aria-hidden>
            🐭
          </span>
          <span className="flex-1 min-w-0">
            <span
              className="block text-xs sm:text-sm font-black text-slate-800 leading-tight"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Do you want to be my friend?
            </span>
            <span className="block text-[10px] sm:text-[11px] text-text-light font-semibold mt-1">
              🎬 Video kể chuyện • {BAO_YEN_FRIEND_STORY.duration}
            </span>
          </span>
          {friendViewed && (
            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center ring-2 ring-white shadow-sm">
              <Check size={12} strokeWidth={3.5} aria-hidden />
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeStoryId === "seagull"}
          onClick={() => switchStory("seagull")}
          className={`relative rounded-2xl p-3 border-2 text-left transition-all cursor-pointer flex items-start gap-2 sm:gap-2.5 ${
            activeStoryId === "seagull"
              ? "bg-white border-sky-300 shadow-md"
              : "glass-card border-white/70 hover:border-sky-200"
          }`}
        >
          <span className="text-2xl sm:text-3xl shrink-0 select-none" aria-hidden>
            🐦
          </span>
          <span className="flex-1 min-w-0">
            <span
              className="block text-xs sm:text-sm font-black text-slate-800 leading-tight"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Seagull
            </span>
            <span className="block text-[10px] sm:text-[11px] text-text-light font-semibold mt-1">
              📖 Luyện đọc tương tác • {slides.length} trang
            </span>
          </span>
          {seagullViewed && (
            <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center ring-2 ring-white shadow-sm">
              <Check size={12} strokeWidth={3.5} aria-hidden />
            </span>
          )}
        </button>
      </div>

      {/* Nội dung truyện đang chọn */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeStoryId}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
          className="glass-card p-3.5 sm:p-5 mt-3 border-2 border-white/80"
        >
          {activeStoryId === "friend" ? (
            <>
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="px-2 py-0.5 rounded-full bg-pink-100 text-pink-700 text-[10px] sm:text-[11px] font-extrabold">
                  📖 Truyện 1
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] sm:text-[11px] font-extrabold">
                  🎬 YouTube • {BAO_YEN_FRIEND_STORY.duration}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] sm:text-[11px] font-extrabold">
                  👧 3–7 tuổi
                </span>
              </div>
              <h3
                className="text-lg sm:text-xl font-black text-slate-800 leading-tight"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {BAO_YEN_FRIEND_STORY.title}
              </h3>
              <p className="text-xs sm:text-sm text-text-light font-semibold mt-1 leading-relaxed">
                {BAO_YEN_FRIEND_STORY.description}
              </p>

              {/* Video YouTube: bấm mới tải iframe để trang nhẹ và an toàn cho bé */}
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 shadow-lg border-2 border-white/70 mt-3">
                {videoLoaded ? (
                  <iframe
                    className="absolute inset-0 w-full h-full"
                    src={`https://www.youtube.com/embed/${BAO_YEN_FRIEND_STORY.youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                    title={`Câu chuyện ${BAO_YEN_FRIEND_STORY.title}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={handlePlayVideo}
                    aria-label={`Phát video câu chuyện ${BAO_YEN_FRIEND_STORY.title}`}
                    className="absolute inset-0 w-full h-full group cursor-pointer"
                  >
                    <img
                      src={`https://img.youtube.com/vi/${BAO_YEN_FRIEND_STORY.youtubeId}/hqdefault.jpg`}
                      alt=""
                      className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                      loading="lazy"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" aria-hidden />
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-red-600 text-white flex items-center justify-center shadow-2xl ring-4 ring-white/70 group-hover:scale-105 transition-transform">
                        <Play size={30} fill="currentColor" className="ml-1" aria-hidden />
                      </span>
                    </span>
                    <span className="absolute bottom-2.5 left-3 right-3 text-left text-white font-extrabold text-xs sm:text-sm drop-shadow flex items-center gap-1.5">
                      ▶ Bấm để xem câu chuyện trên YouTube
                    </span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                <p className="text-[10px] sm:text-[11px] text-text-light font-semibold">
                  Video phát từ YouTube, nếu có quảng cáo bố mẹ bỏ qua giúp bé nhé!
                </p>
                <a
                  href={`https://www.youtube.com/watch?v=${BAO_YEN_FRIEND_STORY.youtubeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] sm:text-xs font-extrabold text-pink-600 hover:text-pink-700 inline-flex items-center gap-1"
                >
                  Mở trên YouTube <ExternalLink size={12} aria-hidden />
                </a>
              </div>

              <p className="text-[11px] sm:text-xs bg-pink-50 border border-pink-100 text-pink-900 rounded-xl px-3 py-2 font-semibold leading-relaxed mt-3">
                💡 {BAO_YEN_FRIEND_STORY.tip}
              </p>

              {/* Các bạn động vật trong truyện */}
              <div className="mt-3 rounded-2xl bg-white/80 border border-purple-100 p-3 sm:p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-sm font-extrabold text-slate-700">
                      🐾 Các bạn động vật trong truyện
                    </p>
                    <p className="text-[11px] sm:text-xs text-text-light font-semibold mt-0.5">
                      Chạm vào từng bạn để nghe câu mẫu “It&apos;s a ...”.
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={handleAskQuestion}
                    className="shrink-0 px-3 py-1.5 rounded-full bg-purple-600 hover:bg-purple-700 text-white text-[11px] sm:text-xs font-extrabold shadow-sm flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 size={13} aria-hidden /> What animal is it?
                  </motion.button>
                </div>
                <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-2.5">
                  {BAO_YEN_FRIEND_STORY.animals.map((animal) => {
                    const active = activeAnimalKey === animal.key;
                    return (
                      <motion.button
                        key={animal.key}
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleAnimalTap(animal)}
                        aria-label={`Nghe câu It's ${animal.article} ${animal.label}`}
                        className={`px-2.5 py-1.5 rounded-full border text-xs sm:text-sm font-extrabold flex items-center gap-1 cursor-pointer transition-all ${
                          active
                            ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                            : "bg-purple-50 hover:bg-purple-100 text-purple-800 border-purple-200/80"
                        }`}
                      >
                        <span aria-hidden>{animal.emoji}</span>
                        <span>{animal.label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 text-[10px] sm:text-[11px] font-extrabold">
                  📖 Truyện 2
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] sm:text-[11px] font-extrabold">
                  ✨ Luyện đọc tương tác • {slides.length} trang
                </span>
              </div>
              <h3
                className="text-lg sm:text-xl font-black text-slate-800 leading-tight"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {BAO_YEN_SEAGULL_STORY.title}
              </h3>
              <p className="text-[11px] sm:text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2 font-semibold leading-relaxed mt-2">
                📌 {BAO_YEN_SEAGULL_STORY.note}
              </p>

              {/* Trang truyện tương tác */}
              <div className="mt-3 rounded-3xl overflow-hidden border-2 border-white/80 shadow-md bg-white/85">
                <div
                  className="relative h-40 sm:h-52 flex items-center justify-center overflow-hidden"
                  style={{ background: slide.bg }}
                >
                  <span className="absolute -left-6 -top-6 w-24 h-24 rounded-full bg-white/35 blur-sm" aria-hidden />
                  <span className="absolute -right-4 bottom-2 w-16 h-16 rounded-full bg-white/30 blur-sm" aria-hidden />
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={slideIndex}
                      initial={{ opacity: 0, scale: 0.82, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.9, y: -8 }}
                      transition={{ duration: 0.22 }}
                      className="flex items-center justify-center gap-2 sm:gap-3 relative z-10"
                    >
                      {slide.scene.map((emoji, index) => (
                        <motion.span
                          key={`${slideIndex}-${index}`}
                          animate={{ y: [0, -5, 0] }}
                          transition={{ duration: 2 + index * 0.35, repeat: Infinity, ease: "easeInOut" }}
                          className="text-5xl sm:text-6xl drop-shadow-md select-none"
                          aria-hidden
                        >
                          {emoji}
                        </motion.span>
                      ))}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="p-4 sm:p-5 text-center">
                  {/* Chấm chuyển trang */}
                  <div className="flex items-center justify-center gap-1.5 mb-3" role="tablist" aria-label="Chọn trang truyện">
                    {slides.map((_, index) => (
                      <button
                        key={index}
                        type="button"
                        role="tab"
                        aria-selected={index === slideIndex}
                        aria-label={`Trang ${index + 1}`}
                        onClick={() => goToSlide(index)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          index === slideIndex ? "w-6 bg-sky-500" : "w-2 bg-slate-200 hover:bg-slate-300"
                        }`}
                      />
                    ))}
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={slideIndex}
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -18 }}
                      transition={{ duration: 0.2 }}
                      className="min-h-[104px] sm:min-h-[112px] flex flex-col justify-center"
                    >
                      {slide.en.map((line) => (
                        <p
                          key={line}
                          className="text-lg sm:text-2xl font-black text-slate-800 leading-snug"
                          style={{ fontFamily: "var(--font-heading)" }}
                        >
                          {line}
                        </p>
                      ))}
                      <p className="text-xs sm:text-sm text-text-light font-semibold mt-2 leading-relaxed">
                        {slide.vi}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={handleReadSlide}
                      className="px-4 py-2.5 rounded-2xl text-white text-sm font-extrabold shadow-md flex items-center gap-1.5 cursor-pointer"
                      style={{
                        background: "linear-gradient(135deg, #38BDF8, #0EA5E9)",
                        fontFamily: "var(--font-heading)",
                      }}
                    >
                      <Volume2 size={17} aria-hidden /> Nghe đọc
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={handleReadSlideVi}
                      className="px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-600 text-sm font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 size={16} aria-hidden /> Nghe nghĩa
                    </motion.button>
                  </div>
                  <p className="text-[11px] text-text-light font-semibold mt-2.5">
                    Bé đọc to theo cô nhé! Chạm “Nghe đọc” để nghe từng câu tiếng Anh.
                  </p>
                </div>
              </div>

              {/* Chuyển trang */}
              <div className="flex items-center justify-between gap-2 mt-3">
                <motion.button
                  type="button"
                  whileTap={{ scale: slideIndex === 0 ? 1 : 0.94 }}
                  disabled={slideIndex === 0}
                  onClick={() => goToSlide(slideIndex - 1)}
                  className={`px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1 border transition-all ${
                    slideIndex === 0
                      ? "bg-white/50 text-slate-300 border-white/60 cursor-not-allowed"
                      : "bg-white/90 text-sky-700 border-sky-200 shadow-sm cursor-pointer hover:bg-sky-50"
                  }`}
                >
                  <ChevronLeft size={18} aria-hidden /> Trang trước
                </motion.button>

                <span className="text-xs font-extrabold text-slate-500 shrink-0">
                  {slideIndex + 1} / {slides.length}
                </span>

                {isLastSlide ? (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => goToSlide(0)}
                    className="px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1 border bg-white/90 text-emerald-700 border-emerald-200 shadow-sm cursor-pointer hover:bg-emerald-50"
                  >
                    <RotateCcw size={15} aria-hidden /> Đọc lại
                  </motion.button>
                ) : (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => goToSlide(slideIndex + 1)}
                    className="px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center gap-1 text-white shadow-md cursor-pointer"
                    style={{ background: "linear-gradient(135deg, #38BDF8, #0284C7)" }}
                  >
                    Trang sau <ChevronRight size={18} aria-hidden />
                  </motion.button>
                )}
              </div>

              {isLastSlide && (
                <motion.p
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center text-xs sm:text-sm font-extrabold text-emerald-600 mt-3"
                >
                  🎉 Bảo Yến đã đọc hết truyện “Seagull” rồi! Giỏi quá!
                </motion.p>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
