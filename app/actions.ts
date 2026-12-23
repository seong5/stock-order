// 새 매장 ID를 만들어 매장 페이지로 보내는 서버 함수
"use server";

import { redirect } from "next/navigation";
import { createStoreId } from "@/lib/store";

export async function createStore() {
  redirect(`/s/${createStoreId()}`);
}
