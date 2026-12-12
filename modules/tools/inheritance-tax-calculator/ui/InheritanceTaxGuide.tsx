export function InheritanceTaxGuide() {
  return (
    <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
      <h2 className="text-lg font-semibold text-foreground">
        신고 전에 확인할 공제 요건
      </h2>
      <p>
        배우자가 받은 금액으로 공제받으려면 일반적으로 상속세 신고 기한 다음
        날부터 9개월 안에 재산 분할과 필요한 등기 등을 마치고 분할 사실을
        신고해야 해요. 분할 기한은 상속세 및 증여세법 제19조 제2항을 따랐어요.
      </p>
      <p>
        직접 장례비는 500만~1천만원, 봉안시설·자연장지 사용료는 별도로 최대
        500만원을 인정해요. 순금융재산은 2천만원까지 전액, 이를 초과하면
        2천만원과 순금융재산의 20% 중 큰 금액을 최대 2억원까지 공제해요.
        동거주택은 요건을 충족한 순가액에서 최대 6억원까지 공제해요.
      </p>
      <nav
        aria-label="공식 기준"
        className="flex flex-wrap gap-4 text-primary-deep underline underline-offset-4 dark:text-primary"
      >
        <a href="https://www.law.go.kr/법령/상속세및증여세법">
          상속세 및 증여세법
        </a>
        <a href="https://www.law.go.kr/법령/상속세및증여세법시행령/제9조">
          장례비 기준
        </a>
        <a href="https://www.law.go.kr/법령/민법/제1009조">법정상속분</a>
        <a href="https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7956">
          국세청 상속공제 안내
        </a>
      </nav>
    </section>
  );
}
