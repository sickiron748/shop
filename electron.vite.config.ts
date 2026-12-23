import { defineConfig } from 'electron-vite'

// 진입점은 electron-vite 기본 경로(src/main/index.ts, src/renderer/index.html)를 사용한다.
export default defineConfig({
  main: {},
  renderer: {
    optimizeDeps: {
      // Phaser는 단일 ESM 파일로 배포되어 사전 번들이 필요 없다.
      // 일부 Windows 환경에서는 사전 번들 폴더의 이름 변경이 EPERM으로 실패한다.
      exclude: ['phaser'],
    },
  },
})
