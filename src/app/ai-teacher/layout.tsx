import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cô giáo AI | JBAIkid",
  description:
    "Trò chuyện cùng cô giáo AI thân thiện để bé luyện nghe, nói và học từ vựng tiếng Anh.",
  alternates: { canonical: "/ai-teacher" },
};

export default function AiTeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
