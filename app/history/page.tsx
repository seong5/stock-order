// 주문 기록 페이지

import { OrderHistory } from "@/components/OrderHistory";

export default function HistoryPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">주문 기록</h1>
      <OrderHistory />
    </>
  );
}
