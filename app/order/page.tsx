// 발주 목록 페이지

import { OrderList } from "@/components/OrderList";

export default function OrderPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">발주 목록</h1>
      <OrderList />
    </>
  );
}
