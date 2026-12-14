# 3D 캐릭터 제작 시안

Blender 4.3의 EEVEE와 Pillow로 투명 렌더를 다시 출력할 수 있다. `--blend`를 지정하면 코디별 컬렉션과 재질 노드가 들어 있는 장면도 저장한다. `--draft`는 카메라와 소재를 빠르게 검토하는 저해상도 출력이다. 일부 착장만 다시 그릴 때는 `--outfit coat --outfit coat-beret`처럼 지정한다.

```bash
blender -b --python-exit-code 1 --python scripts/avatar-studio/render.py -- --output /tmp/alchankki-renders --blend /tmp/alchankki.blend
python scripts/avatar-studio/pack.py /tmp/alchankki-renders docs/assets/avatar-studio
```

`render.py`에서 고정 카메라·자세·조명으로 복숭아빛 피부와 산책 데님을 출력한다. 헤어는 `Hair | Lilac waves`와 `Hair | Cream beret waves` 컬렉션 중 하나를 고른다. 두 번째 컬렉션에는 베레모, 챙에 맞춘 뿌리와 앞머리, 옆머리가 함께 들어 있다. 옷 위에 내려오는 머리카락까지 그리기 위해 상의와 헤어의 네 조합을 윗부분으로 저장한다. 발 부분은 신발 두 종류를 공유한다. `pack.py`는 같은 데님의 중간 구간에서 두 이미지의 색과 알파를 맞춘 후 잘라낸다. 웹은 두 부분을 한 Canvas에 그려 6개 투명 WebP로 8개 착장을 만든다. 테스트 페이지는 `docs/avatar-3d.html`이다.

새 상의와 하의를 추가할 때는 렌더의 카메라·자세를 유지하고, 잘라내는 줄까지 옷이 내려오거나 다리 윤곽이 바뀌는지 먼저 본다. 이번 시안은 고정 데님에 맞춰 구간을 나눴다. 치마나 긴 코트로 확대할 때는 옷의 깊이와 가림이 바뀌는 부위의 레이어를 별도로 설계해야 한다.

얼굴은 원화의 3/4 윤곽을 따라 턱·광대·눈두덩·콧등의 깊이를 모델링했다. 기존 `faces.png`의 표정을 얼굴 표면에 UV로 맞추고 관자놀이와 뒷면에서 피부색에 섞는다. 편집용 Blender 파일에는 이 텍스처가 포함된다. 머리 가닥별로 폭과 두께, 색의 하이라이트를 정의하며 베레모 아래 앞머리는 눌린 형태를 사용한다. 소매 굴곡, 코트 자락, 데님 무릎, 베레모 리본과 부츠 굽은 실제 모델에 들어 있다.

맨머리의 정수리와 신발 밑바닥을 기준으로 원화의 키를 680×1060 렌더에 맞췄다. `fit_reference_pose`는 이 화면에서 잰 어깨·허리·골반과 팔다리의 위치를 3D 메시의 좌표에 적용한다. 머리·모발·모자는 함께 크기를 맞춘다. 팔은 손과 소매가 같은 변환을 따르고, 발은 좌우 발목을 중심으로 바짓단과 신발이 함께 회전한다. 비교 페이지의 전신과 확대 보기는 같은 배율을 쓴다. 브라우저 검사는 모자 없는 후디 착장에서 머리 주변의 폭, 골반 너비, 양쪽 발목 위치가 원화 기준에서 벗어나는 경우를 잡는다.

`cel_style.py`는 EEVEE 조명의 밝기를 세 단계로 나눠 바탕색에 입힌다. 얼굴은 UV 원화의 눈과 입이 잘 읽히도록 부드러운 명암을 쓰고, 금속 장식에는 좁은 반사광을 쓴다. 의상의 잔 요철을 줄이고 모델에서 만든 큰 주름을 색면으로 드러냈다. 화면 합성에서 어두운 자주색 외곽선을 2px 덧댄다. 각 재질의 `Wardrobe cel shading` 그룹에서 그림자와 하이라이트를 조정할 수 있다.

머리카락은 폭과 끝 위치가 서로 다른 얇은 메시를 겹쳐 만든다. 앞머리는 가르마에서 비스듬히 내려오고 베레모 아래 뿌리는 따로 눌러 두었다. 얼굴의 단면을 부드럽게 이었고, 턱 아래와 목에는 자연스럽게 이어지는 색을 넣었다.

`Wardrobe layered hair` 재질은 셀 명암, 뿌리와 골의 그림자, 반사광과 잔결을 순서대로 합성한다. `Lilac pigments`는 바탕색이다. `Hair paint masks`의 빨강은 그림자, 초록은 반사광 띠, 파랑은 잔결의 강도를 지정한다. `Hair stroke UV`는 가닥을 따라 잔결이 흐르게 한다. 각 레이어를 Blender 노드 그룹에서 조절하고 합성한 결과를 투명 이미지로 출력한다.

[2D 애니메이션풍 제작과 검사 기준](STYLE-GUIDE.md)에서 머리와 각 의상의 기준을 확인한다.

## 게임 옷장의 출력

게임은 같은 고정 카메라에서 출력한 투명 WebP를 불러온다. 상·하의 착장 사진은 조합별 파일로 저장해 화면에 필요한 사진만 내려받는다. 상의와 하의는 같은 Blender 장면에 입힌 뒤 고정 카메라로 함께 촬영한다. 웹에서는 해당 착장의 투명 사진 위아래로 피부·헤어·모자·신발·소품을 조립한다. 옷감의 무늬는 기존 의상 패턴을 새 몸판에 맞춰 투영한다. 모자·가방 같은 장식과 묶음머리는 원화 윤곽을 살린 얕은 입체 표현을 쓴다. 멜빵 가슴판은 몸판에 올리고 코트의 앞판·안감·안쪽 니트는 같은 장면에 둔다. 치마 아래 맨다리는 실제 다리 모델로 앞뒤 가림을 계산해 피부색을 바꿀 공간을 남긴다. 목과 턱도 같은 장면에 둔다. 카메라에서 목에 가려지는 뒷깃은 투명하게 남기고 앞깃은 옷감으로 출력하므로 선택한 피부색이 목까지 이어진다. 하의 선택 카드는 개별 의상을 보여준다.

동그란 안경은 `wardrobe_glasses.py`에서 스튜디오 얼굴의 콧등 깊이를 기준으로 양쪽 테와 브리지, 귀로 돌아가는 다리를 모델링한다. `wardrobe_native.py`로 다시 촬영할 때는 같은 장면의 얼굴이 안경다리를 가린다. 렌즈 안쪽은 투명하게 남긴다. 가방은 끈 위쪽을 충분히 길게 출력하고 옷장에서 착장 사진의 알파로 어깨에 맞춘다. 두리 친구는 발을 어깨선에 놓고 머리와 날개가 옆머리 앞으로 나오도록 한다.

아래 명령은 위에서 만든 같은 해상도의 Blender 장면을 사용한다. 로컬 사이트를 8000번 포트에서 제공하고 Playwright Chromium, Python의 Pillow·NumPy·SciPy를 준비한다. 패커 출력은 빈 임시 폴더에서 확인한 후 manifest와 해시가 붙은 시트를 함께 배포한다.

```bash
node scripts/avatar-studio/wardrobe_sources.cjs /tmp/wardrobe/patterns http://localhost:8000/
blender -b /tmp/alchankki.blend --python-exit-code 1 --python scripts/avatar-studio/wardrobe_native.py -- /tmp/wardrobe/native
blender -b /tmp/alchankki.blend --python-exit-code 1 --python scripts/avatar-studio/wardrobe_forms.py -- /tmp/wardrobe/native
python scripts/avatar-studio/wardrobe_pack.py /tmp/wardrobe/patterns /tmp/wardrobe/native /tmp/wardrobe/output
blender -b /tmp/alchankki.blend --python-exit-code 1 --python scripts/avatar-studio/wardrobe_forms.py -- /tmp/wardrobe/native --library /tmp/wardrobe/forms.blend
python scripts/avatar-studio/wardrobe_outfits.py prepare /tmp/wardrobe/patterns /tmp/wardrobe/native /tmp/wardrobe/prints
blender -b /tmp/alchankki.blend --python-exit-code 1 --python scripts/avatar-studio/wardrobe_photograph.py -- /tmp/wardrobe/forms.blend /tmp/wardrobe/prints /tmp/wardrobe/photos
python scripts/avatar-studio/wardrobe_outfits.py pack /tmp/wardrobe/photos /tmp/wardrobe/prints /tmp/wardrobe/output
node tests/avatar-wardrobe-browser.cjs
```

새 아이템은 카탈로그와 원화 피팅을 등록한 뒤 해당 부위의 모델 또는 출력 패턴을 지정한다. 프린트 상의는 `wardrobe_collar.py`에 뒷목·앞목 높이, 너비, 기울기를 등록한다. 680×1060 카메라에서 높은 깃과 둥근 목선의 앞쪽 경계를 잡고, 데님과 멜빵에서 피부색을 바꿔도 옷감 색과 깃의 높이가 유지되는지 검사한다. 후디와 코트는 실제 착용 원본을 기준으로 확대 비교한다. 상의·하의 전체 조합의 허리와 코트 앞섶도 실제 출력 픽셀로 검사한다. 같은 부위의 아이템, 모든 헤어·모자 조합, 12가지 피부·표정이 실제로 서로 다른 픽셀을 그리는지 브라우저 검사가 확인한다.

## 긴 헤어 5종

위의 최종 해상도 장면과 원화 등록 목록, 같은 장면으로 렌더한 얼굴을 사용한다. Blender의 메모리가 누적되지 않도록 헤어마다 새 프로세스에서 촬영한다. 아래 예시는 저장소 루트에서 실행한다.

```bash
for cut in chocolate ebony milktea twins moon
do
  blender -b /tmp/alchankki.blend -t 2 --python-exit-code 1 \
    --python scripts/avatar-studio/long_hair.py -- /tmp/wardrobe/native \
    --style "$cut" --blend "/tmp/wardrobe/$cut.blend" || exit 1
done
python scripts/avatar-studio/pack_long_hair.py /tmp/wardrobe/native \
  /tmp/wardrobe/patterns/items.json /tmp/wardrobe/long-output
```

각 장면에는 하나의 스타일에 맞춘 앞뒤 모발 컬렉션이 있다. 기존 가르마와 정수리 메시를 공유하고 관자놀이, 귀 옆 가닥, 어깨선과 긴 뒷머리는 각각 조형한다. `--blend`는 검토용 장면을 저장할 때만 지정한다. 출력 폴더의 long-hair-v2.json과 WebP를 함께 docs/assets/studio-wardrobe/에 넣고 avatar-wardrobe-browser, avatar-runtime-browser 검사를 실행한다. 헤어 가격과 소유권은 렌더 결과와 별도로 관리한다.
