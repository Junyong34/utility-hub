# 은행 심볼 출처

`/mortgage-rates`에서 은행명 앞에 쓰는 이미지(`public/images/banks/<금융회사 코드>.png`)의 원본 주소다. 2026-12-10에 각 은행 공식 사이트에서 받아 심볼 부분만 잘라 96×96 PNG로 저장했다. 사이트는 저장한 파일만 쓰고 은행 서버의 이미지를 직접 불러오지 않는다.

상표권은 각 은행에 있다. 사용 허락은 받지 않았으며 공개 여부는 운영자가 정한다. 빼려면 `modules/mortgage-rates/ui/BankMark.tsx`의 `BANKS_WITH_SYMBOL`에서 코드를 지운다. 그러면 글자 마크로 보인다.

이 문서는 `public/` 밖에 둔다. `public/` 안의 파일은 사이트에서 그대로 열린다.

| 파일          | 은행                   | 원본                                                                                      |
| ------------- | ---------------------- | ----------------------------------------------------------------------------------------- |
| `0010001.png` | 우리은행               | <https://nimg.wooribank.com/statics/images/mob/cmm/pngBackup/woori-ci-2-dark.png>         |
| `0010002.png` | 한국스탠다드차타드은행 | <https://www.standardchartered.co.kr/hp/cms/hp/img/favicon.svg?230321>                    |
| `0010016.png` | 아이엠뱅크             | <https://www.imbank.co.kr/img/common/icon/ebz_dgb.ico?v=20241118>                         |
| `0010017.png` | 부산은행               | <https://www.busanbank.co.kr/favicon.ico>                                                 |
| `0010019.png` | 광주은행               | <https://m.kjbank.com/mweb/asset/images/favicon.png>                                      |
| `0010022.png` | 전북은행               | <https://m.jbbank.co.kr:8543/img/common/MW_MAIN_logo.png>                                 |
| `0010024.png` | 경남은행               | <https://m.knbank.co.kr/resource/mbw/images/web/logo.png>                                 |
| `0010026.png` | 중소기업은행           | <https://www.ibk.co.kr/img/navigation/h1_logo_sub.gif>                                    |
| `0010030.png` | 한국산업은행           | <https://www.kdb.co.kr/img/common/img_gnb_home.png>                                       |
| `0010927.png` | 국민은행               | <https://www.kbstar.com/openimg/favi_ipad_n201512.png>                                    |
| `0011625.png` | 신한은행               | <https://image.shinhan.com/rib2017/mwWeb/assets/images/logos/shinhan-logo-horizontal.svg> |
| `0013175.png` | 농협은행               | <https://www.nhbank.com/KO/images/common/favicon.ico>                                     |
| `0013909.png` | 하나은행               | <https://www.kebhana.com/favicon.ico>                                                     |
| `0014674.png` | 케이뱅크               | <https://cdnisb.kbanknow.com/resource/images/web/favicon/favicon_VI_196px.png>            |
| `0014807.png` | 수협은행               | <https://m.suhyup-bank.com/easybank/resources/img/common/favicon_180.ico>                 |
| `0015130.png` | 카카오뱅크             | <https://home-static.kakaobank.cloud/public/images/favicon/favicon-bl.png>                |
| `0017801.png` | 토스뱅크               | <https://static.toss.im/tds/favicon/favicon-196x196.png>                                  |
