// "예시 품목으로 시작하기"가 채우는 품목 (실제 가게나 사람의 정보는 넣지 않는다)

import type { ItemInput } from "./items";

export const SAMPLE_ITEMS: ItemInput[] = [
  { name: "맥주 (병)", minQty: 48, currentQty: 48, orderQty: null, storage: "fridge", supplier: "주류 도매", link: null },
  { name: "토닉워터", minQty: 24, currentQty: 6, orderQty: null, storage: "fridge", supplier: "쿠팡", link: null },
  { name: "레몬", minQty: 0, currentQty: 0, orderQty: null, storage: "fridge", supplier: "쿠팡", link: null },
  { name: "각얼음", minQty: 5, currentQty: 0, orderQty: null, storage: "freezer", supplier: "얼음 업체", link: null },
  { name: "냉동 감자튀김", minQty: 4, currentQty: 5, orderQty: null, storage: "freezer", supplier: "쿠팡", link: null },
  { name: "소주", minQty: 40, currentQty: 12, orderQty: null, storage: "room", supplier: "주류 도매", link: null },
  { name: "마른안주 모둠", minQty: 0, currentQty: 0, orderQty: null, storage: "room", supplier: "쿠팡", link: null },
  { name: "키친타월", minQty: 0, currentQty: 0, orderQty: null, storage: "room", supplier: null, link: null },
];
