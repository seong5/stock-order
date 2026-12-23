// 서버 환경 변수에 고정해 둔 매장 ID를 읽는다 (매장 ID는 브라우저로 보내지 않는다)

import "server-only";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function getStoreId(): string {
  const storeId = process.env.STORE_ID ?? "";
  if (!isUuid(storeId)) throw new Error("STORE_ID 환경 변수가 설정되지 않았습니다.");
  return storeId;
}
