# 이삿짐 톤수 계산기 데이터 출처

[상세 스펙](./moving-truck-calculator.md) · [01 기준 데이터](../../plans/2026-12-24-moving-truck-calculator/01-reference-data.md)

- 확인일: 2026-12-24~25. 데이터 버전: `2026-12-25.2`
- 직접 연 페이지에서 확인한 값만 데이터에 넣었다. 검색 결과 요약에만 나온 값은 쓰지 않았다.
- 치수는 mm, 중량은 kg다. 코드에서는 중량을 g 정수로 쓴다.

## 상태 요약

| 구분           | 확인                               | 비워 둔 값                                                      |
| -------------- | ---------------------------------- | --------------------------------------------------------------- |
| 차량           | 평균값 3등급                       | 실제 이사 차량의 내경, 국내 후문 치수                           |
| 조합           | 8 / 8 등록                         | 없음                                                            |
| 품목           | 98종 등록                          | 품목별 확인 여부는 [에셋 목록](./moving-truck-asset-catalog.md) |
| 우선 15종 외경 | 15 / 15                            | 포장 여유, 포장 포함 중량, 분해 부품                            |
| 추가 규격      | 48개                               | 아래 ‘확인하지 못해 넣지 않은 후보’                             |
| 대표 박스 외경 | 4종(출처 한 곳)                    | 이사업체가 실제로 쓰는 규격                                     |
| 추정값         | 박스 무게·단수, 매트리스·책장 자세 | 품목 중량, 포장 여유                                            |

**차량 추천은 임시 평균값으로 계산한다.** 특정 차량의 제원이 아니므로 화면에 평균값이라고 표시하고, 이사업체에서 실제 차량을 확인하면 바꾼다.

## 차량 평균값(임시)

이사업체의 답을 받기 전까지 쓰는 값이다. 출처 하나를 표본 하나로 세고, 범위로 적힌 값은 가운데 값을 썼다. 한 제조사의 여러 사양은 먼저 평균 냈다. 평균은 10mm 단위로 내렸다. 치수 순서는 길이×폭×높이다.

| 출처                                         | 1톤               | 2.5톤             | 5톤               |
| -------------------------------------------- | ----------------- | ----------------- | ----------------- |
| 현대 [포터Ⅱ][porter]·[마이티][mighty]        | 2,830×1,670×1,690 | 4,330×1,960×1,983 | -                 |
| 기아 [봉고Ⅲ][bongo]                          | 2,830×1,670×1,695 | -                 | -                 |
| [한국화물][hankook]                          | 2,850×1,600×1,700 | 4,300×1,800×2,200 | 6,200×2,230×2,400 |
| [센디][sendy-box]                            | 2,700×1,600×1,600 | -                 | 6,200×2,340×2,300 |
| [전국화물공영][gongyoung]                    | 2,800×1,600×1,650 | 4,300×1,800×2,000 | 6,200×2,300×2,350 |
| [이지전국화물][easy]                         | 2,775×1,600×1,700 | 4,300×1,800×1,900 | 6,200×2,225×2,050 |
| [퍼스트클래스][firstclass], 실길이·넓이·높이 | 2,800×1,550×1,500 | 4,290×1,930×1,930 | 6,200×2,300×2,250 |
| [전국레츠고화물][letsgo]                     | -                 | -                 | 6,200×2,150×2,050 |
| [중고 이사용 탑차][used5t]                   | -                 | -                 | 6,200×2,200×2,500 |
| **등록한 안쪽 크기**                         | 2,790×1,610×1,640 | 4,300×1,850×2,000 | 6,200×2,240×2,270 |
| **등록한 문 크기(폭×높이, 가정)**            | 1,480×1,540       | 1,720×1,900       | 2,110×2,170       |
| **등록한 적재 한도(kg)**                     | 1,000             | 2,400             | 5,000             |

- **안쪽 크기**: 화물업체의 표는 카고와 탑차의 폭·길이를 함께 적은 곳이 많고 내측 기준인지 밝히지 않은 곳도 있다. 5톤은 탑차와 윙바디 값이 섞여 있다.
- **문 크기**: 국내 탑차의 후문 치수는 찾지 못했다. 미국 트레일러의 문틀이 내경보다 폭 4~6인치, 높이 3~5인치를 차지한다는 [Repackify 설명][repackify]의 가운데 값을 130mm, 100mm로 바꿔 뺐다. **신뢰도가 가장 낮은 값**이다. 말아 올리는 문은 높이가 더 줄 수 있다. 2.5톤의 문 높이 1,900mm는 냉장고(1,860mm)와 장롱(1,900mm)의 통과를 가르므로 가장 먼저 실측한다.
- **적재 한도**: 1톤은 포터Ⅱ·봉고Ⅲ, 2.5톤은 마이티 고상, 5톤은 한국화물의 값이다. 화물업체가 안내하는 더 큰 값(2.5톤에 3~3.5톤 등)은 쓰지 않았다.

바꿀 때는 `domain/vehicles.ts`의 숫자만 고친다. 실제 차량을 확인했으면 `averageTruck` 대신 `VehicleSpec`을 직접 적고 `isAverage`를 뺀다. 데이터 버전도 함께 올린다.

## 차량 후보

평균값을 대신할 실제 차량의 후보다. 차량 한 대의 내경 3축, 후문 유효 폭·높이, 적재 허용 중량을 모두 확인하면 바꾼다. 아래 차량은 모두 후문 치수가 없다.

| 등급  | 차량                                  | 적재함 길이×폭×높이 | 적재량 | 후문 | 출처와 주의                                                                                   |
| ----- | ------------------------------------- | ------------------- | ------ | ---- | --------------------------------------------------------------------------------------------- |
| 1톤   | 현대 포터Ⅱ 슈퍼캡 내장탑차(20MY)      | 2,830×1,670×1,580   | 1,000  | 없음 | [제원][porter]. ‘화물실내측치수’로 표기. 병합된 열에 900kg도 있어 적재량의 사양 구분을 재확인 |
| 1톤   | 현대 포터Ⅱ 슈퍼캡 하이 내장탑차(20MY) | 2,830×1,670×1,800   | 1,000  | 없음 | 위와 같음                                                                                     |
| 1톤   | 기아 봉고Ⅲ 킹캡 스탠다드 내장탑차     | 2,830×1,670×1,580   | 1,000  | 없음 | [제원][bongo]. 내측 치수라는 표기는 없음                                                      |
| 1톤   | 기아 봉고Ⅲ 킹캡 하이 내장탑차         | 2,830×1,670×1,810   | 1,000  | 없음 | 위와 같음                                                                                     |
| 1톤급 | 현대 ST1 카고                         | 2,642×1,810×1,700   | 없음   | 없음 | [카탈로그][st1]. 측정 위치에 따라 차이가 있다고 안내                                          |
| 2.5톤 | 현대 마이티 슈퍼캡 장축 고상 내장탑차 | 4,330×1,960×1,850   | 2,400  | 없음 | [카탈로그][mighty] 31쪽. 총중량 7.5톤                                                         |
| 2.5톤 | 현대 마이티 슈퍼캡 장축 고상 하이     | 4,330×1,960×2,000   | 2,400  | 없음 | 위와 같음                                                                                     |
| 2.5톤 | 현대 마이티 슈퍼캡 장축 저상 하이     | 4,330×1,960×2,100   | 2,100  | 없음 | 위와 같음                                                                                     |
| 5톤   | 중고 이사용 탑차(2008년 등록)         | 6,200×2,200×2,500   | 없음   | 없음 | [판매업체 글][used5t]. 제조사 자료가 아님                                                     |
| 5톤   | 모델을 밝히지 않은 5톤 탑차           | 6,200×2,340×2,300   | 5,500  | 없음 | [센디 안내][sendy]. 특정 차량의 제원이 아님                                                   |

- 타타대우 [내장탑차][tata](5,300×2,300×2,300, 4,000kg)는 5톤 등급이 아니고 후문 치수도 없어 뺐다.
- 현대 파비스 [카탈로그][pavise]에는 5.5톤 카고 치수만 있고 내장탑차 내경이 없다.
- 단차와 휠하우스의 돌출 치수는 어느 자료에서도 찾지 못했다. 등록할 때 다시 확인한다.

등록할 때는 `domain/vehicles.ts`의 `box-truck-1t`, `box-truck-2-5t`, `box-truck-5t` ID를 그대로 쓴다.

## 우선 15종

모두 모델 하나의 본체 외경이다. 그 품목의 일반적인 규격이 아니므로 화면에 ‘예시’로 표시한다. 치수 순서는 가로×깊이×높이다.

| 품목        | 모델                              | 외경              | 페이지에 적힌 중량   | 출처                 |
| ----------- | --------------------------------- | ----------------- | -------------------- | -------------------- |
| 소파        | IKEA KIVIK 3인용(694.848.73)      | 2,280×950×830     | 배송 상자 합계 84.41 | [제품][sofa]         |
| TV          | LG OLED65B6HNA, 스탠드 제외       | 1,449×45.9×832    | 본체 17.1            | [제품][tv]           |
| 거실장      | IKEA BESTÅ(092.992.51)            | 1,800×420×380     | 배송 상자만 표기     | [제품][tvstand]      |
| 침대 프레임 | IKEA MALM 높은침대프레임 150x200  | 1,660×2,090×1,000 | 배송 상자 합계 45.44 | [제품][bed]          |
| 매트리스    | IKEA VESTERÖY 150x200(204.506.43) | 1,500×2,000×200   | 압축 포장 32.35      | [제품][mattress]     |
| 장롱        | IKEA BRIMNES 3도어(104.079.28)    | 1,170×500×1,900   | 배송 상자 합계 83.50 | [제품][wardrobe]     |
| 서랍장      | IKEA STORKLINTA 6칸(706.275.50)   | 1,400×500×750     | 배송 상자 합계 70.58 | [영국 제품][drawers] |
| 책상        | IKEA MICKE(803.542.76)            | 1,050×500×750     | 배송 상자 31.70      | [제품][desk]         |
| 책장        | IKEA BILLY(005.220.47)            | 800×280×2,020     | 배송 상자 40.00      | [제품][bookcase]     |
| 냉장고      | LG M874GBB0M1S(4도어, 단종)       | 914×918×1,860     | 제품 158             | [제품][fridge]       |
| 김치냉장고  | LG K417W143(스탠드형)             | 750×801×1,797     | 제품 123             | [제품][kimchi]       |
| 식탁        | IKEA LISABO(803.657.17)           | 1,400×780×740     | 배송 상자 20.40      | [제품][table]        |
| 식탁의자    | IKEA LISABO(804.572.36)           | 460×510×800       | 배송 상자 6.02       | [제품][chair]        |
| 세탁기      | LG FX25WNC                        | 700×830×990       | 제품 93.0            | [제품][washer]       |
| 건조기      | LG RD20VNR                        | 700×824×990       | 제품 73.0            | [제품][dryer]        |

- **중량**: 이사 포장을 포함한 중량이 아니므로 `weightGrams`는 모두 `null`이다. 가구의 값은 새 제품 배송 상자의 중량이다.
- **포장 여유**: 근거가 없어 `paddingMm`은 모두 `null`이다.
- **TV**: 깊이 45.9mm를 46mm로 올렸다. 포장 외경은 페이지에 없다. 스탠드를 포함하면 1,449×218×900mm다.
- **침대 프레임**: 조립한 상태의 외경이다. 배송 상자 크기는 이사할 때 분해한 묶음과 같다고 볼 수 없어 분해 부품으로 넣지 않았다.
- **냉장고·김치냉장고**: 표기 치수가 손잡이와 경첩을 포함하는지는 페이지에서 확인하지 못했다.
- **서랍장**: 치수는 영국 제품 페이지에서 확인했다. [한국 서랍장 목록][drawers-kr]에도 같은 이름과 크기(140x50x75 cm)가 있으나 한국 상세 페이지는 열리지 않았다.
- **자세**: 눕혀도 된다는 근거를 찾은 제품이 없어 세운 자세(`wdh`, `dwh`)만 허용했다. 매트리스와 책장은 아래 [추정값](#추정값)으로 다른 자세도 허용한다. 매트리스는 바닥에 눕힌 상태가 이 자세다. 옆으로 세워 싣는지는 업체에 확인한다.
- **위에 올릴 수 있는 무게**: 확인하지 못해 모두 ‘모름’이다.

나머지 35종 가운데 9종은 아래 ‘검색용 추가 규격’에서 채웠다. 26종은 규격이 없어 직접 입력으로 연다. 피아노와 금고는 전문 운송 확인 대상으로 표시했다.

## 검색용 추가 규격

브랜드·용량·크기로 찾을 수 있게 추가한 48개다. 2026-12-24에 출처 페이지를 열어 세 치수가 모두 적혀 있는지 다시 대조했다. 우선 15종과 같은 기준(모델 하나의 본체 외경, 기본 자세만 허용, 포장 여유와 중량은 비움)을 쓴다. 매트리스와 장롱만 추정한 자세도 허용한다. 치수 순서는 가로×깊이×높이(mm)다.

| 품목                | 규격                                  | 모델                         | 외경            | 출처                                                                                                                   |
| ------------------- | ------------------------------------- | ---------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 소파                | 4인용, 긴 의자 포함                   | IKEA KIVIK 4인용소파+긴 의자 | 3,180×1,630×830 | [페이지](https://www.ikea.com/kr/ko/p/kivik-4-seat-sofa-with-chaise-longue-gunnared-blue-s49484826/)                   |
| TV                  | 55형, 스탠드 제외                     | 삼성 KQ55SH90AFXKR           | 1,226×40×709    | [페이지](https://www.samsung.com/sec/support/model/KQ55SH90AFXKR/)                                                     |
| TV                  | 65형, 스탠드 제외                     | 삼성 KQ65QF6AAFXKR           | 1,445×77×832    | [페이지](https://www.samsung.com/sec/support/model/KQ65QF6AAFXKR/)                                                     |
| TV                  | 75형, 스탠드 제외                     | LG 75QNED8MBEA               | 1,669×73×963    | [페이지](https://www.lge.co.kr/product/tvs/75qned8mbea-stand)                                                          |
| TV                  | 75형, 스탠드 제외                     | 삼성 KQ75QF6AAFXKR           | 1,669×77×958    | [페이지](https://www.samsung.com/sec/support/model/KQ75QF6AAFXKR/)                                                     |
| TV                  | 85형, 스탠드 제외                     | 삼성 KQ85QNH70AFXKR          | 1,901×27×1,087  | [페이지](https://www.samsung.com/sec/support/model/KQ85QNH70AFXKR/)                                                    |
| 안마의자            | 등받이를 세운 상태                    | LG MH67BR                    | 743×1,548×1,134 | [페이지](https://www.lge.co.kr/product/massage-chairs/mh67br)                                                          |
| 공기청정기          | 19.8㎡                                | LG AS065PWHA                 | 410×410×561     | [페이지](https://www.lge.co.kr/product/air-purifier/as065pwha)                                                         |
| 스탠드 에어컨       | 실내기                                | LG FQ17GU1ED2                | 350×295×1,840   | [페이지](https://www.lge.co.kr/product/air-conditioners/fq17gu1ed2)                                                    |
| 침대 프레임         | 퀸, 낮은 머리판, 조립 상태            | IKEA SLATTUM 150x200         | 1,540×2,060×850 | [페이지](https://www.ikea.com/kr/ko/p/slattum-upholstered-bed-frame-vissle-dark-grey-80571246/)                        |
| 매트리스            | 슈퍼싱글 110×200cm                    | 에이스침대 ROYAL ACE 70s SS  | 1,100×2,000×370 | [페이지](https://www.acebed.com/product/bed/mattress/view.do?detailsKey=24)                                            |
| 매트리스            | 더블 140×200cm                        | 에이스침대 ROYAL ACE 70s DD  | 1,400×2,000×370 | [페이지](https://www.acebed.com/product/bed/mattress/view.do?detailsKey=24)                                            |
| 매트리스            | 퀸 150×200cm, 두께 37cm               | 에이스침대 ROYAL ACE 70s LQ  | 1,500×2,000×370 | [페이지](https://www.acebed.com/product/bed/mattress/view.do?detailsKey=24)                                            |
| 매트리스            | 킹 167×207.5cm                        | 에이스침대 ROYAL ACE 70s K   | 1,670×2,075×370 | [페이지](https://www.acebed.com/product/bed/mattress/view.do?detailsKey=24)                                            |
| 매트리스            | 라지킹 180×207.5cm                    | 에이스침대 ROYAL ACE 70s LK1 | 1,800×2,075×370 | [페이지](https://www.acebed.com/product/bed/mattress/view.do?detailsKey=24)                                            |
| 매트리스            | 라지킹 200×207.5cm                    | 에이스침대 ROYAL ACE 70s LK2 | 2,000×2,075×370 | [페이지](https://www.acebed.com/product/bed/mattress/view.do?detailsKey=24)                                            |
| 장롱                | 긴옷장 한 칸, 폭 98cm                 | 리바트 뉴트 980 긴옷장       | 980×610×2,200   | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=160&ctrefitem=1&mcrefitem=5)               |
| 장롱                | 10자, 98cm 3통                        | 리바트 뉴트 3000 옷장세트    | 2,940×610×2,200 | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=160&ctrefitem=1&mcrefitem=5)               |
| 냉장고              | 4도어 871L                            | LG M876GBB231                | 914×918×1,860   | [페이지](https://www.lge.co.kr/product/refrigerators/m876gbb231)                                                       |
| 냉장고              | 4도어 628L, 깊이가 얕은 Fit & Max     | LG D646GBB021                | 914×709×1,860   | [페이지](https://www.lge.co.kr/product/refrigerators/d646gbb021)                                                       |
| 냉장고              | 4도어 640L, 키친핏 Max                | 삼성 RM70F63R2Z              | 912×697×1,853   | [페이지](https://www.samsung.com/sec/support/model/RM70F63R2Z/)                                                        |
| 냉장고              | 4도어 615L, 키친핏                    | 삼성 RF60DB9KF201            | 912×683×1,853   | [페이지](https://www.samsung.com/sec/support/model/RF60DB9KF201/)                                                      |
| 냉장고              | 양문형 832L                           | LG S834MEE111                | 913×913×1,790   | [페이지](https://www.lge.co.kr/product/refrigerators/s834mee111)                                                       |
| 냉장고              | 양문형 852L                           | 삼성 RS70F84N2Y              | 912×892×1,780   | [페이지](https://www.samsung.com/sec/support/model/RS70F84N2Y/)                                                        |
| 냉장고              | 2도어 333L                            | LG Q336MEE133                | 597×674×1,860   | [페이지](https://www.lge.co.kr/product/refrigerators/q336mee133)                                                       |
| 냉장고              | 1도어 409L, 키친핏                    | 삼성 RR40C7905AP             | 595×688×1,853   | [페이지](https://www.samsung.com/sec/support/model/RR40C7905AP/)                                                       |
| 냉장고              | 1도어 270L                            | 스메그 FAB28RDPP5            | 601×728×1,530   | [페이지](https://j-collection.co.kr/product/product_view.php?pseq=4495)                                                |
| 김치냉장고          | 4도어 490L                            | 삼성 RK70F49M1A              | 799×794×1,853   | [페이지](https://www.samsung.com/sec/support/model/RK70F49M1A/)                                                        |
| 김치냉장고          | 4도어 418L, 키친핏 Max                | 삼성 RK80F42C2A              | 799×697×1,853   | [페이지](https://www.samsung.com/sec/support/model/RK80F42C2A/)                                                        |
| 식탁                | 6인용 폭 220cm                        | IKEA MÖRBYLÅNGA 테이블       | 2,200×1,000×740 | [페이지](https://www.ikea.com/kr/ko/p/moerbylanga-table-oak-veneer-brown-stained-80365802/)                            |
| 전자레인지          | 23L                                   | 삼성 MS23C3535AW             | 489×374×275     | [페이지](https://www.samsung.com/sec/support/model/MS23C3535AW/)                                                       |
| 식기세척기          | 프리스탠딩 14인용                     | LG DFE6BGE                   | 598×600×845     | [페이지](https://www.lge.co.kr/product/dishwashers/dfe6bge)                                                            |
| 오븐                | 광파오븐 39L                          | LG ML39BW                    | 540×523×325     | [페이지](https://www.lge.co.kr/product/microwaves-and-ovens/ml39bw)                                                    |
| 오븐                | 광파오븐 32L                          | LG MLJ32ERS                  | 527×480×394     | [페이지](https://www.lge.co.kr/product/microwaves-and-ovens/mlj32ers)                                                  |
| 세탁기              | 드럼 25kg                             | 삼성 WF25CB8895BW            | 686×875×984     | [페이지](https://www.samsung.com/sec/support/model/WF25CB8895BW/)                                                      |
| 세탁기              | 세탁건조기 한 대, 세탁 25kg·건조 20kg | 삼성 WD90H25AHS              | 686×875×1,110   | [페이지](https://www.samsung.com/sec/support/model/WD90H25AHS/)                                                        |
| 건조기              | 22kg                                  | 삼성 DV90F22CDS              | 686×872×984     | [페이지](https://www.samsung.com/sec/support/model/DV90F22CDS/)                                                        |
| 일체형 세탁건조타워 | 워시타워 세탁 23kg·건조 21kg          | LG W2321EEAM                 | 700×830×1,890   | [페이지](https://www.lge.co.kr/product/all-in-one-laundry/w2321eeam-akor1)                                             |
| 일체형 세탁건조타워 | 원바디 세탁 25kg·건조 22kg            | 삼성 WH90F2522AAHS           | 686×875×1,890   | [페이지](https://www.samsung.com/sec/support/model/WH90F2522AAHS/)                                                     |
| 의류관리기          | 스타일러 3벌                          | LG SC3GBE50                  | 445×600×1,850   | [페이지](https://www.lge.co.kr/product/lg-styler/sc3gbe50)                                                             |
| 의류관리기          | 스타일러 5벌                          | LG SC5GMR80S                 | 600×620×1,965   | [페이지](https://www.lge.co.kr/product/lg-styler/sc5gmr80s)                                                            |
| 의류관리기          | 에어드레서 일반 용량                  | 삼성 DF18CB8700CR            | 445×595×1,960   | [페이지](https://www.samsung.com/sec/support/model/DF18CB8700CR/)                                                      |
| 의류관리기          | 에어드레서 대용량                     | 삼성 DF90H24R4D              | 595×595×1,960   | [페이지](https://www.samsung.com/sec/support/model/DF90H24R4D/)                                                        |
| 실외기              | 배관 커버 제외                        | LG FQ17GU1ED2 실외기         | 870×330×650     | [페이지](https://www.lge.co.kr/product/air-conditioners/fq17gu1ed2)                                                    |
| 박스                | 단프라 소형 박스                      | -                            | 480×345×345     | [페이지](https://p-market.co.kr/category/%EB%8B%A8%ED%94%84%EB%9D%BC%EA%B3%A8%ED%8C%90%EC%A7%80%EB%B0%95%EC%8A%A4/29/) |
| 박스                | 단프라 중형 박스                      | -                            | 600×410×470     | [페이지](https://p-market.co.kr/category/%EB%8B%A8%ED%94%84%EB%9D%BC%EA%B3%A8%ED%8C%90%EC%A7%80%EB%B0%95%EC%8A%A4/29/) |
| 박스                | 단프라 대형 박스                      | -                            | 700×450×500     | [페이지](https://p-market.co.kr/category/%EB%8B%A8%ED%94%84%EB%9D%BC%EA%B3%A8%ED%8C%90%EC%A7%80%EB%B0%95%EC%8A%A4/29/) |
| 박스                | 다이소 단프라 박스                    | -                            | 550×400×360     | [페이지](https://www.daisomall.co.kr/pd/pdr/SCR_PDR_0001?pdNo=10273381)                                                |

- **깊이**: 후면 핸들을 포함한 값과 뺀 값이 따로 있으면 큰 값을 썼다. LG 628L는 709mm(제외 698mm), 삼성 640L는 697mm(제외 683mm)다. 삼성 615L 페이지는 핸들 포함 여부를 적지 않았다.
- **TV**: 스탠드를 뺀 크기이고 소수점은 올림했다. 삼성 페이지의 포장 치수는 새 제품 상자여서 쓰지 않았다.
- **4인용 소파**: ㄱ자 소파의 최대 폭과 최대 깊이다. 실제보다 부피가 크게 계산된다.
- **10자 장롱**: 리바트 ‘3000 옷장세트’의 실제 폭은 2,940mm다. 98cm 3통으로 나눠 담는다. 아래 ‘장롱과 붙박이장’을 따른다.
- **키 큰 의류관리기**: 1,960mm 안팎이라 2.5톤의 가정한 문 높이 1,900mm를 넘는다.
- **에이스 매트리스**: 자료의 이름은 LK1(1,800mm), LK2(2,000mm)다. 둘 다 ‘라지킹’으로 찾는다. 매트리스 크기를 침대 프레임 외경으로 쓰지 않는다.
- **단프라 박스**: 플라스틱마켓은 ‘외측규격’으로 적었다. 다이소몰은 안쪽인지 바깥쪽인지 적지 않았고, 확인일에 품절이었다.

### 장롱과 붙박이장

높이 2,200mm인 장롱은 가정한 5톤 문 높이 2,170mm보다 높아, 세운 채로는 어떤 차량에도 실을 수 없었다. 그래서 한 통씩 나누고 눕히는 자세를 추정으로 허용했다.

| 규격                              | 한 통(가로×깊이×높이)              | 통 수 | 출처                        |
| --------------------------------- | ---------------------------------- | ----- | --------------------------- |
| 리바트 뉴트 2000·3000             | 980×610×2,200                      | 2·3   | 위 표의 리바트 페이지       |
| 한샘 바이엘 채널 여닫이 9·10·12자 | 900×630×2,202 또는 1,000×630×2,202 | 3·3·4 | [오늘의집][hanssem-hinged]  |
| 한샘 바이엘 슬라이딩 9·10·12자    | 900×696×2,202 또는 1,000×696×2,202 | 3·3·4 | [오늘의집][hanssem-sliding] |

- **높이와 깊이**: 상품 페이지의 값이다. 높이는 서라운딩(위쪽 마감재)을 뺀 220.2cm를 썼다.
- **통 폭과 통 수**: 한샘몰 상품 답변에서 몸통을 80·90·100cm 단위로 만든다고 확인했다. 9·10·12자를 몇 통으로 나누는지는 이 폭으로 **가정한 조합**이다. 실제 모듈 구성표와 다를 수 있다.
- **슬라이딩**: 문짝을 떼어 따로 싣는 경우는 계산하지 않는다. 깊이에 문짝이 들어 있다.
- **눕히는 자세(추정)**: [Maxmove 안내][maxmove-wardrobe]는 높은 옷장을 뒷면으로 눕히거나 분해해 싣는다고 적었다. 세워 실으라는 업체도 있어, 추정을 뺀 조건에서는 실을 차량이 없다고 알린다.
- **쌓지 않음**: 통 위에 다른 짐을 올려도 되는지 확인하지 못해 바닥에만 놓는다. 실제보다 큰 차량이 나올 수 있다.
- **몸통을 판으로 분해하는 경우**: 부피가 크게 줄지만 판 크기를 확인하지 못해 계산하지 않는다.

## 브랜드 제품 규격

삼성, LG, 딤채, 자코모, 에싸, 한샘, 일룸, 리바트, 시디즈의 제품 87개다. 2026-12-25에 제조사 페이지(리바트는 매장 안내 사이트)에서 세 치수를 읽었다. 일룸·한샘·시디즈처럼 크기가 그림에만 있는 제품은 그림의 치수를 읽었다. 모델 하나의 본체 외경이고, 기본 자세만 허용하며, 포장 여유와 중량은 비웠다.

| 품목          | 규격                                                            | 외경(mm)          | 출처                                                                                                       |
| ------------- | --------------------------------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------- |
| 소파          | 4인용 (예시: 자코모 베니)                                       | 2,950×1,100×920   | [페이지](https://www.jakomo.co.kr/goods/goods_view.php?goodsNo=1000947817)                                 |
| 소파          | 4인용 (예시: 자코모 브로스)                                     | 3,070×1,080×930   | [페이지](https://www.jakomo.co.kr/goods/goods_view.php?goodsNo=945770)                                     |
| 소파          | 3.5인용 (예시: 자코모 바스토)                                   | 2,650×1,000×920   | [페이지](https://www.jakomo.co.kr/goods/goods_view.php?goodsNo=1000951124)                                 |
| 소파          | 3인용 (예시: 자코모 플렉스)                                     | 2,040×920×850     | [페이지](https://www.jakomo.co.kr/goods/goods_view.php?goodsNo=1000947355)                                 |
| 소파          | 4인용, 낮은 등받이 (예시: 에싸 바크)                            | 2,980×980×680     | [페이지](https://www.essasofa.co.kr/goods/goods_view.php?goodsNo=1000010988)                               |
| 소파          | 4인용 (예시: 에싸 브리드 컴팩트)                                | 2,900×1,150×970   | [페이지](https://www.essasofa.co.kr/goods/goods_view.php?goodsNo=1000009928)                               |
| 소파          | 4인용 (예시: 에싸 오아후)                                       | 3,280×1,220×970   | [페이지](https://www.essasofa.co.kr/goods/goods_view.php?goodsNo=1000006553)                               |
| 소파          | 4인용 (예시: 에싸 트리움)                                       | 3,200×1,170×970   | [페이지](https://www.essasofa.co.kr/goods/goods_view.php?goodsNo=1000009944)                               |
| 소파          | 3.5인용, 낮은 등받이 (예시: 에싸 하바나)                        | 2,700×1,160×670   | [페이지](https://www.essasofa.co.kr/goods/goods_view.php?goodsNo=1000012048)                               |
| 소파          | 3인용, 낮은 등받이 (예시: 에싸 코르티나)                        | 2,100×980×700     | [페이지](https://www.essasofa.co.kr/goods/goods_view.php?goodsNo=1000010750)                               |
| 소파          | 4인용 (예시: 한샘 엠마 컴포트)                                  | 2,680×950×890     | [페이지](https://store.hanssem.com/goods/799220)                                                           |
| 소파          | 3인용 (예시: 한샘 엠마 컴포트)                                  | 2,000×950×890     | [페이지](https://store.hanssem.com/goods/799220)                                                           |
| 소파          | 4인용 (예시: 일룸 밴쿠버)                                       | 2,880×890×820     | [페이지](https://www.iloom.com/product/detail.do?productCd=HCS884)                                         |
| 소파          | 3인용 (예시: 일룸 밴쿠버)                                       | 2,140×890×820     | [페이지](https://www.iloom.com/product/detail.do?productCd=HCS883)                                         |
| 소파          | 4인용 (예시: 리바트 모어시트)                                   | 2,770×1,010×870   | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11666&ctrefitem=1&mcrefitem=1) |
| 소파          | 3인용 (예시: 리바트 모어시트)                                   | 2,260×1,010×870   | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11666&ctrefitem=1&mcrefitem=1) |
| 소파          | 4인용, 낮은 등받이 (예시: 리바트 플리츠)                        | 3,000×930×700     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11649&ctrefitem=1&mcrefitem=1) |
| 소파          | 3인용 (예시: 리바트 아르베)                                     | 2,140×960×780     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11214&ctrefitem=1&mcrefitem=1) |
| 소파          | 4인용 리클라이너 (예시: 리바트 카모아)                          | 2,950×1,125×760   | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11539&ctrefitem=1&mcrefitem=1) |
| TV            | 65형, 스탠드 포함 (예시: LG OLED65C5ENA)                        | 1,441×230×880     | [페이지](https://www.lge.co.kr/product/tvs/oled65c5ena-stand)                                              |
| TV            | 77형, 스탠드 제외 (예시: LG OLED77B6BNA)                        | 1,719×51×989      | [페이지](https://www.lge.co.kr/product/tvs/oled77b6bna-stand)                                              |
| TV            | 77형, 스탠드 포함 (예시: LG OLED77B6BNA)                        | 1,719×268×1,057   | [페이지](https://www.lge.co.kr/product/tvs/oled77b6bna-stand)                                              |
| TV            | 27형, 이동식 스탠드 포함 (예시: 삼성 무빙스타일 KU27LSFM7AXXKR) | 629×409×1,273     | [페이지](https://www.samsung.com/sec/support/model/KU27LSFM7AXXKR/)                                        |
| 거실장        | 폭 220cm (예시: 일룸 로타)                                      | 2,200×433×338     | [페이지](https://www.iloom.com/product/detail.do?productCd=HP62Y222E)                                      |
| 거실장        | 폭 211cm (예시: 리바트 포스)                                    | 2,110×398×495     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11393&ctrefitem=1&mcrefitem=3) |
| 거실장        | 폭 209cm (예시: 리바트 엘리시안)                                | 2,087×395×485     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=93&ctrefitem=1&mcrefitem=3)    |
| 공기청정기    | 원통형, 높이 110cm (예시: LG 퓨리케어 360˚ M7 AS356NSMAM)       | 377×377×1,100     | [페이지](https://www.lge.co.kr/product/air-purifier/as356nsmam)                                            |
| 공기청정기    | 원통형, 높이 51cm (예시: LG 퓨리케어 360˚ Hit AS186HWWA)        | 315×315×511       | [페이지](https://www.lge.co.kr/product/air-purifier/as186hwwa)                                             |
| 공기청정기    | 높이 107cm (예시: 삼성 AP90H10163EDD)                           | 320×320×1,070     | [페이지](https://www.samsung.com/sec/support/model/AP90H10163EDD/)                                         |
| 공기청정기    | 높이 78cm (예시: 삼성 AP70F06103RVD)                            | 360×318×783       | [페이지](https://www.samsung.com/sec/support/model/AP70F06103RVD/)                                         |
| 제습기        | 높이 65cm (예시: 삼성 AY18CG7500GGD)                            | 420×220×652       | [페이지](https://www.samsung.com/sec/support/model/AY18CG7500GGD/)                                         |
| 무선청소기    | 높이 110cm (예시: LG 코드제로 A9 AI958WA)                       | 300×245×1,100     | [페이지](https://www.lge.co.kr/product/vacuum-cleaners/ai958wa)                                            |
| 무선청소기    | 높이 112cm (예시: LG 코드제로 A7 A720HC)                        | 250×260×1,120     | [페이지](https://www.lge.co.kr/product/vacuum-cleaners/a720hc)                                             |
| 침대 프레임   | 퀸·킹 겸용, 조립 상태 (예시: 한샘 포엠 호텔침대)                | 1,650×2,147×912   | [페이지](https://store.hanssem.com/goods/724128)                                                           |
| 침대 프레임   | 슈퍼싱글, 조립 상태 (예시: 한샘 포엠 호텔침대)                  | 1,160×2,147×912   | [페이지](https://store.hanssem.com/goods/724128)                                                           |
| 침대 프레임   | 퀸, 조립 상태 (예시: 일룸 바젤)                                 | 1,541×2,170×1,101 | [페이지](https://www.iloom.com/product/detail.do?productCd=HBA501501)                                      |
| 침대 프레임   | 라지킹, 조립 상태 (예시: 리바트 레브)                           | 1,740×2,227×1,050 | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=112&ctrefitem=1&mcrefitem=4)   |
| 침대 프레임   | 퀸, 조립 상태 (예시: 리바트 레브)                               | 1,540×2,154×1,050 | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=112&ctrefitem=1&mcrefitem=4)   |
| 침대 프레임   | 슈퍼싱글, 조립 상태 (예시: 리바트 레브)                         | 1,140×2,154×1,050 | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=112&ctrefitem=1&mcrefitem=4)   |
| 서랍장        | 3단, 폭 80cm (예시: 한샘 포엠)                                  | 800×500×758       | [페이지](https://store.hanssem.com/goods/724128)                                                           |
| 서랍장        | 5단, 폭 80cm (예시: 한샘 포엠)                                  | 800×500×1,238     | [페이지](https://store.hanssem.com/goods/724128)                                                           |
| 서랍장        | 4단, 폭 80cm (예시: 일룸 토넷)                                  | 800×516×1,038     | [페이지](https://www.iloom.com/product/detail.do?productCd=IPP80BW01A)                                     |
| 서랍장        | 3단, 폭 80cm (예시: 리바트 버밀리온)                            | 800×505×747       | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11455&ctrefitem=1&mcrefitem=6) |
| 서랍장        | 와이드, 폭 120cm (예시: 리바트 버밀리온)                        | 1,200×505×747     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11455&ctrefitem=1&mcrefitem=6) |
| 서랍장        | 5단, 폭 76cm (예시: 리바트 모뜨)                                | 764×500×1,173     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11663&ctrefitem=1&mcrefitem=6) |
| 화장대        | 거울 포함, 폭 80cm (예시: 한샘 포엠)                            | 796×500×1,358     | [페이지](https://store.hanssem.com/goods/724128)                                                           |
| 화장대        | 수납형, 폭 80cm (예시: 일룸 미엘)                               | 800×450×1,086     | [페이지](https://www.iloom.com/product/detail.do?productCd=HD910841)                                       |
| 화장대        | 수납형, 폭 83cm (예시: 리바트 엘로이)                           | 828×495×761       | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=164&ctrefitem=1&mcrefitem=6)   |
| 책상          | 폭 140cm (예시: 일룸 로이)                                      | 1,400×740×719     | [페이지](https://www.iloom.com/product/detail.do?productCd=HSOD140)                                        |
| 책상          | 5단 책장 포함, 폭 145cm (예시: 일룸 로이 책상세트)              | 1,447×1,030×1,706 | [페이지](https://www.iloom.com/product/detail.do?productCd=HSO145AN)                                       |
| 책상          | 6단 책장 포함, 폭 120cm (예시: 일룸 로이 책상세트)              | 1,200×1,030×2,038 | [페이지](https://www.iloom.com/product/detail.do?productCd=HSO126AN)                                       |
| 책상          | 4단 책장 포함, 폭 120cm (예시: 일룸 링키플러스 책상세트)        | 1,200×770×1,800   | [페이지](https://www.iloom.com/product/detail.do?productCd=HSK124BA)                                       |
| 책상          | 책장 포함, 폭 120cm (예시: 리바트 뉴 루디 책상세트)             | 1,200×750×1,810   | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=173&ctrefitem=1&mcrefitem=7)   |
| 책상          | 폭 140cm (예시: 리바트 코이)                                    | 1,400×747×720     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=172&ctrefitem=1&mcrefitem=7)   |
| 책상          | 높이 조절, 폭 140cm (예시: 리바트 뉴 듀얼 모션데스크)           | 1,400×750×718     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=185&ctrefitem=1&mcrefitem=7)   |
| 책상          | 폭 120cm (예시: 리바트 오브제)                                  | 1,200×700×730     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=186&ctrefitem=1&mcrefitem=7)   |
| 사무용 의자   | 머리받침 포함 (예시: 시디즈 T50)                                | 680×640×1,200     | [페이지](https://kr.sidiz.com/products/t50-2)                                                              |
| 사무용 의자   | 머리받침 포함 (예시: 시디즈 T80)                                | 675×635×1,260     | [페이지](https://kr.sidiz.com/products/t80)                                                                |
| 사무용 의자   | 머리받침 포함 (예시: 시디즈 T20)                                | 660×605×1,170     | [페이지](https://kr.sidiz.com/products/t20)                                                                |
| 책장          | 5단, 폭 80cm (예시: 한샘 샘)                                    | 800×285×1,959     | [페이지](https://store.hanssem.com/goods/37963)                                                            |
| 옷장          | 폭 80cm (예시: 일룸 테일러 기본장)                              | 800×601×2,000     | [페이지](https://www.iloom.com/product/detail.do?productCd=IFW0021B)                                       |
| 옷장          | 2단 서랍, 폭 80cm (예시: 일룸 테일러 서랍옷장)                  | 800×601×2,000     | [페이지](https://www.iloom.com/product/detail.do?productCd=IFW0024B)                                       |
| 옷장          | 3단 서랍, 폭 80cm (예시: 일룸 테일러 서랍옷장)                  | 800×601×2,000     | [페이지](https://www.iloom.com/product/detail.do?productCd=IFW0025B)                                       |
| 창문형 에어컨 | 높이 75cm, 깊이 29cm (예시: 삼성 AW06C7155GWA)                  | 402×288×750       | [페이지](https://www.samsung.com/sec/support/model/AW06C7155GWA/)                                          |
| 냉장고        | 4도어, 높이 183cm (예시: 삼성 RM70F90M1ZD)                      | 912×922×1,830     | [페이지](https://www.samsung.com/sec/support/model/RM70F90M1ZD/)                                           |
| 냉장고        | 양문형, 높이 178cm (예시: 삼성 RS84DB5002CW)                    | 912×892×1,780     | [페이지](https://www.samsung.com/sec/support/model/RS84DB5002CW/)                                          |
| 김치냉장고    | 스탠드형, Fit & Max (예시: LG Z386MEE241)                       | 697×696×1,860     | [페이지](https://www.lge.co.kr/product/kimchi-refrigerators/z386mee241)                                    |
| 김치냉장고    | 스탠드형, 폭 67cm (예시: LG Z330MEEF11)                         | 666×737×1,787     | [페이지](https://www.lge.co.kr/product/kimchi-refrigerators/z330meef11)                                    |
| 김치냉장고    | 뚜껑형 221L (예시: 딤채 DDLP22ATWNS2)                           | 1,040×600×910     | [페이지](https://www.winiadimchae.com/product/x/16/)                                                       |
| 김치냉장고    | 뚜껑형 200L (예시: 딤채 뚜껑형 200L)                            | 1,040×600×850     | [페이지](https://www.winiadimchae.com/product/x/19/)                                                       |
| 김치냉장고    | 뚜껑형 153L (예시: 딤채 뚜껑형 153L)                            | 940×600×790       | [페이지](https://www.winiadimchae.com/product/x/24/)                                                       |
| 김치냉장고    | 뚜껑형 120L (예시: 딤채 뚜껑형 120L)                            | 690×580×850       | [페이지](https://www.winiadimchae.com/product/x/26/)                                                       |
| 식탁          | 폭 170cm (예시: 일룸 모리니)                                    | 1,700×850×740     | [페이지](https://www.iloom.com/product/detail.do?productCd=HT70Y17EL)                                      |
| 식탁          | 4인용 세라믹 (예시: 리바트 이니스 내추럴)                       | 1,600×900×750     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11395&ctrefitem=1&mcrefitem=2) |
| 식탁          | 6인용 세라믹 (예시: 리바트 이니스 내추럴)                       | 1,800×900×750     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11395&ctrefitem=1&mcrefitem=2) |
| 식탁          | 4인용 (예시: 리바트 레티)                                       | 1,410×810×752     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=45&ctrefitem=1&mcrefitem=2)    |
| 식탁          | 6인용 (예시: 리바트 레티)                                       | 1,810×860×752     | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=45&ctrefitem=1&mcrefitem=2)    |
| 식탁의자      | 1인용 (예시: 리바트 이니스 내추럴)                              | 470×545×790       | [페이지](https://livart.bx-smart-kiosk.com/livart_m/productInfo.do?prefitem=11395&ctrefitem=1&mcrefitem=2) |
| 식기세척기    | 14인용, 프리스탠딩 (예시: LG DFE5BGE)                           | 598×600×845       | [페이지](https://www.lge.co.kr/product/dishwashers/dfe5bge)                                                |
| 정수기        | 냉온정 (예시: LG WD520VCT)                                      | 168×400×398       | [페이지](https://www.lge.co.kr/product/water-purifiers/wd520vct)                                           |
| 정수기        | 냉온정, 상하좌우 출수 (예시: LG WD525ACB)                       | 170×419×550       | [페이지](https://www.lge.co.kr/product/water-purifiers/wd525acb)                                           |
| 정수기        | 얼음정수기 (예시: LG WD721RE)                                   | 240×465×497       | [페이지](https://www.lge.co.kr/product/water-purifiers/wd721re)                                            |
| 세탁기        | 통돌이 (예시: 삼성 통버블 WA19CG6745BV)                         | 637×701×1,093     | [페이지](https://www.samsung.com/sec/support/model/WA19CG6745BV/)                                          |
| 세탁기        | 드럼, 폭 69cm (예시: 삼성 WF24CB8850BE)                         | 686×850×984       | [페이지](https://www.samsung.com/sec/support/model/WF24CB8850BE/)                                          |
| 세탁기        | 드럼, 폭 70cm (예시: LG 트롬 FG21ENR)                           | 700×770×990       | [페이지](https://www.lge.co.kr/product/washing-machines/fg21enr)                                           |
| 세탁기        | 미니 드럼 8kg (예시: LG 꼬망스 F8WVR)                           | 600×475×850       | [페이지](https://www.lge.co.kr/product/washing-machines/f8wvr)                                             |
| 의류관리기    | 5벌 + 바지 1벌, 스티머 포함 (예시: LG 스타일러 SC5MBR82S)       | 600×620×1,965     | [페이지](https://www.lge.co.kr/product/lg-styler/sc5mbr82s)                                                |

넣지 않은 후보:

- **LG T873MEE111 냉장고**: 문 구성을 페이지에서 확인하지 못했다.
- **리바트 네르하 3000 슬라이딩장**: 몇 통으로 나뉘는지 확인하지 못했다.
- **자코모 아그네스·달리아**: 검색 요약으로만 크기를 봤다.
- **에싸 파비아 코너**: ㄱ자라 좌우 대칭인 모양 규칙으로 그릴 수 없다.
- **코웨이, 리바트몰**: robots.txt가 자동 수집을 막아 쓰지 않았다. **쿠쿠**는 접근이 거부됐다.

## 2차 추가 품목 규격

2026-12-25에 추가한 22종 가운데 9종의 규격 11개다. IKEA 한국 제품 페이지에서 세 치수를 읽었다. 모델 하나의 본체 외경이고, 기본 자세만 허용하며, 포장 여유와 중량은 비웠다.

| 품목          | 모델          | 외경(mm)      | 출처                                                                                                                  |
| ------------- | ------------- | ------------- | --------------------------------------------------------------------------------------------------------------------- |
| 사이드 테이블 | IKEA LACK     | 550×550×450   | [페이지](https://www.ikea.com/kr/ko/p/lack-side-table-white-10449909/)                                                |
| 수납장        | IKEA TROTTEN  | 700×350×1,100 | [페이지](https://www.ikea.com/kr/ko/p/trotten-cabinet-with-doors-white-90474773/)                                     |
| 수납장        | IKEA BAGGEBO  | 500×300×800   | [페이지](https://www.ikea.com/kr/ko/p/baggebo-cabinet-with-door-white-70483882/)                                      |
| 벽선반        | IKEA LACK     | 1,100×260×50  | [페이지](https://www.ikea.com/kr/ko/p/lack-wall-shelf-white-70282181/)                                                |
| 수납 벤치     | IKEA PERJOHAN | 1,000×280×450 | [페이지](https://www.ikea.com/kr/ko/p/perjohan-bench-with-storage-pine-20501317/)                                     |
| 수납 벤치     | IKEA KALLSÖ   | 800×380×560   | [페이지](https://www.ikea.com/kr/ko/p/kallsoe-storage-bench-grey-10599324/)                                           |
| 액자          | IKEA RÖDALM   | 630×30×930    | [페이지](https://www.ikea.com/kr/ko/p/roedalm-frame-black-90550111/)                                                  |
| 아일랜드 식탁 | IKEA VADHOLMA | 1,260×790×900 | [페이지](https://www.ikea.com/kr/ko/p/vadholma-kitchen-island-black-oak-80359189/)                                    |
| 바 스툴       | IKEA FRANKLIN | 500×440×950   | [페이지](https://www.ikea.com/kr/ko/p/franklin-bar-stool-with-backrest-foldable-counter-height-white-white-10404878/) |
| 휴지통        | IKEA KNÖCKLA  | 380×270×435   | [페이지](https://www.ikea.com/kr/ko/p/knoeckla-pedal-bin-dark-grey-70514096/)                                         |
| 쇼케이스      | IKEA MILSBO   | 730×420×1,750 | [페이지](https://www.ikea.com/kr/ko/p/milsbo-glass-door-cabinet-white-10396425/)                                      |

나머지 13종(콘솔, 히터, 프로젝터 스크린, 스피커, 블라인드, 파티션, 반려동물 집, 프린터, 악기 케이스, 틈새 수납장, 진열 테이블, 카운터, 진열대)은 국내 제품 페이지에서 크기를 확인하지 못했다. `size-presets.ts`에 참고 크기로 넣었고 화면에서도 확인한 규격이 아니라고 알린다. 신뢰도는 낮다.

## 트럭 겉모습

2026-12-24에 확인했다. 3D 표시용이며 추천과 배치 계산에는 쓰지 않는다. 치수는 `client/scene/truck-shape.ts`에 있다.

| 등급  | 참고 차량              | 참고한 전장 / 축간거리 | 겉모습 특징                                              | 자료                                                            |
| ----- | ---------------------- | ---------------------- | -------------------------------------------------------- | --------------------------------------------------------------- |
| 1톤   | 현대 포터Ⅱ 내장탑차    | 5,170 / 2,640mm        | 앞유리가 누운 짧은 코, 앞바퀴보다 작은 뒷바퀴            | [포터Ⅱ 특장차 카탈로그][porter-look]                            |
| 2.5톤 | 현대 마이티 내장탑차   | 6,570 / 3,600mm        | 곧은 앞면, 검은 그릴 판, 팔 달린 거울, 큰 스포일러       | [마이티 카탈로그][mighty-look], [2.5톤 탑차 사진][mighty-photo] |
| 5톤   | 현대 메가트럭 와이드캡 | 8,625 / 5,005mm        | 높고 평평한 캡, 검은 차양, 두 칸 그릴, 발판, 측면 보호대 | [메가트럭 사진][mega-photo], [파비스 제원][pavise-look]         |

- 메가트럭 탑차의 제원을 찾지 못해 5톤 전장과 축간거리는 파비스 5.5톤 카고 크레인용 차량의 값을 참고했다. 5톤 바퀴 크기와 적재함 바닥 높이는 사진을 보고 정한 값이다.
- 제조사 로고와 차명은 넣지 않는다.

[porter-look]: https://www.hyundai.com/contents/repn-car/catalog/porter2-special-catalog.pdf
[mighty-look]: https://www.hyundai.com/ccontents/carmng/CP00000003/mighty-2026-05-catalog.pdf
[mighty-photo]: https://commons.wikimedia.org/wiki/File%3A0_Hyundai_Mighty_1.jpg
[mega-photo]: https://commons.wikimedia.org/wiki/File%3AHyundai_Mega_Truck_Wide_Cab_Front_Side.jpg
[pavise-look]: https://www.carnoon.co.kr/newcar/vehicle/11003-117102
[hanssem-hinged]: https://store.ohou.se/goods/1280792
[hanssem-sliding]: https://store.ohou.se/goods/195186
[maxmove-wardrobe]: https://maxmove.com/en/transport/kleiderschrank

### 확인하지 못해 넣지 않은 후보

| 후보                                     | 이유                                                                                      |
| ---------------------------------------- | ----------------------------------------------------------------------------------------- |
| 쿠쿠·린나이·발뮤다·다이슨 소형 가전      | 제조사 페이지에서 치수를 확인하지 못함. 카드 없이 박스로 안내                             |
| 밀레·보쉬 세탁기와 식기세척기            | 한국 공식 페이지가 열리지 않거나 치수가 없음                                              |
| 삼성 프리스탠딩 식기세척기               | 제품 페이지에서 본체 외경을 찾지 못함                                                     |
| 빌트인 식기세척기·인덕션·가스레인지·오븐 | 설치 가전이라 별도 운송 확인으로 안내. LG DUE6BGE(598×567×815)는 확인했으나 등록하지 않음 |
| 통돌이 세탁기                            | 치수를 확인한 제품 없음                                                                   |
| 킹·슈퍼싱글 침대 프레임                  | 외경을 확인한 제품 없음                                                                   |
| ㄱ자가 아닌 4인용 소파                   | 제조사 페이지에서 세 치수를 확인하지 못함                                                 |
| 이사업체 바구니                          | 이사업체가 쓰는 제품의 외경을 확인하지 못함                                               |

## 대표 박스

[Packlinx 안내][packlinx]에 적힌 외경이다. 판매처 안내 한 곳의 값이며 제조사마다 ±20mm 차이가 있다고 한다. 이사업체의 표준 규격으로 단정하지 않는다.

| 박스   | 외경        |
| ------ | ----------- |
| 소형   | 310×210×220 |
| 중형   | 420×300×300 |
| 대형   | 480×370×360 |
| 특대형 | 600×430×400 |

[박스포유][box4u]의 5호(600×400×450), 6호(600×410×470), 7호(700×450×500)는 외경인지 내경인지 적혀 있지 않아 넣지 않았다.

### 이사업체에서 많이 쓰는 크기

박스를 고를 때 먼저 보여 주는 3종이다(`domain/box-groups.ts`). 2026-12-25에 확인했다. 치수는 이미 등록한 판매처의 바깥 크기를 쓰고, 아래 안내는 어떤 크기를 앞에 둘지 고르는 근거로만 쓴다. 이사업체가 직접 확인해 준 값이 아니므로 화면에서도 업체마다 다르다고 알린다. 신뢰도는 중간이다.

| 앞에 둔 박스     | 등록한 외경 | 근거                                                                                                                           |
| ---------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 단프라 중형 박스 | 600×410×470 | [대여 업체][rental] 중박스 610×420×480, “일반 가정 이사에서 가장 많이 사용하는 기본 사이즈”. [박스포유][box4u] 6호와 같은 크기 |
| 단프라 대형 박스 | 700×450×500 | [대여 업체][rental] 대박스 710×510×460. [박스포유][box4u] 7호와 같은 크기                                                      |
| 이사 바구니 83L  | 725×470×330 | [대여 업체][rental] 이사바구니 외경 725×470×330과 같다                                                                         |

### 플라스틱 상자

판매처가 적은 바깥 크기다. 플라스틱마켓은 이 바구니를 ‘농수산물운반상자’로 분류한다. 이사업체의 표준 규격으로 단정하지 않는다.

| 상자                     | 외경        | 출처                                                                                 |
| ------------------------ | ----------- | ------------------------------------------------------------------------------------ |
| 단프라 의류(A형 11호)    | 900×500×400 | [플라스틱마켓](https://p-market.co.kr/product/list.html?cate_no=29)                  |
| 플라스틱 상자 48L        | 520×360×320 | [사각상자 2호](https://p-market.co.kr/product/list.html?cate_no=28)                  |
| 플라스틱 상자 56L        | 600×450×298 | [운반상자 1호](https://p-market.co.kr/product/detail.html?product_no=63)             |
| 이사 바구니 83L          | 725×470×330 | [특대A](https://p-market.co.kr/product/detail.html?product_no=73)                    |
| 플라스틱 상자 136L       | 825×575×420 | [운반특대 3호A](https://p-market.co.kr/product/detail.html?product_no=76)            |
| 리빙박스 65L(뚜껑 포함)  | 570×390×420 | [IKEA SAMLA](https://www.ikea.com/kr/ko/p/samla-box-with-lid-transparent-s59440766/) |
| 리빙박스 130L(뚜껑 포함) | 790×570×430 | [IKEA SAMLA](https://www.ikea.com/kr/ko/p/samla-box-with-lid-transparent-s09440820/) |

추가한 품목 26종의 크기와 근거 구분은 [3D 에셋 목록](./moving-truck-asset-catalog.md)에 있다.

## 추정값

이사업체의 답을 받기 전까지 쓰는 값이다. 화면에 추정값이라고 표시하고, 추정 없이 보수적으로 한 번 더 계산한 결과도 보여준다. 값은 `domain/estimates.ts`에 있다.

| 값             | 넣은 값                                                                          | 근거와 가정                                                                                                                                 | 신뢰도 |
| -------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 박스 무게      | 기본 15kg, 보수값 20kg                                                           | [용달이사 참 잘하는집][yongcham]은 15kg을 넘지 말라고, [Packlinx][packlinx]는 15~20kg을 권한다. 평균이 아니라 권장 상한이다                 | 중간   |
| 박스 적층 단수 | 쌓은 높이 1.5m까지. 소형 6단, 중형 5단, 대형 4단, 특대형 3단. 나머지도 같은 계산 | Packlinx는 같은 높이 박스를 천장까지 쌓을 수 있다고 하지만 단수는 적지 않았다. 1.5m는 가정이다. 같은 규격끼리, 개당 20kg 이하일 때만 쌓는다 | 낮음   |
| 매트리스 자세  | 옆면을 바닥에 대고 세우기 허용                                                   | [PODS][pods]와 [U-Pack][upack]이 옆으로 세워 벽에 붙이라고 안내한다. **메모리폼과 하이브리드는 눕혀 실으라고 한다**                         | 중간   |
| 책장 자세      | 옆면이나 뒷면을 바닥에 대고 눕히기 허용                                          | [Miracle Movers][miracle]가 옆이나 뒤로 눕혀 옮기라고 안내한다                                                                              | 중간   |

자세를 안내한 곳은 모두 미국 업체다. 사용자가 짐 수정 화면에서 자세를 끄면 추정한 자세도 쓰지 않는다. 크기만 고치면 추정 표시를 유지하고, 자세를 껐다가 다시 켜면 사용자가 확인한 자세로 본다.

아직 넣지 않은 값은 다음과 같다.

| 값                   | 찾은 자료                     | 넣지 않은 이유                                                 |
| -------------------- | ----------------------------- | -------------------------------------------------------------- |
| 품목 중량, 포장 여유 | 제품 중량과 새 제품 배송 상자 | 이사 포장을 반영한 값이 아님                                   |
| 침대 프레임 분해     | 배송 상자 크기                | 이사할 때 분해한 묶음의 크기가 아님. 조립한 크기로 계산해 커짐 |

## 업체에 확인할 질문

1. 2.5톤과 5톤 사이의 짐은 어떻게 배차하나요? 3.5톤 1대나 1톤 3대도 쓰나요?
2. 1톤·2.5톤·5톤마다 주로 쓰는 탑차의 모델과 연식은 무엇인가요?
3. 그 차량의 적재함 안쪽 길이·폭·높이는 얼마인가요?
4. 후문을 열었을 때 실제로 통과할 수 있는 폭과 높이는 얼마인가요?
5. 적재함 안에 단차, 휠하우스, 고정 장비가 있나요? 있다면 크기는 얼마인가요?
6. 자동차등록증의 최대적재량은 얼마인가요?
7. 이사 박스(바구니 포함)의 바깥 치수는 얼마인가요?
8. 짐을 채운 박스 하나는 보통 몇 kg이고, 무거우면 몇 kg인가요?
9. 박스를 몇 단까지 쌓나요? 몇 kg을 넘으면 단수를 줄이나요?
10. 가구와 가전을 포장하면 가로·깊이·높이가 각각 얼마나 늘어나나요?
11. 매트리스, 소파, 식탁, TV는 어떤 자세로 싣나요? 침대와 장롱은 어떻게 분해하나요?

[rental]: https://m.blog.naver.com/max5082/224227521246
[porter]: https://www.hyundai.com/kr/ko/vehicles/porter2-special/20my/specifications.html
[bongo]: https://www.kia.com/kr/vehicles/bongo3-frozen/specification/bongo3-built
[st1]: https://www.hyundai.com/contents/repn-car/catalog/st1-catalog.pdf
[mighty]: https://www.hyundai.com/ccontents/carmng/CP00000003/mighty-2026-05-catalog.pdf
[used5t]: https://m.blog.naver.com/truck4848/222941178765
[sendy]: https://sendy.ai/contents/truck-guide/5%ED%86%A4?truckType=%ED%83%91%EC%B0%A8
[hankook]: https://www.18008880.co.kr/bbs/content.php?co_id=csize
[sendy-box]: https://sendy.ai/blog/%ED%83%91%EC%B0%A8-%EC%9C%99%EB%B0%94%EB%94%94-%EC%A0%81%EC%9E%AC%ED%95%A8-%ED%81%AC%EA%B8%B0
[gongyoung]: http://010-8950-5500.com/bbs/content.php?co_id=page402
[easy]: http://www.1533-9241.com/page/page54
[firstclass]: http://efirstclass.co.kr/logistics/road_freight_data
[letsgo]: https://www.1833-7624.com/carinfo/482
[repackify]: https://www.repackify.com/resources/freight/dimensions
[tata]: https://www.tata-daewoo.com/product/special1_2
[pavise]: https://www.hyundai.com/ccontents/carmng/CP00000304/pavise-catalog.pdf
[sofa]: https://www.ikea.com/kr/ko/p/kivik-3-seat-sofa-gunnared-blue-s69484873/
[tv]: https://www.lge.co.kr/product/tvs/oled65b6hna-stand
[tvstand]: https://www.ikea.com/kr/ko/p/besta-tv-bench-with-doors-white-selsviken-high-gloss-white-s09299251/
[bed]: https://www.ikea.com/kr/ko/p/malm-bed-frame-high-white-s89005264/
[mattress]: https://www.ikea.com/kr/ko/p/vesteroey-pocket-sprung-mattress-firm-light-blue-20450643/
[wardrobe]: https://www.ikea.com/kr/ko/p/brimnes-wardrobe-with-3-doors-white-10407928/
[drawers]: https://www.ikea.com/gb/en/p/storklinta-chest-of-6-drawers-white-70627550/
[drawers-kr]: https://www.ikea.com/kr/ko/cat/chests-of-drawers-10451/
[desk]: https://www.ikea.com/kr/ko/p/micke-desk-white-80354276/
[bookcase]: https://www.ikea.com/kr/ko/p/billy-bookcase-white-00522047/
[fridge]: https://www.lge.co.kr/product/refrigerators/m874gbb0m1s?modelId=MD10238826&pdpType=PURCHASE
[kimchi]: https://www.lge.co.kr/product/kimchi-refrigerators/k417w143?modelId=MD10014834&pdpType=PURCHASE
[table]: https://www.ikea.com/kr/ko/p/lisabo-table-ash-veneer-80365717/
[chair]: https://www.ikea.com/kr/ko/p/lisabo-chair-ash-80457236/
[washer]: https://www.lge.co.kr/product/washing-machines/fx25wnc
[dryer]: https://www.lge.co.kr/product/dryers/rd20vnr
[yongcham]: https://xn--oo5bs5h.com/tips/?idx=54
[pods]: https://www.pods.com/blog/moving-a-mattress
[upack]: https://www.upack.com/articles/how-to-move-beds-and-mattresses
[miracle]: https://www.miraclemoversfla.com/moving-bookshelves-and-bookcases-without-damage/
[packlinx]: https://www.packlinx.com/guides/%EC%9D%B4%EC%82%AC%EB%B0%95%EC%8A%A4-%EC%82%AC%EC%9D%B4%EC%A6%88-%EA%B7%9C%EA%B2%A9
[box4u]: https://blog.box4u.co.kr/%EC%9D%B4%EC%82%AC%EB%B0%95%EC%8A%A4-%ED%81%AC%EA%B8%B0%EC%B6%94%EC%B2%9C
