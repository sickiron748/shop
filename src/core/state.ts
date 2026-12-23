import type { GameContent } from './content'
import type { DialoguePosition } from './dialogue'
import type { Item } from './equipment'
import type { Expedition } from './expedition'
import type { GameRules } from './rules'
import type { StoryState } from './story'
import type { Visit } from './visit'

/** 게임의 전체 상태. 저장할 수 있도록 JSON으로 표현 가능한 값만 넣는다. */
export interface GameState {
  /** 1일차 0시부터 누적된 분 */
  readonly now: number
  readonly gold: number
  readonly reputation: number
  /** 상점 재고 */
  readonly inventory: readonly Item[]
  /** 응대 중인 손님. 한 번에 한 명만 받는다. */
  readonly visit: Visit | null
  readonly expeditions: readonly Expedition[]
  readonly dialogue: DialoguePosition | null
  readonly story: StoryState
}

export function createGameState(rules: GameRules, content: GameContent): GameState {
  return {
    now: rules.hours.open,
    gold: rules.startingGold,
    reputation: 0,
    inventory: content.startingInventory,
    visit: null,
    expeditions: [],
    dialogue: null,
    story: { flags: [], firedTriggers: [] },
  }
}
