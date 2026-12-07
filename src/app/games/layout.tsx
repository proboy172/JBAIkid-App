import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Khu vui chơi 3–5 tuổi | JBAIkid",
  description:
    "Trò chơi calm cho bé 3–5 tuổi: tìm hình, phân loại, đếm số, màu sắc và cảm xúc. Không hẹn giờ, không phạt sai.",
  alternates: { canonical: "/games" },
};

export default function GamesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
