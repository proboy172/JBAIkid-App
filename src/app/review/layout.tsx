import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ôn tập từ vựng | JBAIkid",
  description:
    "Ôn lại từ đã học theo lịch ngắt quãng, giúp bé nhớ lâu mà không bị quá tải.",
  alternates: { canonical: "/review" },
};

export default function ReviewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
