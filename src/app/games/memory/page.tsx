"use client";

import { JuniorGameSession, getJuniorGame } from "@/components/junior/JuniorGameSession";
import { CalmMemoryGame } from "@/components/junior/CalmMemoryGame";

const game = getJuniorGame("memory");

export default function MemoryPage() {
  return (
    <JuniorGameSession game={game}>
      {(props) => <CalmMemoryGame {...props} />}
    </JuniorGameSession>
  );
}
