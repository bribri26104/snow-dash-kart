# 스노우 대시 카트 레이싱 — 3단계 완성본 (온라인 멀티플레이어 & 등수별 리그)

한 반 최대 30명이 동시에 대기실에 입장해 방당 5명씩 대결하고, 1라운드(초원 성채) 후 전원 대기실에 모여 1등끼리·2등끼리 2라운드(북극 오로라) 결승전을 치르는 모듈형 웹 3D 카트 레이싱 게임입니다.

## 폴더 구조
- `shared/` : `tracks.js`(1·2라운드 4차선 코스), `karts.js`(7종 카트·4종 타이어), `items.js`(7종 아이템), `matchmaker.js`(최대 30명 랜덤/등수별 균등 조 편성), `models.json`(`.glb` 교체 매핑)
- `server/` : `server.js`(Express + Socket.io), `rooms/LobbyManager.js`(30명 대기실·관리자 PIN 제어), `race/RaceRoom.js`(방당 5명 20Hz 실시간 동기화)
- `client/src/` : 3D 맵(`MeadowCastleTrack.js`, `ArcticAuroraTrack.js`), 7종 카트 빌더(`KartBuilder.js`), 아이템 시스템(`ItemSystem.js`), 물리(`KartController.js`), 네트워크(`NetworkClient.js`)
- `render.yaml` : Render 무료/유료 서버 원클릭 배포 설정 파일

## 로컬 실행 방법
```bash
npm install
npm start
```
브라우저에서 `http://localhost:3000` 접속 후, 교사 화면에서 관리자 PIN(`1234`, 환경변수 `ADMIN_PIN`으로 변경 가능)을 입력해 1·2라운드를 진행합니다.

## 온라인 서버 배포 방법 (Render / Railway 기준)
1. 이 폴더를 GitHub 저장소에 업로드합니다.
2. Render에서 **New → Blueprint** 또는 **Web Service**를 선택해 저장소를 연결합니다(`render.yaml` 자동 인식).
3. 환경변수 `ADMIN_PIN`에 원하시는 교사용 비밀번호를 설정한 뒤 배포하면 생성된 `https://...` 주소를 반 학생들에게 공유해 바로 동시 접속할 수 있습니다.
