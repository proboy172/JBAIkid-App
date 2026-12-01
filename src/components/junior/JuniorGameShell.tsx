"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { getOptimizedImageSources, JUNIOR_SIZES } from "@/utils/imageSources";
import BackButton from "@/components/layout/BackButton";
import { useSpeech } from "@/hooks/useSpeech";
import { playSFX } from "@/utils/soundEffects";

export function JuniorGameShell({
  title,
  emoji,
  backHref = "/games",
  backLabel = "Khu Vui Chơi",
  promptText,
  promptLang = "vi-VN",
  progressCurrent,
  progressTotal,
  earnedStars,
  children,
}: {
  title: string;
  emoji: string;
  backHref?: string;
  backLabel?: string;
  /** Câu nhắc ngắn đọc bằng giọng nói; nút "Nghe lại" đọc lại. */
  promptText?: string;
  promptLang?: "vi-VN" | "en-US";
  progressCurrent?: number;
  progressTotal?: number;
  earnedStars?: number;
  children: ReactNode;
}) {
  const { speak } = useSpeech();

  return (
    <div className="min-h-dvh w-full select-none flex flex-col">
      {/* Header */}
      <div className="pt-2 sm:pt-4 pb-2 px-4 sm:px-5 z-10 shrink-0 max-w-3xl mx-auto w-full">
        <div className="flex items-center justify-between gap-2">
          {/* Thoát luôn 1 chạm */}
          <BackButton label={backLabel} href={backHref} />
          <div className="flex items-center gap-2 shrink-0">
            {typeof earnedStars === "number" && (
              <span className="glass-card px-3 py-1 text-sm font-bold flex items-center gap-1" aria-label={`${earnedStars} sao`}>
                <span>⭐</span>
                <span style={{ color: "var(--color-primary)", fontFamily: "var(--font-heading)" }}>{earnedStars}</span>
              </span>
            )}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-2xl shrink-0" aria-hidden>{emoji}</span>
            <h1 className="text-lg sm:text-2xl font-extrabold truncate" style={{ fontFamily: "var(--font-heading)", color: "var(--color-text)" }}>
              {title}
            </h1>
          </div>
          {typeof progressCurrent === "number" && typeof progressTotal === "number" && (
            <span className="text-xs sm:text-sm font-bold text-text-light shrink-0">
              {progressCurrent}/{progressTotal}
            </span>
          )}
        </div>

        {/* Thanh tiến trình nhẹ */}
        {typeof progressCurrent === "number" && typeof progressTotal === "number" && progressTotal > 0 && (
          <div className="mt-2 h-2 w-full rounded-full bg-white/70 overflow-hidden" aria-hidden>
            <motion.div
              className="h-full rounded-full"
              style={{ background: "linear-gradient(135deg, #FF6B9D, #C084FC)" }}
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (progressCurrent / progressTotal) * 100)}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>
        )}

        {/* Nút nghe lại câu nhắc */}
        {promptText && (
          <div className="mt-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => { playSFX("tap"); speak(promptText, promptLang); }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl glass-card border border-white/60 text-sm font-bold text-text-light hover:text-primary transition-colors min-h-[44px]"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              🔊 Nghe lại
            </motion.button>
          </div>
        )}
      </div>

      {/* Khu chơi */}
      <div className="flex-1 px-4 sm:px-6 pb-8 z-10 w-full max-w-3xl mx-auto flex flex-col">
        {children}
      </div>
    </div>
  );
}

/** Thẻ hình ảnh món đồ, vùng chạm lớn; ưu tiên ảnh, fallback emoji. */
export function JuniorItemArt({
  emoji,
  photoUrl,
  illustrationUrl,
  alt,
  sizeClass = "w-24 h-24 sm:w-28 sm:h-28",
}: {
  emoji: string;
  photoUrl?: string;
  illustrationUrl?: string;
  alt: string;
  sizeClass?: string;
}) {
  // Trò chơi ưu tiên ảnh 3D nhẹ (~40KB) thay vì ảnh thực tế hàng MB; fallback emoji luôn sẵn.
  const src = illustrationUrl || photoUrl;
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  const showFallback = !src || failed || !loaded;
  const opt = getOptimizedImageSources(src, JUNIOR_SIZES);

  return (
    <div className={`${sizeClass} relative flex items-center justify-center`}>
      {/* Emoji luôn hiện trước khi ảnh tải xong / nếu ảnh lỗi → không thấy ô trống. */}
      <span
        className="junior-emoji-fallback text-5xl sm:text-6xl items-center justify-center w-full h-full absolute inset-0"
        style={{ display: showFallback ? "flex" : "none" }}
        aria-hidden
      >
        {emoji}
      </span>
      {opt && !failed ? (
        <img
          src={opt.src}
          srcSet={opt.srcSet}
          sizes={opt.sizes}
          alt={alt}
          className="w-full h-full object-contain relative"
          loading="eager"
          decoding="async"
          style={{ opacity: loaded ? 1 : 0 }}
          onLoad={() => setLoaded(true)}
          onError={() => { setFailed(true); setLoaded(false); }}
        />
      ) : null}
    </div>
  );
}
