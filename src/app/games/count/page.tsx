"use client";

import { JuniorGameSession, getJuniorGame } from "@/components/junior/JuniorGameSession";
import { CalmCountGame } from "@/components/junior/CalmCountGame";

const game = getJuniorGame("count");

export default function CountPage() {
  return (
    <JuniorGameSession game={game}>
      {(props) => <CalmCountGame {...props} />}
    </JuniorGameSession>
  );
}
