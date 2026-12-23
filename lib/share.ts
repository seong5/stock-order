// 쿠팡 앱의 공유 글에서 상품 이름과 링크를 뽑아낸다

import { LIMITS } from "./items";

export type SharedProduct = { name: string; link: string };

const URL_PATTERN = /https:\/\/\S+/;
const GREETING_PATTERN = /추천합니다!?$/;

export function parseShareText(text: string): SharedProduct | null {
  const link = text.match(URL_PATTERN)?.[0];
  if (!link) return null;

  const names = text
    .slice(0, text.indexOf(link))
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !GREETING_PATTERN.test(line));
  const name = names.at(-1);
  if (!name) return null;

  return { name: name.slice(0, LIMITS.nameLength).trim(), link };
}
