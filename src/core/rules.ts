import type { Item, ItemOption } from './equipment'
import type { Dungeon, ExpeditionOutcome } from './expedition'
import type { BusinessHours } from './time'
import type { Mercenary } from './visit'
import type { Quote, Work } from './work'

/** 수치와 공식. 진행 흐름(game.ts)과 분리해 밸런스만 따로 바꿀 수 있게 한다. */
export interface GameRules {
  readonly hours: BusinessHours
  readonly startingGold: number
  /** 손님을 맞이하는 데 걸리는 시간(분) */
  readonly receiveMinutes: number
  quoteWork(work: Work, item: Item): Quote
  changeOption(item: Item, option: ItemOption, random: () => number): ItemOption
  /** 0~1 */
  successChance(mercenary: Mercenary, dungeon: Dungeon): number
  expeditionOutcome(dungeon: Dungeon, success: boolean): ExpeditionOutcome
}

const PROVISIONAL_QUOTES: Record<Work['type'], Quote> = {
  replace: { minutes: 10, cost: 0, price: 100 },
  changeOption: { minutes: 60, cost: 30, price: 60 },
  repair: { minutes: 30, cost: 10, price: 20 },
}

/** 임시값. 밸런스를 정하면 교체한다. */
export const provisionalRules: GameRules = {
  hours: { open: 9 * 60, close: 18 * 60 },
  startingGold: 500,
  receiveMinutes: 10,
  quoteWork: (work) => PROVISIONAL_QUOTES[work.type],
  changeOption: (_item, option, random) => ({ ...option, value: 1 + Math.floor(random() * 10) }),
  // TODO: 장비 옵션과 내구도, 던전 난이도를 반영한다.
  successChance: () => 0.5,
  expeditionOutcome: (_dungeon, success) =>
    success ? { gold: 50, reputation: 1 } : { gold: 0, reputation: -1 },
}
