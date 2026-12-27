// API 응답을 만드는 공통 함수 (오류 원문과 매장 ID를 내보내지 않는다)

const NO_STORE = { "Cache-Control": "no-store" };

export const MESSAGES = {
  itemNotFound: "품목을 찾을 수 없습니다.",
  orderNotFound: "주문 기록을 찾을 수 없습니다.",
  invalidBody: "입력값을 확인해 주세요.",
  loadFailed: "불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
  saveFailed: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
  deleteFailed: "삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.",
} as const;

export function jsonResponse(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: NO_STORE });
}

export function emptyResponse(): Response {
  return new Response(null, { status: 204, headers: NO_STORE });
}

export function errorResponse(status: number, message: string): Response {
  return Response.json({ error: message }, { status, headers: NO_STORE });
}

export function serverErrorResponse(scope: string, message: string, error: unknown): Response {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
  console.error(`[${scope}] 실패 (code: ${code})`);
  return errorResponse(500, message);
}

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
