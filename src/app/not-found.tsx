import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-sky-50 to-pink-50 px-6 text-center">
      <span className="text-6xl">🧭</span>
      <h1
        className="text-2xl font-black text-slate-800"
        style={{ fontFamily: "var(--font-heading)" }}
      >
        Bé đi lạc rồi!
      </h1>
      <p className="max-w-sm text-sm text-slate-500">
        Trang này không tồn tại hoặc đã được chuyển đi. Mình cùng về nhà nhé.
      </p>
      <Link
        href="/"
        className="rounded-2xl bg-primary px-5 py-3 text-sm font-black text-white shadow-md active:scale-95"
      >
        Về nhà
      </Link>
    </div>
  );
}
