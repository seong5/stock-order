// 없는 주소로 들어왔을 때 보여 주는 화면

import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-bold">페이지를 찾을 수 없습니다</h1>
      <section className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <p className="font-semibold break-keep">주소가 바뀌었거나 잘못 입력되었습니다.</p>
        <Link
          href="/"
          className="flex h-14 w-full items-center justify-center rounded-xl border border-border text-lg font-semibold"
        >
          재고 체크로 가기
        </Link>
      </section>
    </>
  );
}
