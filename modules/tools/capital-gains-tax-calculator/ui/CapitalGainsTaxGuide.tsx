const sources = [
  [
    '국세청 고가주택 안분',
    'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=8799&mi=12271',
  ],
  [
    '국세청 장기보유특별공제율',
    'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7710&mi=2312',
  ],
  [
    '국세청 양도세율',
    'https://nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7711&mi=2312',
  ],
  [
    '2주택 중과 제외 요건',
    'https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1033296243',
  ],
  [
    '3주택 이상 중과 제외 요건',
    'https://www.law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1033246069',
  ],
  [
    '국세 예정신고',
    'https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1032882659',
  ],
  [
    '지방세 예정신고',
    'https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1033357375',
  ],
];
export function CapitalGainsTaxGuide() {
  return (
    <section
      aria-labelledby="gains-guide"
      className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground"
    >
      <h2 className="text-lg font-semibold text-foreground" id="gains-guide">
        비과세와 다주택 중과 예외 확인
      </h2>
      <p>
        1세대 1주택은 원칙적으로 2년 이상 보유해야 합니다. 2017년 8월 3일 이후
        취득 당시 조정대상지역이었다면 2년 이상 거주해야 합니다. 지정 전 계약 등
        예외가 있으면 별도 확인이 필요합니다.
      </p>
      <p>
        3년 이상 보유한 일반 주택은 연 2%씩 최대 30%를 공제합니다. 2년 이상
        거주한 1세대 1주택은 보유와 거주 기간에 각각 연 4%씩 최대 40%를
        적용합니다. 다주택 중과 대상은 장기보유특별공제에서 제외합니다.
      </p>
      <p>
        조정대상지역의 다주택 중과 유예는 2026년 5월 9일에 끝났습니다. 2년 이상
        보유한 주택은 아래 요건을 모두 확인한 경우에만 경과조치를 선택하세요.
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          토지거래허가가 필요 없다면 5월 9일까지 계약하고 계약금을 받은 증빙이
          있어야 합니다. 허가 대상은 이날까지 신청해 허가를 받고 계약과 계약금
          수령을 증명해야 합니다.
        </li>
        <li>
          계약일부터 4개월 이내에 양도해야 합니다. 시행령 표에 지정된 지역은
          6개월입니다. 허가 대상이면서 5월 10일 이후에 계약했다면 9월 9일까지,
          표에 지정된 지역은 11월 9일까지 양도해야 합니다.
        </li>
        <li>
          6개월 적용 지역은 서울에서 강남·서초·송파·용산구를 제외한 21개 구와
          경기 수원 장안·팔달·영통구, 성남 수정·중원·분당구, 안양 동안구,
          과천시, 용인 수지구, 광명시, 하남시, 의왕시입니다.
        </li>
      </ul>
      <p className="flex flex-wrap gap-x-4 gap-y-2">
        {sources.map(([label, href]) => (
          <a key={href} className="underline underline-offset-4" href={href}>
            {label}
          </a>
        ))}
      </p>
    </section>
  );
}
