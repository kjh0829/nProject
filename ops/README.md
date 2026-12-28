# 알찬끼 Lightsail 배포 및 복구 절차

**현황** · 현재 공개 게임은 GitHub Pages에서 무료로 동작한다. AWS 배포는 기본적으로 꺼져 있다. 아래는 전용 Ubuntu 24.04 LTS 한 대와 공개 GitHub 저장소를 가정한 절차다. 인프라·도메인 구입과 실제 계정 연결은 별도 결정이 필요하다.

## 1. 비용을 발생시키기 전

1. [출시 점검표](../team/briefs/LAUNCH.md)에서 회사·서비스 이름, 연락처, 약관, 개인정보, 데이터 수명과 복구 책임자를 결정한다. 상표와 스토어 중복을 심사한 뒤 도메인을 고른다.
2. Node 24 설치 환경에서 아래 검사를 실행한다. 관리자와 웹사이트는 같은 시험 DB를 사용한다. 저장소 외부의 전용 시험 경로를 쓰는 것을 권장한다.

```sh
node --test tests/*.test.mjs
bash tests/release.sh
node scripts/offline-catalog.mjs --check
node scripts/check-journey.mjs
node server/main.mjs
# 별도 터미널, 저장소 루트
node server/admin.mjs
```

게임은 http://127.0.0.1:3090/ 이다. 관리자는 http://127.0.0.1:3091/ 에서 터미널에 나온 일회 실행용 키로 접속한다. 키는 실행마다 달라지며 유효시간은 30분이다. 조회 전용이 기본이며 관리 작업은 `node server/admin.mjs --write`로 별도 실행한다. 브라우저 비밀번호 저장을 사용하지 않는다. 운영 키·SSH 개인 키·DB·로그를 채팅이나 저장소에 올리지 않는다.

## 2. AWS에서 직접 준비할 것

- 계정 MFA, 비용 경보, 운영용 최소 권한 계정과 복구 연락처를 설정한다. 서울 리전 Lightsail에서 Linux 1GB와 공인 IPv4가 함께 있는 상품을 선택하고 세금, 스냅샷, 트래픽과 고정 IP 비용을 확인한다. 실제 사용자 데이터가 늘면 인스턴스 교체로 확장한다.
- 인스턴스에 고정 IPv4를 연결한다. HTTPS 443과 HTTP 80을 공개하고 관리용 SSH는 승인한 출발지로 제한한다. 3090과 3091은 열지 않는다. CI도 SSH가 필요하다. 허용할 고정 출발지가 없으면 자동 배포를 끄고 수동 배포를 유지한다. 고정 출발지 러너 사용 시 워크플로의 release 러너도 변경한다.
- 도메인의 주 호스트 A 레코드를 고정 IP로 연결한다. DNS를 제공하는 곳은 하나로 정한다. 동작을 검증하지 않은 IPv6에 AAAA 레코드를 추가하지 않는다. 한 호스트를 정해 다른 호스트에서는 그 주소로 넘긴다. 서로 다른 출처의 브라우저 기록은 공유되지 않는다.
- 사이트 인증용 콜백은 주 호스트의 `/api/callback/google`, `/api/callback/apple`이다. HTTPS와 운영 안내 확인 전에는 공급자 키를 비워 둔다.

## 3. 최초 설치

관리자와 별개인 배포 전용 Ed25519 키를 발급한다. 서버에는 공개 키만 복사한다. 새 전용 서버에서 검토한 커밋을 체크아웃한다. 아래 주소, 파일 경로와 SHA는 실제 값으로 바꾼다. 설치기는 Caddy·journald·계정·sudoers를 구성한다. 기존 서비스와 공유하지 않는다.

```sh
git clone --depth 1 -b master https://github.com/kjh0829/nProject.git
cd nProject
git rev-parse HEAD
sudo bash ops/install.sh game.example.org /home/ubuntu/publisher.pub
sudo -u gamepublish -H /usr/local/lib/alchankki/deploy.sh "$(git rev-parse HEAD)"
curl -fsS https://game.example.org/healthz
```

최초 배포는 검증한 SHA가 현재 master와 일치해야 한다. 최초 설치 시에만 빈 DB를 만든다. 서비스는 기존 DB가 없을 때 시작하지 않는다. 재설치 전에 백업 및 복원 리허설을 한다.

| 경로 | 의미 |
|---|---|
| /etc/alchankki/game.env | 관리자 전용 설정. COMMUNITY와 ANALYTICS는 기본 off, 값 on으로 각각 허용 |
| /etc/alchankki/backup.env | 별도 백업 설정. S3를 쓰면 이곳에서만 자격 구성 |
| /srv/alchankki/current | 배포한 코드의 심볼릭 링크 |
| /srv/alchankki/history | 배포 시각, SHA, 이전 버전, 실패 내역 |
| /var/lib/alchankki/game.sqlite | 보호 대상 SQLite 원본과 같은 디렉터리의 WAL |
| /var/backups/alchankki | 복구 사본과 SHA-256 확인 파일 |
| /usr/local/lib/alchankki | 설치 시 고정하는 배포·백업·감시 코드 |

설정 변경 후 `sudo systemctl restart alchankki`를 실행한다. 점검을 위해 `sudo touch /srv/alchankki/maintenance`를 실행하면 앱 요청이 503이 되고 상태 확인은 유지된다. 점검이 끝나면 파일을 제거한다. 배포 도중에는 손대지 않는다. HTTPS 인증서 발급, 터치 입력, 메모리와 저장 복구까지 확인한 뒤 외부에 알린다.

## 4. 배포와 장애 대응

- GitHub의 production 환경에 LIGHTSAIL_HOST, LIGHTSAIL_KNOWN_HOSTS, LIGHTSAIL_SSH_KEY를 등록한다. 호스트 키는 AWS 관리 콘솔에서 실제 지문과 대조한다. 환경 승인자와 master 보호 규칙을 설정한다. 승인한 뒤 저장소 변수 LIGHTSAIL_ENABLED를 true로 바꿀 때만 전송한다.
- `Prepare Lightsail release`의 verify가 성공하면 제한된 SSH 명령으로 커밋 번호를 전달한다. 서버는 저장소에서 master를 직접 가져오며 최신 SHA만 수용한다. 별도 모바일·Pages 워크플로의 완료까지 기다리지는 않으므로 승인자는 결과를 확인한다. 자동 배포는 docs와 server만 교체한다. ops 변경은 별도 검토 후 설치기를 다시 실행한다.
- 진행 중인 서버를 멈추고 검증 백업을 만든 다음 링크를 바꾼다. 새 버전 응답이 확인되지 않으면 이전 코드와 서비스를 복원한다. **짧은 점검 시간이 있다.** DB는 자동으로 과거 사본으로 되돌리지 않는다. 직전 버전과 호환되는 추가형 스키마만 자동 배포한다. 호환되지 않는 변경은 별도 점검·복구 계획이 필요하다.
- 최초 배포 실패 시 이전 버전이 없다. 연속 실패로 점검 상태가 유지되면 새 배포를 중지하고 history와 `sudo journalctl -u alchankki -n 100`을 먼저 확인한다. 배포가 성공한 이후 기능 결함은 원인 커밋을 되돌린 새 커밋으로 검증·배포한다.
- 5분마다 디스크 여유 15% 미만, 가용 메모리 10% 미만, 1분 부하 3 초과, 서버 응답과 36시간 이상 지난 백업을 검사한다. `systemctl list-timers 'alchankki*'`, `journalctl -u alchankki-monitor`로 확인한다. 외부 알림은 미연결이다. 전용 서버의 systemd 저널 설정은 디스크 120MB, 보관 14일이다.
- 운영실은 공개 프록시에 연결하지 않는다. 운영자가 SSH 로컬 포워딩으로 127.0.0.1:3091을 연결하고 아래 명령을 실행한다. 변경 권한은 별도 승인한 운영자에게만 부여한다. 작업 사유에 개인 정보를 넣지 않는다.

```sh
sudo -u gameapp env DB_PATH=/var/lib/alchankki/game.sqlite BACKUP_DIR=/var/backups/alchankki node /srv/alchankki/current/server/admin.mjs
```

## 5. 백업과 복구

- 매일 03:10 UTC 자동 실행, 일간 7개·일요일 주간 4개·배포 전 5개를 보관한다. 정기적으로 다른 장비에서 복원 리허설을 한다. 같은 디스크의 백업은 서버 손실을 막지 못한다.
- 외부 복제는 AWS CLI와 최소 권한 쓰기 전용 자격, 공개 차단, 암호화와 보존·삭제 정책을 먼저 정한다. backup.env에 `BACKUP_S3=s3://버킷명/전용경로/` 형태의 실제 영문 경로를 설정한다. 사본과 체크섬을 각각 전송한다. 원격 삭제 정책은 S3 수명 주기로 설정한다. 원격 복구 키는 별도로 관리한다.
- 수동 백업은 `sudo systemctl start alchankki-backup@daily`이다. 복구는 기존 DB와 다른 경로를 사용한다. 백업 시점 이후의 게임 진행, 삭제된 계정, 동의 철회와 결제 상태를 대조한다. 필요한 삭제와 정산을 재적용한 뒤 점검을 해제한다.

```sh
sudo touch /srv/alchankki/maintenance
sudo systemctl stop alchankki alchankki-daily.timer
# 아래 파일명은 실제 검증할 사본으로 교체한다. 같은 이름 뒤에 .sha256 파일이 있어야 한다.
sudo -u gameapp node /usr/local/lib/alchankki/snapshot.mjs restore /var/backups/alchankki/daily-YYYY-MM-DD.sqlite /var/lib/alchankki/recovered.sqlite
```

원본과 WAL·SHM은 함께 별도 보관한다. 복구 사본은 로그인 세션과 미완료 로그인 요청을 지운다. 오프라인에서 확인한 뒤 서비스가 멈춘 동안 원본 파일 묶음을 안전한 새 폴더로 이동하고 복구 파일을 game.sqlite로 바꾼다. 기존 WAL을 섞지 않는다. `sudo systemctl start alchankki alchankki-daily.timer`로 다시 시작한다. healthz의 버전과 DB 상태를 확인하고 점검 파일을 제거한 뒤 테스트 계정으로 점검한다. 실패 시 즉시 점검 상태와 이전 원본 파일 묶음을 복구한다.

## 온라인 기능 공개 전 점검

운영 호스트의 검사 전용 셸에서 게임과 백업 설정을 읽을 권한이 있는 경우 `node --env-file=/etc/alchankki/game.env --env-file=/etc/alchankki/backup.env server/preflight.mjs`를 실행한다. 출력에는 설정값을 포함하지 않는다. 두 설정을 운영 게임 프로세스에 합치지 않는다. 대기가 있으면 종료값 1이다. 로컬 설정과 읽기 전용 SQLite 검사만 수행한다. DNS와 인증 콜백, 외부 버킷 복사 및 다른 경로로 복원은 직접 검증한다.

우편 테이블을 추가한 DB 버전 4는 버전 3에서 자동 이전한다. 버전 3 실행 파일은 4를 열 수 없다. 업그레이드 직전 백업과 체크섬을 보관한다. 배포 중 이전 버전 자동 복귀가 실패하면 점검을 유지하고 서비스를 정지한 뒤 위 복원 절차로 직전 백업을 **새 파일**에 복구한다. 새 버전에 이미 입력된 기록이 있다면 별도 보존하고 대조한 후 전환한다. DB 버전 번호를 수동으로 낮추거나 원본을 덮어쓰지 않는다.
