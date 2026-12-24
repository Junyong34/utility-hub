# 06 안내·검색 문구

[병렬 작업 안내](./README.md) · [공통 타입](./00-foundation.md) · 전체 계획 F의 문구

## 목표

검색 정보와 페이지 안내를 미리 완성한다. 공개 목록에 등록하는 일은 07이 맡는다.

- **소유 파일:** `domain/manifest.ts`, `ui/MovingTruckGuide.tsx`
- **읽을 문서:** 스펙 1, 3.1, 4.2~4.4, 전체 계획 F, [새 도구 가이드](../../implementation/create-tools-page.md), [SEO 기준](../../specs/2026-12-13-zento-seo-audit-and-optimization-spec.md)
- **내보낼 값:** `MOVING_TRUCK_CALCULATOR_MANIFEST`, `MovingTruckGuide`

## 할 일

- [ ] manifest의 ID는 `moving-truck-calculator`, 이름은 ‘3D 이삿짐 톤수 계산기’, 분류는 `calculator`, 아이콘은 `Truck`으로 둔다. 타입은 `shared/contracts/tool-manifest.ts`의 `ToolManifest`를 만족시킨다.
- [ ] 제목과 설명에 사용자가 실제로 할 수 있는 일을 쓴다. 정확도 수치, 운임 절감, 상차 보장을 약속하지 않는다.
- [ ] FAQ는 차량 등급과 짐 무게의 차이, 박스 수를 모를 때, 적재함 크기의 차이, 추정값의 뜻, 실제 견적과 다른 이유를 다룬다.
- [ ] HowTo는 가구 선택 → 박스·규격 입력 → 차량별 결과 확인 → 짐 제외 비교 순으로 쓴다.
- [ ] 안내 컴포넌트는 manifest의 FAQ와 HowTo를 그대로 표시한다. 같은 문구를 두 번 작성하지 않는다. 계산 방법과 받침 하나에만 쌓는 한계도 설명한다.
- [ ] 관련 도구에는 카탈로그에 있는 ID만 쓴다. 플래너는 넣지 않고 안내 본문에서 `/tools/move-in-planner/todo`로 연결한다.
- [ ] `publishedAt`은 작성일로 두고, 07이 실제 공개일로 바꾸도록 보고에 적는다.

## 주의

- 차량 치수, 박스 무게, 적층 단수를 숫자로 쓰지 않는다. 01의 근거가 확정된 뒤 07에서 필요 여부를 판단한다.
- `modules/tools/catalog/**`, 공개 경로, 계약 테스트를 수정하지 않는다.
- 안내 컴포넌트에 브라우저 API와 `'use client'`를 쓰지 않는다.

## 완료 기준

- 화면의 FAQ·HowTo와 manifest가 같은 자료를 쓴다.
- 문구가 스펙의 용어와 한계에 맞고 타입·린트·경계 검사를 통과한다.
- 저장소의 공개 도구 목록은 바뀌지 않는다.
