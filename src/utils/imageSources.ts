// Chọn biến thể ảnh tối ưu cho app tĩnh (không next/image). 
// Nếu có *.webp + *.thumb.webp (tạo bằng `npm run optimize-images`) dùng srcset; ngược lại dùng ảnh gốc.
export interface OptimizedImageSources {
  /** src fallback (webp nhẹ nếu có, ngược lại ảnh gốc). */
  src: string;
  /** ảnh gốc để fallback. */
  originalSrc: string;
  /** srcSet "thumb 320w, webp 768w" nếu có. */
  srcSet?: string;
  /** sizes gợi ý. */
  sizes: string;
  /** true nếu có biến thể webp. */
  optimized: boolean;
}

const LOCAL_IMAGE_RE = /\.(jpe?g|png)$/i;
const JUNIOR_SIZES = "(max-width: 640px) 96px, (max-width: 1024px) 112px, 128px";
const PHOTO_SIZES = "(max-width: 640px) 96px, (max-width: 1024px) 144px, 144px";

export function getOptimizedImageSources(src: string | undefined | null, sizes = PHOTO_SIZES): OptimizedImageSources | null {
  if (!src) return null;

  // Chỉ tối ưu ảnh local đã sinh biến thể; ảnh remote/đã webp giữ nguyên.
  if (!LOCAL_IMAGE_RE.test(src) || /^https?:\/\//i.test(src)) {
    return { src, originalSrc: src, sizes, optimized: false };
  }

  const base = src.replace(LOCAL_IMAGE_RE, "");
  const webp = `${base}.webp`;
  const thumb = `${base}.thumb.webp`;

  return {
    src: webp,
    originalSrc: src,
    srcSet: `${thumb} 320w, ${webp} 768w`,
    sizes,
    optimized: true,
  };
}

export { JUNIOR_SIZES, PHOTO_SIZES };
