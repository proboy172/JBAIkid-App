import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Video & Bài hát | JBAIkid",
  description:
    "Kho video giáo dục và bài hát thiếu nhi có lời cho bé mầm non và tiểu học.",
  alternates: { canonical: "/videos" },
};

export default function VideosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
