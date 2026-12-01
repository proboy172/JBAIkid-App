"use client";

import { useMemo } from "react";
import { CalmChoiceGame, type ChoiceRound, type Choice } from "@/components/junior/CalmChoiceGame";
import { JuniorItemArt } from "@/components/junior/JuniorGameShell";
import { getSortItems, SORT_BASKETS } from "@/data/juniorGames";
import { useAppStore } from "@/stores/appStore";

const ROUNDS = 6;

function shuffle<T>(arr: T[]): T[] { return [...arr].sort(() => Math.random() - 0.5); }

const basketChoices: Choice[] = SORT_BASKETS.map((b) => ({ id: b.key, emoji: b.emoji, labelVi: b.labelVi }));

export default function SortPage() {
  const addStars = useAppStore((s) => s.addStars);

  const rounds = useMemo<ChoiceRound[]>(() => {
    const items = shuffle(getSortItems());
    const out: ChoiceRound[] = [];
    for (let r = 0; r < ROUNDS; r++) {
      const item = items[r % items.length];
      out.push({
        key: `sort-${r}`,
        promptText: `Món này thuộc nhóm nào? ${item.labelVi}.`,
        correctSpeak: `Đúng rồi! ${item.labelVi} thuộc nhóm ${SORT_BASKETS.find((b) => b.key === item.category)?.labelVi}.`,
        promptNode: (
          <div className="glass-card rounded-3xl p-3 border-2 border-emerald-200 bg-emerald-50/70">
            <JuniorItemArt emoji={item.emoji} photoUrl={item.photoUrl} illustrationUrl={item.illustrationUrl} alt={item.labelVi} sizeClass="w-24 h-24 sm:w-32 sm:h-32" />
            <p className="text-xs font-bold text-text-light mt-1 text-center">{item.labelVi}</p>
          </div>
        ),
        choices: basketChoices,
        correctId: item.category,
      });
    }
    return out;
  }, []);

  return (
    <CalmChoiceGame
      title="Phân Loại Đồ Vật"
      emoji="🧺"
      rounds={rounds}
      choiceColumns={2}
      addStars={addStars}
      completeMessage="Phân loại giỏi quá!"
    />
  );
}
