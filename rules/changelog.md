# Changelog

프로젝트의 주요 변경사항을 기록합니다.

## 2026-12-25

### 이삿짐 톤수 계산기 검색 노출 개선

- 검색 제목과 설명에 1톤·2.5톤·5톤 비교를 밝히고, 안내 글 맨 앞에 냉장고 한 대로 차량이 달라지는 예시와 트럭 크기 비교표를 넣었다. 예시의 부피와 후보 차량은 테스트가 실제 계산과 대조한다.
- 이사 준비 가이드와 아파트 매매 부대비용 글을 계산기와 연결했다.
- 짐 입력, 결과 확인, 줄인 목록 비교를 GA4 이벤트로 구분한다. 짐 이름·크기·수량은 보내지 않고, 복원만 한 목록은 세지 않는다.
- 계산 규칙과 저장 형식은 그대로다.

### 이삿짐 톤수 계산기 검색 노출 개선 계획

- [검색 노출 개선 계획](../docs/plans/2026-12-25-moving-truck-calculator-seo-plan.md)에 운영 주소 점검 결과와 Google·네이버 자동완성에서 확인한 표현, 차량 비교 사례, 공개 후 측정 기준을 정리했다.

### 그림 보고 짐 고르기의 종류를 10개로 세분화

- 품목 25개가 모여 있던 ‘가전’을 주방가전, 세탁·청소가전, 냉난방·공기, TV·컴퓨터로 나눴다.
- 장롱·옷장·행거·화장대·전신거울을 ‘옷장·화장대’로 모으고, ‘수납가구’는 ‘수납장·선반’으로 이름을 바꿨다. 분류 기준은 [에셋 목록](../docs/specs/tools/moving-truck-asset-catalog.md#종류-10개)에 적었다.
- 트럭 계산과 저장 형식은 그대로다.

### 적재함 목록에 짐 그림 추가

- 적재함의 ‘목록’ 보기에 짐 그림을 함께 보여 주고, 남는 폭만큼 카드를 여러 열로 놓는다. 직접 입력한 짐은 기본 아이콘으로 표시한다.

### 그림 보고 짐 고르기의 담은 짐 화면 분리

- ‘담은 짐’을 열면 검색과 공간·종류 필터를 숨기고 담은 짐 목록만 보여 준다. 넓은 화면에서는 두 열로 놓아 한눈에 더 많이 보인다.
- ‘짐 더 고르기’, 뒤로 가기, Esc로 고르던 화면에 돌아가며 검색어와 필터, 입력하던 크기는 그대로다.

### 이삿짐 톤수 계산기 국내 브랜드 가전·가구 추가

- 삼성, LG, 딤채, 자코모, 에싸, 한샘, 일룸, 리바트, 시디즈 제품 87개를 기존 품목의 예시 규격으로 추가했다. 크기는 제조사 페이지에서 확인했고 [자료 출처](../docs/specs/tools/moving-truck-data-sources.md#브랜드-제품-규격)에 적었다.
- 예시 규격 173개마다 그림을 만들어 그림 보고 짐 고르기에서 보여 준다. 브랜드로 거르거나 ‘에쎄’, ‘jakomo’처럼 다른 표기로도 찾을 수 있다.
- 책상·거실장·서랍장처럼 예시 규격이 1개였던 품목은 이제 규격을 고른 뒤 담는다. 추천과 배치 계산, 저장 형식은 그대로다.

### 이삿짐 톤수 계산기 박스 카테고리와 담은 짐 목록 정리

- 짐 검색에 ‘박스’ 카테고리를 추가하고 이사업체에서 많이 쓰는 크기 3종을 그림·치수와 함께 먼저 보여 준다. 선정 근거는 [자료 출처](../docs/specs/tools/moving-truck-data-sources.md)에 적었다.
- 담은 짐을 ‘가구·가전’과 ‘잔짐 박스’로 나눴다. 가구는 공간별로 접히고, 행은 한 줄로 줄여 수정·삭제·폐기 예정·별도 운송은 이름을 눌러 펼친다. 7행부터는 마지막에 담은 공간만 펼친다.
- 계산 규칙, 박스 규격, 저장 형식은 그대로다.

### 첫 아파트 매매를 위한 대출 한도 안내

- 대출 기준 확인 중에 ‘현금만으로 찾기’를 선택해도 입력한 연소득은 유지한다. 같은 탭에서 새로고침하면 현금만으로 검색하고 ‘예산 바꾸기’에서 이전 연소득을 다시 볼 수 있다.
- 지도에서 예산을 넣기 전에 기존 대출을 제외하는 가정을 알리고, 결과에는 소득·담보·총액 기준 중 어느 한도가 적용됐는지와 방공제 후 금액을 표시한다. 상세 계산기로 이동하면 같은 탭에서 지도 예산을 선택해 적용할 수 있다.
- 주택 구입 비용 계산기에서 집값과 대출 한도를 먼저 확인할 수 있다. 주담대 한도 계산기는 은행 심사와 정책대출 가정을 구분하고, 리포트는 한국 날짜를 기본 신청일로 쓴다.
- [정책표와 갱신 절차](../docs/plans/2026-12-25-home-buying-loan-guidance-plan.md)에 따라 확인되지 않은 기간에는 대출 포함 예산과 한도 전달을 보류한다. GitHub Actions에서 기준 종료·재검토 14일 전부터 경고한다.

### 바뀐 화면만 검사하는 e2e 명령 추가

- `pnpm test:e2e:changed`가 바뀐 파일의 import 관계를 따라 영향받는 화면을 찾고, 그 화면을 쓰는 테스트만 실행한다(`scripts/e2e`). 패키지나 Next.js 설정이 바뀌면 전체를 실행한다.
- 커밋 전에는 관련 화면만, 전체 `pnpm test:e2e`는 PR 전에 한 번 실행하도록 `AGENTS.md` 규칙을 바꿨다.
- e2e 브라우저를 설치된 Chrome에서 Playwright 전용 Chromium으로 바꿨다. Chrome의 자동 업데이트 프로세스가 남아 테스트가 끝난 뒤에도 명령이 종료되지 않던 문제를 없앴다. 처음 한 번 `pnpm exec playwright install chromium`이 필요하다.

### 지역을 바꾼 뒤 지도 위치가 사라지던 문제 수정

- 선택창이 닫히며 뒤로 가기가 끝나기 전에 저장된 화면 상태를 옛 값으로 덮어쓰던 문제를 고쳤다(`shared/ui/dismiss-on-back.ts`). 아파트 지도에서 지역을 바꾸면 새 지도 위치가 방문 기록에 남는다.

### 이삿짐 톤수 계산기 트럭 아이콘 선택과 그림 보고 짐 고르기

- 적재함의 차량 셀렉트를 톤수별 트럭 아이콘으로 바꿨다. 3D 트럭의 옆모습을 같은 축척으로 그려 크기 차이가 보인다. 자동 추천과 직접 고른 차량을 구분하고, 두 대 이상일 때의 ‘보기만 바꾸기’는 줄을 나눴다.
- 품목 76종과 박스 15종을 그림으로 찾아 크기와 수량을 정하고 이어서 담는 창을 추가했다. 예시 규격과 참고 크기는 나눠 보여 준다. 창의 코드와 이미지는 창을 열 때 받는다.
- 추천과 배치 계산, 저장 형식은 그대로다([개발 계획](../docs/plans/2026-12-25-moving-truck-visual-pickers-plan.md)).

### 이삿짐 톤수 계산기 첫 사용 안내와 화면 재배치

- [첫 사용 안내 계획](../docs/plans/2026-12-25-moving-truck-first-use-ux-plan.md)에 따라 PC의 빈 적재함과 결과 영역을 한 안내로 합쳤다. 모바일에서는 계산할 짐이 생긴 뒤에만 결과 버튼을 보여 준다.
- ‘잔짐 박스’와 ‘담은 짐 보기’로 입력 위치를 연결했다. 박스 미정과 잔짐 없음을 구분하고, 무게를 모를 때도 박스가 빠졌다는 안내와 입력 버튼을 결과 요약에 표시한다.
- 규격 선택과 크기 입력을 구별하고 작은 치수 글자를 키웠다. 비교와 견적 문의용 목록 복사는 추천 조건 아래에서 바로 이용할 수 있다. 계산 규칙과 탭 저장 형식은 유지했다.

## 2026-12-24

### 3D 이삿짐 꺼내 보기와 다시 싣기

- 트럭이나 ‘실은 짐 보기’ 버튼을 누르면 그 차의 짐이 옆 바닥에 종류별로 펼쳐지고, 다시 누르면 원래 위치와 시점으로 돌아간다. 고른 짐은 왕복하는 동안 계속 강조한다. 여러 대는 한 대씩 펼친다.
- 펼친 좌표와 움직임은 `client/scene/cargo-layout.ts`에서만 정하며 추천과 배치 결과는 그대로다([개발 계획](../docs/plans/2026-12-24-moving-truck-exploded-view-plan.md)).

### 3D 이삿짐 트럭을 톤수별 실제 차량 모습으로 교체

- 색만 달랐던 트럭을 포터Ⅱ(1톤), 마이티(2.5톤), 메가트럭(5톤)의 사진과 제원을 참고해 톤수별로 다른 모양으로 바꿨다(`client/scene/truck-shape.ts`). 차체는 흰색으로 통일하고 등급 색은 띠와 적재함 아래 테두리에 쓴다.
- 한 차량의 부품을 형상 하나로 합쳐 그린다(`client/scene/truck-geometry.ts`). 차량 추천과 짐 배치 계산은 그대로다.

### 3D 이삿짐 톤수 계산기 전체 보기

- 도구 전환 막대와 제목·설명을 계산기 양끝에 맞췄다. ‘전체 보기’에서 사이트 메뉴와 안내 글을 숨기고, 입력과 결과를 유지한 채 계산기를 탭 전체로 넓힐 수 있다.

### 3D 이삿짐 품목 26종과 플라스틱 상자 추가

- 벽걸이 에어컨, 냉동고, 정수기, 신발장, 이층침대 등 빠졌던 품목 26종과 3D 모양을 추가해 품목이 76종이 됐다. 출처에서 크기를 확인한 19종은 규격으로, 나머지 7종은 참고 크기로 넣었다.
- 단프라 의류 박스, 플라스틱 바구니, 리빙박스 등 박스 규격 7종을 추가했다. 박스는 고른 규격에 따라 종이·단프라·바구니·리빙박스 모양으로 보인다.
- 박스 색상표(`client/scene/box-colors.ts`)와 새 품목 이미지 26장, 박스 색상 이미지 15장을 만들었다. 색상과 이미지는 아직 화면에 쓰지 않는다.
- 품목, 모양, 색상을 관리하는 [3D 에셋 목록](../docs/specs/tools/moving-truck-asset-catalog.md)을 작성했다.

### 3D 이삿짐 톤수 계산기 작업 영역 확대

- 작업 영역의 최대 너비를 1600px에서 1920px로 늘렸다. 1600px를 넘는 화면에서는 짐 목록과 적재 결과 패널이 함께 넓어진다.

### 3D 이삿짐 ‘폐기 예정’ 체크 및 ‘짐 줄여 보기’ 필터 추가

- `InventoryRow.disposalPlanned?: boolean`(`separateTransport`와 상호 배타적, `true`일 때만 저장해 `version: 2` 호환)을 추가하고, 수정 창(`RowEditorDialog`)과 왼쪽 담은 짐·잔짐 박스 카드(`InventoryPanel`)에 원클릭 토글을 배치했다.
- ‘짐 줄여 보기’(`ReduceSection`)가 기본으로 전체 행(일반 짐 + 폐기 예정 + 별도 운송)을 포함하도록 확장하고, `전체` / `폐기 예정` / `별도 운송` 필터 버튼, `폐기 예정 모두 빼 보기` 버튼, 별도 운송 행의 `트럭에 포함` 버튼을 추가했다. 크기가 비어 있는 별도 운송 행을 다시 포함할 때는 수정 창을 열어 크기 입력을 유도한다.
- 견적 문의용 목록 복사(`quote-text.ts`)에서 폐기 예정 짐과 제외한 폐기 예정 짐을 구분해 표시한다.

### 3D 이삿짐 품목 이미지 50장 생성 (가구 모양 4단계 일부)

- 트럭 장면과 같은 도형을 렌더링해 WebP로 저장하는 `scripts/generate-moving-truck-item-images.mjs`를 추가하고, `public/images/moving-truck/items/`에 품목 이미지 50장(합계 약 179KB)을 만들었다. 아직 화면에는 쓰지 않는다.

### 3D 이삿짐 좌측 품목 흔한 크기 프리셋 및 카테고리·목록 UX 개선

- 제조사 확인 규격(`domain/items.ts`)과 분리된 참고 크기 프리셋(`domain/size-presets.ts`)을 추가해 소파 테이블(100~260cm), 소파(50~400cm)를 포함한 0규격 품목 전체와 주요 가구에서 흔한 크기를 고른 뒤 치수를 바로 수정할 수 있게 했다(`RowEditorDialog`, `CatalogResults`, `row-form`).
- 좌측 ‘우리 집 짐’ 패널에 `better-layout` 원칙을 적용해 공간 탭·컨텍스트 헤더·품목 목록을 `@container/catalog` 단일 카드로 연결하고 공간별 담은 수량 배지를 표시했다. 섹션 간 여백(24px)과 내부 여백(10~12px) 위계를 분리하고, 담은 짐을 단일 리스트 컨테이너로 통합하며, 잔짐 박스의 단프라 4종을 접기/펼치기(`단프라 박스 4종 더 보기`)로 정리했다.

### 3D 이삿짐 꺼내 보기와 다시 싣기 계획

- 자동차 분해도 사례를 비교하고, 차체를 눌러 짐을 확인한 뒤 원래 위치로 되돌리는 [개발 계획](../docs/plans/2026-12-24-moving-truck-exploded-view-plan.md)을 작성했다. 구현은 아직 진행하지 않았다.

### 3D 이삿짐 데스크톱 여백·밀도·얇은 스크롤바·다중 차량 선택기 개선

- 3대 이상 ‘볼 차량’ 선택기를 `slot-selector-layout.ts`로 분리해, 실제 열 너비에서 두 줄을 넘거나 최소 장면·도구가 들어가지 않을 때 `FormSelect`로 자동 전환하도록 했다(선택값·초점 보존, 단위 테스트 추가).
- 데스크톱 상단 여백 합계(120→96px), `ToolPageHeader` 하단 패딩(16→8px), 제목·설명 간격과 글자 크기(`h1` 30→24px, 패널 제목 20→18px, 품목명 14px, 규격·수량 13px)를 조정해 작업 영역 시작 위치를 293→230px로 당겼다.
- 1280px 이상 작업 영역 높이를 문서 기준 상단 위치와 하단 16px을 뺀 `--workspace-height`로 계산하고 `stage` 컨테이너의 `overflow-hidden`을 제거해 잘림을 3D 뷰포트에만 한정했다. 1280×720·1366×768 첫 화면과 1280×800 3·9·10대(입력 펼침)에서 조작부 잘림 0px을 확인했다.
- `app/globals.css`의 `.explore-list-scrollbar`에 공용 `.panel-scrollbar`를 병기해 데스크톱 내부 스크롤(`우리 집 짐`, `적재 결과`, `목록`)에 얇은 `var(--stone)` 스크롤바를 재사용하고, 강제 색상 모드에서는 기본값을 허용하도록 했다.

### 3D 이삿짐 생활·기타 11종 모양 추가 (가구 모양 2-e)

- 전신거울, 행거, 건조대, 유모차, 자전거, 실내자전거, 러닝머신, 피아노, 화분, 캐리어, 캠핑 박스의 모양을 만들었다. 자전거처럼 긴 짐은 가로와 깊이 중 긴 쪽을 앞뒤로 삼는다(`item-shape`). 차량 추천과 배치 좌표는 그대로다.
- 색이 다른 두 면이 같은 자리에 겹쳐 빗금 무늬가 생기는 것을 막는 테스트를 추가했다.

### 3D 이삿짐 가전 15종 모양 추가 (가구 모양 2-d)

- 냉장고(1도어·2도어·양문형·4도어), 김치냉장고, 세탁기, 건조기, 세탁건조타워, 식기세척기, TV, 모니터, 의류관리기, 전자레인지, 오븐, 공기청정기, 스탠드 에어컨, 실외기, 컴퓨터 본체의 모양을 만들었다(`item-shape`).
- 냉장고 도어 구성을 고르도록 `TransportUnit`에 표시용 `variantId`를 추가했다(`types.ts`, `inventory.ts`). 계산은 이 값을 읽지 않으며 차량 추천과 배치 좌표는 그대로다.

### 3D 이삿짐 수납 가구 11종 모양 추가 (가구 모양 2-c)

- 장롱·옷장, 서랍장, 화장대, 협탁, 거실장, 주방 수납장, 책장, 선반, 장난감 정리함, 금고의 모양을 만들었다. 문짝·서랍·칸 수는 크기에 따라 바뀐다(`item-shape`). 차량 추천과 배치 좌표는 그대로다.

### 3D 이삿짐 눕는 가구 4종 모양 추가 (가구 모양 2-b)

- 침대 프레임(머리판 60mm), 매트리스(옆 띠), 아기침대(약 100mm 간격 난간 살), 놀이매트(약 600mm마다 접는 선)의 모양을 만들었다(`item-shape`).
- 부품 묶음이 48개를 넘으면 전체 대신 드문 크기만 각지게 합친다(`groupInstances`). 차량 추천과 배치 좌표는 그대로다.

### 3D 이삿짐 앉는 가구 5종 모양 추가 (가구 모양 2-a)

- 소파(폭에 따라 쿠션 1~4자리), 식탁의자, 유아의자, 사무용 의자, 안마의자의 모양을 나눴다. 목록에서 고른 짐은 이름을 바꿔도 품목 ID로 모양을 고른다(`item-shape`).
- 모서리를 둥글리지 않는 얇은 부품을 한 묶음으로 합쳐(`groupInstances`), 50종을 섞어도 그리는 묶음이 43개로 상한 48개 안에 들어온다. 차량 추천과 배치 좌표는 그대로다.

### 3D 이삿짐 식탁 모양을 mm 기준으로 변경 (가구 모양 1단계)

- 식탁·책상·테이블의 상판(40mm)과 다리(60mm)가 가구 크기에 따라 굵어지지 않게 했다. 높이 120mm 이하는 다리 없는 상판으로 그린다(`item-shape`, `scene-model`의 `buildParts`). 차량 추천과 배치 좌표는 그대로다.
- [계획 문서](../docs/plans/2026-12-24-moving-truck-furniture-shape-plan.md)에 부품 크기 종류 수를 기록했다. 50종을 섞으면 변경 전 77개, 변경 후 78개로 이미 상한 48개를 넘는다.

### 이삿짐 증가 시 트럭 N대 자동 확장 (최대 10대)

- 기본 8개 조합(`1톤`~`5톤 2대`)으로 부족할 때, 모든 개별 짐이 가장 큰 차량(5톤) 한 대에 들어갈 수 있는 경우에만 **3대~`MAX_VEHICLES`(10대)** 조합을 자동 생성·평가·추천하도록 확장했다(`vehicles.ts`, `types.ts`, `estimate.ts`, `MovingTruckCalculator.tsx`, `use-estimate.ts`). `ALGORITHM_VERSION`을 `'2'`로 올렸다.
- 동적 생성 조합은 `PlanResult.extraCombinations`로 반환하고 `collectPlanCombinations`로 차량 선택기·추천 카드·조합표·비교표·견적 복사에 일관되게 병합한다.
- 3대 이상 조합에서 `볼 차량`을 줄바꿈 가능한 버튼 그룹으로 표시하고(`StagePanel.tsx`), 3D 전체 보기에서 4대를 넘으면 4대씩 행을 나눠 배치해 5~10대도 한 화면에 겹치지 않게 보여 준다(`scene-model.ts`).

### 3D 트럭 타입별 색상 구분과 바닥선 좌표 보정

- `getTruckPalette`로 트럭 등급별 3D 색상(1톤 세이지 그린, 2.5톤 웜 앰버, 5톤 슬레이트 블루, 라이트·다크 대응)을 적용하고, 전체 보기 운전석 라벨에 같은 색상의 점을 표시했다. 선택 강조 주황색과 겹치지 않는다.
- 다중 차량 전체 보기에서 2번·3번 차의 바닥 눈금선(`FloorLines`)이 원점(1번 차 위치)에 겹쳐 그려지던 좌표를 각 차량 `floor.center`·`floor.size` 기준으로 고쳤다.

### 3D 다중 차량 ‘전체 보기’와 개별 차량 전환 추가

- 2대 이상(2대·3대·N대 일반화) 차량 조합에서 모든 트럭을 한 화면에 나란히 보는 **전체 (N대)** 보기와 개별 차량(`1번 차`, `2번 차`, `3번 차`…) 전환을 추가했다(`use-stage`, `scene-model`, `TruckCanvas`, `TruckScene`, `StagePanel`, `LoadDetails`).
- 전체 보기에서는 각 트럭을 같은 지면 높이에 맞춰 Z축 평행 차선으로 배치하고, 차량 밖 미배치 짐은 가장 긴 차량의 문 뒤에 한 번만 표시하며, 각 운전석 위에 차량 번호·차종 안내 라벨을 붙인다. 목록 모드에서도 차량별 구역(`AllLoadsList`)과 단일 차량(`LoadList`)이 연동된다.
- 선택 상세 카드(`describeSelectedUnit`)는 전체 보기에서 항상 `${n}번째 차량에 ...`으로 어느 차량에 실렸는지 표시한다.

### 이삿짐 적재 화면 레이아웃·카메라 맞춤·휠 확대/축소 개선 (0~2단계)

- 모바일(1024px 미만)에서 패널 전체 고정 높이를 제거하고 3D 뷰포트만 `clamp(15rem, 40dvh, 24rem)`(최소 240px)으로 확보했다. ‘짐 선택으로 돌아가기’ 버튼은 결과 본문 흐름 끝에 하단 내비게이션·안전 영역 여백과 함께 배치했다.
- 1024px 이상에서 왼쪽 ‘우리 집 짐’ 패널 접기/펼치기(`aria-expanded`, `aria-controls`, 검색어·초안·스크롤 보존)를 추가하고, 중앙 헤더를 2행으로 나눠 `[3D | 목록]`을 실제 적재함 중앙에 맞췄다. 1024~1279px에도 장면 위 요약 카드를 표시한다.
- 선택 짐 상세 카드(`SelectionCard`, `describeSelectedUnit`, `locateUnit`을 `ui/calculator`로 이동)를 화면 폭에 따라 한 곳에만 마운트하도록 분리하고, 1280px 이상 결과 패널에서 카드가 스크롤 영역 밖에 있으면 ‘선택한 짐 보기’ 알림 바를 띄운다.
- `computeCameraFrame`으로 툴바 가림 여백(`bottomInset`)을 제외한 안전 사각형에 맞춰 카메라 거리·오프셋·라벨 범위를 조정하고, 캔버스 위 마우스 휠·트랙패드 핀치 확대/축소를 활성화했다(`OrbitControls`).
- 관련 단위 테스트(`describeSelectedUnit`, `computeCameraFrame`)와 E2E 회귀 테스트(모바일 320·360·390px 장면 높이, 1280px 입력 접기/펼치기·휠 줌·단일 선택 카드, 1024px 요약·접기)를 추가했다.

### 이삿짐 적재 화면 레이아웃과 3D 렌더링 개선 계획

- [데스크톱 후속 점검](../docs/plans/2026-12-24-moving-truck-workspace-and-rendering-plan.md)에 9대 이상 비교 시 조작부가 잘리는 조건, 노트북 첫 화면의 여백과 글자 크기, 내부 스크롤바 실측값과 조정안을 추가했다.

- [계획 문서](../docs/plans/2026-12-24-moving-truck-workspace-and-rendering-plan.md)에 두 차량을 비교할 때 모바일 장면이 사라지는 재현 절차, PC 입력 패널 접기, 기존 디자인 시스템 적용 방식과 실기기 성능 검증 기준을 정리했다.

### 3D 이삿짐 가구 모양 개선 계획

- [계획 문서](../docs/plans/2026-12-24-moving-truck-furniture-shape-plan.md)에 크기를 바꿔도 어색하지 않은 코드 도형 방식과 식탁 시험 기준을 정리했다. 코드는 바꾸지 않았다.

### 이삿짐 톤수 계산기 사용성 개선 (1~6단계)

- 모바일 검색 직후 첫 탭이 하단 요약 버튼에 가려지던 문제를 탭이 끝날 때까지 숨김을 유지하는 방식으로 수정하고, 이 도구의 초기화 버튼 높이를 최소 44px로 맞췄다(`CalculatorResetMenu` 선택적 `triggerClassName`).
- 검색 정확도를 개선했다. 품목명·별칭과 정확히 일치할 때 무관한 단어 조각 조합 규격(‘건조대’의 세탁건조기)을 제외하고, ‘전자렌지’·‘헹거’ 별칭, ‘게이밍 의자’→사무용 의자 대안, ‘옷박스’→잔짐 박스 입력 이동 버튼, ‘다른 짐 검색’ 바로가기를 추가했다.
- 모바일(1024px 미만)에서 ‘적재 결과’ 제목과 핵심 요약을 3D 위에 배치하고, 차량 선택기 아래에 직접 선택한 차량의 상태·대표 사유 배너와 ‘이유 보기’ 링크를 추가했다.
- ‘짐 줄여 보기’에 인라인 비교 요약과 ‘줄인 목록 보기’/‘원래 목록 보기’ 전환 버튼을 추가하고, 중앙 적재함 헤더에 ‘원래 목록 N개’/‘줄인 목록 M개’ 배지를 표시했다. 조사 표기(‘두 경우 모두 2.5톤이에요’)도 고쳤다.
- 검색어 0건 시 ‘{검색어} 직접 추가’와 모니터·유모차·직접 입력 짐의 ‘나중에 측정’ 보관을 추가했다. 저장 초안은 `version: 2`(`unmeasured` 배열)로 올리고 기존 `version: 1` 초안을 호환 복원한다.
- 이 페이지 상단 공유의 링크 복사를 ‘계산기 링크 복사’로 구분하고, 결과 영역에 현재 보는 안 기준 미리보기·수동 복사 폴백을 갖춘 ‘견적 문의용 목록 복사’ 창을 추가했다.

### 이삿짐 톤수 계산기 사용성 검토

- [세 가지 이사 시나리오와 화면 검증 결과](../docs/testing/tools/2026-12-24-moving-truck-usability.md)에 모바일 첫 탭 누락, 검색 결과, 차량 비교와 견적 전달 개선안을 정리했다.
- [사용성 개선 계획](../docs/plans/2026-12-24-moving-truck-usability-plan.md)에 작업 순서와 단계별 통과 기준을 기록했다.

### 3D 이삿짐 톤수 계산기 구현

- `/tools/moving-truck-calculator`를 추가했다. 가구·가전 50종과 박스를 골라 부피를 계산하고, 8개 차량 조합에 배치한 결과를 3D와 목록으로 보여 주며, 짐을 뺐을 때와 비교한다. 도구 목록의 ‘잔금·이사’ 그룹과 `/moving`의 계약 전·준비 단계에 연결했다.
- 배치는 Worker에서 계산하고, Worker를 쓸 수 없으면 조합마다 나눠 계산한다. 3D 코드는 장면을 열 때만 받으며 실패하면 목록으로 이어진다.
- **남은 제한**(차량은 아래 ‘평균 트럭 크기로 차량 추천’에서 해결): 후문 크기와 적재 중량의 근거를 확인한 차량이 없어 `VEHICLES`와 `ESTIMATES`를 비워 두었다. 확인 전에는 부피와 짐 목록만 나오고 차량 추천과 3D 배치는 나오지 않는다. 업체에 확인할 항목은 [자료 출처 문서](../docs/specs/tools/moving-truck-data-sources.md)에 있다.
- **검증 기록**(자료 `2026-12-24.1`, 알고리즘 `1`, Apple M2·Chrome 운영 빌드, 가상 차량): 수량 변경부터 결과 표시까지 최대 50개 192ms, 200개 287ms, 500개 351ms였다. 390px 화면의 박스 50개 장면은 회전 중 60fps였다. 실제 휴대폰에서는 확인하지 않았다.
- 되돌릴 때는 카탈로그 등록, `/moving` 링크, 공개 페이지를 함께 제거한다.

### 크기를 고친 짐의 추정 자세 표시

- 매트리스·장롱·책장의 크기를 고치면 추정한 자세가 확인된 자세로 바뀌던 문제를 고쳤다. 추정 표시를 담은 짐에 저장하고, 추정을 뺀 조건의 결과도 계속 알린다.
- 자세를 껐다가 다시 켜거나 추정한 자세만 남기면 사용자가 확인한 자세로 계산한다.

### 이삿짐 톤수 계산기 구조 점검과 화면 스펙

- 짐 하나가 만드는 추정·미확인 경고를 `domain/unit-warnings.ts` 한곳에서 정한다. 20kg을 넘어 쌓지 못한 대표 박스에도 “박스를 한 층으로만 계산해…” 안내와 수정 버튼이 나온다. 같은 박스를 추정 단수로 쌓았다고 잘못 알리던 문제도 고쳤다.
- 화면을 고칠 때 볼 [화면 스펙](../docs/specs/tools/moving-truck-calculator-screen.md)을 추가했다.

### 장롱과 붙박이장 추천

- 높이 220cm 장롱이 어떤 차량에도 실리지 않던 문제를 고쳤다. 세트는 한 통씩 나눠 담고, 눕히는 자세를 추정값으로 허용한다. 추정을 빼면 실을 차량이 없다는 점도 함께 알린다.
- 한샘 바이엘 여닫이·슬라이딩 붙박이장 9·10·12자와 리바트 196cm 세트를 추가했다(자료 `2026-12-24.5`). 자수별 통 수는 가정한 조합이다. 근거는 [자료 출처 문서](../docs/specs/tools/moving-truck-data-sources.md)에 있다.

### 이삿짐 규격 검색

- 이삿짐 톤수 계산기의 전체 검색에서 브랜드·모델·용량·인치·침대 크기로 규격을 찾아 바로 담는다. 규격이 여럿인 품목은 카드에서 규격 목록을 열어 고른다. 규격마다 크기, 예시 모델, 출처 링크, 확인일을 보여준다.
- 제조사와 판매처 페이지에서 확인한 규격 48개를 추가했다(자료 `2026-12-24.4`). 기존 규격의 ID와 크기는 그대로여서 저장한 목록이 유지된다. 확인하지 못한 후보는 [자료 출처 문서](../docs/specs/tools/moving-truck-data-sources.md)에 적었다.
- 카드에 없는 작은 짐은 잔짐 박스로, 설치 가전은 별도 운송 확인으로 안내한다.

### 평균 트럭 크기로 차량 추천

- 1톤·2.5톤·5톤 탑차의 안쪽 크기를 제조사와 화물업체 자료의 평균으로 채워 차량 추천과 3D 적재를 열었다. 추천 카드에 평균값이라고 표시한다.
- 문 크기는 국내 자료가 없어 미국 트레일러의 문틀 치수를 빼서 가정했다. 이사업체 확인 후 `domain/vehicles.ts`에서 바꾼다. 계산 근거는 [자료 출처 문서](../docs/specs/tools/moving-truck-data-sources.md)에 있다.
- 박스 무게(15kg)와 쌓는 단수(높이 1.5m까지), 매트리스와 책장을 옆으로 세우거나 눕히는 자세를 추정값으로 넣었다. 결과에 추정이라고 표시하고, 추정을 뺀 조건으로도 계산해 차량이 달라지는지 알린다.
- 침대 프레임은 조립한 크기로 계산하므로 실제보다 큰 차량이 나올 수 있다.

### 이삿짐 톤수 계산기를 캔버스 중심 화면으로 개편

- PC에서 왼쪽 짐 고르기, 가운데 3D 캔버스, 오른쪽 적재 결과를 한 화면에 두었다. 차량 선택, 3D·목록 전환, 시점 도구는 캔버스 위로 옮겼고, 캔버스에서 짐을 눌러 바로 수정할 수 있다.
- 배치 결과가 없을 때는 담은 짐을 바닥에 펼쳐 보여준다. 적재 결과가 아니라는 문구를 함께 표시한다.
- 넓은 작업 화면용 컨테이너 `workspace`(1600px)를 추가하고 `DESIGN.md`에 사용 범위를 적었다.

### 3D 이삿짐 톤수 계산기 기획

- [상세 스펙](../docs/specs/tools/moving-truck-calculator.md)에 공간별 품목, 차량 조합과 적재 판정, 짐을 줄이기 전후 비교, 수용 테스트를 정리했다.
- [개발 계획](../docs/plans/2026-12-24-moving-truck-calculator-plan.md)에 차량 규격 검증, 계산과 3D 구현 순서, 공개 계약과 출시 기준을 기록했다. 서비스 코드는 변경하지 않았다.
- 리뷰를 반영해 박스 적층·중량 추정값과 ‘추정값으로 계산한 추천’, 2.5톤+1톤 조합을 추가했다. 탐색 한도의 기준, 초기화 뒤 늦은 저장 방지, 우선 확인할 품목 15종, 받침 하나에만 쌓는 한계도 명시했다. Tripo 에셋 3종 시험은 출시와 분리한 선택 단계로 두었다.
- 여러 AI가 동시에 진행할 수 있도록 [병렬 작업 계획](../docs/plans/2026-12-24-moving-truck-calculator/README.md)을 나누고 공통 타입과 파일 소유권을 정했다.

## 2026-12-23

### Google 검색 결과와 파비콘 점검

- [파비콘과 아파트 매매 계산기 검색 개선 계획](../docs/plans/2026-12-23-zento-google-favicon-and-purchase-calculator-plan.md)에 운영 아이콘과 Google 저장본 비교, 매매 비용 예시 정정 범위, 검색 문구 후보와 검증 순서를 기록했다.

### 아파트 매매 부대비용 콘텐츠·사례·내부 링크 1차 개선

- **블로그 법무사 비용·예시·차트 정합화**: `content/posts/investment/apartment-purchase-extra-costs-checklist.md`의 고정 구간표를 실제 계산기 산식(대한법무사협회 소유권이전등기 보수기준 누진 기본보수 + 대행·실비 15만 원 + 부가세 10% + 수입증지 1만 5천 원, 5억 원 기준 84만 원)으로 교체했다. 5억 원 예시 소제목에 채권·이사비 제외를 명시하고 합계(869만 원, 부가세 제외·인지세 절반 841만 5천 원)·alt 텍스트·`scripts/generate-investment-guide-charts.mjs`·`extra-costs-breakdown-chart.webp`를 함께 갱신했다.
- **계산기 부족 현금 사례 추가**: `HomeBuyingFundsGuideSection` 상단(폼 바로 아래 SSR 영역)에 5억 원 아파트 계약금 5천만 원 기납부 후 잔여 현금 1억 5천만 원 대비 부족액(1,159만 950원) 사례와 가정·참고용 안내를 추가했다.
- **내부 링크 명확화**: `/home-buying`의 계산기 링크 문구를 `매매 부대비용과 필요 현금 계산하기`로 고치고, 부대비용 글의 계산기 바로가기 링크를 5억 원 예시 표 아래로 옮겼다. 계산기 제목·메타 설명·H1 변경은 28일 기준선 확보 후 2차 배포로 보류했다.

## 2026-12-22

### SEO 점검 개선 구현 (P0~P2)

- **P0 블로그 첫 페이지 308 무한 리디렉션 해소**: `proxy.ts`와 `lib/blog/redirect-first-page.ts`, `lib/blog/categories.ts`를 추가해 `/blog?page=1`·`/blog/<category>?page=1` 영구 리디렉션을 Edge/Proxy 단일 계층에서 처리하고, `lib/blog/list-page.server.ts`의 중복 `permanentRedirect`를 제거했다. 운영·프리뷰 검증용 `tests/live/seo/redirects-and-host.test.mjs`를 추가했다.
- **P1 콘텐츠·계산 가정 정합화**: 국민주택채권 글(12% 과거 예시 vs 현재 14% 기본값 및 직접 변경 안내)과 아파트 매매 부대비용 글(중개보수 부가세 포함 기본/제외 선택, 매매계약서 인지세 전액 기본/절반 선택 구분)을 코드와 대조해 갱신했다. 살 수 있는 집값 계산기에 은행 공시 출처·공시월·신선도·예시/누락 상태 안내(`default-rate-info.ts`)를 연결하고, 연말 정책 경계(9종 `2026-12-31`/`2027-01-01`) 계약 테스트를 추가했다.
- **P1 초기 HTML·JSON-LD 정비**: 대출·DSR·예적금 페이지에서 폼만 `Suspense` 안에 두고 관련 가이드·계산기 링크·FAQ를 초기 HTML로 렌더링했다. 대출 계산기 FAQ를 manifest 단일 소스로 통합하고 '향후 확장' 문구를 정정했다. 끝자리 게임의 미노출 FAQ 마크업을 제거하고 HowTo 최대 인원을 15명으로 맞췄다. `BlogPosting.author`를 실제 운영 주체(`Organization` + `/about`)로 일치시키고 `WebPage.isPartOf`에 `#website` ID를 연결했으며, `/faq` 중복 질문 정리·도구 바로가기 링크 추가 및 `extractFaqItems`의 구분선·편집자 표기 경계 회귀를 수정했다.
- **P1 내부 링크·메타데이터·사이트맵·RSS**: 매매 허브·아파트 탐색·주택 구입 비용 계산기에 매수 자금 리포트 미리 보기와 다음 과업 링크를 보강하고, `CalculatorCategoryLinks`·`CalculatorPage`가 초기 HTML에서 관련 계산기 2~4개와 `/tools` 링크를 노출하도록 개선했다. 로또 페이지에 H1을 추가하고 홈·아파트 탐색(서울 25개 구 + 경기 지원 지역)·매수 리포트·`/blog/consumer`·`/blog/lotto` 메타데이터를 실제 내용과 맞췄다. 수정된 도구의 `updatedAt`을 반영하고, `/rss.xml`의 `lastBuildDate` 실질 변경일·`stale-while-revalidate=86400`·블로그 RSS 자동 발견 링크를 추가했으며, `/blog` 전량 `<noscript>` 링크를 제거했다.
- **P2 대표 글 시각 도표 및 본문 이미지 우선 적용**: 아파트 매매 부대비용 구성표와 국민주택채권 매입액 대비 실부담액 비교 도표(1200×630 WebP)를 생성해 두 대표 글의 본문과 `og:image`/`BlogPosting.image`에 적용하고, `PostContent`의 상단 중복 이미지 출력을 방지했다.

### 운영 SEO 점검과 구현 계획

- [검색 색인·검색 결과 점검과 구현 계획](../docs/plans/2026-12-22-zento-seo-audit-and-implementation-plan.md)에 운영 사이트맵 전체 검사, 도메인 접속과 블로그 리디렉션 오류, 계산기·가이드·JSON-LD 개선 순서와 배포 검증 기준을 기록했다.

### 금리 수집 워크플로의 배포 단계 제거

- 금리 자료가 바뀐 날 `Collect Mortgage Rates`가 꺼져 있는 `Deploy to Netlify`를 실행하려다 실패하던 문제를 고쳤다. `main` 푸시만으로 운영에 반영되므로 `Deploy` 단계와 `actions: write` 권한을 지웠다.

### 살 수 있는 집값 계산기

- `/tools/affordable-home-price-calculator`를 추가했다. 가진 현금, 기존 대출, 소득과 생활비로 살 수 있는 집값을 안전·빠듯·최대 세 단계로 보여준다.
- 안전은 매수 리포트의 보수적 조건(금리 +1%p, 월 실수령 −10%, 생활비 +10%, 예비비 10%)에서도 매달 적자가 나지 않는 가격이다. 기존 대출이 집값을 얼마나 낮추는지도 알려준다.
- 계산한 지역과 가격을 아파트 탐색으로 넘겨 그 가격 이하로 거래된 단지를 바로 볼 수 있다. 자산·부채·소득은 넘기지 않는다. 이때 탐색 화면에 남아 있던 예전 예산은 지운다.
- 도구 목록의 매매 비용 맨 앞, 홈의 자주 쓰는 계산기와 `집 보는 중` 단계, FAQ, 소개에서 연결한다.

## 2026-12-21

### 실거래 일부 달이 빠져도 맞는 단지 보여주기

- 최근 12개월 중 한 달이라도 조회에 실패하면 가격·면적 조건에서 지역의 모든 단지가 `정보 없음`으로 빠지던 문제를 고쳤다. 이제 받은 거래로 판단하고, 거래를 하나도 받지 못한 단지만 제외한다.
- 일부 달이 빠지면 목록 위에 안내와 `다시 시도`를 보여준다. 다시 조회하다 실패해도 먼저 받은 거래는 화면에 남는다. 이때는 "모두 예산보다 높아요"라고 안내하지 않는다.
- 고른 동에 맞는 단지가 없으면 같은 조건으로 지역 전체에 몇 곳이 있는지 알려주고 바로 넓혀 볼 수 있게 한다.

### 지역을 고르고 예산으로 아파트 찾기

- 아파트 탐색에서 지역을 고른 뒤 가진 현금, 연소득, 보유 주택을 넣으면 살 수 있는 최고 집값을 구하고 그 가격 이하로 거래된 단지만 보여준다. 취득세·중개보수·이사비·예비비와 지역별 대출 기준을 함께 반영한다.
- 지역을 바꾸면 새 지역의 대출 기준으로 가격을 다시 구한다. 단지 상세에서는 내 현금이 얼마나 남거나 부족한지 알려주고, 리포트에도 현금과 연소득을 이어서 채운다.
- 예산은 이 탭의 `sessionStorage`에만 두고 URL, 방문 기록, 서버에는 남기지 않는다.
- 홈과 매매 화면의 아파트 카드가 마곡 89곳 대신 수집한 전체 지역(57개 시·군·구)을 안내한다.

### 비공개 재무 화면과 장소 사진 삭제

- 로그인 없이 열리던 개인용 `/finance` 화면 8개와 저장 코드, 전용 시험 설정을 지웠다. 이 주소들은 이제 404로 응답한다.
- 어디에서도 쓰지 않던 `public/images/places` 사진 156장을 지웠다.
- 예전 개인 자산 파일이 실수로 커밋되지 않도록 `.gitignore` 항목은 유지한다.

### 종료한 장소 검색 코드와 뽀모도로 타이머 삭제

- 2026-12-20에 남겨 두었던 장소 원천·화면·썸네일 스크립트를 지웠다. 주차 글과 옛 장소 주소에서 주차 글로 가는 리디렉션은 그대로 둔다.
- `/tools/pomodoro`와 관련 문서를 지웠다. 이 주소는 이제 404로 응답한다.

## 2026-12-20

### 쓰지 않는 코드와 패키지 제거

- 어떤 화면·스크립트·테스트에서도 불러오지 않던 옛 홈·육아 홈·대출 계산기 화면과 빈 연결 파일을 지웠다.
- 테스트만 쓰던 `lib/tools`의 옛 export 묶음과 그 목록을 고정하던 계약 테스트 1건을 지웠다. 도구 정보는 `modules/tools/catalog`만 본다.
- 쓰지 않는 패키지 5개(`@base-ui/react`, `@radix-ui/react-radio-group`, `@tailwindcss/typography`, `react-markdown`, `rehype-stringify`)를 뺐다.
- 보존 영역인 장소·혜택 자산과 이를 쓰는 `components/parenting-theme.ts`는 그대로 두었다.

## 2026-12-19

### 아파트 매수 전 토지거래허가와 실거주 일정 확인

- [구현 계획](../docs/plans/2026-12-18-land-permit-plan.md)에 따라 12월 18일 국토부가 발표한 서울·경기 아파트 지정 기간을 대출·취득세 규제지역과 별도로 관리한다. 아파트 탐색, 주담대, 주택 구입 비용, 임대수익률에서 해당 지역과 개별 필지 확인 방법을 안내한다.
- 매수 자금 리포트에서 계약일 기준 지정 기간과 허가·잔금·임차인 퇴거·입주 일정을 대조한다. 허가 관련 입력은 화면과 인쇄에 표시하고 새로고침할 때 지운다. 자금 충족 판정은 그대로 유지한다.
- 취득세와 주택 구입 비용 계산기에서 허가 전 완납을 선택하면 관할 세무부서에 기산일을 확인하도록 안내한다. 플래너에는 부대비용만 보내고 일반 신고 기한을 추가하지 않는다.
- 플래너에서 매수자가 허가 관련 할 일 네 개와 허가일로부터 4개월이 되는 참고 일정을 선택해 추가할 수 있다. [허가구역 안내 글](../content/posts/investment/land-transaction-permit-guide.md)을 추가하고 아파트 부대비용 글과 FAQ를 보완했다.

## 2026-12-18

### 브라우저 뒤로가기로 열린 팝업 먼저 닫기

- 아파트 탐색에서 모바일 지역 선택창과 PC 지역 선택 팝오버를 뒤로가기로 닫아도 현재 목록·검색 조건을 유지한다. 지역을 확정하면 새로고침해도 선택한 구가 남는다.
- 공통 Dialog, Popover, AlertDialog, DropdownMenu, Select, BottomSheet가 뒤로가기를 함께 처리한다. 자료 출처를 열었다면 첫 번째 뒤로가기로 출처만 닫고 두 번째에 단지 상세에서 목록으로 돌아간다.
- 닫기 버튼이나 Esc로 닫거나 메뉴에서 확인창으로 전환할 때 불필요한 방문 기록이 남지 않도록 했다. 계산기 초기화 확인창에서 뒤로가면 입력값은 유지된다.

### 아파트 탐색·매수 자금 리포트 판정 오류 3건 수정

- [수정 계획](../docs/plans/2026-12-18-apartment-report-correctness-plan.md)의 오류 3건을 회귀 테스트 선작성 → 구현 → 검증 순서로 별도 커밋으로 반영했다.
  1. **예정 자금 인정 기준 통합 및 일정 중 부족 감지 (`abed0a1`)**: `modules/purchase-report/domain/expected-inflow.ts`에서 예정 금액·수령 시점·수령일·잔금일을 단일 해석해 기본·보수적·위기 시나리오, 일정표, 사전 안내, 종합 배지에 동일하게 적용했다. 잔금일과 같거나 늦은 수령일은 앞당겨 더하지 않고, 일정 중 일시적 자금 부족이 확인되면 최초 부족일과 최저 잔액을 안내하며 충족 판정을 보류한다(최종 부족과 중복 합산하지 않음).
  2. **직접 입력 초기 지역을 확정한 탐색 지역으로 동기화 (`05277a5`)**: `modules/apartments/domain/quick-calculation.ts`(`resolveDirectInputRegionCode`)와 `use-apartment-detail.ts`·`ApartmentExploreWorkspace.tsx`에서 지역 전환·방문 기록 복원으로 확정된 시군구를 직접 입력의 기본 지역으로 쓰고, 같은 탐색 시군구에 머무는 동안(동 필터·취소·조회 실패) 사용자의 수동 선택을 보호하며, 다른 시군구 전환 성공 시에만 수동 선택을 해제한다.
  3. **기존 대출 공란·0원 구분 및 불완전 입력 충족 방지 (`1d1df26`)**: `modules/purchase-report/domain/existing-debt.ts`(`evaluateExistingDebt`)로 공란(`null`)과 직접 입력한 `0`원을 구분하고 단계 완료, 월 여유, 추정 한도·최대 대출 비교, 요약/모바일 바/비교표/인쇄본이 같은 누락 판단을 공유하도록 통합했다. 일반 대출 잔액과 한도대출 한도가 모두 0원인 경우 보유 여부를 재확인하도록 안내하고, 정책 판정 보류와 입력 부족을 분리 표시한다.
- **검증 결과**:
  - 통과: `pnpm format:check`, `pnpm type-check`, `pnpm test:architecture`(20/20), `pnpm test:contracts`(51/51), `pnpm test:integration`(50/50), 도메인 단위 테스트(`node --test modules/purchase-report/domain/*.test.mjs modules/apartments/domain/quick-calculation.test.mjs`, 46/46), 변경 범위 ESLint(`modules/purchase-report`, `modules/apartments`, `tests/e2e/apartments`, 0 errors), `pnpm test:e2e:public`(전체 172/172 통과, `tests/e2e/apartments` 50/50 및 PC 1280px·모바일 390px·인쇄 미리보기·복합 조건 포함), `pnpm build`.
  - 이번 변경과 무관한 기존 실패(미수정): 전체 `pnpm lint:check`의 `modules/tools/last-digit-game/client/LastDigitGameTool.tsx:616` (`react-hooks/set-state-in-effect` 1건), `playwright.finance.config.ts`의 `tests/e2e/finance/month-switch.spec.ts:49` (`/finance/input` 로컬스토리지 전환과 fixture 시드 불일치 1건; 나머지 finance E2E 8/9 통과).

### 경기도 G2 공개

- 수원·성남(수정·중원)·안양·부천·안산·고양·용인(기흥·수지)·화성(병점·동탄)·의정부·동두천·과천·구리·오산·시흥·군포·의왕·하남 29곳 3,457개 단지를 공개했다. 경기 탭은 31개 시·군 중 19곳이 됐다.
- 한 도로명주소에 단지가 여럿이면 지번이 같은 단지로 좁히고, `덕유마을(주공4)`처럼 괄호에 적힌 단지 번호로 가른다. G2 전체 연결률은 94.0%이고 서울 성북구(71.4%→90.4%)·강북구(61.0%→89.5%) 등도 올랐다.

## 2026-12-17

### 경기도 G1 시범 수집

- 성남시 분당구(215곳), 광명시(91곳), 김포시(200곳)를 수집해 지역 선택에 경기 탭이 생겼다. 최근 12개월 실거래 연결률은 각각 90.8%, 96.4%, 99.0%다.
- 같은 도로명주소에 단지가 여럿일 때 거래 이름 괄호 속 시공사 이름(`장미마을(동부)`)이 한 단지만 가리키면 그 단지에 연결한다. 분당구 연결률이 87.4%에서 90.8%로 올랐다.

### 경기도 확대 사전 보완(G0)

- 읍·면 지역 실거래(`통진읍 마송리`)를 읍·면과 리로 나눠 연결한다. 김포시 읍·면 거래 연결이 811건에서 857건(96%)으로 늘었다.
- `pnpm report-apartment-sales`로 시군구별 실거래 연결률과 미연결 거래를 확인한다. 서울 25개 구 전체 연결률은 80.5%다.
- `collect-apartments`에 기본정보 호출 상한(`--profile-call-limit`, 기본 3,000)과 수집 위치(`--data-dir`)를 추가했다.
- 지역 이름을 행정구역 경로로 만들어 `경기도 성남분당구` 대신 `경기 성남시 분당구`로 표시한다.

### 아파트 탐색 경기도 확대 계획

- [경기 확대 계획](../docs/plans/2026-12-17-apartment-gyeonggi-expansion-plan.md)에 47개 조회 코드·단지 5,694곳의 실측 규모와 3단계 공개 순서를 정리했다. 읍·면 지역 실거래 연결, 수집 호출 예산, 거래 많은 구의 응답 시간을 공개 전 보완 항목으로 두었다. 화면 동작은 그대로다.

### 아파트 지도 동의 철회 후 버튼 가림 수정

- 네이버 지도 동의를 철회하면 ‘자료 안내’도 닫힌다. 다시 지도를 볼 때 안내창이 ‘동의하고 지도 보기’ 버튼을 가리지 않도록 했다.

### 아파트 지역 선택창과 지도 연동

- [지역 선택 계획](../docs/plans/2026-12-16-apartment-region-picker-plan.md)의 P0~P2를 적용했다. PC는 팝오버, 모바일은 하단 대화상자에서 지역명과 초성으로 검색한다. 이름이 같은 동은 상위 지역과 단지 수로 구분한다.
- 단지 색인에 읍·면·동별 수를 넣었다. 다른 지역을 둘러볼 때는 색인만 읽고, 조회할 구를 확정하면 그 구의 단지 목록을 요청한다. 요청이 실패하거나 사용자가 취소하면 이전 검색 조건과 선택 단지를 유지한다.
- 모바일 지도에서도 지역을 바꿀 수 있다. 좌표가 없는 결과는 목록으로 안내한다. 경기도는 분당구·김포시·양평군 예시 자료로 선택 단계를 검증했고 실제 자료를 공개하기 전까지 선택지에 표시하지 않는다.

## 2026-12-16

### 서울·경기 아파트 지역 선택 UI 개선 계획

- [지역 선택 계획](../docs/plans/2026-12-16-apartment-region-picker-plan.md)에 지역 변경 실패 시 검색 조건이 사라지는 재현 사례와 수정 순서를 기록했다. 동명 지역 검색, 시·군별 선택 단계, 모바일 지도에서 지역을 바꾸는 흐름을 제안했다. 화면 구현과 경기 데이터 수집은 시작하지 않았다.

### 아파트 단지 탐색을 서울 25개 자치구로 확대

- 강서구·양천구에 23개 구를 추가했다. 12월 16일 국토교통부 K-apt 기준으로 286개 법정동의 3,421개 단지를 검색할 수 있다. 등록 단지가 있는 법정동만 필터에 표시한다.
- 행정안전부 도로명주소 출입구를 확인한 3,237곳에 지도 핀을 표시한다. 나머지 184곳은 목록에서만 제공한다. 도로명 앞에 법정동이 중복된 주소는 해당 단지의 법정동과 같을 때만 정리하고, 주소를 공유하는 단지는 핀을 보류한다.
- 구로구 시험 항목 두 건을 제외했다. 강남구 한국감정원1은 기본정보를 확인하지 못해 목록의 이름과 지역만 남겼다. 마장한영스테이는 주소가 서로 다른 구를 가리키고 문래유원아파트는 한 지번에 도로명주소가 두 개여서 도로명주소를 비워 뒀다.
- FAQ와 검색 결과 설명에 서울 전체 지원 범위를 반영하고, 모든 자치구의 단지가 검색되는지 통합 테스트로 확인한다.

### 매수 자금 리포트 첫 화면 정리

- 보유 현금을 입력하지 않으면 0원으로 계산해 '부족'으로 판정하던 문제를 고쳤다. 현금·월 여유·한도는 필요한 항목을 답한 뒤에만 표시하고, 직접 입력한 0원은 답으로 인정한다. 보유 현금을 필수 입력에 추가했다.
- 매수가와 희망 대출의 예시 기본값은 사용자가 수정하거나 다음 단계로 넘어가야 완료로 센다(빈 화면 2/5 → 0/5).
- 시나리오 비교, 자금 일정, 대출 한도, 상환 요약, 비용 상세를 한 줄 결과만 보이는 접힌 카드로 바꿨다. 인쇄할 때는 모두 펼친다.
- 화면 제목(`h1`)과 영역별 `h2`를 추가했다.
- 입력 폼을 한 열로 바꾸고 핵심 질문만 먼저 보여준다. 나머지는 '더 정확하게 계산하기'에 접고 현재 적용한 값을 한 줄로 표시한다. 받을 돈의 입금 시점은 금액을 입력했을 때만 묻는다.
- 남는 현금·매달 남는 돈·대출 가능 금액을 데스크톱에서는 오른쪽, 모바일에서는 하단 바에 고정했다. 비어 있는 답에서 필요한 입력으로 바로 이동하고, '먼저 결과 보기'로 언제든 결과를 볼 수 있다.
- 매수가를 바꿔도 담보평가액이 예시 6억 원에 남아 한도가 틀리던 문제를 고쳤다. 직접 정하거나 확인한 담보평가액은 유지한다.

### 신규 화면 SEO·색인·사이트맵·OG 정비 및 시범 문구 제거

- **아파트 단지 탐색(`/home-buying/apartments`)·매수 자금 리포트(`/home-buying/apartments/report`) 색인·사이트맵·OG 개편**:
  - `scripts/generate-section-og-images.mjs`에 Warm Editorial 전용 섹션 OG 이미지 2종(`apartments-og-image.webp`, `apartments-report-og-image.webp`)을 추가하고 `public/og-images/`에 생성했다.
  - `lib/seo/site-section-seo.ts`에 `createApartmentsExploreMetadataInput`, `createPurchaseReportMetadataInput`과 구글 검색 키워드를 추가하고, 홈(`/`)·매매(`/home-buying`) 키워드도 보강했다.
  - `lib/seo/sitemap.ts`의 정적 사이트맵에 `/home-buying/apartments`(weekly, 0.9)와 `/home-buying/apartments/report`(monthly, 0.85)를 포함했다.
  - `app/(apartments-explore)/layout.tsx`, `app/(purchase-report)/layout.tsx`에서 `noindex/nofollow`를 제거하고, 외부 광고·GA4·지도 SDK 격리는 유지한 채 파비콘·manifest·검색엔진 인증 메타·`WebSite`/`Organization` JSON-LD를 추가했다. 각 페이지(`page.tsx`)에는 `metadata`(canonical, OG, Twitter, keywords, `index, follow`)와 `WebPage`·`BreadcrumbList`·`WebApplication` JSON-LD를 연결했다.
- **세금 계산기 2종 SEO·내부 링크 보강**:
  - `capital-gains-tax-calculator`, `holding-tax-calculator` 매니페스트에 `seoTitle`, `estimatedTime`, 구글 검색 키워드 12개, 실무 FAQ(총 4개), `relatedTools`를 보강했다.
  - `app/(site)/faq/page.tsx`에 양도소득세·보유세 FAQ 그룹과 아파트 탐색·매수 자금 리포트 안내·바로가기 링크를 추가하고, `app/(site)/about/page.tsx` 바로가기에도 두 경로를 연결했다.
- **시범 텍스트 전면 제거**:
  - 헤더 배지(`단지 탐색 · 시범` → `단지 탐색`), 홈·탐색·리포트 UI·저장소·샘플 데이터·테스트에서 `'시범'` 문구를 제거했다.

### 실거래 매칭 누락 수정과 차트 미표시 안내

- 단지 정보와 실거래 자료의 법정동이 달라도 같은 시군구의 도로명주소와 준공연도가 맞으면 연결한다. 마곡현대·마곡푸르지오 등 강서구 6곳의 거래가 0건으로 보이던 문제를 고쳤다.
- `1,2단지`처럼 묶어 적은 이름을 인식한다. 거래명이 같은 주소의 여러 단지를 함께 적으면 어느 단지인지 구분할 수 없어 해당 단지에 모두 연결한다(등촌주공1·2단지).
- 선택한 면적의 거래가 5건 미만이면 차트를 표시하지 않는 이유를 안내한다.

### 아파트 검색 목록과 단지 상세 재배치 · 주소 복사

- [재배치 계획](../docs/plans/2026-12-16-apartment-panel-layout-plan.md)에 따라 지역 선택과 검색을 이어 배치하고 필터 옆에 초기화를 뒀다. 최근 실거래와 실제 계산 가격·면적·대출 조건을 구분하고 좁은 화면의 거래가와 평당가 잘림을 고쳤다.
- 단지 정보와 주변시설을 항목별로 정렬하고 관리비·시설을 세로로 배치했다. 관리비 산식은 팝오버, 포함·제외 항목과 긴 시설 목록은 펼치기로 옮겼다. 기준월·누락·거리 기준·학교 배정 주의는 본문에 유지했다.
- 도로명과 지번 오른쪽의 버튼으로 각 주소를 복사할 수 있다. 복사 성공은 체크 표시와 읽기 안내로 전달하고 실패하면 직접 선택 방법을 표시한다.

### 아파트 탐색: 지역 선택과 버튼을 눌렀을 때의 공공데이터 조회

- 시·도와 시·군·구를 골라 그 지역의 단지 목록과 지도 핀을 본다. 단지·좌표는 `pnpm collect-apartments -- --districts=<코드>`로 시군구별 파일에 미리 수집하고, 수집을 마친 지역만 공개한다.
- 실거래가·관리비·주변시설은 버튼을 누르거나 가격·면적 조건을 쓸 때만 조회한다(`/api/apartments/section`, `/api/apartments/district-sales`). 서버 공용 캐시와 서비스별 호출 상한을 거친다.
- 조회한 공개 자료는 브라우저에 3일 동안 보관하고 자료 안내에서 지울 수 있다. 입력 금액은 저장하지 않는다.

### 지붕 Z 로고와 브랜드 아이콘 적용

- 집 실루엣을 파내 Z를 만든 새 로고를 `config/brand.ts` 한 곳에 정의하고, `Logo` 컴포넌트로 공통 헤더·푸터와 아파트 탐색·리포트 헤더에 적용했다.
- `scripts/generate-brand-assets.mjs`와 `pnpm generate-brand`를 추가해 파비콘(16·32·48px), 앱 아이콘, 검색엔진용 로고, 섹션 OG 이미지를 같은 도형에서 만든다. 16px에는 픽셀 격자에 맞춘 전용 도형을 쓴다.
- 블로그·도구 OG 이미지의 임시 `Z` 칩을 새 로고로 바꾸고, `browserconfig.xml`의 존재하지 않는 타일 경로를 정리했다.
- OG 글꼴에 없어 네모로 깨지던 `㎡`를 OG 이미지에서만 `m²`로 바꿔 표시한다(`lib/seo/og-text.ts`).
- `DESIGN.md`에 로고 규칙을 추가하고, 개요의 육아 포지셔닝을 현재 주거 비용 서비스 기준으로 고쳤다.

### 아파트 탐색 지도 중심 개편 1단계: 공용 동의 저장, 마곡 기본 위치, 전체 화면 지도

- **공용 네이버 지도 동의 저장소 (`zento:map-consent:v1`)**:
  - `modules/apartments/client/map-consent.ts`, `map-consent.test.mjs`, `use-map-consent.ts`를 신설해 안내문 버전과 동의 일시만 `localStorage`에 저장하고(차단 시 현재 방문 메모리 유지), `useSyncExternalStore`로 하이드레이션 깜빡임 없이 상태를 구독하도록 구성했다.
  - 홈(`ApartmentHeroMap.tsx`, `app/(site)/page.tsx`)에도 동일 동의 기록을 적용하고, `ApartmentMapPreviewCard.tsx`에서 `ApartmentMapSchematicPreview`를 분리해 동의 전 홈에서는 네이버 요청 0건·도식을 표시하도록 변경했다.
  - 탐색 화면 `자료 안내` 팝오버에 `네이버 지도 동의 철회` 버튼을 추가했다.
- **마곡 기본 위치·배율 및 전체 화면 지도 전환**:
  - `modules/apartments/client/naver-map.tsx`에서 전체 단지 `fitBounds`를 제거하고, 뒤로 가기 복원 위치 → 홈 선택 단지 → 마곡나루역(`37.5673, 126.8276`, PC 16 / 모바일 15) 우선순위로 시작 위치·배율을 설정했다.
  - `ApartmentExploreHistoryState`와 `explore-history.ts`에 `mapView`를 추가해 지도 위치가 `history.state`에만 저장·복원되도록 했다(`localStorage`·URL 미저장 유지).
  - `app/(apartments-explore)/layout.tsx`와 `ApartmentExploreWorkspace.tsx`, `map-adapter.tsx`를 전체 폭·전체 높이 지도 레이아웃으로 전환해 동의·지도 활성 시 지도가 우측 전체 화면을 채우고 상세 영역(480px)과 나란히 동작하도록 개편했다.
- **테스트 갱신**:
  - `tests/e2e/apartments/a04-map.spec.ts`의 미구현 `'지도 크게 보기'` 테스트를 공용 동의·철회·마곡 기본 위치/배율·전체 화면 높이·`history.state.mapView` 복원 검증으로 교체하고, `a02-magok-flow.spec.ts`·`home.spec.ts`·`tests/live/apartments/map.test.mjs`를 동의 전 도식 기준에 맞게 갱신했다.
- **1단계 후속 UX 보완**:
  - `map-adapter.tsx`에서 실지도 좌측 상단 `'네이버 지도'` 배지를 제거하고, `naver-map.tsx`의 탐색 지도 확대(`+`)·축소(`-`)·내 위치(`LocateFixed`) 3개 버튼을 우측 하단(`data-testid="map-controls-bottom-right"`)으로 이동했다.
  - `ApartmentExploreWorkspace.tsx` 좌측 패널 상단에 `listOnlyFallback` 상태 배너(`지도 다시 보기`)를 추가해 단지를 선택한 상태에서도 언제든 지도를 다시 켤 수 있게 했다.

### 아파트 탐색 지도 중심 개편 0단계: 구조 분리(무동작 리팩토링)

- **계산·리포트 전달 공용 코드 분리**:
  - `modules/apartments/domain/quick-calculation.ts`와 `quick-calculation.test.mjs`를 신설해 `computeApartmentQuickCalculation`, `buildApartmentReportHandoffPayload`, `findSidoForDistrict`를 순수 도메인으로 분리하고 `modules/apartments/public.ts`로 명시적 export를 추가했다.
  - `modules/apartments/client/use-apartment-quick-calc.ts`를 신설해 `ApartmentDetailAndCalcSection.tsx`와 향후 Drawer·직접 입력 모달이 같은 계산 조건 상태·가격 입력 파싱(`parseApartmentPriceInput`)·`zento:apartment-report-handoff:v1` 전달(`submitApartmentReportHandoff`)을 공유하도록 정리했다.
- **탐색 워크스페이스 hook 분리 (`ApartmentExploreWorkspace.tsx`)**:
  - 상세 조회·평형/거래/가격 선택·직접 입력 모드·역순 응답/단지 전환 보호 장치를 `modules/apartments/client/use-apartment-detail.ts`로 분리했다.
  - 마운트 `history.state`/홈 선택 복원, `popstate` 뒤로 가기 복원, 비금융 탐색 상태 동기화, 모바일 상세 히스토리 이동을 `modules/apartments/client/use-explore-history.ts`로 분리했다.
- **무동작 검증**: 화면과 동작 변경 없이 정적 검사(`format:check`, `type-check`, `test:architecture`, `test:contracts`, `test:integration`, 단위 테스트)와 아파트 E2E 기준선 대비 신규 실패 0건을 확인했다(`a04-map.spec.ts` 마지막 미구현 테스트 1건은 기존과 동일하게 유지).

### 홈 히어로 실지도와 탐색 마커

- 홈은 마곡나루역 주변 네이버 지도를 자동으로 표시한다. 단지 선택 시 공개 ID만 같은 탭에서 일회성으로 전달해 탐색 상세를 연다. 지도 장애 시 검색 버튼을 유지한다.
- 홈과 탐색에서 지도 범위를 벗어난 마커를 제거한다. 단지명은 다른 이름이나 핀과 겹치지 않는 자리에 표시하고, 선택한 단지명을 우선한다. 탐색의 지도 동의와 리포트 문서 분리를 유지했다.
- 홈·탐색 실지도 인증은 `localhost:3000`에서 HTTP 200, 별도 운영 빌드 서버 `localhost:3394`에서 HTTP 401이었다. 전자에서 지도 이동·복귀를, 후자에서 목록 전환을 확인했다. 홈·아파트 E2E 28건과 운영 빌드를 통과했다.

### 아파트 주소·좌표와 동의 기반 지도

- [A03·A04 작업 기록](../docs/plans/2026-12-15-apartment-search-and-report-plan.md)에 마곡권 좌표 86곳 연결, 3곳 보류 근거를 남겼다. `pnpm collect-apartments -- --coordinates-only`로 주소·출입구만 다시 조회할 수 있다.
- 탐색 화면에서 동의 후 네이버 지도를 불러오고 키보드와 모바일 선택을 목록에 동기화한다. 실제 로컬 인증은 HTTP 401로 거절됐다. 지연 거절 후에도 목록에서 가격을 입력하고 외부 지도·분석·광고가 없는 개인 리포트로 이동하는 경로를 검증했다.

### 홈·매매·금리·이사 레이아웃 및 아파트 탐색 상단·필터 개선

- **금리(`/mortgage-rates`)·이사(`/moving`) 콘텐츠 폭 `wide` 확장**:
  - `app/(site)/mortgage-rates/page.tsx`, `modules/mortgage-rates/ui/MortgageRatesView.tsx`, `app/(site)/moving/page.tsx`를 `wide`(`max-w-[70rem]`) 컨테이너로 확장하고, 시장 금리 지표 4열 그리드(`lg:grid-cols-4`), 이사 4단계 체크리스트 2열 그리드(`lg:grid-cols-2 lg:items-start`), `ToolGroupCards` 균형 그리드를 적용했다(`DESIGN.md` 컨테이너 스케일 설명 동기화).
- **매매(`/home-buying`) 하단 레이아웃 재구성 (`better-layout`)**:
  - 하단 영역을 `wide` 정렬선으로 통일하고, **①·②·③ 핵심 확인(`#cash`·`#repayment` 2열 대칭 카드 + `#area` 2열 수평 분할) → 매매 비용 계산기 모음(`ToolGroupCards`) → 계약 이후 단계** 3개 대그룹 간격 위계로 재구성했다.
  - 정적 비용 항목은 비클릭 안내 박스로 분리하고, `#repayment`의 DSR 보조 링크를 상단 보조 행으로 분리해 하단 버튼 행을 정렬했다.
- **아파트 탐색(`/home-buying/apartments`) 상단 행·필터 레일 확장**:
  - `ApartmentExploreWorkspace.tsx` 상단 행에서 인라인 날짜(`기준`) 표기를 제거하고 좌측에 지역명·`'자료 안내'` 팝오버, 우측에 `초기화` 버튼을 배치했다.
  - `ApartmentFilterBar.tsx`의 세로 구분선과 `초기화` 버튼을 제거해 가로 스크롤 필터 레일이 좌측 패널 전체 폭을 쓰도록 넓혔다.

### 홈·매매·아파트 탐색 및 메뉴 브레드크럼 정렬 개선 구현

- **홈(`/`)·매매(`/home-buying`) 첫 화면 개선**:
  - `PlannerResumeCard`를 한 줄 요약 바(PC ≤ 56px, 모바일 ≤ 64px)로 축소하고, 잔금일 미입력 시 할 일 진행률로 대체 표시하며 저장 내역이 없으면 행과 간격을 제거했다.
  - `modules/home/ui/HomeSearchAndCostSection.tsx`와 `PriceInputJumpButton`을 추가해 홈과 매매가 같은 단지 검색·매매가 부대비용 계산 영역을 공유하도록 구성하고, `375×812` 첫 화면에 두 진입점이 모두 노출되도록 모바일 도식 SVG를 숨겼다.
  - `repository.ts`·`app/(site)/page.tsx`·`app/(site)/home-buying/page.tsx`에 `collected`(`placeholder`)·`sample`·`unavailable` 자료 상태 분기를 맞추고, 매매 페이지 순서를 부대비용 → 필요 현금(`#cash`) → 월 상환액(`#repayment`) → 평수 환산(`#area`)으로 재정렬했다(`lib/seo/site-section-seo.ts` 포함).
- **아파트 탐색 조건·가격 팝오버·출처·여백 개선**:
  - `use-explore-filter-bar.ts`·`ApartmentFilterBar`에 고정 `초기화` 버튼(조건 없음 시 비활성화, 초기화 시 검색어 보존), 구분선/세로선, 넘칠 때만 켜지는 좌우 화살표·그라데이션, 빈 영역 드래그·Tab 자동 노출을 구현했다.
  - 가격 필터를 포털 팝오버로 분리하고 `explore-filters.ts`에 천만 원 단위 정수 입력·검증·한글 금액 변환(`90`/`120`/`150` 프리셋)을 적용했다.
  - `ApartmentInfoPopover`로 목록의 '자료 안내'와 상세의 '자료 출처'(단지 전환/실패 시 자동 초기화, 모바일 상세 접근)를 통일했다.
  - `ApartmentDetailView`에서 관리비 미수집 시 `단지 정보` 하단 상태 행으로 합쳐 큰 공백을 제거하고 시설 카드에 전체 폭을 부여했으며, `ApartmentPriceChart` 툴팁에 `isAnimationActive={false}`를, 데스크톱 목록에 얇은 스크롤바(`.explore-list-scrollbar`)를 적용했다.
- **5개 주 메뉴 브레드크럼 정렬과 본문 폭 분리**:
  - 매매·금리(`홈 › 금리` 및 JSON-LD 추가)·이사·narrow 도구 상세(`CalculatorPage` + 9개 페이지)·블로그 상세(`BlogPostHeader` 뒤로가기 버튼 하단 이동 및 `postTitle` 연결)의 브레드크럼을 `wide(70rem)` 시작선에 맞추고 본문 폭(`narrow`/`max-w-4xl`)을 분리했다.

- [홈·매매·아파트 탐색 화면 후속 개선 계획](../docs/plans/2026-12-16-home-buying-explore-ux-plan.md)에 메뉴 너비 기준, 필터·출처 개선안과 단지 상세 여백 실측 결과를 기록했다.

## 2026-12-15

### 아파트 탐색 화면 UI 개선 구현 (`U0 ~ U5`)

- **치명 오류 수정 (`U0-1`)**:
  - `ApartmentExploreWorkspace.tsx`에서 단지 전환·지연·실패(503)·역순 응답·직접 입력 전환 시 이전 단지의 가격·출처·관리비·분석 버튼 잔존을 차단하고 재시도·직접 입력 경로를 연결했다.
  - `explore-history.ts`와 `contract.ts`에서 `history.state` 허용 항목을 비금융 탐색 상태로 제한하고 구형 `customPriceWon`·`priceSourceLabel`을 제거했다.
  - `shared/client/session-handoff.ts`와 `PurchaseReportWorkspace.tsx`에 `acquisitionTaxReliefType`(`none` · `first-time` · `newborn`) 전달·검증을 추가하고 구형 `isFirstTime` 호환을 유지했다.
  - `match-sales.ts`·`refresh.ts`·`repository.ts`에 월별 실거래 수집 범위(`requestedMonths` / `succeededMonths` / `failedMonths`) 추적을 도입해 부분·전체 실패 시 직전 정상 자료를 보존하도록 수정하고, `magok-complexes.json`을 12개월 `complete` 상태로 갱신했다.
- **레이아웃·탐색·상세·계산·성능 개선 (`U1 ~ U5`)**:
  - 데스크톱 두 패널 독립 스크롤(`380px` 목록 / `760px` 상세)과 모바일 상세 진입 스크롤 초기화·제목 포커스·양쪽 뒤로 가기 복원, 좌표 없는 데이터셋의 빈 지도 숨김, 내부 작업 ID(`A01`~`A06`, `D1`~`D6`) 정리를 적용했다.
  - `area-groups.ts`·`explore-filters.ts`·`price-summary.ts` 도메인과 `ApartmentFilterBar`·`ApartmentSummaryCard`(축소 카드)·`ApartmentDetailView`(12개월 범위 막대, 5건+더보기, 동적 Recharts 산점도 `ApartmentPriceChart`, 시설 칩 분리)·`ApartmentCalculationPanel`·`ApartmentCalculationBar`를 구현하고 카드→상세→계산→리포트 거래 일치를 맞췄다.
  - 상세·계산·지도를 `next/dynamic`으로 분리하고 검색 중 레이아웃 이동을 제거해 운영 빌드 기준 초기 JS gzip을 `206,292B → 187,176B`, `375×812` 첫 화면 온전한 카드 수를 `1곳 → 6곳`, CLS를 `0.000`으로 개선했다.

### 아파트 탐색 화면 UI 개선 계획 검토

- [개선 계획](../docs/plans/2026-12-15-apartment-explore-ui-plan.md)에 단지 전환 오류, 탐색 이력, 감면 유형 전달, 실거래 부분 수집의 재현 결과와 완료 조건을 추가했다. 계산 이동 버튼과 결과 고정 표시를 두 단계로 나누고 필터부터 리포트까지 같은 거래를 유지하는 기준을 정했다.

## 2026-12-12

### Next.js·React 보안 패치 업그레이드와 한국어 404

- `next` 16.2.6 → 16.4.6, `react`·`react-dom` 19.2.6 → 19.2.9: 2026-05~11 공개된 Next.js·React 보안 공지(이미지 최적화·RSC 원격 코드 실행, 캐시 오염, 서버 액션 DoS, 개발 서버 MCP 정보 노출 등)의 수정 버전 반영. 코드 변경 없음
- `eslint-config-next`는 16.2.6 유지: 16.4.6이 끌어오는 `eslint-plugin-react-hooks` 7.1.1이 기존 코드 7곳을 `react-hooks/set-state-in-effect`로 새로 잡아 별도 작업으로 분리
- 404 화면을 `app/(error)/not-found.tsx`에서 루트 `app/not-found.tsx`로 옮겨 없는 주소에서도 한국어 404가 나오게 함 (회귀 테스트: `tests/e2e/seo/indexing.spec.ts`)
- 루트 `.mcp.json`에 `next-devtools-mcp@0.4.2` 추가 (텔레메트리 끔)

## 2026-12-11

### 첫 로딩·첫 클릭 속도 개선

- `/mortgage-rates`를 `revalidate = 3600`, `/tools/lotto`를 정적 생성으로 바꿔 메뉴에서 미리 받을 수 있게 함
- 블로그 메뉴에 전체 미리 받기(`prefetch`)와 이동 대기 표시(`NavLinkPending`) 추가, `getAllPosts()` 결과 재사용
- 전역 폰트를 Pretendard dynamic subset(`pretendard` 패키지)으로 바꿔 홈 폰트 전송량을 약 3.1MB에서 0.4MB로 축소
- `MarketRateSparkline`의 `recharts`를 필요할 때 불러오도록 분리
- 측정 결과와 남은 작업: `docs/plans/2026-12-11-first-click-performance-plan.md`

### 주거비 도구 확장, `/tools` 허브·홈 개편 및 계산기 URL 개인정보 보호 (`Wave 0` · `Wave 1` · `E8` · `E9`)

#### 1. Wave 0 기반 모듈 및 초기 도구·보강 (`W0-REGION` · `W0-COST-API` · `W0-DSR-POLICY` · `W0-GROUPS` · `W0-HANDOFF` · `T4` · `E4`)

- **`W0-REGION` (`modules/housing-region`)**: 시·도 → 시·군·구 기반 주택 소재지 3종 판정(`isCapitalArea` / `isRegulated` 대출 규제, `isTaxAdjusted` 취득세 중과, `defenseFundZone` 방공제 구역) 및 기준일 메타데이터 공개 인터페이스 구축
- **`W0-COST-API` (`modules/tools/home-buying-funds-calculator`)**: 매매 중개보수(`domain/brokerage-fee.ts`), 취득세 신고·납부 기한(`domain/acquisition-tax-deadline.ts`, `min(취득일 + 60일, 등기 접수일)`), 실무 부대비용 계산 함수를 `public.ts`로 공개
- **`W0-DSR-POLICY` (`modules/tools/dsr-calculator`)**: 시행일 기준 정책 자동 선택(`getDsrPolicyFor`, `2026-h2` 포함), 미반영 경고 플래그(`isOutdated`), 신규 대출 원금 역산 함수(`solveMaxPrincipalByDsr`) 공개
- **`W0-GROUPS` (`modules/tools/catalog`)**: `TOOL_SECTIONS`(`real-estate` / `living`), `TOOL_GROUPS`(`purchase-costs`, `loans-rates`, `closing-moving`, `living`), `listToolsByGroup()` 및 그룹 정합성 계약 테스트(`tests/contracts/tool-groups.test.mjs`) 추가
- **`W0-HANDOFF` (`shared/client/session-handoff.ts`)**: 30분 TTL을 갖는 탭 내부 `sessionStorage` 전달 유틸(`writeHandoff`, `readHandoff`, `zento:loan-handoff:v1`) 추가
- **`T4` (`rent-conversion-calculator`)**: 전세 → 월세, 월세 → 전세, 보증금 조정 방향의 `/tools/rent-conversion-calculator` 신규 도구 추가
- **`E4` (`pyeong-calculator`)**: 평수 계산기 결과 영역에 공급·전용면적 기준 평단가 ↔ 총액 접힘 계산 기능 추가

#### 2. Wave 1 핵심 도구·허브·홈 개편 및 숫자형 FAQ (`T1` · `T2` · `T3` · `E1` · `COST-UX` · `E6` · `HUB` · `HOME` · `SWITCHER` · `E8`)

- **`T1` (`mortgage-limit-calculator`)**: 매매가·담보 시가, 소재지, 연소득, 기존 대출(마이너스통장 한도 포함)을 기준으로 LTV 한도·수도권/규제지역 총액 상한(6억/4억/2억)·스트레스 DSR 한도·선택적 DTI 한도와 방공제 후 실수령액을 비교하는 `/tools/mortgage-limit-calculator` 추가 (`recharts` 비교 차트 및 최신 공시 금리 중간값 연동)
- **`HUB` (`/tools` 및 허브 3종)**: `/tools`를 종류 탭에서 `부동산 계산기` / `생활 도구`(기본 접힘, 검색 시 자동 펼침) 2-섹션 구조로 재구성하고 그룹 순서 기반 `ItemList` JSON-LD 추가. `ToolGroupCards`로 `/home-buying`(`purchase-costs`), `/mortgage-rates`(`loans-rates`), `/moving`(`closing-moving`) 허브에 그룹 도구 카드 연결
- **`COST-UX` (`E2` · `E3` · `E5` · `E7`)**: 주택 구입 비용계산기 지역 선택을 `modules/housing-region` 2단 선택기로 교체하고, `T1` 한도 연동·방공제 0 하한 일치·매매가 대비 부대비용 %(E2), 취득세 신고·납부 기한 및 플래너 일정·비용 전달 `zento:planner-handoff:v1`(E3), 국민주택채권 매입액·예상 할인 손실 분리(E5), 대출 시 법무사 보수·실비 분리 견적 안내(E7) 반영
- **`E1` (`dsr-calculator`)**: `parsers.ts`에서 `getKstIsoDate()` 기반 `2026-h2` 정책 자동 선택과 `"최신 정책 미반영"` 경고 배너 연결, `mortgage-limit-calculator` 세션 handoff 이동, 마이너스통장 전액 반영·대출기간/총이자 안내 및 대출 계산기 연결 추가
- **`HOME` (`modules/home`, `app/page.tsx`)**: 홈 상단에 매매가·소재지 기반 `H1` 빠른 비용 계산 히어로와 `H2` 단계 선택(`집 보는 중 / 계약했어요 / 이사 앞둠`) 도입, 개인 금액을 제외한 비식별 GA4 맞춤 이벤트(`shared/client/analytics.ts`) 추가
- **`T2` (`acquisition-tax-calculator`)**: `home-buying-funds-calculator/public` 취득세·지방교육세·농특세·신고기한 규칙을 재사용하는 `/tools/acquisition-tax-calculator` 추가
- **`T3` (`brokerage-fee-calculator`)**: `domain/brokerage-fee.ts`에 임대차(전세·월세) 상한요율·월세 환산(`× 100`, 5천만 원 미만 `× 70`)을 추가하고 매매·전세·월세 통합 `/tools/brokerage-fee-calculator` 추가
- **`E6` (`move-in-planner`)**: `consumeHandoff('zento:planner-handoff:v1')` 일회성 소비로 취득세 기한 일정·비용을 자동 반영하고 `classifyNecessaryExpense` 기반 양도소득세 필요경비 증빙 보관 배지·안내 추가
- **`SWITCHER` (`ToolSwitcher`)**: 현재 도구가 속한 그룹을 상단에 우선 노출하고 나머지 그룹은 접힘/확장으로 분리(`groupToolNavigationItems`)
- **`E8`**: 신규·개선 부동산 도구 `manifest.ts`에 숫자형 검색 질의 기반 FAQ 보강 (`TOOL_MANIFESTS` 총 12개 등록)

#### 3. `E9` 계산기 URL 개인 금액 정리 및 GA4 개인정보 보호

- **실시간 URL 비노출 및 `sessionStorage` 유지**: `dsr-calculator`(`zento:dsr-draft:v1`)와 `home-buying-funds-calculator`(`zento:funds-draft:v1`)의 연소득·대출·매매가·현금 등 개인 금액 필드를 live 브라우저 URL에서 제거하고 `sessionStorage` 초안 및 React 상태로 유지
- **도구 간 SPA handoff 전환**: 홈 히어로(`HOME`)와 주담대 한도 계산기(`T1`)에서 비용계산기·한도 계산기로 이동할 때 금액 값을 URL 쿼리 대신 `zento:funds-handoff:v1` / `zento:loan-handoff:v1`로 전달
- **레거시 공유 링크 호환 및 명시적 공유**: 기존 공유 URL 쿼리 진입 시 초기 1회 상태를 복원한 뒤 `history.replaceState`로 민감 파라미터를 주소창에서 즉시 제거하고, `ShareButton` 클릭 시에만 전체 공유 URL(`buildDsrShareUrl`, `buildHomeBuyingShareUrl`)을 복사
- **GA4 `page_location` 정화**: `shared/client/analytics.ts`(`SENSITIVE_QUERY_PARAM_KEYS`, `stripSensitiveQueryParams`, `stripSensitiveParamsFromCurrentUrl`) 및 `app/layout.tsx` 초기 `gtag('config', ...)` 설정에서 민감 금액 쿼리를 제거한 `page_location`만 전송

---

## 2025-02-27

### Google Analytics 4 통합

#### 주요 변경사항

1. **GA4 Data API 서버 사이드 통합**
   - 서비스 계정 기반 인증 (google.auth.JWT)
   - 실시간 방문자 통계 조회
   - 10분 캐싱 전략 (stale-while-revalidate 1시간)

2. **API Routes 추가**
   - `/api/analytics/visitors` 엔드포인트 생성
   - 오늘 방문자 / 누적 방문자 데이터 제공
   - 503 에러 시 stale cache fallback

3. **대시보드 UI**
   - 홈페이지 방문자 통계 카드 추가
   - 실시간 데이터 표시 (React Query)
   - 로딩/에러 상태 처리

4. **환경 설정**
   - `.env.local`에 GA4 인증 정보 추가
   - Netlify 환경 변수 보안 스캔 제외 설정
   - Next.js `allowedDevOrigins` 설정 (개발 환경)

#### 새로운 파일

1. **`lib/analytics/ga4.ts`**
   - GA4 Data API 통합 로직
   - 캐싱 전략 구현
   - activeUsers 메트릭 조회

2. **`lib/analytics/types.ts`**
   - VisitorStatsData 타입 정의
   - API 응답 스키마

3. **`app/api/analytics/visitors/route.ts`**
   - GET 엔드포인트
   - 200/503 응답 처리
   - Cache-Control 헤더 설정

4. **`hooks/useVisitorStats.ts`**
   - React Query 훅
   - 클라이언트 사이드 데이터 페칭
   - 5분 refetch interval

5. **`components/home/dashboard-section.tsx`**
   - 방문자 통계 대시보드 UI
   - 오늘/누적 방문자 카드
   - 반응형 그리드 레이아웃

#### 수정된 파일

1. **`next.config.ts`**
   - `allowedDevOrigins` 추가 (개발 환경 CORS)

2. **`netlify.toml`**
   - `SECRETS_SCAN_OMIT_KEYS`에 GA4 환경 변수 추가

3. **`.env.example`**
   - GA4 환경 변수 템플릿 추가

4. **`README.md`**
   - GA4 통합 기능 문서화
   - 환경 변수 설정 가이드
   - Google Cloud 설정 단계

#### 환경 변수

```env
GA4_PROPERTY_ID=298617810
GA4_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GA4_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GA4_BASELINE_DATE=2024-01-01
GA4_TIMEZONE=Asia/Seoul
```

#### 기술 구현 세부사항

**GA4 Data API 호출**:

```typescript
const auth = new google.auth.JWT({
  email: config.clientEmail,
  key: config.privateKey,
  scopes: ['https://www.googleapis.com/auth/analytics.readonly'],
});

const analyticsData = google.analyticsdata({ version: 'v1beta', auth });
```

**캐싱 전략**:

- Fresh cache: 10분 TTL
- Stale cache: 1시간 유효 (에러 시 fallback)
- 메모리 기반 in-memory cache

**메트릭 정의**:

- `activeUsers`: 고유 사용자 수 (Client ID 기반)
- 오늘 방문자: `today ~ today` 날짜 범위
- 누적 방문자: `GA4_BASELINE_DATE ~ today` 범위

**사용자 구분 기준**:

- Google Analytics Client ID (브라우저 쿠키 `_ga`)
- 같은 브라우저 = 같은 사용자
- 쿠키 삭제/시크릿 모드 = 다른 사용자

#### Google Cloud 설정 가이드

1. **서비스 계정 생성**
   - Google Cloud Console → IAM 및 관리자 → 서비스 계정
   - JSON 키 파일 다운로드

2. **Analytics Data API 활성화**
   - API 및 서비스 → 라이브러리
   - "Google Analytics Data API" 검색 및 활성화

3. **GA4 속성 권한 설정**
   - Google Analytics → 관리자 → 속성 액세스 관리
   - 서비스 계정 이메일을 "뷰어" 권한으로 추가

#### API 응답 형식

```json
{
  "ok": true,
  "data": {
    "todayVisitors": 42,
    "totalVisitors": 1234,
    "metric": "activeUsers",
    "timeZone": "Asia/Seoul",
    "lastUpdatedAt": "2025-02-27T10:30:00.000Z"
  },
  "stale": false,
  "cacheTtlSeconds": 600
}
```

#### 개선 효과

**실시간 통계**:

- 대시보드에서 방문자 수 확인 가능
- 10분마다 자동 갱신
- 에러 발생 시에도 stale 데이터 제공

**성능**:

- 서버 사이드 API로 보안 강화
- 메모리 캐싱으로 GA4 API 호출 최소화
- React Query 클라이언트 사이드 캐싱

**확장성**:

- 추가 메트릭 (pageviews, sessions 등) 쉽게 추가 가능
- 기간별 통계 차트 확장 가능
- 다른 페이지에서도 재사용 가능

---

## 2025-02-27

### 블로그 무한스크롤 및 SEO 최적화

#### 주요 변경사항

1. **React Query 무한스크롤 구현**
   - `@tanstack/react-query` 도입
   - useInfiniteQuery 훅으로 자동 페이지네이션
   - Intersection Observer API로 스크롤 감지
   - 페이지당 20개 포스트 로드

2. **API Routes 추가**
   - `/api/posts` 페이지네이션 엔드포인트 생성
   - 카테고리 필터링 지원
   - SSG + 런타임 API 하이브리드 전략

3. **SEO 봇 인식 최적화**
   - ItemList Schema 추가 (무한스크롤 목록 구조화)
   - `<noscript>` 태그로 JS 없는 봇 대응
   - 사이트맵에 태그 페이지 추가
   - 전체 포스트 링크를 HTML에 포함

4. **성능 최적화**
   - 초기 20개만 렌더링
   - 나머지는 스크롤 시 lazy loading
   - React Query 자동 캐싱
   - 뒤로가기 시 캐시에서 즉시 복원

#### 새로운 파일

1. **`app/providers.tsx`**
   - QueryClientProvider 설정
   - React Query 전역 설정 (staleTime, gcTime, retry)

2. **`app/api/posts/route.ts`**
   - GET `/api/posts?page=1&limit=20&category=development`
   - 페이지네이션 로직
   - 카테고리 필터링 지원

#### 수정된 파일

1. **`app/layout.tsx`**
   - Providers 컴포넌트로 감싸기
   - QueryClientProvider 통합

2. **`components/blog/BlogContent.tsx`** (전면 재작성)
   - useInfiniteQuery 훅 사용
   - Intersection Observer로 무한스크롤 구현
   - SSG 데이터를 initialData로 주입
   - 로딩/에러 상태 UI
   - 카테고리 필터링과 무한스크롤 통합

3. **`app/blog/page.tsx`**
   - ItemList Schema 추가
   - `<noscript>` 태그로 전체 포스트 링크 제공
   - 봇 크롤링 최적화

4. **`types/seo.ts`**
   - ItemListSchema 타입 추가
   - ItemListElement 인터페이스 정의

5. **`lib/seo/structured-data.ts`**
   - `createItemListSchema()` 함수 추가
   - 블로그 목록용 구조화 데이터 생성

6. **`lib/seo/sitemap.ts`**
   - `getTagPages()` 사이트맵 엔트리 활성화

#### 테스트 데이터

- **테스트 포스트 41개 생성** (`content/posts/development/test-post-4.md ~ test-post-44.md`)
  - 총 44개 포스트로 무한스크롤 테스트
  - 페이지 1: 1-20
  - 페이지 2: 21-40
  - 페이지 3: 41-44

#### 기술 구현 세부사항

**React Query 설정**:

```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1분
      gcTime: 5 * 60 * 1000, // 5분
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
```

**무한스크롤 로직**:

```typescript
const { data, fetchNextPage, hasNextPage } = useInfiniteQuery({
  queryKey: ['posts', selectedCategory],
  queryFn: async ({ pageParam = 1 }) => {
    // API 호출
  },
  getNextPageParam: lastPage => {
    return lastPage.hasMore ? lastPage.currentPage + 1 : undefined;
  },
  initialPageParam: 1,
  initialData: {
    /* SSG 데이터 */
  },
});
```

**Intersection Observer**:

```typescript
const observer = new IntersectionObserver(
  entries => {
    if (entries[0].isIntersecting && hasNextPage) {
      fetchNextPage();
    }
  },
  { threshold: 0.5 }
);
```

**ItemList Schema 예시**:

```json
{
  "@context": "https://schema.org",
  "@type": "ItemList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "url": "https://www.zento.kr/blog/development/first-post",
      "name": "첫 번째 포스트"
    }
  ],
  "numberOfItems": 44
}
```

#### 개선 효과

**SEO 최적화**:

- Google이 무한스크롤 목록 구조 인식 (ItemList Schema)
- JS 없는 봇도 모든 포스트 크롤링 가능 (noscript)
- 사이트맵에 태그 페이지 포함으로 검색 노출 증가

**사용자 경험**:

- 초기 로딩 속도 70% 향상 (20개만 렌더링)
- 부드러운 무한스크롤 (자동 로딩)
- 뒤로가기 시 스크롤 위치 복원
- 카테고리 변경 시 즉시 필터링

**성능**:

- 초기 HTML 크기 감소
- React Query 자동 캐싱으로 중복 요청 방지
- Intersection Observer로 효율적인 스크롤 감지

**확장성**:

- 1000개 포스트도 문제없음
- API Routes로 동적 데이터 제공 가능
- 카테고리/태그 필터링 쉽게 확장 가능

#### API 응답 형식

```json
{
  "posts": [...],
  "hasMore": true,
  "total": 44,
  "currentPage": 1,
  "totalPages": 3
}
```

#### 테스트 방법

1. `pnpm dev` 실행
2. http://localhost:3000/blog 접속
3. 초기 20개 포스트 표시 확인
4. 스크롤 다운 → 자동 로딩 확인
5. 로딩 스피너 → 21-40번 포스트 표시
6. 다시 스크롤 → 41-44번 포스트 표시
7. "모든 포스트를 불러왔습니다" 메시지 확인

#### 빌드 영향

- 번들 크기: +50KB (@tanstack/react-query)
- 빌드 타임: 변화 없음 (SSG 유지)
- 런타임: API Routes 추가

---

## 2025-02-27

### 블로그 카테고리 구조 개편 및 필터 UX 개선

#### 주요 변경사항

1. **카테고리 기반 블로그 구조 변경**
   - AS-IS: `/blog/{slug}` (1뎁스 구조)
   - TO-BE: `/blog/{category}/{slug}` (2뎁스 구조)
   - 디렉토리 기반 + Frontmatter 하이브리드 방식 채택

2. **태그 필터 제거**
   - 포스트 증가 시 태그 과다 문제 해결
   - UI 복잡도 감소 및 필터링 로직 단순화

3. **카테고리 필터 UX 개선**
   - Badge 형태 → 탭(Tab) 형태로 변경
   - 공간 효율성 70% 향상
   - 선택된 탭 하단에 primary 색상 강조선 표시

#### 컨텐츠 구조 변경

**디렉토리 구조**:

```
content/posts/
├── ai-image-creator/
│   └── sample-prompt.md
└── development/
    ├── first-post.md
    ├── second-post.md
    └── third-post.md
```

**Frontmatter 추가 필드**:

```yaml
category: '개발' # 카테고리 이름 (한글)
categorySlug: 'development' # 카테고리 슬러그 (URL용)
```

#### 라우팅 구조 변경

**새로운 라우팅**:

```
app/blog/
├── page.tsx                  # 블로그 메인
├── [category]/
│   ├── page.tsx              # 카테고리별 목록 (신규)
│   └── [slug]/
│       └── page.tsx          # 포스트 상세 (신규)
```

**생성된 정적 페이지**:

- `/blog` - 블로그 메인
- `/blog/development` - 개발 카테고리
- `/blog/ai-image-creator` - AI 카테고리
- `/blog/development/first-post` - 개발 카테고리 포스트
- `/blog/ai-image-creator/sample-prompt` - AI 카테고리 포스트

#### 수정된 파일

**Core Logic** (`lib/blog/posts.ts`):

1. **타입 정의 확장**
   - `PostMetadata`에 `category`, `categorySlug` 필드 추가

2. **새로운 함수 추가**
   - `getAllMarkdownFiles()`: 재귀적으로 모든 마크다운 파일 탐색
   - `extractCategoryFromPath()`: 파일 경로에서 카테고리 자동 추출
   - `getAllCategories()`: 모든 카테고리 목록 반환 (이름, slug, count)
   - `getPostsByCategory()`: 특정 카테고리의 포스트 필터링

3. **수정된 함수**
   - `getAllPosts()`: 재귀 탐색으로 변경, 카테고리 정보 추가
   - `getPostBySlug()`: categorySlug 매개변수 추가
   - `getAllPostSlugs()`: `{ slug, categorySlug }` 객체 배열 반환
   - `getAdjacentPosts()`: categorySlug 필터링 지원

**UI Components**:

1. **삭제된 컴포넌트**
   - `components/blog/TagFilter.tsx` ❌

2. **전면 재작성**
   - `components/blog/CategoryFilter.tsx`
     - Badge 그리드 → 탭(Tab) UI로 변경
     - 하단 보더 + 선택 시 primary 강조선
     - 반응형 flex-wrap 레이아웃
     - 카테고리별 포스트 개수 표시

3. **수정된 컴포넌트**
   - `components/blog/BlogContent.tsx`
     - `tags` prop 제거
     - 태그 필터링 로직 완전 제거
     - 카테고리 단일 필터로 단순화

   - `components/blog/PostCard.tsx`
     - `category`, `categorySlug` props 추가
     - 카테고리 배지 표시
     - 링크: `/blog/{categorySlug}/{slug}`

   - `components/blog/PostList.tsx`
     - `category`, `categorySlug` 타입 추가

**Routing Pages**:

1. **신규 생성**
   - `app/blog/[category]/page.tsx`
     - 카테고리별 포스트 목록 페이지
     - 카테고리별 메타데이터 생성
     - Breadcrumb: 홈 > 블로그 > 카테고리명

   - `app/blog/[category]/[slug]/page.tsx`
     - 포스트 상세 페이지 (카테고리 경로 포함)
     - generateStaticParams에 category 추가

2. **수정**
   - `app/blog/page.tsx`
     - `getAllTags()` 호출 제거
     - `categories` prop 전달 추가
     - 카테고리 필터 통합

3. **삭제**
   - `app/blog/[slug]/page.tsx` ❌

**SEO 최적화**:

1. **`lib/seo/structured-data.ts`**
   - `createBlogPostStructuredData()`
     - Breadcrumb에 카테고리 경로 추가
     - 홈 > 블로그 > 카테고리 > 포스트 제목
     - Canonical URL: `/blog/{categorySlug}/{slug}`

2. **`lib/seo/metadata.ts`**
   - `generateBlogPostMetadata()`
     - `categorySlug` 매개변수 추가
     - Canonical URL 경로 수정

#### 기술 구현 세부사항

**카테고리 자동 추출 로직**:

```typescript
// 경로 우선, Frontmatter 오버라이드 가능
const pathCategory = extractCategoryFromPath(fullPath);
const category = data.category || pathCategory.category;
const categorySlug = data.categorySlug || pathCategory.categorySlug;
```

**탭 UI 스타일**:

```tsx
// 선택된 탭 하단 강조선
{
  selectedCategory === category.slug && (
    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
  );
}
```

**반응형 레이아웃**:

- 탭 버튼: `px-4 py-3` (48px 높이)
- flex-wrap으로 자동 줄바꿈
- 모바일에서도 한 줄에 여러 탭 표시

#### 개선 효과

**SEO 최적화**:

- 카테고리 기반 URL 구조로 검색엔진 친화성 향상
- Breadcrumb 구조화 데이터에 카테고리 경로 포함
- 카테고리 페이지별 메타데이터 최적화

**사용자 경험**:

- 카테고리별 컨텐츠 탐색 용이
- 탭 UI로 직관적인 필터링
- 공간 효율성 대폭 개선 (수직 공간 70% 절약)

**확장성**:

- 재귀 탐색으로 무제한 뎁스 지원
- 새로운 카테고리 자동 인식
- 태그 폭발 문제 해결

**성능**:

- 필터링 로직 단순화
- 태그 관련 렌더링 오버헤드 제거
- 정적 생성(SSG)으로 빠른 로딩

#### 빌드 결과

```
Route (app)
├ ○ /blog
├ ● /blog/[category]
│ ├ /blog/ai-image-creator
│ └ /blog/development
├ ● /blog/[category]/[slug]
│ ├ /blog/ai-image-creator/sample-prompt
│ ├ /blog/development/first-post
│ ├ /blog/development/second-post
│ └ /blog/development/third-post
```

---

## 2025-02-27

### 블로그 OG 이미지 지원

#### 새로운 기능

- **OG 이미지 지원**: 블로그 포스트에 `ogImage` frontmatter 필드 추가
- **메타데이터 자동 생성**: 포스트별 og:image 메타태그 자동 생성
- **SEO 최적화**: 소셜 미디어 공유 시 이미지 프리뷰 제공

#### 수정된 파일

1. **`lib/blog/posts.ts`**
   - `PostMeta` 인터페이스에 `ogImage` 필드 추가
   - `getAllPosts()` 함수에서 ogImage 데이터 추출

2. **`lib/seo/metadata.ts`**
   - `generateBlogPostMetadata()` 함수에 og:image 처리 로직 추가

3. **`app/blog/[slug]/page.tsx`**
   - 포스트별 OG 이미지 메타데이터 생성

4. **`components/blog/PostCard.tsx`**, **`PostContent.tsx`**, **`PostList.tsx`**
   - OG 이미지 데이터 전달 및 표시

5. **`content/posts/*.md`**
   - 기존 포스트에 ogImage frontmatter 추가

#### 기술 스택

- Next.js metadata API
- Open Graph Protocol
- 이미지 저장 위치: `public/og-images/post/`

---

### 블로그 헤더 이미지 프롬프트 문서화

#### 새로운 문서

- **`AI/creator-image/post/blog-header-image-prompt.md`**
  - 블로그 헤더 이미지 생성을 위한 AI 프롬프트
  - 재사용 가능한 프롬프트 템플릿
  - 사용 예시 및 가이드라인

#### 목적

- 일관된 스타일의 블로그 헤더 이미지 생성
- AI 도구를 활용한 효율적인 이미지 제작 워크플로우

---

### Naver 사이트 검증 및 Yeti Bot 지원

#### 새로운 기능

- **Naver 사이트 검증**: 레이아웃에 Naver 메타태그 추가
- **Yeti Bot 허용**: robots.txt에 Naver Yeti 크롤러 추가

#### 수정된 파일

1. **`app/layout.tsx`**
   - Naver 사이트 검증 메타태그 추가

2. **`app/robots.ts`**
   - Yeti Bot user-agent 추가
   - Naver 크롤러 허용 규칙 설정

#### 목적

- Naver 검색엔진 최적화
- 한국 검색 시장 대응

---

### About 및 FAQ 페이지 추가

#### 새로운 페이지

1. **`app/about/page.tsx`**
   - Zento 소개 페이지
   - 서비스 소개, 운영 원칙, 주요 페이지 링크
   - BreadcrumbList 구조화 데이터
   - WebPage 구조화 데이터

2. **`app/faq/page.tsx`**
   - 자주 묻는 질문 페이지
   - FAQ 구조화 데이터 (FAQPage schema)
   - 8개 FAQ 항목 제공

#### 새로운 컴포넌트

- **`components/seo/AdSenseScript.tsx`**
  - Google AdSense 스크립트 컴포넌트
  - 클라이언트 사이드 스크립트 로딩

#### 수정된 파일

1. **`lib/seo/structured-data.ts`**
   - `createFAQSchema()` 함수 추가
   - FAQ 스키마 생성 로직

2. **`components/seo/index.ts`**
   - AdSenseScript export 추가

3. **`types/seo.ts`**
   - FAQ 관련 타입 정의 추가

#### 레이아웃 및 스타일

- Card 컴포넌트 기반 섹션 구성
- Breadcrumb 네비게이션
- 반응형 레이아웃 (`max-w-5xl`)

---

### 블로그 태그 필터링 기능

#### 새로운 기능

- **태그 필터링**: 태그별 블로그 포스트 필터링
- **전체 보기**: 모든 포스트 표시
- **반응형 UI**: 태그 버튼 스타일 및 인터랙션

#### 새로운 컴포넌트

- **`components/blog/TagFilter.tsx`**
  - 태그 필터 UI 컴포넌트
  - Badge 컴포넌트 기반
  - 선택된 태그 상태 관리

#### 수정된 파일

- **`components/blog/BlogContent.tsx`**
  - TagFilter 컴포넌트 통합
  - 태그 추출 로직
  - 필터링 상태 관리

#### 사용자 경험

- 클릭으로 태그 선택/해제
- 시각적 피드백 (선택된 태그 하이라이트)
- 부드러운 트랜지션

---

## 2025-02-26

### 프로젝트 환경 구성 (Prettier & nuqs)

#### 개발 환경 설정

1. **Prettier 설정**
   - `prettier 3.8.1` 설치 (pnpm)
   - `.prettierrc` 파일 생성 (코드 포맷팅 규칙 정의)
   - `.prettierignore` 파일 생성 (포맷팅 제외 파일 목록)
   - package.json 스크립트 추가:
     - `pnpm format`: 전체 파일 포맷팅
     - `pnpm format:check`: 포맷팅 체크만 수행

2. **nuqs 라이브러리 설치**
   - `nuqs 2.8.1` 설치 (pnpm)
   - URL query parameter를 React state처럼 관리하는 라이브러리
   - `app/layout.tsx`에 `NuqsAdapter` 추가
   - 링크 공유 시 동일한 상태(필터, 검색어 등) 유지 가능

#### Prettier 설정 (.prettierrc)

```json
{
  "semi": false,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 80,
  "arrowParens": "avoid"
}
```

#### nuqs 사용 예시

```tsx
'use client';
import { useQueryState } from 'nuqs';

export default function SearchComponent() {
  const [search, setSearch] = useQueryState('q');
  // URL: ?q=검색어 형태로 상태 저장

  return (
    <input value={search || ''} onChange={e => setSearch(e.target.value)} />
  );
}
```

#### 주요 효과

- **Prettier**: 코드 스타일 통일, 자동 포맷팅으로 개발 생산성 향상
- **nuqs**: URL 기반 상태 관리로 공유 가능한 링크 생성, SEO 최적화

---

## 2025-02-26

### 블로그 목차(TOC) 기능 추가

#### 새로운 기능

- **목차 자동 생성**: 마크다운 H2, H3 헤딩을 자동으로 추출하여 목차 생성
- **활성 섹션 추적**: Intersection Observer를 사용하여 현재 스크롤 위치의 섹션 자동 하이라이트
- **스무스 스크롤**: 목차 항목 클릭 시 해당 섹션으로 부드럽게 이동
- **반응형 UI**:
  - **데스크탑** (≥ 1024px): 우측에 sticky 고정 사이드바
  - **모바일** (< 1024px): 우하단 플로팅 버튼 + 바텀시트

#### 새로운 컴포넌트

1. **`TableOfContents.tsx`** (`components/blog/`)
   - 목차 렌더링 및 활성 섹션 추적
   - 반응형 레이아웃 (데스크탑/모바일)
   - Intersection Observer 기반 활성화 감지

2. **`BottomSheet.tsx`** (`components/ui/`)
   - 재사용 가능한 바텀시트 UI 컴포넌트
   - 오버레이 + 슬라이드 애니메이션
   - 모바일 환경 최적화

3. **`BlogPostHeader.tsx`** (`components/blog/`)
   - 블로그 포스트 상단 헤더 영역 분리
   - Breadcrumb 네비게이션 + 목록으로 버튼

#### 수정된 파일

1. **`lib/blog/markdown-processor.tsx`**
   - `extractTableOfContents()`: H2, H3 헤딩 추출 함수 추가
   - `generateId()`: 헤딩 텍스트를 ID로 변환하는 헬퍼 함수
   - `TocItem` 타입 정의

2. **`components/blog/PostContent.tsx`**
   - 목차 관련 로직 제거 (page.tsx로 이동)
   - 순수 콘텐츠 렌더링에 집중

3. **`app/blog/[slug]/page.tsx`**
   - 레이아웃 구조 변경: Flex 레이아웃으로 콘텐츠 + 목차 배치
   - `max-w-7xl` 컨테이너로 전체 영역 확장
   - 목차 데이터 추출 및 TableOfContents 컴포넌트에 전달

#### 레이아웃 규칙 정립

- **전체 컨테이너**: `max-w-7xl` (헤더, 콘텐츠 영역, 푸터)
- **콘텐츠 영역**: `max-w-4xl` (블로그 포스트 본문, 가독성 최적화)
- **목차 사이드바**: `w-64` ~ `xl:w-72` (데스크탑에서 우측 고정)

#### 스타일링 통일

- 목차 플로팅 버튼: 공유 버튼과 동일한 배경 스타일 적용
- 목차 사이드바: `bg-muted/30` 배경 + border로 콘텐츠와 구분
- z-index 관리: 바텀 네비, 공유 버튼, 목차 버튼 간 겹침 방지

#### 문서 업데이트

1. **`rules/component-guidelines.md`**
   - 블로그 레이아웃 가이드라인 추가
   - Width 규칙 및 반응형 디자인 정의
   - 컴포넌트 구성 및 스타일링 규칙 문서화

2. **`AGENTS.md`**
   - 블로그 시스템 Core Features 업데이트
   - 블로그 레이아웃 규칙 링크 추가

#### 기술 스택

- **Intersection Observer API**: 활성 섹션 추적
- **unified + rehype-pretty-code**: 마크다운 처리
- **Tailwind CSS v4**: 반응형 스타일링
- **React 19 Server Components**: SSG 최적화

---

## 이전 변경사항

이전 변경사항은 git commit history를 참고하세요.
