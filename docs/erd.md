# 데이터 구조

테이블은 `items` 하나다.

```mermaid
erDiagram
    items {
        uuid id PK "품목 ID"
        uuid store_id "매장 링크의 ID"
        text name "품목 이름"
        int min_qty "기준 수량"
        int current_qty "현재 수량"
        text storage "보관 위치: fridge, freezer, room"
        text supplier "거래처, 선택"
        text link "상품 주소, 선택"
        timestamptz updated_at "마지막 체크 시각"
    }
```

## 열

| 열 | 타입 | 필수 | 제약 | 설명 |
|---|---|---|---|---|
| `id` | uuid | 예 | 기본 키, 자동 생성 | 품목 ID |
| `store_id` | uuid | 예 | 색인 | 매장 전용 링크(`/s/[storeId]`)의 ID |
| `name` | text | 예 | 빈 값 불가 | 품목 이름 |
| `min_qty` | integer | 예 | 0 이상 | 기준 수량 |
| `current_qty` | integer | 예 | 0 이상, 기본값 0 | 현재 수량 |
| `storage` | text | 예 | `fridge`, `freezer`, `room` 중 하나, 기본값 `room` | 보관 위치 (냉장, 냉동, 실온) |
| `supplier` | text | 아니요 | | 거래처 |
| `link` | text | 아니요 | `https://`로 시작 | 구매처 상품 주소 |
| `updated_at` | timestamptz | 예 | 자동 입력 | 수량을 마지막으로 고친 시각. 이름이나 거래처만 고칠 때는 바꾸지 않는다 |

## 설계 판단

- **`stores` 테이블을 두지 않는다**: 로그인이 없고 매장 ID가 곧 접근 권한이다. 매장 이름이나 주인 정보를 저장하지 않으므로 `store_id`는 다른 테이블을 가리키지 않는 값이다.
- **발주 수량을 저장하지 않는다**: `min_qty - current_qty`로 그때그때 계산한다 (`lib/order.ts`).
- **보관 위치는 세 가지로 고정한다**: 마감 때 냉장고, 냉동고, 선반을 차례로 돌며 세므로 목록을 보관 위치, 이름 순으로 정렬한다. 분류를 직접 만드는 기능과 순서 변경은 써 본 뒤 필요하면 추가한다.
- **등록 시각(`created_at`)을 두지 않는다**: 정렬 기준이 보관 위치와 이름이라 필요 없다.
- **입출고 이력을 두지 않는다**: 현재 수량만 덮어쓴다. 이력과 통계는 만들지 않는 범위다.
- **접근 제한**: RLS를 켜고 정책은 두지 않는다. 서버의 service role 키로만 읽고 쓴다.
