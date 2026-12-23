// 부족한 품목의 발주 수량 계산, 거래처별 묶기, 구매처 주소와 복사용 텍스트 생성

export type OrderItem = {
  name: string;
  minQty: number;
  currentQty: number;
  supplier: string | null;
  link: string | null;
};

export type OrderLine = {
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

export function calcOrderQty(minQty: number, currentQty: number): number {
  return Math.max(0, minQty - currentQty);
}

function normalizeSupplier(supplier: string | null): string | null {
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

function isCoupang(supplier: string | null): boolean {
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
    const orderQty = calcOrderQty(item.minQty, item.currentQty);
    if (orderQty === 0) continue;

    const supplier = normalizeSupplier(item.supplier);
    const lines = linesBySupplier.get(supplier) ?? [];
    lines.push({ name: item.name, orderQty, purchaseUrl: getPurchaseUrl(item) });
    linesBySupplier.set(supplier, lines);
  }

  const groups = [...linesBySupplier].map(([supplier, lines]) => ({ supplier, lines }));
  return [
    ...groups.filter((group) => group.supplier !== null),
    ...groups.filter((group) => group.supplier === null),
  ];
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
