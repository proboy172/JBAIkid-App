"use client";

import { useMemo } from "react";
import { CalmOrderGame, type OrderRound } from "@/components/junior/CalmOrderGame";
import { useAppStore } from "@/stores/appStore";

const ROUNDS = 5;
const N = 3;

function shuffle<T>(arr: T[]): T[] { return [...arr].sort(() => Math.random() - 0.5); }

export default function OrderPage() {
  const addStars = useAppStore((s) => s.addStars);

  const rounds = useMemo<OrderRound[]>(() => {
    const out: OrderRound[] = [];
    for (let r = 0; r < ROUNDS; r++) {
      const nums = Array.from({ length: N }, (_, i) => i + 1);
      const items = shuffle(nums.map((n) => ({ id: String(n), emoji: "🔢", labelVi: `số ${n}` })));
      out.push({
        key: `order-${r}`,
        promptText: `Sắp xếp các số từ nhỏ đến lớn: 1, 2, 3. Chạm theo thứ tự.`,
        items,
        sequence: nums.map(String),
      });
    }
    return out;
  }, []);

  return <CalmOrderGame title="Sắp Xếp Thứ Tự" emoji="📏" rounds={rounds} addStars={addStars} completeMessage="Sắp xếp thứ tự giỏi quá!" />;
}
