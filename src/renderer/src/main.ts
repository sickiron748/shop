import * as Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH } from './config'
import { computeLayout } from './display'
import { BootScene } from './scenes/BootScene'
import { GameScene } from './scenes/GameScene'
import { TitleScene } from './scenes/TitleScene'

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#1a1c2c',
  pixelArt: true,
  // 확대와 위치는 applyLayout에서 직접 계산한다.
  scale: { mode: Phaser.Scale.NONE },
  scene: [BootScene, TitleScene, GameScene],
})

function applyLayout(): void {
  const { zoom, left, top } = computeLayout(
    window.innerWidth,
    window.innerHeight,
    window.devicePixelRatio,
    GAME_WIDTH,
    GAME_HEIGHT,
  )
  game.canvas.style.left = `${left}px`
  game.canvas.style.top = `${top}px`
  // 위치를 먼저 바꿔야 Phaser가 새 위치로 마우스 좌표를 계산한다.
  game.scale.setZoom(zoom)
  game.canvas.style.visibility = 'visible'
}

game.events.once(Phaser.Core.Events.READY, () => {
  applyLayout()
  window.addEventListener('resize', applyLayout)
})
