import * as Phaser from 'phaser'
import { provisionalContent } from '../../../core/content'
import { dispatch, startGame, type GameCommand, type GameContext } from '../../../core/game'
import { provisionalRules } from '../../../core/rules'
import type { GameState } from '../../../core/state'
import { dayOf, minuteOfDay } from '../../../core/time'
import { FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config'

const context: GameContext = {
  rules: provisionalRules,
  content: provisionalContent,
  random: Math.random,
}

/** 규칙은 core에 맡기고, 입력 전달과 상태 표시만 한다. */
export class GameScene extends Phaser.Scene {
  private state!: GameState
  private statusText!: Phaser.GameObjects.Text

  constructor() {
    super('Game')
  }

  create(): void {
    this.state = startGame(context)

    this.statusText = this.add.text(16, 12, '', { fontFamily: FONT_FAMILY, fontSize: 16 })
    this.add
      .text(GAME_WIDTH - 16, 12, 'ESC: 타이틀', { fontFamily: FONT_FAMILY, fontSize: 16 })
      .setOrigin(1, 0)
    this.add
      .text(GAME_WIDTH - 16, GAME_HEIGHT - 16, '하루 마감', {
        fontFamily: FONT_FAMILY,
        fontSize: 16,
        backgroundColor: '#3b5dc9',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(1, 1)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.send({ type: 'endDay' }))

    this.input.keyboard?.once('keydown-ESC', () => this.scene.start('Title'))
    this.render()
  }

  private send(command: GameCommand): void {
    const result = dispatch(this.state, command, context)
    if (!result.ok) return
    this.state = result.state
    this.render()
  }

  private render(): void {
    const { now, gold, reputation } = this.state
    const minutes = minuteOfDay(now)
    const pad = (value: number) => String(value).padStart(2, '0')
    const time = `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`
    this.statusText.setText(`${dayOf(now)}일차 ${time} · 돈 ${gold} · 명성 ${reputation}`)
  }
}
