import * as Phaser from 'phaser'
import { FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config'

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title')
  }

  create(): void {
    const centerX = GAME_WIDTH / 2

    this.add.image(centerX, 110, 'placeholder').setScale(2)
    this.add
      .text(centerX, 190, '제목 미정', { fontFamily: FONT_FAMILY, fontSize: 32 })
      .setOrigin(0.5)
    this.add
      .text(centerX, GAME_HEIGHT - 80, '클릭 또는 Enter로 시작', {
        fontFamily: FONT_FAMILY,
        fontSize: 16,
      })
      .setOrigin(0.5)

    const start = () => this.scene.start('Game')
    this.input.once('pointerdown', start)
    this.input.keyboard?.once('keydown-ENTER', start)
  }
}
