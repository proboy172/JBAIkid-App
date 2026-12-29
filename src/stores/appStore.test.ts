import { beforeEach, describe, expect, it } from "vitest";
import { getLocalDateStr, getLocalYesterdayStr } from "@/utils/dateUtils";
import { useAppStore, makeSrsKey } from "./appStore";

const resetStore = () => {
  useAppStore.setState({
    totalStars: 0,
    lifetimeStars: 0,
    dailyStarAwards: {},
    srsCards: {},
    unlockedBadges: [],
    dailyPlayTime: 0,
    lastPlayDate: "",
    screenTimeResetToken: 0,
    studyHistory: {},
  });
};

describe("appStore stars", () => {
  beforeEach(resetStore);

  it("giữ lifetimeStars khi tiêu sao, để không khóa lại cấp độ đã mở", () => {
    const store = useAppStore.getState();
    store.addStars(50);
    expect(useAppStore.getState().lifetimeStars).toBe(50);
    expect(useAppStore.getState().unlockedBadges).toContain("badge_stars_50");

    expect(useAppStore.getState().spendStars(40)).toBe(true);
    expect(useAppStore.getState().totalStars).toBe(10);
    expect(useAppStore.getState().lifetimeStars).toBe(50);
    expect(useAppStore.getState().unlockedBadges).toContain("badge_stars_50");
  });

  it("chỉ cộng sao một lần mỗi ngày cho cùng một nguồn", () => {
    const { awardDailyStars } = useAppStore.getState();
    expect(awardDailyStars("video:abc", 5)).toBe(5);
    expect(awardDailyStars("video:abc", 5)).toBe(0);
    expect(useAppStore.getState().totalStars).toBe(5);
    expect(awardDailyStars("song:xyz", 3)).toBe(3);
    expect(useAppStore.getState().lifetimeStars).toBe(8);
  });
});

describe("appStore SRS", () => {
  beforeEach(resetStore);

  it("không trùng key khi cùng một từ thuộc hai chủ đề khác nhau", () => {
    const { addToSRS } = useAppStore.getState();
    addToSRS("colors-basic", "Orange");
    addToSRS("fruits-basic", "Orange");

    const cards = useAppStore.getState().srsCards;
    expect(Object.keys(cards)).toHaveLength(2);
    expect(cards[makeSrsKey("colors-basic", "Orange")]?.categoryId).toBe("colors-basic");
    expect(cards[makeSrsKey("fruits-basic", "Orange")]?.categoryId).toBe("fruits-basic");
  });

  it("ôn từ không phân biệt hoa/thường và tìm đúng theo chủ đề", () => {
    const { addToSRS, reviewWord, findSrsCardByWord } = useAppStore.getState();
    addToSRS("animals-basic", "Dog");
    reviewWord("dog", 5, "animals-basic");

    const card = findSrsCardByWord("DOG", "animals-basic");
    expect(card?.repetitions).toBe(1);
    expect(card?.interval).toBe(1);
    expect(findSrsCardByWord("Dog", "colors-basic")).toBeUndefined();
  });
});

describe("appStore screen time", () => {
  beforeEach(resetStore);

  it("đổi ngày mới xóa thời gian hôm trước trước khi kiểm tra giới hạn", () => {
    const yesterday = getLocalYesterdayStr();
    useAppStore.setState({
      dailyPlayTime: 1800,
      lastPlayDate: yesterday,
      studyHistory: { [yesterday]: 1800 },
    });

    useAppStore.getState().syncDayRollover();
    expect(useAppStore.getState().dailyPlayTime).toBe(0);
    expect(useAppStore.getState().lastPlayDate).toBe(getLocalDateStr());
  });

  it("phụ huynh đặt lại thời gian thì tăng tín hiệu để đồng hồ xóa bộ đệm", () => {
    const before = useAppStore.getState().screenTimeResetToken;
    useAppStore.getState().addPlayTime(120);
    useAppStore.getState().resetDailyPlayTime();
    expect(useAppStore.getState().dailyPlayTime).toBe(0);
    expect(useAppStore.getState().screenTimeResetToken).toBe(before + 1);
  });
});
