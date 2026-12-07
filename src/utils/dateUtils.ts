/**
 * Ngày giờ địa phương (theo múi giờ thiết bị).
 *
 * Trước đây app dùng `new Date().toISOString().split("T")[0]` — đây là ngày UTC.
 * Ở Việt Nam (UTC+7), "ngày mới" sẽ bắt đầu lúc 07:00 sáng, làm streak,
 * daily reward, giới hạn giờ học và báo cáo tuần bị lệch.
 *
 * Các hàm dưới đây luôn trả về chuỗi YYYY-MM-DD theo lịch của thiết bị.
 */

export function getLocalDateStr(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalDateOffset(days: number, base: Date = new Date()): string {
  const date = new Date(base);
  date.setDate(date.getDate() + days);
  return getLocalDateStr(date);
}

export function getLocalYesterdayStr(base: Date = new Date()): string {
  return getLocalDateOffset(-1, base);
}

export function getLocalTomorrowStr(base: Date = new Date()): string {
  return getLocalDateOffset(1, base);
}

export function isToday(dateStr: string): boolean {
  return dateStr === getLocalDateStr();
}
