// 순수 게임 규칙. 이 폴더에서는 Phaser, Electron, DOM을 import하지 않는다.

export type Side = 'player' | 'enemy'

export interface TurnState {
  /** 1부터 시작. 양쪽이 한 번씩 행동을 마치면 1 증가한다. */
  readonly turn: number
  readonly side: Side
}

export function createTurnState(): TurnState {
  return { turn: 1, side: 'player' }
}

export function endTurn(state: TurnState): TurnState {
  return state.side === 'player'
    ? { turn: state.turn, side: 'enemy' }
    : { turn: state.turn + 1, side: 'player' }
}
