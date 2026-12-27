// lib/orders.ts의 주문 기록 입력 검증, 묶기, 최근 주문 찾기 테스트

import { describe, expect, it } from "vitest";
import {
  formatRecentOrder,
  groupOrdersByDay,
  keepSince,
  latestOrderByItem,
  ordersToday,
  parseOrderIds,
  parseOrderLines,
  toOrder,
  type OrderRecord,
} from "./orders";

const now = new Date(2026, 11, 27, 22, 0);
const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();

function order(overrides: Partial<OrderRecord>): OrderRecord {
  return { id: "o1", itemId: "i1", name: "소주", supplier: "쿠팡", qty: 1, orderedAt: at(27, 10), ...overrides };
}

describe("parseOrderLines", () => {
  it("품목 ID와 수량을 받아들인다", () => {
    expect(parseOrderLines({ lines: [{ itemId: "a", qty: 2 }, { itemId: "b", qty: 9999 }] })).toEqual({
      ok: true,
      value: [
        { itemId: "a", qty: 2 },
        { itemId: "b", qty: 9999 },
      ],
    });
  });

  it("목록이 없거나 비어 있으면 거절한다", () => {
    expect(parseOrderLines(undefined).ok).toBe(false);
    expect(parseOrderLines({}).ok).toBe(false);
    expect(parseOrderLines({ lines: [] }).ok).toBe(false);
    expect(parseOrderLines({ lines: "a" }).ok).toBe(false);
  });

  it("품목 200개를 넘으면 거절한다", () => {
    const lines = Array.from({ length: 201 }, (_, index) => ({ itemId: `item-${index}`, qty: 1 }));
    expect(parseOrderLines({ lines }).ok).toBe(false);
  });

  it("수량이 1~9999의 정수가 아니면 거절한다", () => {
    for (const qty of [0, -1, 1.5, 10000, "2", null]) {
      expect(parseOrderLines({ lines: [{ itemId: "a", qty }] }).ok).toBe(false);
    }
  });

  it("같은 품목이 두 번 들어오면 거절한다", () => {
    expect(parseOrderLines({ lines: [{ itemId: "a", qty: 1 }, { itemId: "a", qty: 2 }] }).ok).toBe(false);
  });

  it("품목 ID가 글자가 아니면 거절한다", () => {
    expect(parseOrderLines({ lines: [{ itemId: 1, qty: 1 }] }).ok).toBe(false);
    expect(parseOrderLines({ lines: [null] }).ok).toBe(false);
  });
});

describe("parseOrderIds", () => {
  it("주문 기록 ID 목록을 받아 중복을 없앤다", () => {
    expect(parseOrderIds({ orderIds: ["a", "b", "a"] })).toEqual({ ok: true, value: ["a", "b"] });
  });

  it("목록이 비었거나 글자가 아닌 값이 있으면 거절한다", () => {
    expect(parseOrderIds({ orderIds: [] }).ok).toBe(false);
    expect(parseOrderIds({ orderIds: ["a", 1] }).ok).toBe(false);
    expect(parseOrderIds(null).ok).toBe(false);
  });
});

describe("toOrder", () => {
  it("DB 행을 코드 객체로 바꾼다", () => {
    expect(toOrder({ id: "o1", item_id: null, name: "소주", supplier: null, qty: 3, ordered_at: at(27, 10) })).toEqual({
      id: "o1",
      itemId: null,
      name: "소주",
      supplier: null,
      qty: 3,
      orderedAt: at(27, 10),
    });
  });
});

describe("keepSince", () => {
  it("90일 전 시각을 돌려준다", () => {
    expect(keepSince(now)).toBe(new Date(now.getTime() - 90 * 86_400_000).toISOString());
  });
});

describe("ordersToday", () => {
  it("오늘 주문한 기록만 최근 순으로 돌려준다", () => {
    const orders = [
      order({ id: "old", orderedAt: at(26, 23, 59) }),
      order({ id: "morning", orderedAt: at(27, 9) }),
      order({ id: "evening", orderedAt: at(27, 21) }),
    ];
    expect(ordersToday(orders, now).map((it) => it.id)).toEqual(["evening", "morning"]);
  });

  it("기록이 없으면 빈 목록을 돌려준다", () => {
    expect(ordersToday([], now)).toEqual([]);
  });
});

describe("groupOrdersByDay", () => {
  it("기록이 없으면 빈 목록을 돌려준다", () => {
    expect(groupOrdersByDay([], now)).toEqual([]);
  });

  it("최근 날짜부터 날짜별로 묶고 요일을 붙인다", () => {
    const days = groupOrdersByDay(
      [
        order({ id: "a", orderedAt: at(20, 10) }),
        order({ id: "b", orderedAt: at(27, 10) }),
        order({ id: "c", orderedAt: at(26, 10) }),
      ],
      now,
    );
    expect(days.map((day) => day.label)).toEqual(["오늘 (일)", "어제 (토)", "12월 20일 (일)"]);
    expect(days.map((day) => day.count)).toEqual([1, 1, 1]);
  });

  it("같은 날 안에서는 거래처별로 묶고 거래처가 없는 기록을 마지막에 둔다", () => {
    const [day] = groupOrdersByDay(
      [
        order({ id: "a", supplier: null, orderedAt: at(27, 21) }),
        order({ id: "b", supplier: "쿠팡", orderedAt: at(27, 20) }),
        order({ id: "c", supplier: "시장", orderedAt: at(27, 19) }),
        order({ id: "d", supplier: "쿠팡", orderedAt: at(27, 18) }),
      ],
      now,
    );
    expect(day.count).toBe(4);
    expect(day.groups.map((group) => [group.supplier, group.orders.map((it) => it.id)])).toEqual([
      ["쿠팡", ["b", "d"]],
      ["시장", ["c"]],
      [null, ["a"]],
    ]);
  });
});

describe("latestOrderByItem", () => {
  it("품목마다 가장 최근 주문 하나를 고른다", () => {
    const latest = latestOrderByItem(
      [
        order({ id: "first", itemId: "i1", orderedAt: at(25, 10) }),
        order({ id: "second", itemId: "i1", orderedAt: at(26, 10) }),
        order({ id: "other", itemId: "i2", orderedAt: at(27, 10) }),
      ],
      now,
    );
    expect(latest.get("i1")?.id).toBe("second");
    expect(latest.get("i2")?.id).toBe("other");
  });

  it("7일이 지난 주문과 품목이 지워진 주문은 뺀다", () => {
    const latest = latestOrderByItem(
      [
        order({ id: "week", itemId: "i1", orderedAt: at(20, 23) }),
        order({ id: "edge", itemId: "i2", orderedAt: at(21, 0) }),
        order({ id: "deleted", itemId: null, orderedAt: at(27, 10) }),
      ],
      now,
    );
    expect([...latest.keys()]).toEqual(["i2"]);
  });
});

describe("formatRecentOrder", () => {
  it("주문한 날과 수량을 보여 준다", () => {
    expect(formatRecentOrder(order({ qty: 2, orderedAt: at(26, 10) }), now)).toBe("어제 주문 · 2개");
    expect(formatRecentOrder(order({ qty: 5, orderedAt: at(27, 10) }), now)).toBe("오늘 주문 · 5개");
    expect(formatRecentOrder(order({ qty: 1, orderedAt: at(22, 10) }), now)).toBe("12월 22일 주문 · 1개");
  });
});
