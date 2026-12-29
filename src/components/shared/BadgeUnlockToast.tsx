"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useAppStore } from "@/stores/appStore";
import { ALL_BADGES } from "./BadgesModal";
import { playSFX, speakCheer } from "@/utils/soundEffects";

/** Thông báo rõ ràng + tiếng chúc mừng khi bé mở khóa huy hiệu mới. */
export default function BadgeUnlockToast() {
  const unlockedBadges = useAppStore((state) => state.unlockedBadges);
  const knownRef = useRef<string[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const current = unlockedBadges || [];
    if (knownRef.current === null) {
      knownRef.current = current;
      return;
    }
    const newlyUnlocked = current.filter((id) => !knownRef.current?.includes(id));
    knownRef.current = current;
    if (newlyUnlocked.length === 0) return;

    const badge = ALL_BADGES.find((item) => item.id === newlyUnlocked[0]);
    const label = badge ? `${badge.emoji} ${badge.title}` : "Huy hiệu mới";
    setToast(label);
    playSFX("cheer");
    speakCheer(`Chúc mừng bé nhận được ${badge?.title || "huy hiệu mới"}!`);

    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [unlockedBadges]);

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast}
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.95 }}
          className="fixed left-1/2 top-4 z-[1300] -translate-x-1/2 pointer-events-none"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2 rounded-2xl bg-white/95 px-5 py-3 text-sm sm:text-base font-extrabold text-amber-700 shadow-xl border-2 border-amber-300 backdrop-blur">
            <Sparkles size={20} className="text-amber-500" />
            <span>Chúc mừng! {toast}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
