// 시작 화면: 서비스 소개와 매장 만들기

import { StartButton } from "@/components/StartButton";
import { createStore } from "./actions";

const STEPS = [
  "품목과 기준 수량을 한 번 등록합니다",
  "마감 때나 근무 중에 남은 수량을 체크합니다",
  "부족한 품목이 발주 목록으로 정리됩니다",
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-6 py-12">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold">재고 발주</h1>
        <p className="text-lg text-muted">남은 수량만 체크하면 무엇을 얼마나 사야 하는지 알려 드립니다.</p>
      </div>

      <ol className="flex flex-col gap-3">
        {STEPS.map((step, index) => (
          <li key={step} className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-sm font-semibold">
              {index + 1}
            </span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>

      <div className="flex flex-col gap-3">
        <form action={createStore}>
          <StartButton />
        </form>
        <p className="text-sm text-muted">
          로그인 없이 매장 전용 링크가 만들어집니다. 그 링크를 저장해 두면 휴대폰과 노트북에서 같은 목록을 볼 수
          있습니다.
        </p>
      </div>
    </main>
  );
}
