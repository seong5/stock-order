// 품목 타입, 입력 검증, 정렬, DB 행과 코드 객체 사이의 변환

export const STORAGES = ["fridge", "freezer", "room"] as const;
export type Storage = (typeof STORAGES)[number];

export const STORAGE_LABELS: Record<Storage, string> = {
  fridge: "냉장",
  freezer: "냉동",
  room: "실온",
};

export const LIMITS = {
  nameLength: 50,
  supplierLength: 30,
  linkLength: 2000,
  maxQty: 9999,
  itemsPerStore: 200,
} as const;

export type Item = {
  id: string;
  name: string;
  minQty: number;
  currentQty: number;
  orderQty: number | null;
  storage: Storage;
  supplier: string | null;
  link: string | null;
  updatedAt: string;
};

export type ItemRow = {
  id: string;
  name: string;
  min_qty: number;
  current_qty: number;
  order_qty: number | null;
  storage: Storage;
  supplier: string | null;
  link: string | null;
  updated_at: string;
};

export type ItemInput = Omit<Item, "id" | "updatedAt">;
export type ItemInputRow = Omit<ItemRow, "id" | "updated_at">;

export type ParseResult<T> = { ok: true; value: T } | { ok: false; message: string };

export const ITEM_COLUMNS = "id, name, min_qty, current_qty, order_qty, storage, supplier, link, updated_at";

type FieldParser<T> = (value: unknown) => ParseResult<T>;

const fail = (message: string) => ({ ok: false, message }) as const;
const pass = <T>(value: T) => ({ ok: true, value }) as const;

const parseName: FieldParser<string> = (value) => {
  if (typeof value !== "string" || value.trim() === "") return fail("품목 이름을 입력해 주세요.");
  const name = value.trim();
  if (name.length > LIMITS.nameLength) return fail(`품목 이름은 ${LIMITS.nameLength}자까지 입력할 수 있습니다.`);
  return pass(name);
};

const parseQty =
  (label: string): FieldParser<number> =>
  (value) => {
    if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
      return fail(`${label} 0 이상의 정수여야 합니다.`);
    }
    if (value > LIMITS.maxQty) return fail(`${label} ${LIMITS.maxQty} 이하여야 합니다.`);
    return pass(value);
  };

const parseOrderQty: FieldParser<number | null> = (value) => {
  if (value === null || value === undefined) return pass(null);
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > LIMITS.maxQty) {
    return fail(`발주 수량은 1 이상 ${LIMITS.maxQty} 이하의 정수여야 합니다.`);
  }
  return pass(value);
};

const parseStorage: FieldParser<Storage> = (value) => {
  const storage = STORAGES.find((candidate) => candidate === value);
  return storage ? pass(storage) : fail("보관 위치는 냉장, 냉동, 실온 중 하나여야 합니다.");
};

const parseSupplier: FieldParser<string | null> = (value) => {
  if (value === null || value === undefined) return pass(null);
  if (typeof value !== "string") return fail("거래처는 글자로 입력해 주세요.");
  const supplier = value.trim();
  if (supplier.length > LIMITS.supplierLength) {
    return fail(`거래처는 ${LIMITS.supplierLength}자까지 입력할 수 있습니다.`);
  }
  return pass(supplier === "" ? null : supplier);
};

const parseLink: FieldParser<string | null> = (value) => {
  if (value === null || value === undefined) return pass(null);
  if (typeof value !== "string") return fail("상품 링크는 주소로 입력해 주세요.");
  const link = value.trim();
  if (link === "") return pass(null);
  if (link.length > LIMITS.linkLength) return fail("상품 링크가 너무 깁니다.");
  if (!isHttpsUrl(link)) return fail("상품 링크는 https://로 시작하는 주소여야 합니다.");
  return pass(link);
};

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const FIELD_PARSERS: { [K in keyof ItemInput]: FieldParser<ItemInput[K]> } = {
  name: parseName,
  minQty: parseQty("기준 수량은"),
  currentQty: parseQty("현재고는"),
  orderQty: parseOrderQty,
  storage: parseStorage,
  supplier: parseSupplier,
  link: parseLink,
};

const FIELDS = Object.keys(FIELD_PARSERS) as (keyof ItemInput)[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseFields(body: Record<string, unknown>, fields: (keyof ItemInput)[]): ParseResult<Partial<ItemInput>> {
  const parsed: Record<string, unknown> = {};
  for (const field of fields) {
    const result = FIELD_PARSERS[field](body[field]);
    if (!result.ok) return result;
    parsed[field] = result.value;
  }
  return pass(parsed as Partial<ItemInput>);
}

export function parseNewItem(body: unknown): ParseResult<ItemInput> {
  if (!isRecord(body)) return fail("입력값을 확인해 주세요.");
  const withDefaults = { currentQty: 0, storage: "room", ...body };
  const result = parseFields(withDefaults, FIELDS);
  return result.ok ? pass(result.value as ItemInput) : result;
}

export function parseItemPatch(body: unknown): ParseResult<Partial<ItemInput>> {
  if (!isRecord(body)) return fail("입력값을 확인해 주세요.");
  const fields = FIELDS.filter((field) => field in body);
  if (fields.length === 0) return fail("수정할 항목이 없습니다.");
  return parseFields(body, fields);
}

export function toItem(row: ItemRow): Item {
  return {
    id: row.id,
    name: row.name,
    minQty: row.min_qty,
    currentQty: row.current_qty,
    orderQty: row.order_qty,
    storage: row.storage,
    supplier: row.supplier,
    link: row.link,
    updatedAt: row.updated_at,
  };
}

export function toRow(input: Partial<ItemInput>): Partial<ItemInputRow> {
  const row: Partial<ItemInputRow> = {};
  if (input.name !== undefined) row.name = input.name;
  if (input.minQty !== undefined) row.min_qty = input.minQty;
  if (input.currentQty !== undefined) row.current_qty = input.currentQty;
  if (input.orderQty !== undefined) row.order_qty = input.orderQty;
  if (input.storage !== undefined) row.storage = input.storage;
  if (input.supplier !== undefined) row.supplier = input.supplier;
  if (input.link !== undefined) row.link = input.link;
  return row;
}

export function isQtyManaged(item: Pick<Item, "minQty">): boolean {
  return item.minQty > 0;
}

export function isShort(item: Pick<Item, "minQty" | "currentQty">): boolean {
  return isQtyManaged(item) && item.currentQty < item.minQty;
}

export function shortageQty(item: Pick<Item, "minQty" | "currentQty">): number {
  return isShort(item) ? item.minQty - item.currentQty : 0;
}

export type ItemsSummary = { total: number; short: number; picked: number };

export function summarizeItems(items: Pick<Item, "minQty" | "currentQty" | "orderQty">[]): ItemsSummary {
  return {
    total: items.length,
    short: items.filter(isShort).length,
    picked: items.filter((item) => item.orderQty !== null).length,
  };
}

export function sortItems(items: Item[]): Item[] {
  return [...items].sort(
    (a, b) =>
      STORAGES.indexOf(a.storage) - STORAGES.indexOf(b.storage) ||
      a.name.localeCompare(b.name, "ko") ||
      a.id.localeCompare(b.id),
  );
}
