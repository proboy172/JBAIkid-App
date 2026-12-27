import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bảo Yến ôn tập Animals | JBAIkid",
  description:
    "Góc ôn tập chủ đề Animals – Thế giới động vật theo nội dung cô giáo gửi: 35 từ vựng, 4 mẫu câu, chant Scratch and Sniff Bear, 2 câu chuyện và trò chơi cho bé Bảo Yến.",
  alternates: { canonical: "/review/bao-yen" },
};

export default function BaoYenReviewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
