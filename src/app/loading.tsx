export default function Loading() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-sky-50 to-pink-50 px-6">
      <div className="flex items-center gap-1.5" aria-hidden="true">
        <span className="h-3 w-3 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
        <span className="h-3 w-3 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.15s]" />
        <span className="h-3 w-3 rounded-full bg-emerald-400 animate-bounce" />
      </div>
      <p className="text-sm font-bold text-slate-500">JB-Bot đang chuẩn bị...</p>
    </div>
  );
}
