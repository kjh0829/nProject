# 2D 애니메이션풍 옷장 제작 기준

## 롱헤어 뒷면과 손목 재촬영

원래 옷장 모델과 정사영 카메라를 사용한다. 큰 웨이브의 외곽선을 따라가는 가는 가닥과 가늘어지는 끝을 확대해서 확인한다. 앞머리와 모자용 촬영본을 보존한다. 남녀 손은 같은 광원과 각 모델의 손목 자세로 3배 촬영한다. 소매가 닿는 부분에만 접촉 그림자를 주고 반팔용 맨팔은 별도로 확인한다.

```sh
blender -b "$MODEL" -t 2 --python-exit-code 1 -P scripts/avatar-studio/couture.py -- "$SHOTS" milktea aurora moon twins ebony mist princess low plait ribbon
blender -b "$MODEL" -t 2 --python-exit-code 1 -P scripts/avatar-studio/detail_shoot.py -- "$SHOTS"
python3 scripts/avatar-studio/pack_details.py "$SHOTS" "$PACK"
```

MODEL은 원본 .blend 파일, SHOTS와 PACK은 서로 다른 임시 디렉터리다. PACK의 WebP, manifest.json, long-hair-v2.json을 함께 검토하고 적용한다. 1배·2배 피부별 손과 팔은 무손실로 유지한다. 상의와 모자를 바꿔 본 뒤 렌더러와 목록 버전, 오프라인 목록을 함께 갱신한다.

## 여성복의 재질과 겹침

- `collection.py`로 `woman1`, `woman2`, `woman3`, `skirt`, `hip`을 동명 폴더에 각각 촬영하고 `pack_collection.py`로 묶는다. 주름의 골마다 같은 광택을 주지 않는다. 플리츠는 접힌 가장자리, 울은 넓은 그늘, 새틴은 비스듬한 반사 띠를 확인한다. 옷의 굴곡을 바꾸지 않을 때는 `install_couture.py --lighting-only`에 각 pack 폴더를 넘겨 위치와 모든 알파를 대조한다.
- 밤하늘 코트는 `coat_study.py`로 일반·멜빵의 두 조명을 촬영하고 `pack_tailoring.py --coat-only`에 촬영 폴더와 하의 10종의 원본 착장 폴더를 함께 넘긴다. 앞판의 단추, 팔꿈치, 허리 다트, 주머니와 안감은 같은 빛을 따라야 한다. 프리즘·별빛 정거장 치마로 화면 오른쪽 단추 안쪽과 앞트임 아래를 확대한다.
- 치마용 앞판은 위 촬영에서 저장한 `night.blend`로 `blender -b 촬영폴더/night.blend --python-exit-code 1 -P coat_drape.py -- 치마용폴더`를 실행한다. `pack_tailoring.py --skirt-fronts 촬영폴더 치마용폴더 출력폴더`로 두 재단의 1배·2배 앞판과 염색판을 묶고 `install_couture.py 출력폴더`로 등록한다. 사진과 염색판을 함께 갱신한다.
- 치마 폭은 길이와 따로 판단한다. 고정 카메라의 허리부터 양쪽 밑단 모서리까지 좌우 끝을 재고 좁은 앞판(`flare`)에 가려지지 않는 주름은 `avatar-garment-fit.mjs`의 `fullSkirts`에 재단 키를 등록해 여유 있는 앞판(`bell`)과 비교한다. 둘 다 맞지 않으면 코트를 교정한다. 치마 실루엣은 단품과 동일하게 유지한다.
- 벚꽃 상의와 멜빵은 `wardrobe_photograph.py --top top-blossom --bottom bottom-overall`로 함께 찍는다. 소매의 접힌 부분에 주머니 리본 끝이 찍히지 않게 한다. 별도 출력 폴더에서 이 두 품목만 든 catalog.json으로 `wardrobe_outfits.py pack`을 실행한다. 결과 outfits-v1.json을 cuts.json으로 복사하고 부분 설치한다. 전체 착장 등록부를 덮어쓰지 않는다.
- 긴팔 원본 6종과 멜빵의 착장 PNG를 모아 `wardrobe_panels.py --bib-only 사진폴더 출력폴더`로 염색용 경계를 추출한다. 신규 마스크 등록 시에만 `install_couture.py 출력폴더`로 별도 설치한다. 의상 위치가 바뀌면 이 경계도 다시 만들어야 한다. 단품의 색을 기준으로 소매 범위를 추정하지 않는다.

## 원단 명암만 바꾸는 촬영

- `cloth_light.py`는 월드 좌표로 자세를 돌리기 전 단면의 방향과 높이로 빛을 계산한다. 빛은 화면 왼쪽 위에서 들어온다. 팔꿈치와 무릎의 높이·각도는 양쪽을 구분한다. 좁은 선이나 스티치는 염색 후 마감하고, 정점 사이를 잇는 완만한 명암은 촬영본에 남긴다.
- 남성 상의와 하의는 `fit`, `jacket`, `station`, `trouser` 촬영 및 패킹 후 `python3 scripts/avatar-studio/install_couture.py --lighting-only 작업경로/{fit,jacket,station,trouser}/pack`으로 설치한다. 기존 사진과 각 새 사진의 좌표·크기·알파 전체가 일치해야 한다. 실제 재단을 바꾸면 아래 재단 기준에 따라 허리를 다시 촬영한다.
- 원단의 사선·물방울·마름모·체크·별은 확대 배율과 잘린 사진의 위치에 상관없이 같은 옷에서 같은 위치에 놓여야 한다. 금속, 흰색 장식과 신발에 무늬가 번지지 않게 한다. 기본색과 동일한 밝은 염색으로 재단별 질감 차이를 확인한다.

## 남성복 재단과 테마 장식

- 680 × 1060 카메라의 1배 좌표를 사용한다. 소매와 몸판을 따로 재단해 높이 411·431에서 화면 오른쪽 팔과 몸통 사이에 각각 최소 3·5px가 남게 한다. 후드 끝과 손목 위치는 계속 고정한다. 망토와 어깨띠를 얹기 전 원형에서 잰다.
- 바지는 높이 530에서 폭 133~142px를 지킨다. `collection.TROUSERS`의 허벅지·무릎·종아리·밑단 여유를 따로 설정하고, 라이더·경비병 덧단의 시작 높이와 반경을 분리한다. 옆선 테이프와 주름은 다리 좌표를 따라간다. 카고 주머니는 `trouser-finish.mjs`의 덧그림도 맞춘다.
- 상하의 형태를 바꾸면 개별 촬영과 함께 `menswear_outfits.py`로 모든 조합을 입혀 찍는다. `pack_menswear_outfits.py`로 정리한 허리 사진과 개별 사진을 함께 설치한다. 신발은 뒤축을 유지한 채 앞코와 밑창을 바꾸고 입구, 바짓단, 테마 덧장식, 광택을 함께 확인한다.
- `check_stance.py`는 촬영 폴더의 `pack/cuts.json`과 설치 후 등록부 양쪽에서 실행한다. 남녀 테마 장식은 `man1`부터 `woman3`까지 여섯 묶음의 착장으로 확인한다. 어깨띠의 시작과 끝, 가방 걸쇠, 조끼의 옆선과 밑단을 양쪽 모델에서 비교한다.

## 후드와 머리·소품 마감

- 후드 기본형 `mens-jacket3`, 망토 아래 `mens-jacket3-yoke`, 스카프 아래 `look-jacket-3`를 함께 갱신한다. `menswear.py`와 `collection.py jacket`으로 촬영한 다음 `pack_gent.py`와 `pack_collection.py`로 내린다. `menswear_outfits.py`의 허리 가림도 다시 대조한다. 카메라 x=275, 385의 첫 천이 y=251~266에 들어오며 y=271~275에 구멍이 없어야 한다.
- `parade.py`는 `brooches.py`의 장식과 양쪽 모델의 망토를 3배로 촬영한다. 출력 폴더명은 parade로 두고 기존 `pack_menswear.py --parade` 경로로 1배·2배를 같은 좌표에 등록한다. 새 테마는 고유 문양과 장식 이름을 함께 정한다.
- 모자 원단을 고친 뒤에는 `python3 pack_hat_fittings.py PATTERNS ASSETS OUT SHOTS1 SHOTS2 ...`로 기존 스튜디오 ASSETS와 모발 원본 촬영 폴더들에서 착모판과 염색판을 복원한다. 이 부분 교체 경로는 별빛·숲속 모자만 대상으로 한다. 좌표를 바꾸지 않고 같은 시트의 다른 칸도 등록하는 `OUT/cuts.json`을 만든다. `python3 install_couture.py OUT`으로 설치한다. 다른 모자나 전신 좌표가 바뀌면 전체 착모판 제작 경로를 쓴다.
- 원본을 염색한 뒤 장식 마감을 적용한다. 캡처한 천의 투명도와 노출된 머리카락은 유지하고, 안경과 가방은 원본 경계 안에서만 손본다. 일반·확대·투톤에서 양쪽 눈, 모자 끝, 묶음 뿌리와 장식, 가방끈의 어깨 접점을 확인한다. 마무리로 오프라인 목록과 모듈 버전을 갱신한다.

## 재단별 마감과 부분 촬영

- `wardrobe_photograph.py`에 `--bottom bottom-denim`과 `--top`을 반복해 top-stripe, top-coral, top-blossom, top-coast, top-starlit, top-forest, top-cafe를 촬영한다. 최근 티셔츠 인쇄본을 사용한다. 이때만 허리 쪽을 안으로 넣은 청바지 복사본을 쓴다. 멜빵, 코트, 후디는 원래 원형을 유지한다.
- 부분 촬영은 여덟 품목으로 한정한 별도 catalog.json으로 `wardrobe_outfits.py pack`을 실행해 일곱 조합만 병합한다. 새 사진과 나머지 착장 원본을 모아 `wardrobe_panels.py`를 실행한다. 모든 `-waist` 항목과 `fitted-denim-waist`를 함께 교체하고 남성 착장과 고해상도 코트 등록은 보존한다.
- 테마 하의는 `collection.py`의 hip과 skirt를 같은 이름의 폴더에 출력한 뒤 `pack_collection.py`와 `install_couture.py`로 등록한다. 변경한 원형을 입혀 양쪽 포켓과 벨트, 옆트임과 접힌 단을 1배·2배로 확인한다. 특히 숲속 탐험의 원래 버클이 새 포켓 밖에 겹치지 않아야 한다.
- 카메라 기준은 680×1060이다. 의상별 마감은 `wardrobe-materials.mjs`에서 해당 재단에만 연결하고 염색 뒤, 테마 앞판과 손을 합치기 전에 적용한다. 원단을 바꾸면 `wardrobe-fabric.mjs`에서 안감과 장식의 색 경계도 대조한다. 작은 카드에서는 촘촘한 실밥의 강도를 낮춘다.
- `docs`를 로컬에서 제공하고 Playwright Chromium으로 `node tests/wardrobe-items-browser.cjs`를 실행한다. 기본 주소는 http://127.0.0.1:8000/ 이며 AVATAR_BASE_URL로 바꿀 수 있다. `tests/avatar-wardrobe-browser.cjs`에서 실제 접점도 검사한다. 배포 전에 `node scripts/offline-catalog.mjs`로 활성 파일 목록을 다시 만든다. 파일 교체 시 이미 열려 있던 탭이 이전 등록부의 이미지를 호출할 수 있어 직전 배포의 사진은 한 버전 동안 유지한다.

3D 시안의 기준은 옷장에 표시하는 한 장면이다. 원화와 기준 자세·카메라·배율을 맞춘 뒤 전신과 부위별 확대를 비교한다. 전신에서 캐릭터의 인상, 옷의 형태, 손발의 방향이 먼저 읽히고 확대해서 볼 때 봉제와 소재가 드러나게 한다.

## 형태와 선

- 전신은 모자를 벗긴 상태에서 정수리와 발바닥 높이를 맞춰 비교한다. 같은 화면에서 허리선과 가랑이 높이, 무릎에서 발목까지의 흐름을 확인한다. 몸판과 데님의 세로 비율은 `SILHOUETTE_HEIGHTS`에서 함께 맞추고, 손은 소매와 함께 움직인다. 머리 크기를 조정할 때는 앞머리와 모자도 같이 움직여 목과 챙의 겹침을 확인한다.
- `TAILORING_PROFILE`은 높이 구간마다 3D 메시의 폭과 깊이를 맞춘다. 어깨에서 허리로 이어지는 곡선과 종아리의 가늘어짐을 조절할 때 상의, 데님, 손과 소매에 공통으로 적용한다. 발목과 옷깃에서 인접 부위가 자연스럽게 이어지는지 확인한다.
- 가슴과 허리는 `BODICE_SECTIONS`에서 높이별로 후디와 코트의 여유분을 정하고 `tailored_fold`에서 곡면으로 연결한다. 이 캐릭터는 원화보다 앞으로 덜 나오는 실루엣을 사용한다. 정점의 돌출량과 그 주변 윤곽이 완만하게 돌아가는 구간을 각각 검사한다. 가까운 쪽 몸판의 입체감은 앞쪽 곡면과 옆솔기 아래로 흐르는 옅은 그늘로 살린다. 후디 끈과 코트 깃의 안쪽·바깥쪽 가장자리를 그 곡면에 붙이고, 같은 카메라에서 가슴 앞판이 나오는 위치와 허리로 돌아가는 윤곽을 비교한다. 골반은 허리띠 아래부터 폭과 뒤쪽 깊이를 줄여 허벅지 윗부분에서 완만하게 풀어 준다. 데님·주머니·코트에 같은 보정을 적용하고, 같은 카메라의 골반 높이 다섯 줄에서 몸 중심을 지나는 옷 너비를 확인한다. 원화에서 손이 코트 자락과 겹치는 높이는 기존 코트 렌더를 비교 기준으로 삼는다.
- 같은 카메라에서 비교할 때 목깃 아래의 어깨 기울기와 양쪽 소매 밖의 폭을 여러 높이에서 확인한다. 어깨 폭을 바꾸면 관자놀이와 턱 옆의 웨이브 폭도 함께 확인하고, 가닥이 가장 넓게 굽는 위치와 끝이 옷에 닿는 높이를 원화와 맞춘다.
- 소매산은 몸판 안쪽에서 시작해 위팔 바깥쪽으로 완만하게 돌아간다. 반팔·니트·후디·코트는 같은 어깨 단면을 쓴다. 짧은 소매 끝은 각 팔의 굵기와 기울기에 맞춰 타원으로 열고 앞단이 팔을 감싸게 한다. 맨팔 메시를 착장 촬영에 함께 넣고 피부색을 바꿔 소매의 앞단과 안쪽을 확인한다.
- 머리카락은 가르마에서 출발해 관자놀이와 어깨를 따라 크게 나눈다. 좌우 가닥의 끝 높이와 방향을 다르게 두고, 가닥끼리 겹치는 곳과 사이로 배경이 보이는 곳을 모두 만든다. 큰 곡선에는 가는 보조 가닥과 색선을 얹는다. 눈매와 볼을 드러내고 베레모 아래에서는 뿌리와 앞머리를 챙 안쪽으로 눌러 맞춘다.
- 앞머리는 가르마에서 한쪽 눈썹을 스치도록 큰 가닥과 가는 끝 가닥을 겹친다. 두 가닥 사이로 이마가 갈라져 보이면 안쪽에 받치는 모발 면을 맞춘다. 반대편 눈썹과 양쪽 눈동자, 베레모 챙의 아랫선이 읽히는지 같은 배율로 확인한다.
- 헤어 하나를 Blender 컬렉션 하나로 묶는다. 베레모 웨이브처럼 머리 장식이 있는 스타일은 장식의 챙·리본과 전용 앞머리를 같은 컬렉션에서 맞춘다. 웹과 원화 비교에서도 헤어를 고르면 짝지은 장식이 함께 적용된다.
- 고정 카메라에서 화면 오른쪽은 얼굴의 먼 쪽이다. 어깨로 떨어지는 오른쪽 뒷머리는 관자놀이에서 볼 뒤로 돌아가야 한다. 숏컷·단발로 줄인 뒤와 모자를 씌운 뒤에도 눈꼬리와 광대가 이어지는지 본다. 화면 왼쪽의 앞머리와 귀를 감싸는 옆머리는 얼굴 앞에 남긴다.
- 라일락 웨이브의 어깨 외곽은 `outer_profiles`에서 좌우를 따로 편집한다. 가까운 쪽은 귀 아래에서 바깥으로 크게 흐르고, 먼 쪽은 좀 더 위에서 안으로 돌아온다. 관자놀이 가닥과 목 뒤의 가닥으로 깊이를 만든 다음, 가닥 끝의 벌어짐과 얇은 잔가닥을 조정한다. 확대에서는 잔가닥의 뿌리가 큰 덩어리에 붙어 있는지 확인한다.
- 라일락 웨이브는 가까운 쪽 관자놀이에서 시작하는 옆머리가 귀를 덮고, 턱 뒤의 어두운 뒷머리가 어깨로 이어진다. 전신과 머리 확대에서 귀 쪽 피부와 턱 옆의 투명한 틈이 드러나는지 확인한다. 현재 카메라의 두 구간을 브라우저 검사에 포함한다.
- 목의 중간은 턱 아래와 옷깃에 닿는 부위보다 가늘게 잡는다. 턱·목·옷깃은 같은 배율에서 같이 확인한다. 현재 후디와 코트는 브라우저 검사에서 턱 아래의 드러난 목 폭도 비교한다.
- 전체 외곽선은 짙은 자주색으로 두고 내부 주름과 봉제선은 주변 원단색에 가깝게 잡는다. 얼굴은 기존 눈·입 표현이 읽히도록 그늘 경계를 완만하게 한다. 머리의 하이라이트는 가닥이 굽는 구간에 짧게 모으며, 넓은 천에는 큰 그림자 면을 먼저 배치한다.
- 주름에는 천을 당기거나 접는 이유가 있어야 한다. 손목과 무릎에서는 관절의 굽힘에 따라 주름이 모이고, 허리와 코트 자락에서는 천이 걸리는 지점부터 주름이 펼쳐진다. 확대에서 작은 무늬가 주름과 같은 방향으로 이어지는지 본다.

## 모발 재질의 레이어

1. `Hair 01 · Cel light`에서 큰 명암을 잡는다. 전신에서 정수리와 좌우 웨이브의 덩어리가 먼저 읽혀야 한다.
2. `Hair 02 · Roots and folds`의 마스크로 가르마와 가닥의 골을 어둡게 한다. 앞머리와 뒷머리가 겹치는 자리, 베레모 아래를 확대해 깊이를 확인한다.
3. `Hair 03 · Brush bands and fibers`는 웨이브가 굽는 곳에 짧은 반사 띠를 얹고, 가닥의 UV를 따라 가는 결을 더한다. 가닥마다 띠의 높이와 길이를 다르게 잡고 그늘에서는 밝기를 낮춘다.

광택이 균일해 보일 때는 같은 메시에서 조명만 바꾼 렌더와 모발 재질만 바꾼 렌더를 비교한다. 반사 띠의 밝기는 표면이 기준광을 향하는 각도와 실제 셀 명암을 함께 따른다. 끝 가닥의 반사는 약하게 두고, 가장 밝은 부분은 좁은 띠 안에 모은다.

앞머리의 반사 띠는 이웃 가닥에서 비슷한 높이로 지나가며, 어깨의 웨이브에서는 굴곡을 따라 짧아진다. 가는 머리끝의 외곽선은 Blender의 `Hair coverage` 패스로 따로 합성해 가닥 사이의 작은 틈을 살린다.

렌더에 찍히는 표면은 세 단계의 합성 결과다. Blender에서 각 단계의 `Paint`를 표면 출력에 연결된 `Emission`에 임시로 붙이면 단계별 색과 깊이를 확인할 수 있다. 모자를 쓰고 벗긴 두 코디와 모바일 전신에서 검수한다.

## 의상과 접점

| 부위 | 적용 기준 |
| --- | --- |
| 손과 손목 | 고정된 자세에서 양쪽 엄지와 검지 사이가 열리고, 접힌 손가락의 마디와 손톱 방향이 원화와 이어져야 한다. 반팔에서는 팔꿈치부터 손끝까지 한 표면으로 촬영한다. 긴소매에서는 같은 자세의 손목을 소맷부리 안에 넣고, 양손을 같은 크기로 확대해 접점을 확인한다. |
| 후디 | 주머니 표면은 몸판 곡면을 따라간다. 입구와 아랫단이 이어지고 밑단의 리브 조직과 분리되어 읽혀야 한다. 끈의 시작점은 구멍에, 소매 끝은 손목에 맞춘다. |
| 코트 | 라펠의 꺾인 부분과 코트 앞섶을 구분한다. 버튼과 포켓 가장자리는 원단 표면의 깊이를 따른다. 치맛자락과 벌어진 앞섶을 확대해 데님이 원단 위로 뚫고 나오지 않는지 본다. |
| 데님 | 허벅지 윗단은 골반 패턴 안으로 수렴시킨다. 허리띠는 골반 단면에서 뽑아 주머니와 같은 자세로 기울이고 후디 아래의 양쪽 옆선과 코트 사이의 허리띠를 확대한다. 주머니 입구와 여밈의 어두운 선을 잡고, 더 얇은 봉제선을 가까이 둔다. 무릎의 접힘과 종아리 폭을 좌우 자세에 맞춘다. 운동화 위에서는 접힌 밑단을 보여 주고 부츠에서는 신발 안으로 정리한다. |
| 치마와 반바지 | 치마의 길이·폭·주름 수와 깊이를 `wardrobe_hems.py`에 등록한다. 치맛단은 앞자락에서 안쪽으로 접고 뒤쪽을 열어 둔다. 반바지는 자세를 맞춘 좌우 허벅지 단면에 각각 접단을 만든다. 옷감 무늬를 허리·옆선·밑단에 맞춰 옮기고 피부색을 바꾸어 접단 안팎을 확인한다. |
| 멜빵 | 가슴판과 바지에 같은 좌표의 원단을 투영한다. 높은 허리와 바지 몸판이 겹치는 면에서 단추·허리띠·앞여밈이 한 번씩 이어지는지 본다. |
| 베레모 | 짧은 원단 주름은 모자 챙과 장식의 방향에 모이게 한다. 리본·꽃·모자 테두리의 앞뒤가 드러나도록 하고 정수리 표면과 앞머리의 접점을 함께 확인한다. |
| 운동화 | 끈의 양 끝은 양쪽 끈구멍에 닿고 교차 지점은 혀 위에 온다. 앞코 봉제선과 고무 밑창의 경계를 그려 발등과 신발의 부피가 읽히게 한다. |
| 부츠 | 발목은 입구 안쪽으로 이어지고 앞쪽 가죽과 테두리가 다리를 가린다. 별 장식과 스트랩은 가죽 표면을 따라 놓고 굽과 밑창의 접점을 확인한다. |

## 출력과 검수

- `render.py`에서 모델과 재질을 만든다. 봉제선과 끈은 `garment_front`나 신발·코트의 곡면 함수를 이용해 표면을 따라 올린다. 의상의 형태를 바꿨을 때도 장식 위치를 함께 확인한다.
- 전체 착장을 투명 PNG로 출력한 뒤 `pack.py`를 실행한다. 패커는 원본 프레임이 비어 있거나 가장자리에 잘린 픽셀이 있을 때, 두 이미지가 이어지는 데님 구간에서 양쪽 알파의 자리가 벗어날 때 중단한다.
- 멜빵은 가까운 어깨에서 비스듬히 내려오는 끈과 먼 어깨를 도는 끈의 각도·폭을 따로 맞춘다. 버클은 가슴 위쪽에 앉히고 앞판 옆선을 겨드랑이 아래 몸통까지 넓힌다. 앞판을 넓힐 때 여유분은 옆자락에 주어 단추와 주머니의 비율을 지킨다. 가슴이 가장 넓은 높이에서 단품과 반팔·후디 착장의 양쪽 덮임을 재고, 코트 앞깃은 앞에 남긴다. 버클과 주머니 윗선은 같은 방향으로 기울고 허리띠에서 바지 앞여밈으로 이어진다. 옷장 단품과 실제 착장을 함께 보며 후디 끈은 가슴판 아래로, 코트 앞깃과 허리 옆의 팔은 멜빵 앞으로 오는지 확인한다.
- 옷장 모자는 `wardrobe_hats.py`에서 원화의 챙을 관자놀이와 먼 쪽 눈썹 높이에 맞춘다. 챙 안쪽은 얼굴과 머리 뒤로, 장식과 앞단은 앞머리 위로 보낸다. 묶음머리는 모자 뒤쪽 입구에서 나오며 보닛 끈은 턱 아래에서 만난다. 새 모자나 헤어를 등록할 때는 전체 조합을 다시 출력해 옷장 카드와 얼굴 확대에서 챙·눈매·정수리를 확인한다.
- 모자가 있는 코디와 없는 코디를 각각 전신·머리·목과 소매·신발 확대에서 본다. 후디와 코트, 운동화와 부츠를 모두 바꿔 입히고 390px 화면에서 가장 먼저 보이는 형태와 대비를 확인한다. 턱선과 머리끝, 주머니 가장자리, 신발 입구 및 끈구멍은 확대해서 확인한다.
- `tests/avatar-studio-browser.cjs`에서 8개 착장, 4개 보기, 가랑이 높이와 머리·골반·발목 위치, 이어지는 데님, 모바일 화면을 검사한다. 가랑이 높이는 다리 사이 투명 구간이 연속으로 나타나는 첫 줄을 기준으로 비교한다. 빛의 모양, 머리의 흐름, 봉제선의 자연스러움은 전후 확대 렌더를 보고 판단한다.

## 어깨 아래로 내려오는 헤어

- 기존 장면의 680×1060 정사영 카메라, 조명, 얼굴, 재질, 외곽선 합성 단계를 공유한다. 길이를 늘릴 때는 뒷머리에도 같은 hair_lock의 단면, UV, 안료, 가닥 마스크를 적용한다. 어깨 아래 반사광은 머리카락이 방향을 바꾸는 구간에만 둔다.
- 얼굴 가까운 쪽 가닥으로 귀를 감싸고 먼 쪽 가닥은 광대 뒤에서 시작한다. 얼굴과 목을 가림용 메시로 두고 앞머리를 촬영한다. 등 뒤 머리카락은 같은 장면에서 따로 촬영해 상의와 팔이 앞에 오게 한다. 줌과 썸네일 모두 정수리, 챙, 가장 긴 끝 가닥까지 확인한다.
- 같은 염색표를 두 촬영분에 적용한 다음 스타일별로 여덟 모자를 맞춘다. 런타임에서 다른 머리의 색을 바꿔 대체하거나 모자 색을 추정해 분리하는 처리를 금지한다. 새 머리마다 맨머리, 모자, 안경, 어깨 소품, 팔 뒤의 가림 상태를 함께 검사한다.

## 종이인형 옷장 · T-42

- 카메라와 손목, 허리, 목 좌표를 유지한다. BODICE_SECTIONS와 tailored_fold의 앞판 곡선을 먼저 조정한 뒤 원단의 명암을 약하게 한다. 코트의 라펠과 후디 끈은 새 메시 표면에서 다시 계산한다. 줄무늬에 두 번 생기는 어두운 띠와 먼 쪽 소매 끝의 각을 확인한다.
- render.py의 --library-only로 장면을 준비하고 wardrobe_forms.py의 --library로 피팅용 메시를 만든다. tee, pullover, skirt-nocturne와 wardrobe_native.py의 top-mint, top-night를 다시 촬영한다. wardrobe_pack.py와 wardrobe_outfits.py prepare에는 같은 원화 패턴과 해당 카메라의 촬영분을 넣는다.
- 새 치마는 wardrobe_hems.SKIRTS에 주름과 길이를 정하고 열린 단을 쓴다. wardrobe_jewels.py를 같은 스튜디오에서 실행해 두 브로치를 촬영한다. wardrobe_nocturne.py에 촬영 폴더, prepare 결과의 복사본, 부품 출력 폴더를 차례로 준다. 복사본에는 새 치마와 원형 상의 9개만 남는다. 본 촬영과 추가 촬영 모두 wardrobe_photograph.py에서 완전히 조립한 뒤 wardrobe_outfits.py pack으로 각각 묶고 등록부를 합친다.
- wardrobe_stencils.py에 패턴 폴더, 공개 스튜디오 자산 폴더, 새 출력 폴더를 준다. dress_head에서 모자의 앞판이 덮은 부분을 뺀 실제 머리 노출량만 저장한다. 근접 얼굴과 전신의 색상 차이, 긴 머리 앞뒤, 모자 장식과 양 볼을 확인한다.
- 등록부의 파일 이름 해시와 오프라인 목록을 갱신한다. 상의 9종 × 하의 10종의 화면에서 빈 틈과 피부 오염을 검사한다. 멜빵은 실제 옆선 바로 안쪽에 검사점을 두고 단추와 끈의 색 차이 허용값은 유지한다.
- 최종 촬영 PNG를 같은 폴더에 모아 wardrobe_panels.py로 상의별 허리 노출 영역을 계산한다. 같은 상의에 하의만 바꿀 때 달라지는 영역을 쓴다. 멜빵은 상의를 안으로 넣어 입으므로 별도 앞판과 끈 위치를 사용한다. 흰 티에 체크 치마를 매치하고 치마 색만 바꿀 때 티셔츠 밑단에 치마 색이 나타나지 않아야 한다.

## T-46 · 대표 헤어 조형과 모자 확대판

라일락과 내추럴 가르마는 기존 couture.py 일괄 출력 뒤 마지막에 아래 과정으로 등록한다. 새 모델은 hair_guides.py의 중심선, 반폭, 카메라 깊이와 반사광 세기로 조절한다. 모발 끝이 반대쪽으로 접히지 않도록 곡률이 큰 구간에서는 폭을 줄인다. 긴 웨이브를 짧게 압축해 숏컷을 만들지 않는다.

Blender 4.3.2에서 render.py로 저장한 원본 장면과 wardrobe_sources.cjs의 패턴 폴더, wardrobe_native.py의 face-smile.png가 필요하다. MODEL, PATTERNS, NATIVE는 이 입력 경로이며 OUT은 새 임시 폴더다. 촬영은 Cycles에서 진행하며 게임에는 결과 WebP만 추가한다.

```sh
studio=scripts/avatar-studio
blender -b -t 3 --python-exit-code 1 -P "$studio/hair_sculpt.py" -- "$MODEL" "$OUT"
python3 "$studio/pack_sculpt.py" "$OUT" "$PATTERNS" "$NATIVE" "$OUT/pack"
python3 "$studio/install_couture.py" "$OUT/pack"
node scripts/offline-catalog.mjs
node tests/runway-wardrobe.test.mjs
node tests/paper-wardrobe.test.mjs
```

hair.blend에는 Portrait | lilac 과 Portrait | part 컬렉션이 있다. 한 번에 하나만 보이도록 뷰포트와 렌더 표시를 함께 전환한다. 얼굴과 목은 가림용이다. 고정 카메라용 원판이므로 광택은 카메라 방향을 기준으로 계산하며 최종 색은 패커에서 입힌다.

기존 1배 사진은 일반 옷장과 확대 실패 시 사용한다. 2배 사진의 왼쪽은 실제 착용본이고 4px 간격을 둔 오른쪽은 머리 염색 마스크다. 위치와 치수는 같은 원판을 기준으로 등록한다. 모자의 챙과 장식이 머리 염색에 물들지 않아야 한다. tests/avatar-wardrobe-browser.cjs에서 양쪽 귀와 가르마, 16개 착용본의 염색 전후를 확인한다. Chromium과 WebKit에서 이전 코디와 확대, 장시간 화면 전환도 확인한다.

## T-46 · 얼굴 촬영과 표정 원판

Blender 4.3.2의 render.py로 만든 원본 장면에서 시작한다. 아래 MODEL은 원본 .blend 파일, OUT은 새 촬영 폴더다. 여성은 원화 세 표정을 각각 투영한다. 남성은 광대 아래, 턱각, 눈썹뼈와 콧대를 조정한 뒤 원화 투영을 끄고 피부를 촬영한다. portrait.blend는 이 단계의 조형 파일이다. Inkscape로 portrait-ink.svg의 전용 표정 세 칸을 렌더해 촬영한 피부 위에 합성한다. 기존 runway_head.py와 pack_head.py는 이전 제작 방식이므로 새 등록을 덮어쓰지 않는다.

```sh
studio=scripts/avatar-studio
blender -b "$MODEL" -t 3 --python-exit-code 1 -P "$studio/portraits.py" -- "$OUT"
python3 "$studio/pack_portraits.py" "$OUT" "$OUT/pack"
python3 "$studio/install_couture.py" "$OUT/pack"
node scripts/offline-catalog.mjs
node tests/runway-wardrobe.test.mjs
node tests/avatar-wardrobe-browser.cjs
```

680×1060 카메라의 (284, 96)부터 100×192 영역을 고정한다. 표정 순서는 방긋, 반짝, 느긋이다. 염색 중심은 항상 1배 카메라 좌표로 기록하며 3배 판은 픽셀 좌표만 환산한다. 피부톤을 바꿔도 턱과 목의 음영이 이어지고, 느긋 표정에는 눈 염색이 보이지 않아야 한다. 턱을 고칠 때는 목과 겹치는 선을, 눈매를 바꿀 때는 안경과 염색 범위를 함께 검토한다.

남성 얼굴은 고정 카메라에서 목을 포함한 male.png와 목을 숨긴 jaw.png를 한 번에 촬영한다. 두 사진의 불투명도 차이로 목과 턱이 만나는 부분을 찾고 그 안에서만 턱선과 부드러운 그림자를 살린다. y=235의 목 앞선보다 3px 이상 앞선 마지막 행이 y=225~228에 오도록 한다. 그 바로 위 행은 목보다 4~10px 앞에 둔다. 입술 아래와 턱선의 밝기 차이는 x=328, 334, 340에서 각각 35 이상으로 유지한다. 이 수치는 현재 카메라의 회귀 검사 기준이다.

남성 눈은 눈꼬리의 연장선을 짧게 하고 눈썹은 비교적 곧게 그린다. 큰 눈과 긴 속눈썹을 강조하지 않는다. 표정을 그린 뒤 atelier-paint.mjs에서 각 눈의 기울기와 가려진 정도에 맞춰 염색 범위를 갱신한다. 반짝 표정은 눈이 더 열리므로 중심과 높이를 확인하고 느긋 표정은 염색하지 않는다.

남성만 다시 촬영할 때는 빈 OUT에서 아래 두 명령을 실행한 뒤 위와 같이 등록하고 검사한다.

```sh
blender -b "$MODEL" -t 3 --python-exit-code 1 -P "$studio/portraits.py" -- --male-only "$OUT"
python3 "$studio/pack_portraits.py" "$OUT" "$OUT/pack" --male-only
```

## T-46 · 타이 블레이저와 밤하늘 코트

여성 밤하늘 코트는 `--coat-only`로 독립 등록한다. 예전 타이 블레이저는 현재 남성 재킷과 같은 키를 쓰므로 여성 코트 작업에 섞지 않는다. 남성 재킷은 아래 T-47의 별도 제작 경로를 따른다.

Blender 4.3.2와 Inkscape, Python의 Pillow, NumPy, SciPy를 사용한다. MODEL은 render.py의 기본 스튜디오 장면, FORMS는 하의와 몸판이 있는 forms.blend, PRINTS는 wardrobe_outfits.py가 준비한 목과 멜빵 투영용 폴더다. SKIRT_FORMS와 SKIRT_PRINTS는 위의 긴 치마용 추가 라이브러리와 wardrobe_nocturne.py로 준비한 복사본이다. PHOTOS와 OUT은 이번 촬영 전용으로 비워 둔다. 모든 촬영은 같은 MODEL에서 시작한다.

```sh
studio=scripts/avatar-studio
blender -b "$MODEL" -t 3 --python-exit-code 1 -P "$studio/coat_study.py" -- "$PRINTS" "$OUT"
blender -b "$MODEL" -t 3 --python-exit-code 1 -P "$studio/wardrobe_photograph.py" -- "$FORMS" "$PRINTS" "$PHOTOS" --top top-night
blender -b "$MODEL" -t 3 --python-exit-code 1 -P "$studio/wardrobe_photograph.py" -- "$SKIRT_FORMS" "$SKIRT_PRINTS" "$PHOTOS" --top top-night --bottom bottom-nocturne
python3 "$studio/pack_tailoring.py" --coat-only "$OUT" "$PHOTOS" "$OUT/pack"
python3 "$studio/install_couture.py" "$OUT/pack"
node scripts/offline-catalog.mjs
node tests/runway-wardrobe.test.mjs
node tests/avatar-wardrobe-browser.cjs
```

coat_study.py의 tailor_coat를 한 장면에 한 번 적용한다. 몸판을 먼저 맞추고 앞트임 양 끝의 실제 정점에 맞춰 깃과 장식선을 접는다. 허리와 소매 단추는 마지막에 원단 표면의 깊이와 기울기를 구해 고정한다. coat-ink.svg에는 니트 골지, 브로치, 주머니, 소매와 허리의 재봉선·주름을 둔다. 깃 경계에는 선을 덧그리지 않는다.

니트와 멜빵 두 착장의 3배 사진과 하의별 680×1060 사진 열 장을 함께 갱신한다. 앞트임 안과 밑단의 하의 노출은 해당 조합의 촬영본을 쓴다. 코트 단독 사진과 겉감 염색 마스크는 좌상단과 크기가 일치해야 하며 @2에서는 폭과 높이만 두 배다. 옷장 카드와 착용 화면에서 깃 모양, 금속과 니트의 색을 비교한다. 바지와 치마를 바꿔 가며 열린 밑단, 손목, 어깨끈, 버클과 라펠의 앞뒤를 점검한다.

밤하늘 코트는 하의별 촬영본과 코트 단독 사진을 함께 유지한다. 현재 카메라에서는 y=510 아래의 양옆을 복원하고 x=320~409 안의 실제 앞트임을 보존한다. 별도 치마는 왼쪽 y=630, 오른쪽 y=615 아래로 갈수록 옆 주름을 풀고 짧은 치마는 y=676, 미디는 y=703, 긴 치마는 y=734를 원래 폭으로 돌아오는 기준으로 쓴다. 새 재단은 코트 안쪽뿐 아니라 바깥의 배경, 짧은 치마 아래 다리, 긴 치마 끝의 장식도 확인한다. 하의 색만 바꿔 두 앞섶에 색이 번지지 않는지 점검한다.

## T-46 · 촬영본의 원단 마감

- docs/wardrobe-materials.mjs의 materialPass에서 원판과 테마를 확인한다. 저장된 색, 번역된 이름이나 인벤토리 순서로 재질을 선택하지 않는다. 새 원판은 옷의 주름과 자세에 맞춰 선과 빛을 다시 잡는다.
- 스튜디오 680×1060 구도에서 (145, 230)을 원점으로 한 350×800 영역을 사용한다. 1배 좌표에 경로를 두고 원판 배율은 한 번만 반영한다. 실제 출력 크기에 따라 가는 선의 대비를 줄인다. 염색 후 옷 원판에 source-atop으로 그린 뒤 손, 소품, 모발과 합성한다.
- 밤하늘 코트는 660행 위에서 허리 가시 영역으로 하의 마감을 자른다. 마스크가 없는 이전 목록에서는 코트 위로 봉제선을 그리지 않는다. 멜빵에는 상의의 몸판 효과를 생략한다. 손목과 신발 입구, 바지와 코트의 연결, 치마 아래 피부가 그대로인지 본다.
- node scripts/offline-catalog.mjs --check로 모듈 등록을 확인한다. docs를 로컬 서버로 제공하고 AVATAR_BASE_URL에 서버 주소를 설정해 node tests/avatar-wardrobe-browser.cjs를 실행한다. 실물 크기와 확대 화면에서 기본색, 보라색 염색, 테마 무늬를 비교한다.

## 헤어 5단계

기존 스튜디오 마스터와 모자 원화, 얼굴 촬영본을 사용한다. MODEL은 마스터 blend 경로, PATTERNS와 NATIVE는 기존 모자 및 일반 촬영 입력 폴더다. OUT은 이번 촬영 전용으로 비워 둔다.

```sh
studio=scripts/avatar-studio
mkdir -p "$OUT"
blender -b -t 3 --python-exit-code 1 -P "$studio/hair_sculpt.py" -- "$MODEL" "$OUT" chocolate chocolate-back peach dandy silver silver-low ribbon
OPENBLAS_NUM_THREADS=1 python3 "$studio/pack_sculpt.py" "$OUT" "$PATTERNS" "$NATIVE" "$OUT/pack" --expansion
python3 "$studio/install_couture.py" "$OUT/pack"
node scripts/offline-catalog.mjs
node tests/runway-wardrobe.test.mjs
node tests/avatar-wardrobe-browser.cjs
```

- expansion_guides.py에 7개 촬영을 정의한다. 기본 680×1060 좌표에서 앞은 (208,60)~(460,334), 뒤는 (176,100)~(488,510)으로 4배 촬영한다. 단발·숏컷의 끝선을 웨이브와 공유하지 않는다.
- silver-low는 모자를 쓴 상태의 낮은 묶음이다. 일반 묶음의 ribbon은 염색 영역에서 빼고 1배와 2배 모두 마스크를 등록한다. 모자는 2배에서 머리별로 맞춘 뒤 축소한다. 일반 옷장 재생성 후에는 1단계와 5단계 전용 촬영본을 마지막에 등록한다.
- 안경을 씌우고 달빛 묶음머리의 (304,168) 부근을 확인한다. 귀 덮개와 관자놀이 가닥 모두 안경다리를 덮을 수 있다. 초콜릿 웨이브의 이마와 보닛 사이에 작은 투명 영역이 없는지 확인한다. 모자 착용 시에도 뒷머리는 확대용을 써야 한다.

## 6단계 · 밤하늘 정거장

Blender 4.3.2 EEVEE에서 3배로 촬영한다. OUT은 촬영 전용 폴더다.

```sh
studio=scripts/avatar-studio
blender -b -t 4 --python-exit-code 1 -P "$studio/station.py" -- "$OUT"
python3 "$studio/pack_station.py" "$OUT"
python3 "$studio/install_couture.py" "$OUT/pack"
node scripts/offline-catalog.mjs
node tests/theme-boxes.test.mjs
node tests/avatar-wardrobe-browser.cjs
```

- cape-지역ID는 기존 여성 상의 위에 입히는 앞판이다. mantle-지역ID는 남성 재킷 전체를 대체한다. 각 키에 -back을 붙인 뒷자락은 손과 하의 뒤에 둔다. 두 키가 모두 등록돼야 기존 공용 장식에서 전환된다.
- 각 배율에서 동일 파일에 앞뒤를 배치하고 @2에서도 원점은 680×1060 기준을 유지한다. 조명 채널은 원단, 진주색, 금속 순서다. 상의 무늬를 자수 위에 반복하지 않는다.
- 옷장 카드에 다른 부위가 섞이거나 밑단이 잘리지 않는지 확인한다. 같은 하의와 머리로 일반 상의·기존판·특별 의상을 흑백과 기본색으로 비교한다. 멜빵, 모자, 긴 머리, 가방, 브로치도 함께 확인한다.

## 7단계 · 정지 촬영본의 움직임

- 조립 기준은 680×1060 카메라다. 얼굴의 원근, 눈동자, 속눈썹을 조정할 때 avatar-motion.mjs의 양쪽 눈 범위를 함께 검토한다. 눈꺼풀을 먼저 그리고 안경과 앞머리를 얹는다. 새 표정에 눈 감은 원화가 필요하면 같은 조명과 촬영 배율을 사용한다.
- 헤어는 고정된 위쪽과 움직이는 아래쪽을 구분한다. 모자 장식은 짧은 코코아 착용본의 끝선을 기준으로 고정한다. 장식이 길어지면 모든 길이에서 고정 범위를 확인한다. 뒷머리·몸판·앞머리·어깨 위 소품의 순서를 지킨다.
- 움직임 버퍼는 정지 렌더링과 같은 직렬 큐에서 한 번 준비한다. 매 프레임 새 WebP를 디코딩하지 않는다. avatarPreviewStats의 motionPixels는 임시 그림과 복원용 픽셀 수의 합이다. GPU 메모리나 실제 브라우저 점유량은 별도 측정한다.
- 테스트 서버에서 node tests/avatar-runtime-browser.cjs와 node tests/tour-browser.cjs를 실행한다. OS 동작 줄이기, 연출 줄이기, 확대창을 닫는 순간, 다른 옷으로 교체하는 순간에 기존 움직임이 남지 않아야 한다. PNG는 항상 원래 표정으로 저장한다.

## 남성 기본형과 코디 · T-47

남성은 680×1060 카메라에서 화면 오른쪽 발에 체중을 싣는다. 몸통은 어깨와 골반의 기울기를 반대로 두고 소매와 몸판을 별도로 계산한다. 소매까지 허리 쪽으로 밀면 팔꿈치 안쪽이 납작해진다. 상의는 목과 소매 끝을 고정하고 하의의 안쪽 무릎과 양 발목에 바지 주름과 신발 입구를 맞춘다. 별빛 차장 제복은 왼쪽 뒷자락을 뻗은 다리 바깥으로 펼친다. 남성 손에는 별도 UV를 다시 그리지 않고 원화의 손톱과 손가락 경계를 유지한 채 손의 메시를 조정한다.

기존 촬영과 동일한 MODEL, PATTERNS, NATIVE 및 빈 OUT 디렉터리를 준비한다. MODEL은 render.py로 저장한 원본 장면이다. 남성만 교체할 때는 위의 얼굴 촬영 절차에 따라 촬영과 포장 양쪽에 --male-only를 지정한다. 같은 이름의 이전 촬영 파일이 최신판을 덮어쓰지 않게 아래 등록을 마지막으로 한다.

```bash
studio=scripts/avatar-studio
mkdir -p "$OUT/fit" "$OUT/parade" "$OUT/portrait"
blender -b "$MODEL" -t 2 --python-exit-code 1 -P "$studio/portraits.py" -- "$OUT/portrait"
python3 "$studio/pack_portraits.py" "$OUT/portrait" "$OUT/portrait/pack"
blender -b "$MODEL" -t 2 --python-exit-code 1 -P "$studio/gent_hands.py" -- "$OUT/fit"
blender -b -t 2 --python-exit-code 1 -P "$studio/menswear.py" -- "$OUT/fit"
python3 "$studio/pack_gent.py" "$OUT/fit"
node --input-type=module -e "import {editions} from './docs/editions.mjs';console.log(JSON.stringify(editions.filter(s=>!s.prices).map(s=>s.id)))" > "$OUT/parade/regions.json"
blender -b -t 2 --python-exit-code 1 -P "$studio/parade.py" -- "$OUT/parade"
python3 "$studio/pack_menswear.py" "$OUT/parade" --parade
blender -b -t 2 --python-exit-code 1 -P "$studio/station.py" -- "$OUT/station"
python3 "$studio/pack_station.py" "$OUT/station"
blender -b -t 2 --python-exit-code 1 -P "$studio/hair_sculpt.py" -- "$MODEL" "$OUT/hair" comma shadow frost ronin ronin-back
OPENBLAS_NUM_THREADS=1 python3 "$studio/pack_sculpt.py" "$OUT/hair" "$PATTERNS" "$NATIVE" "$OUT/hair/pack" --gent
python3 "$studio/install_couture.py" "$OUT/hair/pack" "$OUT/portrait/pack" "$OUT/fit/pack" "$OUT/parade/pack" "$OUT/station/pack"
node scripts/offline-catalog.mjs
```

위 `--gent`는 기존 공용 헤어 4종을 재현한다. 남성용은 아래 절에 따라 별도로 촬영한다. 모자 8종의 염색 영역은 기존 헤어와 같은 규격으로 맞춘다. 머리와 모자의 접점, 눈 깜빡임과 복원, 손목과 발목은 avatar-wardrobe-browser, avatar-runtime-browser, outfit-choices-browser 검사로 확인한다. 전신과 얼굴 확대 화면에서 옷의 주름과 손가락, 표정의 인상은 별도로 비교한다.

남성 다리의 화면 왼쪽 중심은 680×1060 기준으로 허벅지 (297,585), 무릎 (276,689), 발목 (225,919)을 지난다. 바지 폭이 바뀌어도 무릎 중심은 허벅지와 발목을 이은 선에서 8px 이내에 둔다. 재촬영 시 wardrobe-materials.mjs의 데님과 새틴도 함께 확인한다. 소매는 어깨 윗부분에서 단면을 수평으로 시작하고 위팔을 따라 서서히 기울여 소맷단 각도에 맞춘다. 블레이저와 차장 제복은 tie_study.py에서 별도로 재단한다.

### 남성 옷깃 촬영 기준

- menswear.py의 fit_necks는 render.py의 카메라와 목을 사용한다. fit_pose, fit_reference_pose, seat_neck 순서를 초상화와 맞춘다. 목은 Blender의 holdout으로 두어 앞깃의 픽셀을 남기고 목에 가려진 뒷깃은 투명하게 출력한다. 피부색을 옷에 굽지 않는다.
- collar는 안감, 접힌 가장자리, 장식선과 밑단을 하나의 단면으로 이어 목을 감싼다. 타이 블레이저와 차장 제복은 tie_study.py의 shirt_collar를 공유한다. 새 상의 원형을 추가하면 촬영 대상과 tests/avatar-wardrobe-browser.cjs의 collars에 함께 넣는다.
- 680×1060 카메라에서 x=319, 335, 344의 피부 경계를 비교한다. 현재 자세에서는 화면 왼쪽이 높고, 앞깃이 오른쪽으로 내려오다가 먼 쪽에서 다시 올라간다. 앞여밈을 옮기면 parade.py의 테마 장식과 후드 끈, 넥타이도 함께 비교한다.

### 남성 착장 방향 검사

- 여성 전신과 나란히 비교한다. 두 모델은 얼굴을 화면 오른쪽으로 돌린 채 관객과 눈을 맞춘다. 남성의 화면 왼쪽 어깨가 반대편보다 3~15px 낮아야 한다(x=255·405).
- 현재 680×1060 카메라에서 남성 홍채 중심은 화면 왼쪽부터 x=326.6·364.7이다. portrait-ink.svg의 두 홍채와 반짝 표정의 별, atelier-paint.mjs의 염색 중심을 함께 맞춘다. 방긋·반짝 표정을 1배와 3배로 비교하고, 눈높이는 각자 유지하면서 눈동자 양옆에 남는 흰자의 비율을 살핀다.
- 상의와 테마 앞판은 menswear.py의 runway_turn을 공유한다. 목 가림과 손목은 고정한다. 바지와 장식은 폭을 잡은 다음 stride를 적용한다. 허리 y=436·449·457에서 상의 밖으로 바지가 나오면 재촬영한다. 화면 오른쪽 다리는 x=386 위에 세우고 왼쪽 무릎은 발목보다 약 50px 오른쪽에 둔다. 부츠 입구를 바꿀 때 collection.py의 calf와 avatar-wardrobe-renderer.mjs의 bootRims를 일치시킨다.

- `python3 scripts/avatar-studio/check_stance.py`로 등록된 원화를 확인한다. 새 촬영분만 볼 때는 해당 `pack/cuts.json` 경로를 인수로 준다. `install_couture.py`는 여러 촬영분을 합친 후 남성복과 차장 제복의 최종 원화를 검사하고 통과한 경우에만 파일을 복사한다. 새 원형의 키가 달라지면 검사 대상과 좌표를 확인한다.
- 현 자세의 680×1060 화면에서 일반·확대 원화의 옷깃 세 지점을 비교한다. 허벅지(y=585)와 발목(y=909)을 이은 선에서 양 무릎(y=689, 709, 737)의 중심이 8px 넘게 벗어나거나, 바짓단과 신발 입구 중심이 각 발목 기준(x=225, 386)에서 3px 넘게 어긋나면 등록을 멈춘다. 카메라나 자세를 바꾸면 전신부터 다시 대조한다.
- 발목(y=938)과 밑창(y=1004)의 가로 중심 차이는 남성 신발 0~2번에서 왼쪽 +2px, 오른쪽 +25px로 맞춘다(허용 오차 2px). 다른 원형은 수치를 출력하고 착장으로 판단한다. 화면 좌우를 구분해 허리 여밈 → 무릎 주름 → 발목 → 끈과 앞코 순서로 확인한다. 원화 검사가 끝나면 실제 합성 화면에서도 피부·옷깃과 바짓단·신발 사이에 틈이 없는지 확인한다.

### 남성 상하의 동시 촬영

- 몸판이나 바지 재단이 바뀌면 단품을 다시 만들고 아래 조합 촬영도 진행한다. 목과 팔은 이미 자세에 맞춰 촬영한 단품을 쓰며, 금장 제복과 별빛 차장 제복은 서로 다른 몸판이다. 테마의 탈착식 자수와 뒷자락은 기존처럼 독립 부품이다.
- menswear_outfits.py는 단품과 같은 메시를 불러와 680×1060 기준으로 함께 입힌다. 좌우 골반, 허리띠, 밑단과 바지 장식의 가림 순서를 한 장면에서 판정한다. 빨강과 초록은 각각 상의와 하의, 파랑은 카메라 깊이다. pack_menswear_outfits.py는 겹치는 영역의 가림과 접촉 음영으로 변환해 outfits-v1.json에 등록한다. 실시간에는 바지 원단에만 적용한다.
- 단품과 다르게 착용한 상태로 귤빛 제복 왼쪽 옆선에 바지가 없는지, 양쪽 금색 단이 트임에서 만나는지, 걸음을 내딛는 쪽 허벅지와 밑위가 매끈한지 확인한다. 블레이저, 후드, 와이드핏, 바지에 사슬 장식이 있는 테마도 비교한다. 단품의 허리 색은 착장에 물들지 않으며, 기존 저장팩에 촬영본이 빠지면 단품을 유지한다.

```sh
studio=scripts/avatar-studio
blender -b -t 2 --python-exit-code 1 -P "$studio/menswear_outfits.py" -- "$OUT/dressed"
python3 "$studio/pack_menswear_outfits.py" "$OUT/dressed"
python3 "$studio/install_couture.py" "$OUT/dressed/pack"
node scripts/offline-catalog.mjs
python3 "$studio/check_stance.py"
node tests/avatar-garment-fit.test.mjs
node tests/avatar-wardrobe-browser.cjs
```

### 남성 전용 헤어

T-47의 MODEL과 PATTERNS, portraits.py에서 출력한 3배 남성 얼굴이 있는 폴더를 쓴다. 공용 머리와 남성 머리를 한 장면에서 섞지 않는다.

```bash
studio=scripts/avatar-studio
blender -b -t 2 --python-exit-code 1 -P "$studio/hair_sculpt.py" -- "$MODEL" "$OUT/male" male-part male-shadow male-dandy male-comma male-frost male-ronin male-ronin-back
OPENBLAS_NUM_THREADS=1 python3 "$studio/pack_sculpt.py" "$OUT/male" "$PATTERNS" "$OUT/portrait" "$OUT/male/pack" --male
# 2차 헤어는 기존 6종의 시트와 분리한다.
blender -b -t 2 --python-exit-code 1 -P "$studio/hair_sculpt.py" -- "$MODEL" "$OUT/male2" male-pomade male-cloud male-merlot male-wolf male-wolf-back
OPENBLAS_NUM_THREADS=1 python3 "$studio/pack_sculpt.py" "$OUT/male2" "$PATTERNS" "$OUT/portrait" "$OUT/male2/pack" --male-expansion
python3 "$studio/install_couture.py" "$OUT/male/pack" "$OUT/male2/pack"
node scripts/offline-catalog.mjs
node tests/runway-wardrobe.test.mjs
node tests/avatar-wardrobe-browser.cjs
node tests/avatar-runtime-browser.cjs
```

- male_guides.py에서 가까운 귀를 따라 옆머리와 구레나룻을 나눈다. 먼 쪽 관자놀이가 눈이나 볼을 덮지 않도록 한다. 정수리와 이마 경계에서 가닥 뿌리가 다른 가닥을 뚫고 나오지 않는지 본다. 장발 꼬리나 울프컷의 목덜미는 별도로 촬영해 턱과 어깨 뒤에 둔다. 양쪽 머리끝이 움직이고 제자리로 돌아오는지 확인한다.
- 8종 모자의 남성 착용본은 680×1060 카메라에서 y=124 위쪽의 머리카락과 염색 영역을 가린다. 이 기준은 현재 모자 안에 가려진 영역이다. 새 모자 추가 시 챙의 가장 높은 지점과 귀·끈을 함께 확인한다.
- 새 착용본은 long-hair-v2.json의 male-hair- 접두어로 등록한다. 남성 헤어는 menswear.mjs의 mensHair에 고유 ID와 body 값을 등록한다. 여성용과 ID를 겹치지 않는다. 남성 촬영분이 없을 때 여성 원화를 대신 쓰지 않는다. 기존 공용 원본은 이전 버전 호환용이다. 새 헤어는 해당 모델의 맨머리와 모자 8종을 촬영해 염색·움직임·확대를 검사한다. 두 모델의 옷장, 상점과 공유 코드에서 착용 범위를 확인한다.

## 테마별 재단

`collection.py`는 여성·남성 카메라의 고정 접점에 맞춰 앞판, 퍼프소매, 견장, 바지, 주름단, 부츠와 뒤자락을 입체로 만든다. `menswear.py`의 촬영 도구를 공유한다. 원단·진주·금속 채널을 3배 크기로 촬영하고 `pack_collection.py`에서 1배·2배 피팅 좌표를 함께 만든다. 저장소 루트에서 Blender 4.3.2와 Pillow로 재촬영한다.

```sh
set -eu
OUT=$(mktemp -d)
studio=scripts/avatar-studio
set --
for group in woman1 woman2 woman3 man1 man2 man3 skirt hip trouser shoe boot train jacket
do
  blender -b -t 3 --python-exit-code 1 -P "$studio/collection.py" -- "$group" "$OUT/$group"
  python3 "$studio/pack_collection.py" "$OUT/$group"
  set -- "$@" "$OUT/$group/pack"
done
python3 "$studio/install_couture.py" "$@"
node scripts/offline-catalog.mjs
python3 "$studio/check_stance.py"
node tests/theme-boxes.test.mjs
# docs를 8000번 포트에 띄운 뒤 실행
node tests/avatar-wardrobe-browser.cjs
```

- `docs/collection-cuts.mjs`의 기본형은 세트 ID별로 여성·남성의 상의, 하의, 신발, 선택 뒤자락 순서다. 보상 변형은 finale에서 정한다. 앞판이 몸 바깥으로 뜨거나 퍼프소매가 어깨를 끊지 않게 한다. 허리 앞단은 코트 트임과 멜빵을 함께 확인한다.
- 부츠 입구 높이를 바꾸면 렌더러의 bootRims와 바짓단 가림을 같이 확인한다. 단품에서는 넓은 바지통이 남고, 착용하면 부츠 안에 들어가야 한다. 새 테마는 양쪽 모델에서 같은 색으로 비교한다. 구분이 어렵다면 외곽의 길이, 소매나 단의 형태를 다시 설계한다.

- 새 디자인은 원래 아이템 번호의 촬영본을 덮지 않는다. 기존 의상과 함께 해금하는 경우 실제 새 부품이 있는 항목에만 `-theme` 착용 번호를 붙인다. `catalog`는 보유·가격·진척 기준이고 `wearables`는 입을 수 있는 디자인 전체다. 착용은 디자인 번호, 획득은 `regularId`, 보유 여부는 `owns`로 처리한다. 일반 의상의 이전 모습과 새 테마의 단품·세트·혼합 코디를 모두 확인한다.

- 테마 재킷은 jacket 그룹으로 별도 촬영한다. 목과 어깨, 손목을 고정하고 허리 다트와 팔통을 조정한다. 허리부터 퍼지는 치마와 큰 어깨 장식을 겹치지 않는다. 치마 사선 패널은 각 지점의 실제 높이에서 안쪽 곡면을 따라 재단한다.
- 테마 치마는 680×1060 촬영 기준 y=510부터 원래 하의 밑단을 가린다. 단품과 코트 조합에서 허리와 앞섶을 확인한다. check_stance.py는 y=506·510·528에서 치마 중심부의 빈틈을 확인한다. 테마 바지는 y=708에서 한쪽 무릎 폭 45~82px을 기준으로 확인하고 부츠 안에 넣었을 때 발목 축을 다시 비교한다.

## 상하의 타입을 추가할 때

- 680×1060 카메라에서 촬영한 기본형을 docs/avatar-garment-fit.mjs에 등록한다. 먼저 어깨·허리·골반 축과 하의 단품 프레임을 본다. 장식과 색만 다르면 원형을 공유한다. 치마 전체를 바꾸는 재단은 실제 밑단으로 분류하고 트임 재킷은 멜빵과 함께 확인한다.
- 닫힌 상의는 밑단과 소매의 실제 윤곽 뒤에 허리 장식을 놓는다. 오픈 코트는 앞트임 영역과 좌우 접힘 위치를 따로 맞춘다. 멜빵은 앞판이 가려지지 않게 허리 아래의 상의 장식을 넣는다. 별도 재단이 로드되지 않으면 원형의 가림 기준을 쓴다.
- node tests/avatar-qa.test.mjs로 등록을 검사하고 tests/avatar-wardrobe-browser.cjs로 일반·확대·염색을 확인한다. 새 상의는 하의 타입마다, 새 하의는 상의 타입마다 대표 한 벌 이상을 입혀 옆선과 밑단을 본다.

## 남성복 핏과 원단

- 680×1060 기준으로 y=300에서 양 소매 바깥쪽 사이를 195~220px, 허리 아래 두 다리가 갈라지는 지점을 y=536~543에 맞춘다. 어깨 폭을 바꾸면 앞판 장식, 망토와 제복도 같이 촬영한다. 목과 손목은 원래 좌표를 지킨다.
- 기본 바지와 테마 재단 모두 docs/avatar-garment-fit.mjs의 trouserFits에 촬영 부품 이름으로 등록한다. y=689와 820에서 양쪽 폭을 잰다. 슬림핏은 좁은 직선, 테이퍼드핏은 무릎에서 종아리까지 적어도 6px 감소, 레귤러핏은 주머니와 부츠의 여유, 와이드핏은 발목까지 이어지는 폭을 확인한다. 구체적인 허용 범위는 tests/avatar-wardrobe-browser.cjs에 있다.
- 면의 넓은 빛과 데님 워싱은 봉제선 안에 넣고, 가죽은 짧은 반사광, 금속은 촬영한 별도 채널을 사용한다. 멜빵을 입은 사진은 어깨끈도 앞판처럼 보호한다. 염색을 바꿔 단추와 끈, 소매, 겹치는 치맛단 색을 확인한다.
