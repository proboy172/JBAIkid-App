"use client";

import { useMemo } from "react";
import { CalmOrderGame, type OrderItem, type OrderRound } from "@/components/junior/CalmOrderGame";
import { JuniorGameSession, getJuniorGame, type JuniorPlayProps } from "@/components/junior/JuniorGameSession";

const NUMBER_EMOJI = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

interface Seed {
  id: string;
  emoji: string;
  labelVi: string;
}

const NUMBERS: Seed[] = NUMBER_EMOJI.map((emoji, i) => ({ id: `n${i + 1}`, emoji, labelVi: `Số ${i + 1}` }));

const CHICK: Seed[] = [
  { id: "egg", emoji: "🥚", labelVi: "Quả trứng" },
  { id: "hatch", emoji: "🐣", labelVi: "Trứng nở" },
  { id: "chick", emoji: "🐥", labelVi: "Gà con" },
  { id: "hen", emoji: "🐔", labelVi: "Gà lớn" },
];

const MORNING: Seed[] = [
  { id: "wake", emoji: "🌅", labelVi: "Thức dậy" },
  { id: "brush", emoji: "🪥", labelVi: "Đánh răng" },
  { id: "breakfast", emoji: "🥣", labelVi: "Ăn sáng" },
  { id: "school", emoji: "🎒", labelVi: "Đi học" },
];

const EVENING: Seed[] = [
  { id: "dinner", emoji: "🍽️", labelVi: "Ăn tối" },
  { id: "bath", emoji: "🛁", labelVi: "Tắm rửa" },
  { id: "story", emoji: "📖", labelVi: "Đọc truyện" },
  { id: "sleep", emoji: "🌙", labelVi: "Đi ngủ" },
];

const PLANT: Seed[] = [
  { id: "seed", emoji: "🌱", labelVi: "Gieo hạt" },
  { id: "sprout", emoji: "🌿", labelVi: "Cây mọc" },
  { id: "flower", emoji: "🌸", labelVi: "Hoa nở" },
  { id: "fruit", emoji: "🍎", labelVi: "Quả chín" },
];

interface RoundSpec {
  key: string;
  promptText: string;
  items: Seed[];
  /** true = sắp từ cuối về đầu (đếm ngược). */
  reverse?: boolean;
}

const ROUNDS_BY_LEVEL: Record<number, RoundSpec[]> = {
  1: [
    { key: "n1-3", promptText: "Sắp xếp các con số từ 1 đến 3 nhé. Chạm số nhỏ nhất trước.", items: NUMBERS.slice(0, 3) },
    { key: "chick3", promptText: "Gà con nở ra như thế nào? Sắp xếp từ trước đến sau.", items: CHICK.slice(0, 3) },
    { key: "morning3", promptText: "Buổi sáng của bé gồm những việc nào? Sắp xếp từ việc làm trước đến việc làm sau.", items: MORNING.slice(0, 3) },
    { key: "plant3", promptText: "Một cái cây lớn lên như thế nào? Sắp xếp từ trước đến sau.", items: PLANT.slice(0, 3) },
  ],
  2: [
    { key: "n1-5", promptText: "Sắp xếp các con số từ 1 đến 5 nhé. Chạm số nhỏ nhất trước.", items: NUMBERS.slice(0, 5) },
    { key: "morning4", promptText: "Buổi sáng của bé gồm những việc nào? Sắp xếp từ việc làm trước đến việc làm sau.", items: MORNING },
    { key: "chick4", promptText: "Gà con nở ra và lớn lên như thế nào? Sắp xếp từ trước đến sau.", items: CHICK },
    { key: "n5-1", promptText: "Đếm ngược 5, 4, 3, 2, 1 để tên lửa bay nhé! Chạm số 5 trước.", items: NUMBERS.slice(0, 5), reverse: true },
  ],
  3: [
    { key: "n1-7", promptText: "Sắp xếp các con số từ 1 đến 7 nhé. Chạm số nhỏ nhất trước.", items: NUMBERS.slice(0, 7) },
    { key: "n7-1", promptText: "Đếm ngược từ 7 về 1 nhé! Chạm số lớn nhất trước.", items: NUMBERS.slice(0, 7), reverse: true },
    { key: "evening4", promptText: "Buổi tối trước khi đi ngủ, bé làm những gì? Sắp xếp từ trước đến sau.", items: EVENING },
    { key: "plant4", promptText: "Một cái cây lớn lên như thế nào? Sắp xếp từ trước đến sau.", items: PLANT },
  ],
};

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

/** Xáo trộn các món hiển thị nhưng không để trùng thứ tự đúng. */
function shuffleAway<T>(arr: T[], correct: T[]): T[] {
  let out = shuffle(arr);
  for (let i = 0; i < 10 && out.every((v, idx) => v === correct[idx]); i++) {
    out = shuffle(arr);
  }
  return out;
}

function buildRounds(level: number): OrderRound[] {
  const specs = ROUNDS_BY_LEVEL[level] ?? ROUNDS_BY_LEVEL[1];
  return specs.map((spec) => {
    const ordered = spec.reverse ? [...spec.items].reverse() : spec.items;
    const sequence = ordered.map((s) => s.id);
    const items: OrderItem[] = shuffleAway(spec.items, ordered).map((s) => ({ id: s.id, emoji: s.emoji, labelVi: s.labelVi }));
    return { key: `${spec.key}-${level}`, promptText: spec.promptText, items, sequence };
  });
}

const game = getJuniorGame("order");

function OrderPlay(props: JuniorPlayProps) {
  const { level } = props;
  const rounds = useMemo(() => buildRounds(level), [level]);

  return (
    <CalmOrderGame
      title={game.title}
      emoji={game.emoji}
      rounds={rounds}
      level={level}
      onFinish={props.onFinish}
      onReplay={props.onReplay}
      onNextLevel={props.onNextLevel}
      onChangeLevel={props.onChangeLevel}
      hasNextLevel={props.hasNextLevel}
    />
  );
}

export default function OrderPage() {
  return (
    <JuniorGameSession game={game}>
      {(props) => <OrderPlay {...props} />}
    </JuniorGameSession>
  );
}
