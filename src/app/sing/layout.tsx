import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hát cùng bé | JBAIkid",
  alternates: { canonical: "/sing" },
};

export default function SingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
