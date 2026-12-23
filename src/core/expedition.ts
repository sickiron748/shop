import type { GameRules } from './rules'
import type { Mercenary } from './visit'

export interface Dungeon {
  readonly id: string
  readonly name: string
  /** 출발부터 귀환까지 걸리는 시간(분) */
  readonly minutes: number
}

/** 던전에 가 있는 용병 */
export interface Expedition {
  readonly mercenary: Mercenary
  readonly dungeonId: string
  readonly returnsAt: number
}

export interface ExpeditionOutcome {
  /** 추가금 */
  readonly gold: number
  /** 명성 변화량. 실패하면 음수다. */
  readonly reputation: number
}

export interface ExpeditionResult extends ExpeditionOutcome {
  readonly success: boolean
}

export function resolveExpedition(
  expedition: Expedition,
  dungeon: Dungeon,
  rules: GameRules,
  random: () => number,
): ExpeditionResult {
  const success = random() < rules.successChance(expedition.mercenary, dungeon)
  return { success, ...rules.expeditionOutcome(dungeon, success) }
}
