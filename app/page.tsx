// 재고 체크 페이지

import { StockCheck } from "@/components/StockCheck";

export default function StockCheckPage() {
  return (
    <>
      <h1 className="sr-only text-2xl font-bold md:not-sr-only">재고 체크</h1>
      <StockCheck />
    </>
  );
}
