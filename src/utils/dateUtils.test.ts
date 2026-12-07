import { describe, expect, it } from "vitest";
import {
  getLocalDateOffset,
  getLocalDateStr,
  getLocalTomorrowStr,
  getLocalYesterdayStr,
  isToday,
} from "./dateUtils";

describe("dateUtils (giờ địa phương)", () => {
  const base = new Date(2026, 11, 7, 8, 30, 0); // 07/12/2026 08:30 giờ máy

  it("trả về đúng ngày theo lịch máy", () => {
    expect(getLocalDateStr(base)).toBe("2026-12-07");
  });

  it("cộng/trừ ngày đúng", () => {
    expect(getLocalDateOffset(1, base)).toBe("2026-12-08");
    expect(getLocalDateOffset(-1, base)).toBe("2026-12-06");
    expect(getLocalTomorrowStr(base)).toBe("2026-12-08");
    expect(getLocalYesterdayStr(base)).toBe("2026-12-06");
  });

  it("qua tháng/năm đúng", () => {
    const endOfMonth = new Date(2026, 11, 31, 10, 0, 0);
    expect(getLocalDateOffset(1, endOfMonth)).toBe("2027-01-01");
  });

  it("isToday so sánh với ngày hiện tại", () => {
    expect(isToday(getLocalDateStr())).toBe(true);
    expect(isToday("2000-01-01")).toBe(false);
  });
});
