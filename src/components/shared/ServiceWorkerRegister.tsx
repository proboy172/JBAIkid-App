"use client";

import { useEffect } from "react";

/**
 * Đăng ký service worker cho chế độ web production.
 * Giúp lần truy cập sau mượt hơn và có app shell khi mạng chập chờn.
 * Không cache video YouTube / dữ liệu lớn.
 */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    if (window.location.protocol !== "https:") return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Không chặn trải nghiệm nếu trình duyệt chặn service worker.
      });
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }

    return () => {
      window.removeEventListener("load", register);
    };
  }, []);

  return null;
}
