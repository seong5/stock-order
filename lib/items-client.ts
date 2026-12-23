// 브라우저에서 품목 API를 부르는 함수 (실패를 문구와 함께 돌려준다)

import type { Item, ItemInput } from "./items";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

const NETWORK_ERROR = "연결에 실패했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.";
const UNKNOWN_ERROR = "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";

async function request<T>(url: string, method: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const json = response.status === 204 ? null : await response.json().catch(() => null);

    if (!response.ok) {
      return { ok: false, message: typeof json?.error === "string" ? json.error : UNKNOWN_ERROR };
    }
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, message: NETWORK_ERROR };
  }
}

const itemsUrl = (storeId: string) => `/api/stores/${storeId}/items`;

export const itemsApi = {
  list: (storeId: string) => request<{ items: Item[] }>(itemsUrl(storeId), "GET"),
  create: (storeId: string, input: ItemInput) => request<{ item: Item }>(itemsUrl(storeId), "POST", input),
  update: (storeId: string, itemId: string, changes: Partial<ItemInput>) =>
    request<{ item: Item }>(`${itemsUrl(storeId)}/${itemId}`, "PATCH", changes),
  remove: (storeId: string, itemId: string) => request<null>(`${itemsUrl(storeId)}/${itemId}`, "DELETE"),
  addSamples: (storeId: string) => request<{ items: Item[] }>(`${itemsUrl(storeId)}/sample`, "POST"),
};
