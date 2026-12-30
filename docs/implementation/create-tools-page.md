# 새 도구 페이지 추가

먼저 공개 범위를 정한다. 정식 등록은 목록·도구 전환 메뉴·OG·사이트맵과 연결된다. 내부 도구나 베타의 노출 범위는 [공개 계약](../architecture/public-contract-matrix.md)에서 확인한다.

## 1. 기능과 공개 정보

1. `modules/tools/<tool-id>/domain`에 계산 규칙과 동작 테스트를 둔다. 입력·브라우저 상태는 `client`, 서버에서도 렌더링할 수 있는 표시는 `ui`에 둔다. 외부에서는 [모듈 경계](../architecture/module-boundaries.md)에 따라 명시적인 진입점만 사용한다.
2. `domain/manifest.ts`에 `shared/contracts/tool-manifest.ts`의 `ToolManifest`를 만족하는 값을 선언하고 `public.ts`로 내보낸다. `id`는 URL의 마지막 경로와 일치시킨다. 표시 이름, 설명, 발행일, 키워드, 분류와 실제 화면에서 제공하는 FAQ·사용 절차를 기록한다.
3. 정식 도구는 `modules/tools/catalog/domain/catalog.ts`의 `TOOL_MANIFESTS`, `TOOL_CONFIGS`, 해당 `TOOL_GROUPS`의 `toolIds`에 등록한다. 등록 순서와 화면 내 그룹 순서를 각각 확인한다. 새 아이콘과 검색 별칭을 쓴다면 카드 표시와 검색도 검증한다.
4. 일반 페이지는 `app/(site)/tools/<tool-id>/page.tsx`에 둔다. 도구 모듈이 카탈로그를 역으로 import하지 않도록 페이지에서 둘을 연결한다. 정책 적용 기간이 있는 계산기는 `app/(site)/tools/_components/CalculatorPage.tsx`와 증여세 계산기, 탭이 있는 도구는 [대출 계산기](./tools-page-loan-structure.md)를 참고한다.

## 2. 페이지 조합

| 책임                 | 진입점과 사용 방법                                                                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 메타데이터와 JSON-LD | `modules/tools/catalog/server.ts`의 `generateToolMetadata`, `assertToolStructuredData`, `getToolStructuredDataArray`와 `JsonLdMultiple`        |
| 경로와 도구 전환     | `modules/tools/catalog/public.ts`의 `getToolBreadcrumbItems`, `listToolNavigationItems` 결과를 `ToolPageHeader`와 `ToolCatalogProvider`에 전달 |
| 목록과 검색          | `app/(site)/tools/page.tsx`에서 `listToolsPageGroups()`로 그룹을 구성한다. 홈과 목록 JSON-LD는 `listToolsByGroup()`을 쓴다.                    |
| OG 이미지            | `app/api/og/tools/[toolId]/route.ts`와 `lib/seo/og-policy.ts`에서 등록 ID와 이미지 우선순위를 확인한다.                                        |
| 사이트맵             | `lib/seo/sitemap.ts`의 `collectToolEntries()`가 정식 등록된 도구를 수집한다. 하위 페이지는 별도로 결정한다.                                    |

하위 페이지는 [로또 통계와 회차 상세](./tools-page-lotto-structure.md)를 참고한다. 별도 canonical과 제목을 정하고 `getToolStructuredDataBreadcrumbs`와 `getToolSubPageStructuredDataArray`를 사용한다. 화면과 JSON-LD에서 경로 순서가 일치해야 한다.

## 3. 노출 예외와 입력 보호

- 미등록 인형뽑기 베타는 `listToolsPageGroups()`에만 추가한 사례다. `createManifestMetadata`와 `createManifestStructuredDataArray`는 등록 전 manifest를 직접 받는다. 베타 등록만으로 색인을 허용하지 않는다.
- 일반 계산기의 개인 입력은 [세션 공유 스펙](../specs/tools/calculator-input-sharing/README.md)을 따른다. 공유 URL이 필요한 경우, 미리보기와 명시적 적용을 구분하고 초기화 뒤 값이 되살아나지 않는지 검사한다.
- 글과 함께 공개한다면 [브레드크럼·콘텐츠 관리](../breadcrumb-and-content-maintenance-guide.md)도 확인한다.

## 4. 검증

`tests/contracts/tool-catalog.test.mjs`와 `tests/contracts/public-surface.test.mjs`에서 의도한 URL·순서·manifest 변경을 확인한다. 테스트의 예상값을 바꾸기 전에 실제 공개 범위와 일치하는지 대조한다. `pnpm test:architecture`, `pnpm test:contracts`, 도메인 테스트와 `pnpm test:e2e:changed`를 실행한다. 네비게이션·검색·도구 전환·메타데이터·OG·사이트맵과 모바일 입력을 확인한다.
