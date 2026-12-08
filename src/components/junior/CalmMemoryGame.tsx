"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { JuniorGameShell, JuniorItemArt } from "@/components/junior/JuniorGameShell";
import { JuniorGameResult, type JuniorPlayProps } from "@/components/junior/JuniorGameSession";
import { useSpeech } from "@/hooks/useSpeech";
import { playSFX } from "@/utils/soundEffects";
import { getUniqueJuniorPool } from "@/data/juniorGames";

const PAIRS_BY_LEVEL = [3, 4, 6];
const MEMORY_TOPICS = ["animals-basic", "fruits-basic", "toys"] as const;

interface MemoryCardData {
  uid: string;
  itemId: string;
  emoji: string;
  labelVi: string;
  photoUrl?: string;
  illustrationUrl?: string;
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function buildDeck(level: number): { cards: MemoryCardData[]; pairs: number } {
  const pairs = PAIRS_BY_LEVEL[Math.min(3, Math.max(1, level)) - 1];
  const items = shuffle(getUniqueJuniorPool(MEMORY_TOPICS)).slice(0, pairs);
  const cards = items.flatMap((item, index) =>
    ["a", "b"].map((side) => ({
      uid: `pair${index}-${side}`,
      itemId: item.en,
      emoji: item.emoji,
      labelVi: item.vi,
      photoUrl: item.photoUrl,
      illustrationUrl: item.illustrationUrl,
    }))
  );
  return { cards: shuffle(cards), pairs: items.length };
}

export function CalmMemoryGame({
  level,
  onFinish,
  onReplay,
  onNextLevel,
  onChangeLevel,
  hasNextLevel,
  backHref = "/games",
}: Omit<JuniorPlayProps, "level"> & { level: number; backHref?: string }) {
  const { speak } = useSpeech();
  const [mounted, setMounted] = useState(false);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [lock, setLock] = useState(false);
  const [moves, setMoves] = useState(0);
  const [finished, setFinished] = useState(false);
  const [preview, setPreview] = useState(false);

  const { cards, pairs } = useMemo(() => buildDeck(level), [level]);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!mounted || finished || level <= 2) return;
    const t = setTimeout(() => speak("Lật hai thẻ để tìm cặp hình giống nhau nhé.", "vi-VN"), 250);
    return () => clearTimeout(t);
  }, [mounted, finished, level, speak]);

  // Mức Dễ & Vừa: lật lên cho bé xem trước vài giây rồi mới úp xuống.
  useEffect(() => {
    if (!mounted || level > 2) return;
    let closed = false;
    setPreview(true);
    setLock(true);
    speak("Xem trước các thẻ nhé!", "vi-VN");
    const t = window.setTimeout(() => {
      closed = true;
      setPreview(false);
      setLock(false);
      speak("Bắt đầu tìm cặp nhé!", "vi-VN");
    }, 2600);
    return () => {
      window.clearTimeout(t);
      if (!closed) setLock(false);
    };
  }, [mounted, level, speak]);

  const handleFlip = useCallback(
    (uid: string) => {
      if (!mounted || lock || finished || flipped.includes(uid)) return;
      const card = cards.find((c) => c.uid === uid);
      if (!card || matched.includes(card.itemId)) return;

      playSFX("tap");
      const next = [...flipped, uid];
      setFlipped(next);

      if (next.length < 2) return;

      const first = cards.find((c) => c.uid === next[0]);
      if (!first) return;
      setMoves((m) => m + 1);
      setLock(true);

      if (first.itemId === card.itemId) {
        window.setTimeout(() => {
          playSFX("correct");
          speak(card.labelVi, "vi-VN");
          const nextMatched = [...matched, card.itemId];
          setMatched(nextMatched);
          setFlipped([]);
          setLock(false);
          if (nextMatched.length >= pairs) {
            setFinished(true);
            onFinish({
              stars: pairs + 1,
              total: pairs,
              detailText: `Bé đã tìm hết ${pairs} cặp thẻ và nhận ${pairs + 1} ⭐.`,
            });
          }
        }, 380);
      } else {
        window.setTimeout(() => {
          playSFX("boop");
          setFlipped([]);
          setLock(false);
        }, 900);
      }
    },
    [mounted, lock, finished, flipped, cards, matched, pairs, speak, onFinish]
  );

  if (finished) {
    return (
      <JuniorGameResult
        title="Lật Thẻ Nhớ"
        emoji="🃏"
        stars={pairs + 1}
        total={pairs}
        detailText={`Bé đã tìm hết ${pairs} cặp thẻ sau ${moves} lượt lật.`}
        level={level}
        hasNextLevel={hasNextLevel}
        onReplay={onReplay}
        onNextLevel={onNextLevel}
        onChangeLevel={onChangeLevel}
        backHref={backHref}
      />
    );
  }

  if (!mounted) return null;

  const cols = pairs === 3 ? "grid-cols-3" : "grid-cols-4";
  const foundAll = matched.length >= pairs;

  return (
    <JuniorGameShell
      title="Lật Thẻ Nhớ"
      emoji="🃏"
      backHref={backHref}
      promptText="Lật hai thẻ để tìm cặp hình giống nhau nhé."
      progressCurrent={matched.length}
      progressTotal={pairs}
      earnedStars={matched.length}
    >
      <div className="flex-1 flex flex-col items-center justify-center gap-4 py-3">
        <div className="flex items-center gap-2 text-sm font-bold text-text-light">
          <span>🃏 {pairs} cặp thẻ</span>
          <span aria-hidden>·</span>
          <span>🔄 {moves} lượt lật</span>
        </div>

        <div className={`w-full max-w-2xl grid ${cols} gap-2 sm:gap-3`}>
          {cards.map((card) => {
            const faceUp = preview || flipped.includes(card.uid) || matched.includes(card.itemId);
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(card.uid)}
                disabled={faceUp || lock || foundAll}
                aria-label={faceUp ? card.labelVi : "Thẻ đang úp"}
                className="relative h-[92px] sm:h-[112px] rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                style={{ perspective: 700 }}
              >
                <motion.div
                  className="absolute inset-0"
                  animate={{ rotateY: faceUp ? 180 : 0 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  style={{ transformStyle: "preserve-3d" }}
                >
                  {/* Mặt úp */}
                  <div
                    className="absolute inset-0 rounded-2xl flex items-center justify-center shadow-sm border-2 border-white/70"
                    style={{
                      backfaceVisibility: "hidden",
                      background: "linear-gradient(135deg, #C084FC, #FF6B9D)",
                    }}
                    aria-hidden
                  >
                    <span className="text-2xl sm:text-3xl text-white/90 font-black">?</span>
                  </div>
                  {/* Mặt ngửa */}
                  <div
                    className={[
                      "absolute inset-0 rounded-2xl flex flex-col items-center justify-center gap-1 bg-white border-2 shadow-sm overflow-hidden px-1",
                      matched.includes(card.itemId) ? "border-emerald-400 bg-emerald-50" : "border-sky-200",
                    ].join(" ")}
                    style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                  >
                    <JuniorItemArt
                      emoji={card.emoji}
                      photoUrl={card.photoUrl}
                      illustrationUrl={card.illustrationUrl}
                      alt={card.labelVi}
                      sizeClass="w-11 h-11 sm:w-14 sm:h-14"
                    />
                    <span className="text-[10px] sm:text-xs font-bold text-text-light leading-none line-clamp-1 text-center w-full">
                      {card.labelVi}
                    </span>
                    {matched.includes(card.itemId) && (
                      <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-500 text-white text-[9px] font-black flex items-center justify-center" aria-hidden>
                        ✓
                      </span>
                    )}
                  </div>
                </motion.div>
              </button>
            );
          })}
        </div>

        <p className="text-sm text-text-light text-center min-h-[20px]">
          {foundAll
            ? "Tìm hết rồi! 🎉"
            : preview
              ? "Nhớ các thẻ nhé! 👀"
              : lock
                ? "Hai thẻ chưa giống nhau, thử lại nhé."
                : "Chạm một thẻ để lật 👆"}
        </p>
      </div>
    </JuniorGameShell>
  );
}
