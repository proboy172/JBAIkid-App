import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Học từ vựng | JBAIkid",
  description:
    "26 chủ đề từ vựng cho bé 3–5 tuổi với hình ảnh, phiên âm, câu ví dụ và trò chơi nhẹ nhàng.",
  alternates: { canonical: "/learn" },
};

export default function LearnLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
