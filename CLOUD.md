# 런웨이팝 개인 클라우드 작업 기록

## 이어서 작업할 위치

- 이 대화의 클라우드 컴퓨터에서 `/workspace/runway-cloud`를 사용한다. 새 작업 전 이 문서, AGENTS.md, git status, 현재 3000번 리스너와 Cloud HTTP 포털을 확인한다. 진행 내용과 검증 결과를 아래에 추가한다.
- 기존 폴더와 Runway-Pop-Resume.zip은 초기 검색에서 발견되지 않았다. 원래 /workspace/nProject 체크아웃(29f6b98)은 보존했다. 최신 master f972056bcd4bc430a18c92a49fa6927a3ecf7ac6을 별도 복제했다. 변경은 이 복제본 안에만 있다. 회원용 소스와 문서는 GitHub의 `cloud/runway-pop` 브랜치에서 관리한다. 테스트는 개인 클라우드에서 진행한다. master 병합, Pages 배포 및 공개 홈페이지 변경은 별도 요청이 있을 때만 한다.
- Node.js 24.22.1과 node:sqlite를 사용한다. scripts/try-runway.mjs로 최초 기동을 점검했다. 해당 스크립트의 A/B 샘플은 trial-data/runway-sample.sqlite에 남는다. 회원용 진입점은 scripts/cloud-runway.mjs다. 두 버전을 같은 포트에서 함께 실행하지 않는다.
- 이 환경의 소유자 인증 HTTP 미리보기 3000만 사용한다. 모바일 브라우저에서 같은 ChatGPT 계정으로 인증한 후 게임 아이디와 비밀번호로 가입한다. 첫 가입자만 운영자이며 별도 기본 비밀번호는 없다. /admin에서 회원별 잔액, 의상 개수, 최근 활동·거래 300건 및 백업 목록을 본다. 설정의 운영실 링크로도 진입 가능하다.

## 구현 및 데이터 경계

- server/main.mjs, service.mjs의 cloud 옵션으로 회원 화면과 API를 활성화한다. 기존 인증 시험판과는 별도로 server/member.mjs가 scrypt와 회원별 무작위 salt, 7일 세션을 관리한다. DB에는 세션 토큰의 해시만 저장한다. 로그아웃 시 해당 세션을 지운다.
- docs/member-init.js와 member-store.mjs가 브라우저 저장 키를 회원별로 구분하고 서버 지갑을 사용한다. 게임 도중의 판, 프로필 등 기기 데이터는 기존 선택적 백업 기능을 유지한다. 기기 백업을 올려도 서버 지갑을 대체하지 않는다. 회원용 오프라인 설치는 사용하지 않는다.
- 서버에서 기존 avatar-store 동작을 검증된 회원 상태에 적용한다. 지갑 버전과 세션을 다시 검사하고 소유권, 잔액 및 거래 기록을 SQLite 트랜잭션으로 함께 반영한다. 가입 100P, 당일 첫 출석 10P, 첫 여행 클리어 80P다. 별은 기존 ledger에서 별도로 관리한다.
- 스테이지·여행·자유 플레이·일일·퀘스트는 최초 보드부터 교환 순서를 재실행한다. 자유 플레이는 서버 발급 시드를 쓴다. 이벤트는 기존 fair-core의 재실행을 사용한다. 과거 실험실 모드는 회원 보상 대상에서 제외했다. 여러 기기의 동시 변경 충돌 시 새로고침 후 재시도한다.
- 회원 DB는 trial-data/cloud/members.sqlite다. SQLite WAL과 부속 파일을 실행 중에 복사하거나 삭제하지 않는다. trial-data 전체는 Git과 웹 경로에서 제외했다. 외부 결제와 통계 수집을 켜지 않았다.

## 기동과 복구

개인 미리보기 실행기는 작업 폴더, 명령과 호스트를 저장하고 클라우드 재개 시 기동한다. 상시 가동은 보장되지 않는다. 환경 자체가 삭제되면 동일 환경 안의 백업도 사라질 수 있다.

1. 서버 교체가 필요하면 3000번 프로세스가 이 시험판인지 확인하고 `/usr/bin/python3 -IS /run/codex/preview.py forget 3000` 후 해당 Node PID에만 SIGTERM을 보낸다. 종료를 확인한다.
2. 복원 요청이 있을 때만 운영실에서 확인한 백업 파일명으로 `node scripts/cloud-restore.mjs 파일명.sqlite`를 실행한다. 기동 중이면 포트 검사에서 중단한다. 체크섬과 DB 무결성을 검사하고 세션을 지운 복구본으로 교체한다. 직전 DB는 같은 폴더에 before-restore-로 시작하는 이름으로 보존한다. 복구 후 재로그인이 필요하다.
3. /workspace/runway-cloud에서 현재 Cloud 포털의 주소 중 호스트만 preview_host에 넣고 아래 명령으로 등록한다. 로그인 정보는 넣지 않는다.

```sh
CODEX_PREVIEW_HOST="$preview_host" /usr/bin/python3 -IS /run/codex/preview.py start 3000 "$(command -v node)" scripts/cloud-runway.mjs
```

4. 0.0.0.0:3000 리스너와 내부 네트워크 주소의 /healthz, /, 미로그인 /api/admin 응답(401)을 확인한다. 버전은 runway-members-v1이다. 휴대폰에는 실제 포털 주소를 전달한다.
5. 자동 백업은 실행 중 UTC 날짜별 최초 1회, 운영실 수동 백업은 즉시 생성한다. trial-data/cloud/backups에 daily 7개와 release 5개까지 체크섬과 함께 보관한다. 새 DB의 첫 자동 백업은 비어 있을 수 있으므로 중요한 변경 뒤에는 운영실에서 백업한다.

## 검증 기록

- `node --test tests/{avatar,puzzle,rehearsal,online,backup,cloud}.test.mjs`로 기존 회귀와 회원 검사를 진행했다. 별도 DB로 회원 격리, 로그인 실패, 의상 구매와 미소유 착용 차단, 허위 점수, 중복 지급, 운영 권한, 복원 후 세션 무효화 및 기존 DB 보존을 검사했다.
- `node tests/cloud-browser.cjs`로 격리된 포트의 Chromium 375×812 터치 모드에서 가입, 출석, 여행 1단계 클리어, 새로고침, 운영실, 백업, 로그아웃을 확인했다. 실제 휴대폰의 소유자 인증과 절전 후 복귀는 직접 확인하지 않았다.
