// lib/share.ts의 쿠팡 공유 글 해석 테스트

import { describe, expect, it } from "vitest";
import { parseShareText } from "./share";

describe("parseShareText", () => {
  it("쿠팡 공유 글에서 상품 이름과 링크를 뽑는다", () => {
    const text = "쿠팡을 추천합니다!\n 냉동 알감자 1kg\n https://link.coupang.com/a/abc123";
    expect(parseShareText(text)).toEqual({ name: "냉동 알감자 1kg", link: "https://link.coupang.com/a/abc123" });
  });

  it("인사말 없이 이름과 링크만 있어도 뽑는다", () => {
    expect(parseShareText("국내산 깐쪽파\nhttps://link.coupang.com/a/xyz")).toEqual({
      name: "국내산 깐쪽파",
      link: "https://link.coupang.com/a/xyz",
    });
  });

  it("이름과 링크가 한 줄에 있어도 뽑는다", () => {
    expect(parseShareText("버터 454g https://link.coupang.com/a/xyz")).toEqual({
      name: "버터 454g",
      link: "https://link.coupang.com/a/xyz",
    });
  });

  it("링크만 있거나 링크가 없으면 null을 돌려준다", () => {
    expect(parseShareText("https://link.coupang.com/a/xyz")).toBeNull();
    expect(parseShareText("쿠팡을 추천합니다!\nhttps://link.coupang.com/a/xyz")).toBeNull();
    expect(parseShareText("냉동 알감자")).toBeNull();
    expect(parseShareText("알감자\nhttp://example.com")).toBeNull();
  });

  it("이름이 50자를 넘으면 50자까지만 쓴다", () => {
    const result = parseShareText(`${"가".repeat(80)}\nhttps://link.coupang.com/a/xyz`);
    expect(result?.name).toHaveLength(50);
  });
});
