"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { JuniorGameShell, JuniorItemArt } from "@/components/junior/JuniorGameShell";
import { JuniorGameResult, type JuniorPlayProps } from "@/components/junior/JuniorGameSession";
import { useSpeech } from "@/hooks/useSpeech";
import { playSFX } from "@/utils/soundEffects";
import {
  SORT_BASKETS,
  getSortItems,
  type SortCategory,
  type SortItem,
} from "@/data/juniorGames";

const ROUNDS = 2;

interface SortRound {
  key: string;
  baskets: SortCategory[];
  items: SortItem[];
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function buildRound(level: number, roundIndex: number): SortRound {
  const all = getSortItems();
  const categories: SortCategory[] = level >= 3 ? ["animal", "fruit", "toy"] : ["animal", "fruit"];
  const itemCount = level === 1 ? 4 : 6;
  const picked: SortItem[] = [];

  // Chia đều mỗi nhóm, sau đó bù cho đủ số món.
  const perCategory = Math.floor(itemCount / categories.length);
  categories.forEach((category, index) => {
    const source = shuffle(all.filter((item) => item.category === category));
    const needed = perCategory + (index === 0 ? itemCount % categories.length : 0);
    picked.push(...source.slice(0, needed));
  });

  // Bù nếu một nhóm không đủ món.
  if (picked.length < itemCount) {
    const used = new Set(picked.map((item) => item.id));
    const extra = shuffle(all.filter((item) => !used.has(item.id) && categories.includes(item.category)));
    picked.push(...extra.slice(0, itemCount - picked.length));
  }

  return {
    key: `sort-${level}-${roundIndex}`,
    baskets: categories,
    items: shuffle(picked),
  };
}

export function CalmSortGame({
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
  const [roundIndex, setRoundIndex] = useState(0);
  const [sortedIds, setSortedIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrongBasket, setWrongBasket] = useState<SortCategory | null>(null);
  const [wrongTries, setWrongTries] = useState(0);
  const [solved, setSolved] = useState(false);
  const [earned, setEarned] = useState(0);
  const [finished, setFinished] = useState(false);

  const round = useMemo(() => buildRound(level, roundIndex), [level, roundIndex]);
  const baskets = SORT_BASKETS.filter((basket) => round.baskets.includes(basket.key));
  const selectedItem = round.items.find((item) => item.id === selectedId);
  const roundDone = sortedIds.length >= round.items.length;

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!mounted || finished) return;
    const t = setTimeout(
      () => speak("Chạm một món trong khay, rồi chạm vào giỏ đúng nhóm của món đó.", "vi-VN"),
      250
    );
    return () => clearTimeout(t);
  }, [mounted, finished, roundIndex, speak]);

  const handlePickItem = useCallback(
    (item: SortItem) => {
      if (solved || sortedIds.includes(item.id)) return;
      playSFX("tap");
      setSelectedId(item.id);
      setWrongTries(0);
      speak(item.labelVi, "vi-VN");
    },
    [solved, sortedIds, speak]
  );

  const handleBasket = useCallback(
    (category: SortCategory) => {
      if (!selectedItem || solved || roundDone) {
        speak("Chạm một món trong khay trước nhé.", "vi-VN");
        return;
      }
      const basket = SORT_BASKETS.find((b) => b.key === category);
      if (selectedItem.category === category) {
        playSFX("pop");
        const nextSorted = [...sortedIds, selectedItem.id];
        setSortedIds(nextSorted);
        setSelectedId(null);
        setWrongTries(0);
        speak(`${selectedItem.labelVi} vào giỏ ${basket?.labelVi ?? ""}. Giỏi quá!`, "vi-VN");
        if (nextSorted.length >= round.items.length) {
          playSFX("correct");
          setSolved(true);
          setEarned((e) => e + 1);
          speak("Xếp hết rồi! Giỏi quá!", "vi-VN");
        }
      } else {
        playSFX("boop");
        setWrongBasket(category);
        setWrongTries((n) => n + 1);
        speak(wrongTries + 1 >= 2 ? "Món này thuộc giỏ được tô xanh nhé." : "Chưa đúng giỏ này, thử giỏ khác nhé.", "vi-VN");
        window.setTimeout(() => setWrongBasket(null), 500);
      }
    },
    [selectedItem, solved, roundDone, round.items.length, sortedIds, speak, wrongTries]
  );

  const goNext = useCallback(() => {
    if (!solved) return;
    playSFX("tap");
    if (roundIndex + 1 >= ROUNDS) {
      const stars = earned + 1;
      onFinish({
        stars,
        total: ROUNDS,
        detailText: `Bé đã xếp gọn ${ROUNDS} khay đồ và nhận ${stars} ⭐.`,
      });
      setFinished(true);
    } else {
      setRoundIndex((i) => i + 1);
      setSortedIds([]);
      setSelectedId(null);
      setWrongTries(0);
      setSolved(false);
    }
  }, [solved, roundIndex, earned, onFinish]);

  if (finished) {
    return (
      <JuniorGameResult
        title="Phân Loại Đồ Vật"
        emoji="🧺"
        stars={earned + 1}
        total={ROUNDS}
        detailText={`Bé đã xếp gọn ${ROUNDS} khay đồ và nhận ${earned + 1} ⭐.`}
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

  return (
    <JuniorGameShell
      title="Phân Loại Đồ Vật"
      emoji="🧺"
      backHref={backHref}
      promptText="Chạm một món trong khay, rồi chạm vào giỏ đúng nhóm của món đó."
      progressCurrent={roundIndex + 1}
      progressTotal={ROUNDS}
      earnedStars={earned}
    >
      <div className="flex-1 flex flex-col justify-center gap-3 py-2">
        <div className="flex items-center justify-center gap-2 min-h-[44px]">
          {selectedItem ? (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-sky-100 text-sky-900 text-sm font-bold"
            >
              <span>Đang cầm:</span>
              <span className="text-xl" aria-hidden>{selectedItem.emoji}</span>
              <span>{selectedItem.labelVi}</span>
            </motion.div>
          ) : (
            <p className="text-sm text-text-light">Chạm một món trong khay để bắt đầu 👆</p>
          )}
        </div>

        {/* Khay đồ */}
        <div className="glass-card rounded-3xl p-3 sm:p-4">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-3">
            <AnimatePresence>
              {round.items.filter((item) => !sortedIds.includes(item.id)).map((item) => {
                const selected = selectedId === item.id;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: selected ? 1.04 : 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handlePickItem(item)}
                    aria-pressed={selected}
                    aria-label={item.labelVi}
                    className={[
                      "relative rounded-2xl bg-white border-2 shadow-sm p-1.5 flex flex-col items-center justify-center gap-0.5 min-h-[88px] sm:min-h-[104px]",
                      selected ? "border-sky-400 ring-4 ring-sky-200" : "border-white/80 hover:border-sky-300",
                    ].join(" ")}
                  >
                    <JuniorItemArt
                      emoji={item.emoji}
                      photoUrl={item.photoUrl}
                      illustrationUrl={item.illustrationUrl}
                      alt={item.labelVi}
                      sizeClass="w-11 h-11 sm:w-14 sm:h-14"
                    />
                    <span className="text-[10px] sm:text-xs font-bold text-text-light leading-tight text-center line-clamp-1 w-full">
                      {item.labelVi}
                    </span>
                    {selected && (
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-sky-500 text-white text-[10px] font-black flex items-center justify-center" aria-hidden>
                        ✓
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Giỏ */}
        <div className={`grid gap-2 sm:gap-3 ${baskets.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
          {baskets.map((basket) => {
            const itemsInBasket = round.items.filter(
              (item) => item.category === basket.key && sortedIds.includes(item.id)
            );
            const wrong = wrongBasket === basket.key;
            // Gợi ý sau 2 lần chọn sai giỏ: tô xanh giỏ đúng.
            const hint = !wrong && !!selectedItem && wrongTries >= 2 && selectedItem.category === basket.key;
            return (
              <motion.button
                key={basket.key}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => handleBasket(basket.key)}
                aria-label={`Giỏ ${basket.labelVi}`}
                className={[
                  "relative rounded-3xl border-2 p-2.5 sm:p-3 min-h-[120px] sm:min-h-[136px] flex flex-col items-center justify-center gap-1 bg-white/80 shadow-sm transition-colors",
                  wrong
                    ? "border-amber-400 bg-amber-50"
                    : hint
                      ? "border-emerald-400 bg-emerald-50 ring-4 ring-emerald-200"
                      : "border-white/80 hover:bg-white",
                ].join(" ")}
                style={selectedItem && !hint ? { borderColor: basket.color } : undefined}
              >
                {hint && (
                  <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-emerald-500 text-white text-sm font-black flex items-center justify-center shadow" aria-hidden>
                    ✓
                  </span>
                )}
                <span className="text-3xl sm:text-4xl" aria-hidden>{basket.emoji}</span>
                <span className="text-xs sm:text-sm font-extrabold" style={{ fontFamily: "var(--font-heading)", color: basket.color }}>
                  {basket.labelVi}
                </span>
                <div className="flex flex-wrap items-center justify-center gap-1 min-h-[24px]">
                  {itemsInBasket.length === 0 ? (
                    <span className="text-[10px] text-text-light">Chưa có món</span>
                  ) : (
                    itemsInBasket.map((item) => (
                      <motion.span
                        key={item.id}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="text-xl"
                        title={item.labelVi}
                        aria-label={item.labelVi}
                      >
                        {item.emoji}
                      </motion.span>
                    ))
                  )}
                </div>
                <span className="text-[10px] font-bold text-text-light">{itemsInBasket.length} món</span>
              </motion.button>
            );
          })}
        </div>

        <div className="min-h-[52px] flex items-center justify-center">
          {solved ? (
            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              whileTap={{ scale: 0.96 }}
              onClick={goNext}
              className="px-7 py-3 rounded-2xl text-white font-bold shadow-md min-h-[52px]"
              style={{ background: "linear-gradient(135deg, #34D399, #10B981)", fontFamily: "var(--font-heading)" }}
            >
              {roundIndex + 1 >= ROUNDS ? "Xem kết quả 🎉" : "Khay tiếp theo →"}
            </motion.button>
          ) : (
            <span className="text-sm text-text-light">
              {roundDone ? "Sắp xong rồi!" : `${sortedIds.length}/${round.items.length} món đã vào giỏ`}
            </span>
          )}
        </div>
      </div>
    </JuniorGameShell>
  );
}
