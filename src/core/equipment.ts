export type ItemKind =
  | 'helmet'
  | 'armor'
  | 'mainWeapon'
  | 'subWeapon'
  | 'belt'
  | 'necklace'
  | 'ring'
  | 'gloves'
  | 'boots'

/** 슬롯별로 착용할 수 있는 장비 종류 */
export const SLOT_KIND = {
  helmet: 'helmet',
  armor: 'armor',
  mainWeapon: 'mainWeapon',
  subWeapon: 'subWeapon',
  belt: 'belt',
  necklace: 'necklace',
  ring1: 'ring',
  ring2: 'ring',
  gloves: 'gloves',
  boots: 'boots',
} as const satisfies Record<string, ItemKind>

export type EquipmentSlot = keyof typeof SLOT_KIND

export interface ItemOption {
  /** 옵션 종류. 목록은 미정이다. */
  readonly stat: string
  readonly value: number
}

export interface Item {
  readonly id: string
  readonly name: string
  readonly kind: ItemKind
  readonly options: readonly ItemOption[]
  readonly durability: number
  readonly maxDurability: number
}

/** 비어 있는 슬롯은 null이다. */
export type Loadout = Readonly<Record<EquipmentSlot, Item | null>>

export const EMPTY_LOADOUT: Loadout = {
  helmet: null,
  armor: null,
  mainWeapon: null,
  subWeapon: null,
  belt: null,
  necklace: null,
  ring1: null,
  ring2: null,
  gloves: null,
  boots: null,
}

export function canEquip(slot: EquipmentSlot, item: Item): boolean {
  return SLOT_KIND[slot] === item.kind
}
