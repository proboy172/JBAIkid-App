export const dynamic = "force-static";
import type { Metadata } from "next";
import { getAllTopics } from "@/data/vocabulary";
import FlashCardClient from "./FlashCardClient";

export function generateStaticParams() {
  return getAllTopics().map((c) => ({ category: c.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const topic = getAllTopics().find((item) => item.id === category);
  if (!topic) {
    return {
      title: "Học từ vựng | JBAIkid",
      alternates: { canonical: "/learn" },
    };
  }
  return {
    title: `${topic.nameVi} | JBAIkid`,
    description: `Học ${topic.items.length} từ vựng chủ đề ${topic.nameVi} cho bé 3–5 tuổi với hình ảnh, phát âm và câu ví dụ.`,
    alternates: { canonical: `/learn/${topic.id}` },
  };
}

export default function FlashCardPage() {
  return <FlashCardClient />;
}
