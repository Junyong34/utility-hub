/**
 * 대출 금리 화면의 자료를 받아 data/mortgage-rates/*.json에 저장한다.
 *
 * 실행: pnpm collect-rates (.env가 있으면 읽는다)
 * 입력
 * - HF_OPEN_API_KEY: 금융감독원 금융상품통합비교공시 인증키 (필수)
 * - ECOS_API_KEY: 한국은행 ECOS 인증키 (없으면 시장 지표 수집을 건너뛴다)
 * 두 키는 요청 URL에 들어간다. URL을 로그나 파일에 남기지 않는다.
 */
import { fileURLToPath } from 'node:url';

import { collectRates } from './collector.mjs';

const { failed } = await collectRates({
  finlifeKey: process.env.HF_OPEN_API_KEY?.trim(),
  ecosKey: process.env.ECOS_API_KEY?.trim(),
  outputDir: fileURLToPath(
    new URL('../../data/mortgage-rates/', import.meta.url)
  ),
});

if (failed.length > 0) process.exitCode = 1;
