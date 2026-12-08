"use client";

import { JuniorGameSession, getJuniorGame } from "@/components/junior/JuniorGameSession";
import { CalmSortGame } from "@/components/junior/CalmSortGame";

const game = getJuniorGame("sort");

export default function SortPage() {
  return (
    <JuniorGameSession game={game}>
      {(props) => <CalmSortGame {...props} />}
    </JuniorGameSession>
  );
}
