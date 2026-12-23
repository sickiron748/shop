# TurnBasedGame (가칭)

Steam 출시를 목표로 하는 2D 시간 흐름형 경영 시뮬레이션. TypeScript, Phaser 4, Electron을 사용한다.
아직 기획 초기 단계라 진행 구조만 있고, 수치와 데이터는 임시값이다.

## 시작하기

Node.js 22.12 이상이 필요하다.

```
npm install
npm run dev
```

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 모드 실행. 화면 코드는 저장하면 바로 반영된다 |
| `npm test` | 테스트 실행 |
| `npm run typecheck` | 타입 검사 |
| `npm run build` | 타입 검사 후 `out/`에 빌드 |
| `npm run package` | `dist/win-unpacked/`에 Windows 실행 폴더 생성 |

F11은 전체 화면, F12는 개발자 도구(개발 모드 전용)다.

## 폴더

- `src/core/`: 순수 게임 규칙. Phaser, Electron, DOM을 import하지 않는다.
- `src/renderer/`: 화면. Scene은 입력을 core에 전달하고 상태를 표시한다.
- `src/renderer/public/assets/`: 이미지 등 에셋. `placeholder.png`는 임시 이미지다.
- `src/main/`: Electron 창 관리.

## 게임 흐름

실시간도 턴제도 아니다. 플레이어가 행동할 때만 시간이 흐르고, 영업시간이 끝나면 하루를 넘긴다.

1. 손님(용병)을 맞이한다. 한 번에 한 명만 받는다.
2. 손님의 제한 시간과 예산 안에서 장비를 교체하거나, 옵션을 변경하거나, 수리한다.
   원가는 상점이 내고, 청구액은 작업을 완료할 때 받는다.
3. 작업을 완료하면 용병이 던전으로 떠난다.
4. 시간이 지나 용병이 돌아오면 정산한다. 성공하면 추가금과 명성을 얻고, 실패하면 명성이 떨어진다.

마감까지 남은 시간보다 오래 걸리는 작업은 시작할 수 없다.
NPC와는 선택지형 대화로 소통하며, 대화 중에는 다른 행동을 할 수 없다.

## core 구조

화면은 `startGame`으로 시작하고 `dispatch(state, command, context)`로만 상태를 바꾼다.

| 파일 | 역할 |
|---|---|
| `game.ts` | 명령 처리, 시간 진행, 이벤트 |
| `state.ts` | 전체 게임 상태 |
| `time.ts` | 날짜, 시각, 영업시간 계산 |
| `equipment.ts` | 장비와 착용 슬롯 |
| `visit.ts` | 용병과 응대 중인 손님 |
| `work.ts` | 교체, 옵션 변경, 수리 |
| `expedition.ts` | 던전 원정과 결과 |
| `dialogue.ts`, `story.ts` | 선택지형 대화, 스토리 플래그와 트리거 |
| `rules.ts` | 수치와 공식(현재 임시값) |
| `content.ts` | 손님, 던전, 대화 데이터(현재 임시값) |

## 화면

기준 해상도는 640×360이며 `src/renderer/src/config.ts`에서 정한다.
창 크기에 맞춰 정수 배로만 확대하고, 남는 공간은 검은 여백으로 둔다.

## 기획 미정

- 교체용 장비 조달 방법(구매, 제작): 현재는 시작 재고만 사용한다
- 교체로 빠진 기존 장비: 현재는 손님이 가져간다
- 용병의 재방문과 사망, 파산, 엔딩: 현재는 없다

## 나중에 할 일

- 게임 이름 확정: `package.json`, `electron-builder.yml`의 `appId`, `index.html`의 제목, 앱 아이콘
- 픽셀 한글 폰트 선정: 현재는 시스템 폰트라 확대하면 글자가 거칠다
- Steam API 연동: Steamworks App ID 발급 후
- 저장, 다국어, 사운드, 게임패드, ESLint, CI
