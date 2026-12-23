import type { Loadout } from './equipment'

export interface Mercenary {
  readonly id: string
  readonly name: string
  readonly loadout: Loadout
}

/** 손님이 가게에 들어올 때 제시하는 의뢰 */
export interface Customer {
  readonly mercenary: Mercenary
  /** 작업에 쓸 수 있는 시간(분) */
  readonly timeLimit: number
  readonly budget: number
  /** 작업이 끝나면 떠날 던전 */
  readonly dungeonId: string
  /** 맞이할 때 시작하는 대화 */
  readonly dialogueId?: string
}

/** 현재 응대 중인 손님의 진행 상태 */
export interface Visit extends Customer {
  readonly minutesSpent: number
  /** 지금까지의 청구액. 작업을 완료할 때 한 번에 받는다. */
  readonly billed: number
  readonly workCount: number
}

export function startVisit(customer: Customer): Visit {
  return { ...customer, minutesSpent: 0, billed: 0, workCount: 0 }
}
