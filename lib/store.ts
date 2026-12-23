// 매장 ID 생성과 형식 검사, 마지막으로 연 매장을 기억하는 쿠키 이름

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export const LAST_STORE_COOKIE = "last_store";

export function createStoreId(): string {
  return crypto.randomUUID();
}

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function isValidStoreId(value: string): boolean {
  return isUuid(value);
}
