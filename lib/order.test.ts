// lib/order.ts의 발주 계산 함수 테스트

import { describe, expect, it } from "vitest";
import { buildOrderList, calcOrderQty, type OrderItem } from "./order";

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
      { supplier: "쿠팡", lines: [{ name: "소주", orderQty: 10 }] },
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

    expect(groups).toEqual([
      {
        supplier: "쿠팡",
        lines: [
          { name: "소주", orderQty: 10 },
          { name: "토닉워터", orderQty: 6 },
        ],
      },
      { supplier: "얼음집", lines: [{ name: "얼음", orderQty: 4 }] },
    ]);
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
