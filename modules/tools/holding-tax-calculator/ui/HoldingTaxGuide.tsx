const sources = [
  [
    '국세청 종합부동산세 계산 안내',
    'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7739&mi=2357',
  ],
  [
    '재산세 과세표준 상한',
    'https://law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1029491211',
  ],
  [
    '종부세 세부담 상한',
    'https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1032159243',
  ],
  [
    '재산세 중복분 공제 산식',
    'https://www.law.go.kr/LSW/flDownload.do?bylClsCd=110202&flSeq=160251369&gubun=',
  ],
  [
    '지방세법 제114조 과세기준일',
    'https://law.go.kr/LSW/lsLinkCommonInfo.do?lsJoLnkSeq=1031057219',
  ],
  [
    '지방세법 제115조 납기',
    'https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1029491445',
  ],
  [
    '지방세기본법 제24조 기한 특례',
    'https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1019230293',
  ],
  [
    '서초구 재산세 매매 사례',
    'https://www.seocho.go.kr/site/seocho/ex/bbs/View.do?bcIdx=340250&cbIdx=57',
  ],
  [
    '인천 서해구 선등기 안내',
    'https://www.seohae.go.kr/open_content/main/bbs/bbsMsgDetail.do?bcd=faq&msg_seq=30',
  ],
  [
    '국세청 종합부동산세 납부기한',
    'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7739&mi=2352',
  ],
  [
    '지방세법 제111조의2 특례세율',
    'https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1029491305',
  ],
  [
    '지방세법 시행령 제109조',
    'https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1032089981',
  ],
  [
    '종합부동산세법 제8조',
    'https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1032159477',
  ],
  [
    '종합부동산세법 시행령 제2조의4',
    'https://www.law.go.kr/LSW/lsSideInfoP.do?docCls=jo&joBrNo=04&joNo=0002&lsiSeq=283639&urlMode=lsScJoRltInfoR',
  ],
] as const;
export function HoldingTaxGuide() {
  return (
    <section
      aria-labelledby="holding-guide"
      className="grid min-w-0 gap-3 text-sm"
    >
      <h2 id="holding-guide" className="text-lg font-semibold">
        6월 1일에 누가 집을 소유했나요?
      </h2>
      <p>
        일반 매매에서는 잔금 지급과 소유권 이전 등기 중 앞선 날을 확인하세요.
        계약일만으로는 소유자를 알 수 없습니다. 계약이 취소됐거나 소유권에
        다툼이 있다면 관할 시·군·구에 문의하세요.
      </p>
      <p>
        주택분 재산세는 보통 7월 16~31일과 9월 16~30일에 나눠 냅니다.
        종합부동산세의 정기 납부 기간은 12월 1~15일입니다.
      </p>
      <p>
        2026년 종부세 기본공제는 1세대 1주택자 12억 원, 일반 개인 9억 원이에요.
        1세대 1주택자는 만 60세 이상이거나 5년 이상 보유한 경우 두 공제를 합쳐
        최대 80%까지 적용해요. 실제 거주 기간은 입력하지 않아도 됩니다.
      </p>
      <details>
        <summary className="cursor-pointer font-medium">
          과세 일정과 세액 기준의 공식 자료
        </summary>
        <ul className="grid min-w-0 gap-3 pt-3 sm:grid-cols-2">
          {sources.map(([label, href]) => (
            <li key={href}>
              <a href={href} className="underline underline-offset-4">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
