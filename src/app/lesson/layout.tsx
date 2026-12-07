import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Buổi học 10 phút | JBAIkid",
  description:
    "Buổi học ngắn 8–10 phút cho bé 3–5 tuổi: 3 từ mới, 3 từ ôn, học qua hình ảnh, âm thanh và trò chơi nhẹ nhàng.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/lesson" },
};

export default function LessonLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
