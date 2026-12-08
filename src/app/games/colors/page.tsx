"use client";

import { JuniorGameSession, getJuniorGame } from "@/components/junior/JuniorGameSession";
import { CalmColorHuntGame } from "@/components/junior/CalmColorHuntGame";

const game = getJuniorGame("colors");

export default function ColorsPage() {
  return (
    <JuniorGameSession game={game}>
      {(props) => <CalmColorHuntGame {...props} />}
    </JuniorGameSession>
  );
}
