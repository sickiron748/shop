# TurnBasedGame (가칭)

Steam 출시를 목표로 하는 2D 턴제 게임. TypeScript, Phaser 4, Electron을 사용한다.
아직 기획 초기 단계라 실행, 빌드, 테스트 기반만 갖추고 있다.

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

## 화면

기준 해상도는 640×360이며 `src/renderer/src/config.ts`에서 정한다.
창 크기에 맞춰 정수 배로만 확대하고, 남는 공간은 검은 여백으로 둔다.

## 나중에 할 일

- 게임 이름 확정: `package.json`, `electron-builder.yml`의 `appId`, `index.html`의 제목, 앱 아이콘
- 픽셀 한글 폰트 선정: 현재는 시스템 폰트라 확대하면 글자가 거칠다
- Steam API 연동: Steamworks App ID 발급 후
- 저장, 다국어, 사운드, 게임패드, ESLint, CI
