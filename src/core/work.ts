import { canEquip, type EquipmentSlot, type Item } from './equipment'
import type { GameRules } from './rules'
import type { Visit } from './visit'

export type Work =
  | { readonly type: 'replace'; readonly slot: EquipmentSlot; readonly itemId: string }
  | { readonly type: 'changeOption'; readonly slot: EquipmentSlot; readonly optionIndex: number }
  | { readonly type: 'repair'; readonly slot: EquipmentSlot }

export interface Quote {
  readonly minutes: number
  /** 상점이 내는 원가 */
  readonly cost: number
  /** 손님에게 청구하는 금액 */
  readonly price: number
}

export type WorkRejection =
  | 'item-not-found'
  | 'wrong-slot'
  | 'empty-slot'
  | 'option-not-found'
  | 'nothing-to-repair'

export type WorkPlan =
  | { readonly ok: true; readonly item: Item; readonly quote: Quote }
  | { readonly ok: false; readonly reason: WorkRejection }

/**
 * 작업 대상 장비와 견적을 구한다. 화면에서 작업 전에 견적을 보여줄 때도 사용한다.
 * 교체는 재고의 새 장비가, 나머지는 착용 중인 장비가 대상이다.
 */
export function planWork(
  visit: Visit,
  inventory: readonly Item[],
  work: Work,
  rules: GameRules,
): WorkPlan {
  let item: Item | null
  if (work.type === 'replace') {
    item = inventory.find(({ id }) => id === work.itemId) ?? null
    if (!item) return { ok: false, reason: 'item-not-found' }
    if (!canEquip(work.slot, item)) return { ok: false, reason: 'wrong-slot' }
  } else {
    item = visit.mercenary.loadout[work.slot]
    if (!item) return { ok: false, reason: 'empty-slot' }
    if (work.type === 'changeOption' && !item.options[work.optionIndex]) {
      return { ok: false, reason: 'option-not-found' }
    }
    if (work.type === 'repair' && item.durability >= item.maxDurability) {
      return { ok: false, reason: 'nothing-to-repair' }
    }
  }
  return { ok: true, item, quote: rules.quoteWork(work, item) }
}

/** 작업을 마친 뒤 슬롯에 들어갈 장비를 만든다. */
export function finishItem(
  work: Work,
  item: Item,
  rules: GameRules,
  random: () => number,
): Item {
  switch (work.type) {
    case 'replace':
      return item
    case 'changeOption':
      return {
        ...item,
        options: item.options.map((option, index) =>
          index === work.optionIndex ? rules.changeOption(item, option, random) : option,
        ),
      }
    case 'repair':
      return { ...item, durability: item.maxDurability }
  }
}
