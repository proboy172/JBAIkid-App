import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Công cụ đồng bộ | JBAIkid",
  robots: { index: false, follow: false },
  alternates: { canonical: "/sync" },
};

export default function SyncLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
