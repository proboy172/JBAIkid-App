import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Góc trò chơi | JBAIkid",
  description:
    "Trò chơi ghi nhớ, nghe chọn và ghép hình giúp bé học từ vựng nhẹ nhàng.",
  alternates: { canonical: "/play" },
};

export default function PlayLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
