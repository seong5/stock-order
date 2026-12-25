// 발주에 담은 품목을 거래처별로 묶고, 제안 수량·구매처 주소·복사용 텍스트를 만든다

export type OrderItem = {
  id: string;
  name: string;
  orderQty: number | null;
  supplier: string | null;
  link: string | null;
};

export type OrderLine = {
  id: string;
  name: string;
  orderQty: number;
  purchaseUrl: string | null;
};

export type OrderGroup = {
  supplier: string | null;
  lines: OrderLine[];
};

const COUPANG_SEARCH_URL = "https://www.coupang.com/np/search?q=";
export const NO_SUPPLIER_LABEL = "거래처 미지정";

export function suggestOrderQty(minQty: number, currentQty: number): number {
  return Math.max(1, minQty - currentQty);
}

export function normalizeSupplier(supplier: string | null): string | null {
  const trimmed = supplier?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export const COUPANG_SUPPLIER = "쿠팡";

export function isCoupang(supplier: string | null): boolean {
  const name = supplier?.toLowerCase() ?? "";
  return name.includes("쿠팡") || name.includes("coupang");
}

export function getPurchaseUrl(item: Pick<OrderItem, "name" | "supplier" | "link">): string | null {
  const link = item.link?.trim() ?? "";
  if (isHttpsUrl(link)) return link;

  const name = item.name.trim();
  if (isCoupang(item.supplier) && name !== "") {
    return COUPANG_SEARCH_URL + encodeURIComponent(name);
  }
  return null;
}

export function buildOrderList(items: OrderItem[]): OrderGroup[] {
  const linesBySupplier = new Map<string | null, OrderLine[]>();

  for (const item of items) {
    if (item.orderQty === null) continue;

    const supplier = normalizeSupplier(item.supplier);
    const lines = linesBySupplier.get(supplier) ?? [];
    lines.push({ id: item.id, name: item.name, orderQty: item.orderQty, purchaseUrl: getPurchaseUrl(item) });
    linesBySupplier.set(supplier, lines);
  }

  const groups = [...linesBySupplier].map(([supplier, lines]) => ({ supplier, lines }));
  return [
    ...groups.filter((group) => group.supplier !== null),
    ...groups.filter((group) => group.supplier === null),
  ];
}

export type SupplierCount = { supplier: string | null; count: number };

export function countSuppliers(items: Pick<OrderItem, "supplier">[]): SupplierCount[] {
  const counts = new Map<string | null, number>();
  for (const item of items) {
    const supplier = normalizeSupplier(item.supplier);
    counts.set(supplier, (counts.get(supplier) ?? 0) + 1);
  }

  const named = [...counts]
    .flatMap(([supplier, count]) => (supplier === null ? [] : [{ supplier, count }]))
    .sort((a, b) => b.count - a.count || a.supplier.localeCompare(b.supplier, "ko"));
  const unnamed = counts.get(null);
  return unnamed === undefined ? named : [...named, { supplier: null, count: unnamed }];
}

export function countOrderLines(groups: OrderGroup[]): number {
  return groups.reduce((total, group) => total + group.lines.length, 0);
}

export function formatOrderText(groups: OrderGroup[]): string {
  return groups
    .map((group) => {
      const title = `[${group.supplier ?? NO_SUPPLIER_LABEL}]`;
      const lines = group.lines.map((line) => `- ${line.name} ${line.orderQty}`);
      return [title, ...lines].join("\n");
    })
    .join("\n\n");
}
