export function GiftTaxGuide() {
  return (
    <section aria-labelledby="gift-guide" className="flex flex-col gap-3">
      <h2 id="gift-guide" className="text-lg font-semibold">
        신고 기한과 세대생략 할증
      </h2>
      <p className="text-sm text-muted-foreground">
        일반 증여는 증여일이 속한 달의 말일부터 3개월 안에 신고합니다. 손자녀
        등에게 직접 증여하면 원칙적으로 산출세액의 30%를 더합니다. 미성년자가
        20억 원을 초과해 받는 경우에는 40%를 더합니다.
      </p>
      <p className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <a
          className="underline underline-offset-4"
          href="https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=6533&cntntsId=7960"
        >
          국세청 증여세 계산 안내
        </a>
        <a
          className="underline underline-offset-4"
          href="https://www.law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1029616689"
        >
          혼인·출산 공제 요건
        </a>
        <a
          className="underline underline-offset-4"
          href="https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7727&mi=2339"
        >
          국세청 신고 기한
        </a>
      </p>
    </section>
  );
}
