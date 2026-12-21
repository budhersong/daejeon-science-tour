import { describe, it, expect } from "vitest";
import {
  initialPreferences,
  validateStep,
  timeline,
  recommend,
  isClosedOn,
  getSpot,
  encodeShare,
  decodeShare,
  optimizeOrder,
  dayCount,
} from "@/lib/trip";

const p = { ...initialPreferences, date: "2026-12-21" }; // 월요일

describe("여행 입력 조건 (3단계)", () => {
  it("날짜가 없으면 다음으로 진행하지 않는다", () =>
    expect(validateStep(0, initialPreferences)).toBe("여행 날짜를 선택해주세요."));
  it("시작시간이 종료시간보다 늦으면 오류가 난다", () =>
    expect(validateStep(0, { ...p, start: "18:00", end: "09:30" })).toBe("종료 시간은 시작 시간보다 늦어야 해요."));
  it("동행자·이동수단이 없으면 진행하지 않는다", () => {
    expect(validateStep(1, { ...p, companion: "" })).toBe("동행자 유형을 선택해주세요.");
    expect(validateStep(1, { ...p, transport: "" })).toBe("이동수단을 선택해주세요.");
  });
  it("관심 분야가 없으면 진행하지 않는다", () =>
    expect(validateStep(2, { ...p, fields: [] })).toBe("관심 분야를 하나 이상 골라주세요."));
});

describe("일정 계산", () => {
  it("장소를 더하면 이동시간이 늘고 여유가 줄어든다", () => {
    const a = timeline(["F01", "F13"], p);
    const b = timeline(["F01", "F13", "F03"], p);
    expect(b.travel).toBeGreaterThan(a.travel);
    expect(b.free).toBeLessThan(a.free);
  });
  it("월요일 휴관 장소에는 경고가 붙는다", () => {
    expect(isClosedOn(getSpot("F01")!, p, 0)).toBe(true);
    expect(timeline(["F01"], p).rows[0]!.warnings[0]).toContain("휴관");
  });
  it("개장 전에 도착하면 개장 시각부터 시작한다", () => {
    const r = timeline(["F13"], { ...p, start: "09:00" }).rows[0]!;
    expect(r.start).toBe(10 * 60);
  });
});

describe("추천 일정", () => {
  it("기간만큼 날이 나뉘고 휴관일 장소를 넣지 않는다", () => {
    const days = recommend({ ...p, duration: "1박 2일" });
    expect(days).toHaveLength(dayCount({ duration: "1박 2일" }));
    days.forEach((ids, d) => ids.forEach((id) => expect(isClosedOn(getSpot(id)!, p, d)).toBe(false)));
    expect(new Set(days.flat()).size).toBe(days.flat().length);
  });
  it("빵지순례를 켜면 하루에 성심당이 하나 들어간다", () => {
    const [day = []] = recommend({ ...p, date: "2026-12-22" });
    expect(day.filter((id) => getSpot(id)?.anchor)).toHaveLength(1);
  });
  it("동선 최적화는 장소를 잃지 않는다", () => {
    const ids = ["F07", "F01", "F09", "F13"];
    expect([...optimizeOrder(ids)].sort()).toEqual([...ids].sort());
  });
});

describe("공유 링크", () => {
  it("인코딩한 일정을 그대로 복원한다", () => {
    const days = [["F01", "SSD-DCC"], ["F02"]];
    const prefs = { ...p, duration: "1박 2일", transport: "public_transport" };
    const back = decodeShare(encodeShare({ prefs, days }), initialPreferences)!;
    expect(back.days).toEqual(days);
    expect(back.prefs.date).toBe("2026-12-21");
    expect(back.prefs.transport).toBe("public_transport");
  });
  it("깨진 링크는 null", () => expect(decodeShare("%%%", initialPreferences)).toBeNull());
});
