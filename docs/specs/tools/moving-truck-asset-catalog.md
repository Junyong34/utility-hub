# 이삿짐 톤수 계산기 3D 에셋 목록

기준일: 2026-12-24. 품목 76종(기존 50종, 추가 26종)과 박스 규격 15종(기존 8종, 추가 7종)의 3D 모양과 색상을 관리한다.

## 관리 방법

값의 원본은 코드다. 품목이나 모양을 바꾸면 이 문서의 표도 함께 고친다.

| 관리 대상                    | 원본                                                     |
| ---------------------------- | -------------------------------------------------------- |
| 품목, 확인한 규격, 박스 규격 | `domain/items.ts`                                        |
| 확인하지 못한 참고 크기      | `domain/size-presets.ts`                                 |
| 3D 모양과 품목 연결          | `client/scene/item-shape.ts`                             |
| 박스 색상                    | `client/scene/box-colors.ts`                             |
| 품목 이미지                  | `public/images/moving-truck/items/<품목 ID>.webp`        |
| 박스 색상 이미지             | `public/images/moving-truck/boxes/<모양>-<색상 ID>.webp` |

코드 경로는 `modules/tools/moving-truck-calculator/` 기준이다. 크기 순서는 가로×깊이×높이다.

품목을 추가하는 순서:

1. `items.ts`에 품목을 넣는다. 제품이나 판매 페이지에서 크기를 읽었으면 규격으로, 아니면 `size-presets.ts`에 참고 크기로 넣는다.
2. `item-shape.ts`에 모양을 만들고 품목 ID를 연결한다. 모양은 좌우 대칭이어야 하고 포장 크기 밖으로 나가지 않아야 한다.
3. `item-kinds.ts`에서 종류를 정한다. 빠뜨리면 그림 고르기에서 이미지와 종류를 찾지 못한다.
4. 규격이 없는 품목은 이미지 스크립트의 `IMAGE_SIZES`에도 크기를 넣는다.
5. 아래 명령으로 이미지를 만든다. 박스는 `--boxes`를 붙인다.

```bash
node --experimental-strip-types scripts/generate-moving-truck-item-images.mjs <품목 ID>
```

## 추가한 품목 26종

| 공간   | 품목            | ID                       | 모양              | 첫 크기(mm)       | 크기 근거 |
| ------ | --------------- | ------------------------ | ----------------- | ----------------- | --------- |
| 거실   | 제습기          | `dehumidifier`           | `dehumidifier`    | 415×296×715       | 확인 1개  |
| 거실   | 선풍기          | `electric-fan`           | `electricFan`     | 420×370×940       | 확인 1개  |
| 거실   | 로봇청소기      | `robot-vacuum`           | `robotVacuum`     | 411×441×497       | 확인 1개  |
| 거실   | 무선청소기      | `cordless-vacuum`        | `cordlessVacuum`  | 256×298×1,009     | 확인 1개  |
| 거실   | 리클라이너      | `recliner`               | `recliner`        | 890×970×1,030     | 확인 1개  |
| 거실   | 장식장          | `display-cabinet`        | `displayCabinet`  | 800×370×1,200     | 확인 1개  |
| 거실   | 스탠드 조명     | `floor-lamp`             | `floorLamp`       | 250×250×1,310     | 확인 1개  |
| 거실   | 러그            | `rug`                    | `rug`             | 1,720×200×200     | 참고 크기 |
| 거실   | 캣타워          | `cat-tower`              | `catTower`        | 840×480×1,800     | 참고 크기 |
| 안방   | 벽걸이 에어컨   | `wall-air-conditioner`   | `wallAircon`      | 837×189×308       | 확인 1개  |
| 안방   | 돌침대          | `stone-bed`              | `stoneBed`        | 1,600×2,150×1,000 | 확인 1개  |
| 안방   | 이불 보따리     | `bedding-bundle`         | `beddingBundle`   | 900×600×500       | 참고 크기 |
| 작은방 | 창문형 에어컨   | `window-air-conditioner` | `windowAircon`    | 329×259×925       | 확인 1개  |
| 작은방 | 책상 서랍       | `desk-drawer-unit`       | `drawers`         | 360×580×700       | 확인 1개  |
| 작은방 | 접이식 매트리스 | `folding-mattress`       | `foldingMattress` | 620×480×360       | 확인 1개  |
| 아이방 | 이층침대        | `bunk-bed`               | `bunkBed`         | 970×2,060×1,570   | 확인 1개  |
| 주방   | 냉동고          | `freezer`                | `fridgeOneDoor`   | 598×670×1,860     | 확인 1개  |
| 주방   | 와인셀러        | `wine-cellar`            | `wineCellar`      | 595×585×1,488     | 확인 2개  |
| 주방   | 정수기          | `water-purifier`         | `waterPurifier`   | 168×400×398       | 참고 크기 |
| 주방   | 가스레인지      | `gas-range`              | `gasRange`        | 596×532×250       | 참고 크기 |
| 주방   | 식탁 벤치       | `dining-bench`           | `table`           | 1,030×360×450     | 확인 1개  |
| 주방   | 트롤리          | `trolley`                | `trolley`         | 450×350×770       | 확인 1개  |
| 베란다 | 분리수거함      | `recycling-bin`          | `recyclingBin`    | 410×550×450       | 확인 1개  |
| 베란다 | 항아리          | `crock`                  | `crock`           | 400×400×500       | 참고 크기 |
| 베란다 | 골프백          | `golf-bag`               | `golfBag`         | 350×300×1,250     | 참고 크기 |
| 기타   | 신발장          | `shoe-cabinet`           | `wardrobe`        | 800×350×1,170     | 확인 1개  |

- **참고 크기** 품목은 믿을 만한 출처를 찾지 못했다. 화면에서 고른 뒤 실제 크기로 고칠 수 있다.
- **돌침대**는 전문 운반 확인 대상으로 표시한다.
- 확인한 크기는 모델 하나의 본체 크기다. 포장 크기나 시장 평균이 아니다.

## 기존 품목 50종

| 공간   | 품목                | ID                         | 모양               | 첫 크기(mm)       | 크기 근거 |
| ------ | ------------------- | -------------------------- | ------------------ | ----------------- | --------- |
| 거실   | 소파                | `sofa`                     | `sofa`             | 2,280×950×830     | 확인 2개  |
| 거실   | TV                  | `tv`                       | `tv`               | 1,449×46×832      | 확인 6개  |
| 거실   | 거실장              | `tv-stand`                 | `tvStand`          | 1,800×420×380     | 확인 1개  |
| 거실   | 소파 테이블         | `coffee-table`             | `table`            | 1,200×600×400     | 참고 크기 |
| 거실   | 안마의자            | `massage-chair`            | `massageChair`     | 743×1,548×1,134   | 확인 1개  |
| 거실   | 공기청정기          | `air-purifier`             | `airPurifier`      | 410×410×561       | 확인 1개  |
| 거실   | 스탠드 에어컨       | `standing-air-conditioner` | `standingAircon`   | 350×295×1,840     | 확인 1개  |
| 안방   | 침대 프레임         | `bed-frame`                | `bed`              | 1,660×2,090×1,000 | 확인 2개  |
| 안방   | 매트리스            | `mattress`                 | `mattress`         | 1,500×2,000×200   | 확인 7개  |
| 안방   | 장롱·붙박이장       | `wardrobe`                 | `wardrobe`         | 1,170×500×1,900   | 확인 10개 |
| 안방   | 서랍장              | `drawer-chest`             | `drawers`          | 1,400×500×750     | 확인 1개  |
| 안방   | 화장대              | `dressing-table`           | `dressingTable`    | 800×450×750       | 참고 크기 |
| 안방   | 협탁                | `nightstand`               | `nightstand`       | 500×400×550       | 참고 크기 |
| 안방   | 전신거울            | `full-length-mirror`       | `mirror`           | 500×50×1,650      | 참고 크기 |
| 작은방 | 책상                | `desk`                     | `table`            | 1,050×500×750     | 확인 1개  |
| 작은방 | 사무용 의자         | `office-chair`             | `officeChair`      | 640×640×1,020     | 참고 크기 |
| 작은방 | 책장                | `bookcase`                 | `bookshelf`        | 800×280×2,020     | 확인 1개  |
| 작은방 | 컴퓨터 본체         | `desktop-computer`         | `desktop`          | 220×450×470       | 참고 크기 |
| 작은방 | 모니터              | `monitor`                  | `monitor`          | 615×220×460       | 참고 크기 |
| 작은방 | 행거                | `clothes-rack`             | `clothesRack`      | 1,200×450×1,650   | 참고 크기 |
| 작은방 | 옷장                | `closet`                   | `wardrobe`         | 800×580×1,950     | 참고 크기 |
| 아이방 | 아기침대            | `crib`                     | `crib`             | 1,250×700×950     | 참고 크기 |
| 아이방 | 유아책상            | `kids-desk`                | `table`            | 800×550×550       | 참고 크기 |
| 아이방 | 유아의자            | `kids-chair`               | `kidsChair`        | 350×350×550       | 참고 크기 |
| 아이방 | 장난감 정리함       | `toy-organizer`            | `toyOrganizer`     | 800×350×850       | 참고 크기 |
| 아이방 | 놀이매트            | `play-mat`                 | `playMat`          | 1,400×600×200     | 참고 크기 |
| 아이방 | 유모차              | `stroller`                 | `stroller`         | 550×350×750       | 참고 크기 |
| 주방   | 냉장고              | `refrigerator`             | `fridge`           | 914×918×1,860     | 확인 10개 |
| 주방   | 김치냉장고          | `kimchi-refrigerator`      | `kimchiFridge`     | 750×801×1,797     | 확인 3개  |
| 주방   | 식탁                | `dining-table`             | `table`            | 1,400×780×740     | 확인 2개  |
| 주방   | 식탁의자            | `dining-chair`             | `chair`            | 460×510×800       | 확인 1개  |
| 주방   | 전자레인지          | `microwave`                | `microwave`        | 489×374×275       | 확인 1개  |
| 주방   | 식기세척기          | `dishwasher`               | `dishwasher`       | 598×600×845       | 확인 1개  |
| 주방   | 오븐                | `oven`                     | `oven`             | 540×523×325       | 확인 2개  |
| 주방   | 주방 수납장         | `kitchen-cabinet`          | `kitchenCabinet`   | 800×500×850       | 참고 크기 |
| 세탁실 | 세탁기              | `washing-machine`          | `washer`           | 700×830×990       | 확인 3개  |
| 세탁실 | 건조기              | `dryer`                    | `dryer`            | 700×824×990       | 확인 2개  |
| 세탁실 | 일체형 세탁건조타워 | `washer-dryer-tower`       | `washerDryerTower` | 700×830×1,890     | 확인 2개  |
| 세탁실 | 건조대              | `drying-rack`              | `dryingRack`       | 650×120×1,050     | 참고 크기 |
| 세탁실 | 의류관리기          | `clothing-care-machine`    | `clothingCare`     | 445×600×1,850     | 확인 4개  |
| 베란다 | 선반                | `shelf`                    | `openShelf`        | 900×400×1,500     | 참고 크기 |
| 베란다 | 자전거              | `bicycle`                  | `bicycle`          | 1,750×600×1,050   | 참고 크기 |
| 베란다 | 캠핑 박스           | `camping-box`              | `campingBox`       | 530×370×340       | 참고 크기 |
| 베란다 | 화분                | `flower-pot`               | `flowerPot`        | 350×350×800       | 참고 크기 |
| 베란다 | 실외기              | `outdoor-unit`             | `outdoorUnit`      | 870×330×650       | 확인 1개  |
| 기타   | 피아노              | `piano`                    | `piano`            | 1,370×420×840     | 참고 크기 |
| 기타   | 러닝머신            | `treadmill`                | `treadmill`        | 900×750×1,500     | 참고 크기 |
| 기타   | 실내자전거          | `exercise-bike`            | `exerciseBike`     | 950×520×1,250     | 참고 크기 |
| 기타   | 캐리어              | `suitcase`                 | `suitcase`         | 440×270×660       | 참고 크기 |
| 기타   | 금고                | `safe`                     | `safe`             | 380×350×420       | 참고 크기 |

냉장고와 김치냉장고는 규격에 따라 다른 문 모양을 쓴다.

## 박스 규격 15종

| 박스               | ID                  | 모양           | 크기(mm)    | 구분 |
| ------------------ | ------------------- | -------------- | ----------- | ---- |
| 소형 박스          | `box-small`         | `carton`       | 310×210×220 | 기존 |
| 중형 박스          | `box-medium`        | `carton`       | 420×300×300 | 기존 |
| 대형 박스          | `box-large`         | `carton`       | 480×370×360 | 기존 |
| 특대형 박스        | `box-extra-large`   | `carton`       | 600×430×400 | 기존 |
| 단프라 소형 박스   | `danpla-small`      | `danplaBox`    | 480×345×345 | 기존 |
| 단프라 중형 박스   | `danpla-medium`     | `danplaBox`    | 600×410×470 | 기존 |
| 단프라 대형 박스   | `danpla-large`      | `danplaBox`    | 700×450×500 | 기존 |
| 다이소 단프라 박스 | `danpla-daiso`      | `danplaBox`    | 550×400×360 | 기존 |
| 단프라 의류 박스   | `danpla-clothes`    | `danplaBox`    | 900×500×400 | 추가 |
| 플라스틱 상자 48L  | `crate-small`       | `plasticCrate` | 520×360×320 | 추가 |
| 플라스틱 상자 56L  | `crate-medium`      | `plasticCrate` | 600×450×298 | 추가 |
| 이사 바구니 83L    | `crate-large`       | `plasticCrate` | 725×470×330 | 추가 |
| 플라스틱 상자 136L | `crate-extra-large` | `plasticCrate` | 825×575×420 | 추가 |
| 리빙박스 65L       | `living-box-65`     | `livingBox`    | 570×390×420 | 추가 |
| 리빙박스 130L      | `living-box-130`    | `livingBox`    | 790×570×430 | 추가 |

직접 입력한 박스는 재질을 알 수 없어 이름에 ‘박스’나 ‘상자’가 있으면 종이 상자로 그린다. 새 플라스틱 상자도 다른 박스처럼 무게 15kg과 적층 높이 1.5m를 추정값으로 쓴다.

## 박스 색상

| 모양            | 색상   | ID         | 화면 색상값 |
| --------------- | ------ | ---------- | ----------- |
| 종이 상자       | 갈색   | `brown`    | `#c99b62`   |
| 단프라 박스     | 회색   | `gray`     | `#9aa3ab`   |
| 단프라 박스     | 쥬트색 | `jute`     | `#c8b184`   |
| 단프라 박스     | 퍼플   | `purple`   | `#8a6fb0`   |
| 단프라 박스     | 녹색   | `green`    | `#4f9a68`   |
| 단프라 박스     | 검정   | `black`    | `#4a4d52`   |
| 플라스틱 바구니 | 녹색   | `green`    | `#3f9a5f`   |
| 플라스틱 바구니 | 청색   | `blue`     | `#3b74c4`   |
| 플라스틱 바구니 | 황색   | `yellow`   | `#e2b233`   |
| 플라스틱 바구니 | 적색   | `red`      | `#c9463d`   |
| 플라스틱 바구니 | 회색   | `gray`     | `#8d959c`   |
| 플라스틱 바구니 | 라벤더 | `lavender` | `#a99ad0`   |
| 리빙박스        | 투명   | `clear`    | `#b9cdd6`   |
| 리빙박스        | 화이트 | `white`    | `#d9d9d4`   |
| 리빙박스        | 그레이 | `gray`     | `#92989d`   |

- 종이 상자의 갈색은 가정이다. 나머지 색 이름은 판매처에서 확인했다. 색상값은 판매처가 공개하지 않아 화면용으로 정했다.
- 색상은 모양 단위로 모았다. 모든 크기가 모든 색으로 판매된다는 뜻은 아니다.
- **지금은 이미지에만 쓴다.** 트럭 장면은 짐을 구별하는 색을 쓴다. 사용자가 고른 박스 색을 장면에 반영하려면 입력값과 장면 색 선택을 함께 바꿔야 한다.

## 보류한 품목

| 품목                                           | 이유                                        |
| ---------------------------------------------- | ------------------------------------------- |
| 유아 카시트, 프린터, 행거박스                  | 크기를 확인하지 못했다                      |
| 폴딩박스                                       | 국내에서 파는 제품의 크기를 확인하지 못했다 |
| 어항, 병풍, 문갑, 휠체어, 재봉틀, 스피커, 빈백 | 수요가 적거나 제품마다 크기 차이가 크다     |
| 신발관리기                                     | 보급이 적다고 판단했다                      |
| 밥솥, 에어프라이어, 가습기                     | 잔짐 박스에 들어간다                        |

출처 주소와 확인일은 `items.ts`의 각 규격에 있다. 품목 범위는 [공주시 대형폐기물 품목표](https://www.gongju.go.kr/clean/html/sub02/0202.html)를 참고했다.

## 다음 작업

- 박스 색상을 고르고 트럭 장면에 반영하기
