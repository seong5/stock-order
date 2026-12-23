// lib/items.ts의 입력 검증, 변환, 정렬 테스트

import { describe, expect, it } from "vitest";
import {
  isQtyManaged,
  isShort,
  parseItemPatch,
  parseNewItem,
  shortageQty,
  sortItems,
  summarizeItems,
  toItem,
  toRow,
  type Item,
} from "./items";

function messageOf(result: { ok: boolean; message?: string }) {
  return result.ok ? null : result.message;
}

describe("parseNewItem", () => {
  it("이름과 기준 수량만 있으면 나머지는 기본값으로 채운다", () => {
    expect(parseNewItem({ name: "소주", minQty: 10 })).toEqual({
      ok: true,
      value: { name: "소주", minQty: 10, currentQty: 0, orderQty: null, storage: "room", supplier: null, link: null },
    });
  });

  it("이름, 거래처, 링크의 앞뒤 공백을 지우고 빈 값은 null로 바꾼다", () => {
    const result = parseNewItem({
      name: "  소주 ",
      minQty: 10,
      storage: "fridge",
      supplier: "   ",
      link: " https://www.coupang.com/vp/products/1 ",
    });

    expect(result).toEqual({
      ok: true,
      value: {
        name: "소주",
        minQty: 10,
        currentQty: 0,
        orderQty: null,
        storage: "fridge",
        supplier: null,
        link: "https://www.coupang.com/vp/products/1",
      },
    });
  });

  it("이름이 없거나 공백뿐이면 거절한다", () => {
    expect(messageOf(parseNewItem({ minQty: 1 }))).toBe("품목 이름을 입력해 주세요.");
    expect(messageOf(parseNewItem({ name: "   ", minQty: 1 }))).toBe("품목 이름을 입력해 주세요.");
  });

  it("이름이 50자를 넘으면 거절한다", () => {
    expect(parseNewItem({ name: "가".repeat(50), minQty: 1 }).ok).toBe(true);
    expect(parseNewItem({ name: "가".repeat(51), minQty: 1 }).ok).toBe(false);
  });

  it("수량이 음수, 소수, 글자, 너무 큰 값이면 거절한다", () => {
    for (const minQty of [-1, 1.5, "3", null, undefined, Number.NaN, 10000]) {
      expect(parseNewItem({ name: "소주", minQty }).ok).toBe(false);
    }
    expect(parseNewItem({ name: "소주", minQty: 1, currentQty: -1 }).ok).toBe(false);
    expect(parseNewItem({ name: "소주", minQty: 0, currentQty: 9999 }).ok).toBe(true);
  });

  it("보관 위치가 세 값 중 하나가 아니면 거절한다", () => {
    expect(parseNewItem({ name: "소주", minQty: 1, storage: "shelf" }).ok).toBe(false);
    expect(parseNewItem({ name: "소주", minQty: 1, storage: "freezer" }).ok).toBe(true);
  });

  it("https 주소가 아닌 링크는 거절한다", () => {
    for (const link of ["http://example.com", "javascript:alert(1)", "coupang.com/1", 123]) {
      expect(parseNewItem({ name: "소주", minQty: 1, link }).ok).toBe(false);
    }
  });

  it("거래처가 30자를 넘으면 거절한다", () => {
    expect(parseNewItem({ name: "소주", minQty: 1, supplier: "가".repeat(31) }).ok).toBe(false);
  });

  it("객체가 아닌 입력은 거절한다", () => {
    for (const body of [null, "소주", 3, [], undefined]) {
      expect(parseNewItem(body).ok).toBe(false);
    }
  });

  it("정의하지 않은 항목은 결과에 넣지 않는다", () => {
    const result = parseNewItem({ name: "소주", minQty: 1, id: "x", store_id: "y", updatedAt: "z" });
    expect(result.ok && Object.keys(result.value).sort()).toEqual(
      ["currentQty", "link", "minQty", "name", "orderQty", "storage", "supplier"].sort(),
    );
  });
});

describe("parseItemPatch", () => {
  it("보낸 항목만 검증해서 돌려준다", () => {
    expect(parseItemPatch({ currentQty: 3 })).toEqual({ ok: true, value: { currentQty: 3 } });
    expect(parseItemPatch({ name: " 맥주 ", supplier: "" })).toEqual({
      ok: true,
      value: { name: "맥주", supplier: null },
    });
  });

  it("수정할 항목이 하나도 없으면 거절한다", () => {
    expect(messageOf(parseItemPatch({}))).toBe("수정할 항목이 없습니다.");
    expect(messageOf(parseItemPatch({ id: "x" }))).toBe("수정할 항목이 없습니다.");
  });

  it("보낸 항목이 잘못되면 거절한다", () => {
    expect(parseItemPatch({ currentQty: -1 }).ok).toBe(false);
    expect(parseItemPatch({ name: "" }).ok).toBe(false);
    expect(parseItemPatch({ link: "http://example.com" }).ok).toBe(false);
  });
});

describe("발주 수량 입력", () => {
  it("발주 수량은 비우거나 1 이상의 정수로 받는다", () => {
    expect(parseItemPatch({ orderQty: 3 })).toEqual({ ok: true, value: { orderQty: 3 } });
    expect(parseItemPatch({ orderQty: null })).toEqual({ ok: true, value: { orderQty: null } });
  });

  it("0, 음수, 소수, 너무 큰 발주 수량은 거절한다", () => {
    for (const orderQty of [0, -1, 1.5, "2", 10000]) {
      expect(parseItemPatch({ orderQty }).ok).toBe(false);
    }
  });
});

describe("toItem, toRow", () => {
  it("DB 행을 코드에서 쓰는 이름으로 바꾼다", () => {
    expect(
      toItem({
        id: "1",
        name: "소주",
        min_qty: 10,
        current_qty: 4,
        order_qty: 6,
        storage: "fridge",
        supplier: "쿠팡",
        link: null,
        updated_at: "2026-12-23T00:00:00Z",
      }),
    ).toEqual({
      id: "1",
      name: "소주",
      minQty: 10,
      currentQty: 4,
      orderQty: 6,
      storage: "fridge",
      supplier: "쿠팡",
      link: null,
      updatedAt: "2026-12-23T00:00:00Z",
    });
  });

  it("입력에 있는 항목만 DB 열 이름으로 바꾼다", () => {
    expect(toRow({ currentQty: 0 })).toEqual({ current_qty: 0 });
    expect(toRow({ minQty: 5, supplier: null })).toEqual({ min_qty: 5, supplier: null });
    expect(toRow({ orderQty: 3 })).toEqual({ order_qty: 3 });
    expect(toRow({ orderQty: null })).toEqual({ order_qty: null });
  });
});

describe("isQtyManaged, isShort", () => {
  it("기준 수량이 0이면 수량을 관리하지 않는 품목이고 부족으로 보지 않는다", () => {
    expect(isQtyManaged({ minQty: 0 })).toBe(false);
    expect(isShort({ minQty: 0, currentQty: 0 })).toBe(false);
  });

  it("기준 수량이 있으면 현재고가 기준보다 적을 때만 부족이다", () => {
    expect(isQtyManaged({ minQty: 5 })).toBe(true);
    expect(isShort({ minQty: 5, currentQty: 4 })).toBe(true);
    expect(isShort({ minQty: 5, currentQty: 5 })).toBe(false);
    expect(isShort({ minQty: 5, currentQty: 9 })).toBe(false);
  });
});

describe("shortageQty", () => {
  it("현재고가 기준보다 적으면 모자란 만큼을 돌려준다", () => {
    expect(shortageQty({ minQty: 6, currentQty: 4 })).toBe(2);
    expect(shortageQty({ minQty: 6, currentQty: 0 })).toBe(6);
  });

  it("현재고가 기준과 같거나 많으면 0이다", () => {
    expect(shortageQty({ minQty: 6, currentQty: 6 })).toBe(0);
    expect(shortageQty({ minQty: 6, currentQty: 9 })).toBe(0);
  });

  it("기준이 0이면 수량을 세지 않으므로 0이다", () => {
    expect(shortageQty({ minQty: 0, currentQty: 0 })).toBe(0);
  });
});

describe("summarizeItems", () => {
  it("전체, 부족, 담은 품목 수를 센다", () => {
    const items = [
      { minQty: 6, currentQty: 4, orderQty: 2 },
      { minQty: 6, currentQty: 6, orderQty: null },
      { minQty: 0, currentQty: 0, orderQty: 1 },
      { minQty: 3, currentQty: 0, orderQty: null },
    ];

    expect(summarizeItems(items)).toEqual({ total: 4, short: 2, picked: 2 });
  });

  it("품목이 없으면 모두 0이다", () => {
    expect(summarizeItems([])).toEqual({ total: 0, short: 0, picked: 0 });
  });
});

describe("parseNewItem의 수량 문구", () => {
  it("어느 수량이 틀렸는지 알려 준다", () => {
    expect(parseNewItem({ name: "소주", minQty: -1 })).toEqual({ ok: false, message: "기준 수량은 0 이상의 정수여야 합니다." });
    expect(parseNewItem({ name: "소주", minQty: 1, currentQty: -1 })).toEqual({
      ok: false,
      message: "현재고는 0 이상의 정수여야 합니다.",
    });
  });
});

describe("sortItems", () => {
  function item(id: string, name: string, storage: Item["storage"]): Item {
    return { id, name, minQty: 1, currentQty: 0, orderQty: null, storage, supplier: null, link: null, updatedAt: "" };
  }

  it("냉장, 냉동, 실온 순으로 묶고 그 안에서는 이름순으로 둔다", () => {
    const sorted = sortItems([
      item("1", "소주", "room"),
      item("2", "얼음", "freezer"),
      item("3", "토닉워터", "fridge"),
      item("4", "맥주", "fridge"),
      item("5", "과자", "room"),
    ]);

    expect(sorted.map((it) => it.name)).toEqual(["맥주", "토닉워터", "얼음", "과자", "소주"]);
  });

  it("이름이 같으면 ID순으로 두어 순서가 바뀌지 않게 한다", () => {
    const sorted = sortItems([item("b", "소주", "room"), item("a", "소주", "room")]);
    expect(sorted.map((it) => it.id)).toEqual(["a", "b"]);
  });

  it("원래 배열을 바꾸지 않는다", () => {
    const items = [item("1", "소주", "room"), item("2", "맥주", "fridge")];
    sortItems(items);
    expect(items.map((it) => it.id)).toEqual(["1", "2"]);
  });
});
