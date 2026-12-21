# 두 모델과 지역별 의상 선택

## 의상과 보상

- 기존 여성 의상과 ID를 보존한다. 남성 상의·하의·신발 147종을 추가했다. 지역 20곳의 선택 보상 102종과 기본·포인트 의상 45종이다. 새 ID는 대응하는 기존 ID 앞에 `m-`을 붙인다. 예를 들어 귤빛 하의에 대응하는 `m-citrus-lane-skirt`의 실제 디자인은 트랙 팬츠다. `source`는 대응 관계를 나타내며 옷의 모양은 `plate`로 지정한다.
- 두 캐릭터는 표정·피부·염색·코디 6칸과 이 탭에서만 쓰는 임시 보관함을 따로 쓴다. 포인트와 헤어·모자·소품·배경은 함께 쓴다. 캐릭터 전환 시 상대편의 착장, 포인트, 보상 선택은 바뀌지 않는다.
- 클리어와 별 조건은 그대로다. 결과나 지도에서 열린 보상을 누르면 두 모델이 나란히 보인다. 꾸미기에서도 나중에 받을 수 있다. 자동 선택 없이 각 보상마다 한쪽만 확정한다. 선택하지 않은 행은 남겨 둔다. 서로 다른 부위에서 다른 쪽을 선택할 수 있다. 세트 효과는 같은 모델에 같은 지역 세 부위를 입힐 때 적용된다. 보상 수령 시 코디를 바꾸지 않는다.
- 보유 목록과 선택 내역은 구분한다. `choices[기존 ID]`에 수령한 ID를 남긴다. 저장 직전에 같은 지갑 잠금 안에서 여정 조건과 중복 여부를 재검사한다. 구매·착용과 코디 코드 미리보기는 선택권을 사용하지 않는다. 향후 반대편 의상 지급은 원래 선택을 유지하고 보유 목록에 추가하는 별도 경로로 구현한다. 이후 [T-45](THEME-BOXES.md)에서 게임 P와 리본을 사용하는 테마 상자를 도입했다.
- 기록은 기존 브라우저 저장과 게임 백업을 사용한다. 다른 기기와 동기화하거나 서버 권한을 보증하지 않는다. 기존 여성 의상 소유분은 이미 받은 것으로 본다. 분리 전 남성 캐릭터가 입은 옷과 저장한 코디에 한해 `tailored`로 대응 의상을 보존한다. 읽을 때 원본을 변경하지 않고 다음 정상 저장 때 `separate`로 전환한다. 기존 남성 AK2 코드는 표시할 때만 변환한다.

## 제작과 확인

남성 얼굴은 [2단계 전용 조형과 표정](CHARACTER-QUALITY.md)을 쓴다. 남성 실루엣은 Blender에서 어깨와 몸판, 소매, 허리, 다리와 신발을 따로 만들었다. 상의 5종, 하의 4종, 신발 3종의 원판을 정면 카메라로 촬영하고 천·밝은 장식·금속의 색을 분리했다. 헤어와 손은 원래 좌표를 쓴다. 지역별로 디자인 조합을 지정하고 색과 무늬를 적용한다. 브라우저에서는 정적 WebP를 합성한다.

```sh
blender -b -t 3 --python-exit-code 1 --python scripts/avatar-studio/menswear.py -- /tmp/runway-men
python3 scripts/avatar-studio/pack_menswear.py /tmp/runway-men
python3 scripts/avatar-studio/install_couture.py /tmp/runway-men/pack
node scripts/offline-catalog.mjs
node tests/outfit-choices.test.mjs
node tests/published.test.mjs
```

- 새 지역은 `menswear.mjs`에 테마별 조합을 정하고 같은 지역의 금빛·스포트라이트·런웨이 보상과 디자인이 겹치지 않는지 확인한다. 기존 가격, ID, 원판 기록은 유지한다.
- 로컬 docs 서버에서 `tests/outfit-choices-browser.cjs`로 한영 모바일 화면과 60가지 원판 조합의 목·손목·허리·발목 연결을 확인한다. 검사점 통과만으로 실루엣의 미적 완성도를 판단할 수 없다. 확대, 양쪽 소매와 액세서리 위치는 실기기에서도 확인한다.
- `tests/expansion-browser.cjs`, `tests/collection-browser.cjs`, `tests/first-visit-browser.cjs`, `tests/runway-browser.cjs`로 실제 세트 적용, 보상 보류, 언어 전환, 코디와 화보를 점검한다.
