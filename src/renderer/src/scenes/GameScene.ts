import * as Phaser from 'phaser'
import { createTurnState, endTurn, type TurnState } from '../../../core/turn'
import { FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config'

/** 규칙은 core에 맡기고, 입력 전달과 상태 표시만 한다. */
export class GameScene extends Phaser.Scene {
  private state!: TurnState
  private turnText!: Phaser.GameObjects.Text

  constructor() {
    super('Game')
  }

  create(): void {
    this.state = createTurnState()

    this.turnText = this.add.text(16, 12, '', { fontFamily: FONT_FAMILY, fontSize: 16 })
    this.add
      .text(GAME_WIDTH - 16, 12, 'ESC: 타이틀', { fontFamily: FONT_FAMILY, fontSize: 16 })
      .setOrigin(1, 0)
    this.add
      .text(GAME_WIDTH - 16, GAME_HEIGHT - 16, '턴 종료', {
        fontFamily: FONT_FAMILY,
        fontSize: 16,
        backgroundColor: '#3b5dc9',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(1, 1)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        this.state = endTurn(this.state)
        this.render()
      })

    this.input.keyboard?.once('keydown-ESC', () => this.scene.start('Title'))
    this.render()
  }

  private render(): void {
    const side = this.state.side === 'player' ? '플레이어' : '적'
    this.turnText.setText(`${this.state.turn}턴 · ${side} 차례`)
  }
}
