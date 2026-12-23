// lib/order.ts의 발주 계산 함수 테스트

import { describe, expect, it } from "vitest";
import { buildOrderList, calcOrderQty, formatOrderText, getPurchaseUrl, type OrderItem } from "./order";

const SOJU_SEARCH_URL = "https://www.coupang.com/np/search?q=%EC%86%8C%EC%A3%BC";

function item(overrides: Partial<OrderItem>): OrderItem {
  return { name: "소주", minQty: 10, currentQty: 0, supplier: "쿠팡", link: null, ...overrides };
}

describe("calcOrderQty", () => {
  it("남은 수량이 기준보다 적으면 부족한 만큼 돌려준다", () => {
    expect(calcOrderQty(10, 4)).toBe(6);
  });

  it("남은 수량이 0이면 기준 수량만큼 돌려준다", () => {
    expect(calcOrderQty(10, 0)).toBe(10);
  });

  it("남은 수량이 기준과 같으면 0을 돌려준다", () => {
    expect(calcOrderQty(10, 10)).toBe(0);
  });

  it("남은 수량이 기준보다 많으면 음수가 아니라 0을 돌려준다", () => {
    expect(calcOrderQty(10, 13)).toBe(0);
  });
});

describe("buildOrderList", () => {
  it("남은 수량이 기준과 같은 품목은 목록에서 뺀다", () => {
    expect(buildOrderList([item({ currentQty: 10 })])).toEqual([]);
  });

  it("남은 수량이 기준보다 많은 품목은 목록에서 뺀다", () => {
    expect(buildOrderList([item({ currentQty: 13 })])).toEqual([]);
  });

  it("남은 수량이 0인 품목은 기준 수량만큼 발주한다", () => {
    expect(buildOrderList([item({ currentQty: 0 })])).toEqual([
      { supplier: "쿠팡", lines: [{ name: "소주", orderQty: 10, purchaseUrl: SOJU_SEARCH_URL }] },
    ]);
  });

  it("품목이 없거나 부족한 품목이 없으면 빈 목록을 돌려준다", () => {
    expect(buildOrderList([])).toEqual([]);
    expect(buildOrderList([item({ currentQty: 10 }), item({ name: "맥주", currentQty: 20 })])).toEqual([]);
  });

  it("같은 거래처끼리 묶고 입력 순서를 유지한다", () => {
    const groups = buildOrderList([
      item({ name: "소주", minQty: 20, currentQty: 10, supplier: "쿠팡" }),
      item({ name: "얼음", minQty: 4, currentQty: 0, supplier: "얼음집" }),
      item({ name: "토닉워터", minQty: 10, currentQty: 4, supplier: "쿠팡" }),
    ]);

    expect(groups.map((group) => group.supplier)).toEqual(["쿠팡", "얼음집"]);
    expect(groups[0].lines.map((line) => [line.name, line.orderQty])).toEqual([
      ["소주", 10],
      ["토닉워터", 6],
    ]);
    expect(groups[1].lines.map((line) => [line.name, line.orderQty])).toEqual([["얼음", 4]]);
  });

  it("거래처가 비어 있는 품목은 한 묶음으로 모아 맨 뒤에 둔다", () => {
    const groups = buildOrderList([
      item({ name: "레몬", supplier: null }),
      item({ name: "소주", supplier: "쿠팡" }),
      item({ name: "라임", supplier: "" }),
      item({ name: "민트", supplier: "   " }),
    ]);

    expect(groups.map((group) => group.supplier)).toEqual(["쿠팡", null]);
    expect(groups[1].lines.map((line) => line.name)).toEqual(["레몬", "라임", "민트"]);
  });

  it("거래처 이름의 앞뒤 공백은 무시하고 같은 거래처로 묶는다", () => {
    const groups = buildOrderList([
      item({ name: "소주", supplier: "쿠팡" }),
      item({ name: "맥주", supplier: " 쿠팡 " }),
    ]);

    expect(groups).toHaveLength(1);
    expect(groups[0].lines).toHaveLength(2);
  });
});

describe("getPurchaseUrl", () => {
  it("상품 링크가 있으면 그 주소를 돌려준다", () => {
    const link = "https://www.coupang.com/vp/products/123";
    expect(getPurchaseUrl(item({ link }))).toBe(link);
    expect(getPurchaseUrl(item({ link: `  ${link}  ` }))).toBe(link);
  });

  it("링크가 있으면 쿠팡이 아닌 거래처여도 그 주소를 돌려준다", () => {
    const link = "https://example.com/ice";
    expect(getPurchaseUrl(item({ supplier: "얼음집", link }))).toBe(link);
  });

  it("링크가 없고 거래처가 쿠팡이면 품목 이름 검색 주소를 돌려준다", () => {
    expect(getPurchaseUrl(item({ supplier: "쿠팡", link: null }))).toBe(SOJU_SEARCH_URL);
    expect(getPurchaseUrl(item({ supplier: " Coupang ", link: "" }))).toBe(SOJU_SEARCH_URL);
  });

  it("링크가 없고 거래처가 쿠팡이 아니면 주소를 돌려주지 않는다", () => {
    expect(getPurchaseUrl(item({ supplier: "얼음집", link: null }))).toBeNull();
    expect(getPurchaseUrl(item({ supplier: null, link: null }))).toBeNull();
  });

  it("https 주소가 아닌 링크는 없는 것으로 본다", () => {
    expect(getPurchaseUrl(item({ link: "javascript:alert(1)" }))).toBe(SOJU_SEARCH_URL);
    expect(getPurchaseUrl(item({ link: "http://example.com" }))).toBe(SOJU_SEARCH_URL);
    expect(getPurchaseUrl(item({ supplier: "얼음집", link: "example.com/ice" }))).toBeNull();
  });

  it("품목 이름의 공백과 특수문자를 검색어로 안전하게 바꾼다", () => {
    expect(getPurchaseUrl(item({ name: "토닉 워터 & 라임 #1" }))).toBe(
      "https://www.coupang.com/np/search?q=" + encodeURIComponent("토닉 워터 & 라임 #1"),
    );
  });

  it("buildOrderList의 각 줄에 구매처 주소를 붙인다", () => {
    const [coupang, iceShop] = buildOrderList([
      item({ name: "소주", supplier: "쿠팡" }),
      item({ name: "얼음", supplier: "얼음집" }),
    ]);

    expect(coupang.lines[0].purchaseUrl).toBe(SOJU_SEARCH_URL);
    expect(iceShop.lines[0].purchaseUrl).toBeNull();
  });
});

describe("formatOrderText", () => {
  it("거래처별로 제목과 품목 줄을 쓰고 묶음 사이에 빈 줄을 둔다", () => {
    const groups = buildOrderList([
      item({ name: "소주", minQty: 20, currentQty: 10, supplier: "쿠팡" }),
      item({ name: "레몬", minQty: 5, currentQty: 2, supplier: null }),
      item({ name: "얼음", minQty: 4, currentQty: 0, supplier: "얼음집" }),
      item({ name: "토닉워터", minQty: 10, currentQty: 4, supplier: "쿠팡" }),
    ]);

    expect(formatOrderText(groups)).toBe(
      ["[쿠팡]", "- 소주 10", "- 토닉워터 6", "", "[얼음집]", "- 얼음 4", "", "[거래처 미지정]", "- 레몬 3"].join("\n"),
    );
  });

  it("구매처 주소는 텍스트에 넣지 않는다", () => {
    const groups = buildOrderList([item({ link: "https://www.coupang.com/vp/products/123" })]);
    expect(formatOrderText(groups)).toBe("[쿠팡]\n- 소주 10");
  });

  it("묶음이 없으면 빈 문자열을 돌려준다", () => {
    expect(formatOrderText([])).toBe("");
  });
});
