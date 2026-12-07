import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Góc phụ huynh | JBAIkid",
  description:
    "Báo cáo tiến trình, cài đặt giới hạn giờ học và sao lưu dữ liệu học trên thiết bị.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/parent" },
};

export default function ParentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
