// 부족한 품목의 발주 수량 계산과 거래처별 묶기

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
};

export type OrderGroup = {
  supplier: string | null;
  lines: OrderLine[];
};

export function calcOrderQty(minQty: number, currentQty: number): number {
  return Math.max(0, minQty - currentQty);
}

function normalizeSupplier(supplier: string | null): string | null {
  const trimmed = supplier?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

export function buildOrderList(items: OrderItem[]): OrderGroup[] {
  const linesBySupplier = new Map<string | null, OrderLine[]>();

  for (const item of items) {
    const orderQty = calcOrderQty(item.minQty, item.currentQty);
    if (orderQty === 0) continue;

    const supplier = normalizeSupplier(item.supplier);
    const lines = linesBySupplier.get(supplier) ?? [];
    lines.push({ name: item.name, orderQty });
    linesBySupplier.set(supplier, lines);
  }

  const groups = [...linesBySupplier].map(([supplier, lines]) => ({ supplier, lines }));
  return [
    ...groups.filter((group) => group.supplier !== null),
    ...groups.filter((group) => group.supplier === null),
  ];
}
