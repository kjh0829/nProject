# T-43 · 헤어와 두 캐릭터의 옷장

## 이번 검토에서 바꾼 기준

첫 시안은 정수리 한 점에 가는 선이 모였고 짧은 앞머리 끝이 같은 간격으로 반복됐다. 단발을 세로로만 줄였을 때 귀 옆에는 같은 고리가 남았다. 기존 촬영본의 큰 흐름을 살리고, 앞머리를 덜어내 이마가 보이게 한 뒤 효과가 있는 곳에만 보조 가닥을 더한다. 짧은 스타일은 끝을 턱 방향으로 다시 빗는다. 정수리의 빛은 넓게 연결하고 가장자리와 끝의 대비를 남긴다.

- 기존 14종 중 13종과 신규 14종을 촬영했다. 달빛 묶음머리의 리본과 묶인 위치는 기존 이미지가 더 자연스러워 이전 원판을 유지했다. 색상과 끝 색 범위는 모두 지원한다.
- 확대 창에서 헤어 확대를 선택하면 모자 여부에 따라 위쪽 공간이 달라진다. 일반 목록은 작은 공용 시트를 쓴다. 새 촬영본은 모자를 벗고 확대하거나 상세 화면과 사진에서 필요할 때 2배 해상도를 쓴다. 고해상도 파일이 없으면 일반 시트를 쓴다. 모자는 머리별로 따로 맞춘 일반 시트와 전용 염색 마스크를 사용한다.
- 현재 헤어는 [남성 6종과 여성 22종](CHARACTER-QUALITY.md#헤어-착용-범위)으로 나눠 각 모델에만 제공한다. 남성 얼굴은 같은 카메라에서 턱과 눈, 눈썹을 수정해 다시 촬영했다. 이후 [두 모델과 지역별 의상 선택](MENSWEAR.md)에서 남성 몸판과 의상을 별도 촬영해 이전 폭 조절 방식을 대체했다.

## 사용자 동선과 호환성

- 꾸미기 상단과 외모에서 캐릭터를 전환한다. 포인트와 구매 내역, 즐겨찾기, 배경은 공용이다. 표정, 피부, 염색, 원단, 착장과 저장 6칸은 각자 남긴다. 기존 3칸 저장은 다음 쓰기에서 6칸으로 늘린다. 무료 가르마 머리는 처음 선택하거나 남성으로 전환할 때 획득한다.
- 기존 지갑은 여성으로 열리고 읽기만으로 바뀌지 않는다. 같은 저장 키에 반대편 코디를 partner로 보존한다. 저장 검증과 게임 백업에 포함하며 각 코디가 가진 아이템을 확인한다. AK1은 기존 형식, AK2.male은 남성 외모와 아이템 ID를 담는다. 염색은 코디 코드에 넣지 않는다.
- 사진·공유에서 두 명을 선택해 두 캐릭터의 현재 코디와 저장 코디를 조합한다. PNG에는 선택한 배경색과 두 인물이 들어간다. 한 캐릭터의 두 코디도 비교할 수 있다.
- 오늘의 코디는 UTC 자정에 바뀌는 일곱 색상 과제다. 염색은 무료다. 저장한 두 조건이 맞아야 하루 한 번 스탬프를 기록한다. 캐릭터가 바뀌어도 중복 지급하지 않는다. 별도 포인트 보상은 없다. 랜덤 코디의 오늘의 테마는 미리 입어 보는 추천 세트다.

## 재촬영과 검사

기존 스튜디오 카메라와 조명, 열린 머리 원본 메시가 들어 있는 모델, 의상 패턴과 얼굴 원판을 준비한다. 새 출력 폴더에서 실행한다. 아래는 한 그룹의 예이다.

```sh
studio=scripts/avatar-studio
mkdir -p "$OUT"
blender -b "$MODEL" --python-exit-code 1 --python "$studio/couture.py" -- "$OUT" cocoa lilac chocolate milktea twins moon
python3 "$studio/pack_couture.py" "$OUT" "$PATTERNS" "$NATIVE" "$OUT/classic" cocoa lilac chocolate milktea twins moon
blender -b "$MODEL" --python-exit-code 1 --python "$studio/runway_head.py" -- "$OUT"
python3 "$studio/pack_head.py" "$OUT"
python3 "$studio/install_couture.py" "$OUT/classic" "$OUT/face"
node scripts/offline-catalog.mjs
```

같은 시트에 묶은 나머지 그룹은 blossom coast forest starlit cafe peach ebony, mist princess hush low, ribbon plait bob aurora, part shadow dandy comma frost ronin이다. 기존 파일명은 캐시 호환을 위해 남긴다. 새 미사용 파일은 올리지 않는다.

- 같은 조명과 크기로 전후를 비교한다. 모바일 전체 모습과 헤어 확대에서 정수리, 양쪽 눈, 볼, 귀, 안경다리, 어깨 아래 끝선을 확인한다. 빛이 끊기거나 가닥이 같은 간격으로 반복되면 해당 시안을 다시 촬영한다.
- tests/avatar-wardrobe-browser.cjs는 28종에 모자 없음과 8개 모자를 조합해 252개를 확인한다. tests/paper-wardrobe.test.mjs는 224개 마스크와 의상 조합을 검사한다.
- tests/runway-wardrobe.test.mjs는 원판과 2배 이미지의 위치, 코드, 저장, 백업, 자정 경계를 확인한다. tests/runway-browser.cjs는 모바일 헤어 확대, 캐릭터 전환, 염색, 스탬프와 두 명 PNG를 검사한다. tests/avatar-runtime-browser.cjs는 모든 기본 품목을 돌며 캔버스와 디코딩 메모리 한도를 확인한다.
