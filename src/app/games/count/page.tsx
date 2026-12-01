"use client";

import { useMemo } from "react";
import { CalmChoiceGame, type ChoiceRound, type Choice } from "@/components/junior/CalmChoiceGame";
import { getJuniorPool, VI_NUMBER_WORDS } from "@/data/juniorGames";
import { useAppStore } from "@/stores/appStore";

const ROUNDS = 5;
// MOET mầm non: trẻ 3-4 tuổi đếm trong phạm vi 5, trẻ 4-5 tuổi trong phạm vi 10.
// Vòng đầu dễ (1-5); vẫn có món đếm tới 10 cho bé lớn. Không ép.
const MAX_COUNT = 10;

function shuffle<T>(arr: T[]): T[] { return [...arr].sort(() => Math.random() - 0.5); }

export default function CountPage() {
  const addStars = useAppStore((s) => s.addStars);

  const rounds = useMemo<ChoiceRound[]>(() => {
    // Bể động vật + trái cây + hình khối dễ nhận biết; chọn món không trùng để đếm rõ.
    const pool = getJuniorPool(["animals-basic", "fruits-basic", "shapes"]);
    const order = shuffle(pool);
    const out: ChoiceRound[] = [];

    for (let r = 0; r < ROUNDS; r++) {
      const item = order[r % order.length];
      const range = r < 2 ? 5 : MAX_COUNT; // 2 vòng đầu trong 1-5, sau đó tới 1-10
      const n = 1 + Math.floor(Math.random() * range); // 1..range
      // Chọn đáp án số: đúng + 2 số khác
      const distractors = shuffle(Array.from({ length: range }, (_, i) => i + 1).filter((x) => x !== n)).slice(0, 2);
      const nums = shuffle([n, ...distractors]);
      const choices: Choice[] = nums.map((num) => ({ id: String(num), emoji: "🔢", labelVi: VI_NUMBER_WORDS[num] }));

      out.push({
        key: `count-${r}`,
        promptText: `Có mấy ${item.vi}? Hãy đếm rồi chạm đúng số.`,
        correctSpeak: `Đúng rồi! Có ${VI_NUMBER_WORDS[n]}. ${n}.`,
        hideLabels: false,
        promptNode: (
          <div className="glass-card rounded-3xl p-3 border-2 border-amber-200 bg-amber-50/70 w-full max-w-md">
            <div className={`grid gap-1.5 place-items-center ${n <= 5 ? "grid-cols-3" : "grid-cols-4"}`}>
              {Array.from({ length: n }).map((_, i) => (
                <span key={i} className="text-3xl sm:text-4xl" aria-hidden>{item.emoji}</span>
              ))}
            </div>
            <p className="text-xs font-bold text-text-light mt-2 text-center">Đếm {item.vi} nhé!</p>
          </div>
        ),
        choices,
        correctId: String(n),
      });
    }
    return out;
  }, []);

  return (
    <CalmChoiceGame
      title="Đếm Số 1-10"
      emoji="🔢"
      rounds={rounds}
      choiceColumns={3}
      addStars={addStars}
      renderChoice={(choice) => (
        <div className="flex flex-col items-center justify-center gap-0.5 py-1">
          <span className="text-4xl sm:text-5xl font-extrabold" style={{ fontFamily: "var(--font-heading)", color: "#F59E0B" }}>{choice.id}</span>
          <span className="text-xs sm:text-sm font-bold text-text-light">{choice.labelVi}</span>
        </div>
      )}
      completeMessage="Đếm giỏi quá!"
    />
  );
}
