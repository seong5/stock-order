// lib/time.ts의 체크 시각 표시 테스트

import { describe, expect, it } from "vitest";
import { formatCheckedAt } from "./time";

const now = new Date(2026, 11, 23, 23, 30);
const iso = (year: number, month: number, day: number, hour: number, minute: number) =>
  new Date(year, month - 1, day, hour, minute).toISOString();

describe("formatCheckedAt", () => {
  it("같은 날이면 오늘과 시각을 보여 준다", () => {
    expect(formatCheckedAt(iso(2026, 12, 23, 14, 5), now)).toBe("오늘 14:05");
  });

  it("하루 전이면 24시간이 안 지났어도 어제로 보여 준다", () => {
    expect(formatCheckedAt(iso(2026, 12, 22, 23, 50), now)).toBe("어제 23:50");
  });

  it("이틀 이상 지났으면 날짜만 보여 준다", () => {
    expect(formatCheckedAt(iso(2026, 12, 20, 9, 0), now)).toBe("12월 20일");
    expect(formatCheckedAt(iso(2026, 11, 30, 9, 0), now)).toBe("11월 30일");
  });

  it("해석할 수 없는 값이면 빈 문자열을 돌려준다", () => {
    expect(formatCheckedAt("", now)).toBe("");
    expect(formatCheckedAt("not-a-date", now)).toBe("");
  });
});
