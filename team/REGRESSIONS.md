# 회귀 방지 기록

작업 전에는 이번 변경과 겹치는 행의 검사를 찾는다. 결함을 다시 만들 수 있는 가장 작은 입력을 정하고 수정 전후 결과를 비교한다. 기존 오류를 고치는 경우 해당 행을 보완한다. 새 오류는 같은 형식으로 추가한다. 개인 저장값은 복사하지 않고 테스트용 입력을 만든다.

| 재현 조건과 증상 | 원인과 지켜야 할 동작 | 반복 검사 |
|---|---|---|
| 마지막 3수에 목표 수치가 흐려짐 | 밝은 경고 배경이 기존 흰색 진행 숫자를 가렸다. 어두운 배경과 밝은 테두리를 유지한다. | puzzle-objectives-browser에서 320px 마지막 수에 명도 대비 4.5 이상과 수호자 잔여 체력 확인 |
| 코디 여러 부위를 선택하고 포인트를 벌러 갔다가 돌아옴 | 화면 전환 시 초안을 비우므로 출발 전에 선택만 임시 보관한다. 복원만으로 결제하지 않는다. | first-visit-browser에서 뒤로가기와 퀘스트 지급 후 명시적 구매 |
| 캐릭터 옆 버튼을 눌러도 반응이 없음 | 투명한 캔버스가 터치를 가로챘다. 단축 버튼만 캐릭터보다 위에서 터치를 받는다. | avatar, collection, avatar-runtime 브라우저 검사 |
| 긴 머리에 모자를 쓴 뒤 얼굴 또는 머리 카드 표시 실패 | 신규 머리 ID를 기존 모자 도감에서 바로 찾지 않는다. 모자에 맞는 앞머리 키로 자르기 범위를 구한다. | avatar-wardrobe의 신규 45조합 |
| 지도의 일부 지역이 없을 때 옷장 배지에서 오류 발생 | 미등록 지역은 잠금 처리해 보상과 합산에서 제외한다. | journey-map의 임시 1,495판 자료 |
| 잠긴 칸에서 특수 조각이 생긴 뒤 진행 저장 실패 | 새 조각이 예전 잠금 속성까지 물려받았다. 새 칸에는 색과 특수 효과만 넣고 매 수 저장 가능성을 확인한다. | `scripts/check-journey.mjs`, `tests/expansion.test.mjs` |
| 선물과 빈칸이 한 열에 있거나 선물의 출발점이 잘못된 경우 | 낙하 경로와 복원 규칙이 다른 배치를 막는다. 출발 칸과 열, 선물 중복, 미션 잔량을 검사한다. | `tests/expansion.test.mjs` |
| 클리어 직후 건너뛰기·새로고침·재도전 | 연출 도중에 보상을 처리하면 이탈 시 빠지거나 두 번 들어갈 수 있다. 유효한 마지막 수에서 판을 저장하고 같은 보상 ID는 한 번만 반영한다. | `tests/stage-flow-browser.cjs`, `tests/expansion-browser.cjs` |
| 기기 저장이 가득 찼거나 세트 일부를 이미 보유 | 미리보기로 소유권을 바꾸지 않는다. 지역 조건과 보유 여부를 다시 확인하고 미보유분 결제와 착장을 한 번에 저장한다. | `tests/expansion.test.mjs`, `tests/collection.test.mjs` |
| 신규 판·옷 추가 후 이전 저장이 무효가 되는 위험 | 기존 배치, 순서, 목표, 지갑에 기록된 가격을 고정한다. 값 변경이 필요하면 이전 버전 저장을 읽는 이행 검사가 먼저다. | `tests/published.test.mjs`, `tests/journey-catalog.test.mjs` |
| 모바일에서 옷장이나 기록으로 전환할 때 페이지가 다시 로드됨 | 렌더러를 비동기로 분리하고 숨긴 캔버스를 해제한다. 지도는 작은 초상 하나만 유지한다. 로드 실패 중에도 게임과 메뉴가 동작해야 한다. 실제 기기 종료 원인은 별도 확인한다. | `tests/avatar-runtime-browser.cjs`, `tests/avatar-recovery-browser.cjs` |
| 상하의·목·손목·신발 접합과 모자·헤어가 어긋남 | 같은 카메라와 착장 조합을 쓰고 기존 접합 기준을 보존한다. 무늬 변경은 원본 레이어 안에서만 처리하고 확대해서 확인한다. | `tests/avatar-qa.test.mjs`, `tests/avatar-wardrobe-browser.cjs`, `tests/avatar-footwear-browser.cjs`, [착장 기준](REQUEST-MEMORY.md) |
| 시간 경계를 넘기는 퀘스트와 언어 전환 | 완료 시각을 기준으로 갱신한다. 언어와 무관하게 같은 진행 키를 유지한다. WebKit에서 전환 후 실제 선택 지역·단계 범위를 읽는다. | `tests/quests-browser.cjs`, `tests/language-browser.cjs` |
| 16번 번개 안내가 다른 교환을 추천함 | 판 모양이 바뀌면 첫 힌트도 달라진다. 실제 첫 교환으로 번개가 생기는 배치를 선택한다. | `tests/puzzle-objectives-browser.cjs` |
| 75번과 76번에 같은 외곽이 연속 등장 | 지역 경계에서도 직전 판과 비교한다. 외곽은 연속 사용을 피하고 장애물·얼음 조합은 전체에서 중복을 확인한다. | `scripts/check-journey.mjs` |
| 지도에서 초상이 이웃 번호를 가림 | 모든 경로에서 초상·별·왕관 공간을 확보한다. 작은 화면에서도 가장자리와 다른 번호를 확인한다. | `tests/board-designs.test.mjs`, `tests/board-designs-browser.cjs` |
| 재시작 취소 후 크기와 목표 불일치 위험 | 슬롯·이전 수·재시작 백업의 버전을 각각 읽는다. 기존 진행이 있는 15번에서 새 판을 열고 새로고침 후 취소해 본다. | `tests/board-designs-browser.cjs`, `tests/published.test.mjs` |
| 새잎 상의를 입고 옷장에 들어가면 크림 줄무늬로 바뀌는 미리보기 | 기본 컬렉션에 없을 때 첫 항목을 자동 선택하던 코드가 원인이었다. 지역 상의 2벌과 기본 상의 2벌을 함께 확인하고 부위·필터를 바꿔도 선택 전까지 착장을 유지한다. | `tests/collection-browser.cjs` |
| 보유품과 잠긴 0 P 보상이 구매 가능 필터에 섞일 위험 | 소유권을 먼저 분리한다. 지역 별과 완주를 수령 시점에 다시 확인하고 현재 착장과 지갑 금액을 보존한다. | `tests/collection.test.mjs`, `tests/expansion-browser.cjs` |
| 지역 세트와 수호자가 다른 지역으로 연결될 위험 | 모든 세트의 세 부위를 검증하고 챕터 번호를 대조한다. 36번에서 귤빛 세트의 수호자 등장과 최종 기록을 확인한다. | `tests/collection.test.mjs`, `tests/expansion-browser.cjs` |

## 검증과 기록

- 변경한 규칙의 검사를 먼저 실행하고 관련 기능을 함께 확인한다. 전체 단위 검사는 `node --test tests/*.test.mjs`로 실행한다.
- 브라우저는 `python3 -m http.server 8000 --directory docs`로 로컬 사본을 띄운 뒤 Playwright가 설치된 환경에서 실행한다. 예를 들어 `AVATAR_BROWSER=webkit node tests/expansion-browser.cjs`로 지역 보상부터 결과 재접속까지 확인한다.
- 배포 시 커밋별 Pages 결과와 브라우저 검사를 구분한다. CI는 변경을 탐지하고 보고한다. 자동으로 과거 배포를 되돌리지 않는다.
- 새 기록에는 해당 기능의 변경 이유, 검증한 환경과 입력, 남은 위험을 남긴다. 관찰하지 않은 지표를 성과로 적지 않는다.
