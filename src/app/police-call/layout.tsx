import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cuộc gọi chú cảnh sát | JBAIkid",
  description:
    "Tình huống rèn luyện kỹ năng an toàn và thói quen tốt cho bé qua cuộc gọi vui nhộn.",
  alternates: { canonical: "/police-call" },
};

export default function PoliceCallLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
