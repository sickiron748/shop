import { expect, test } from 'vitest'
import { createTurnState, endTurn } from './turn'

test('플레이어 다음은 적 차례이고 턴 번호는 유지된다', () => {
  expect(endTurn(createTurnState())).toEqual({ turn: 1, side: 'enemy' })
})

test('양쪽이 모두 행동하면 턴 번호가 증가한다', () => {
  expect(endTurn(endTurn(createTurnState()))).toEqual({ turn: 2, side: 'player' })
})

test('원래 상태를 변경하지 않는다', () => {
  const state = createTurnState()
  endTurn(state)
  expect(state).toEqual({ turn: 1, side: 'player' })
})
