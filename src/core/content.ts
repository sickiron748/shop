import type { Dialogues } from './dialogue'
import { EMPTY_LOADOUT, type Item } from './equipment'
import type { Dungeon } from './expedition'
import type { GameState } from './state'
import type { StoryTrigger } from './story'
import type { Customer } from './visit'

/** 게임에 등장하는 데이터 */
export interface GameContent {
  readonly startingInventory: readonly Item[]
  readonly dungeons: readonly Dungeon[]
  readonly dialogues: Dialogues
  readonly triggers: readonly StoryTrigger[]
  /** 다음 손님을 정한다. */
  nextCustomer(state: GameState, random: () => number): Customer
}

/** 구조 확인용 임시 데이터. 대화 화면이 생길 때까지 대화는 비워 둔다. */
export const provisionalContent: GameContent = {
  startingInventory: [
    {
      id: 'sample-sword',
      name: '임시 검',
      kind: 'mainWeapon',
      options: [{ stat: 'attack', value: 5 }],
      durability: 100,
      maxDurability: 100,
    },
  ],
  dungeons: [{ id: 'sample-dungeon', name: '임시 던전', minutes: 12 * 60 }],
  dialogues: {},
  triggers: [],
  nextCustomer: (state) => ({
    mercenary: {
      id: `mercenary-${state.now}`,
      name: '임시 용병',
      loadout: {
        ...EMPTY_LOADOUT,
        armor: {
          id: `armor-${state.now}`,
          name: '임시 갑옷',
          kind: 'armor',
          options: [{ stat: 'defense', value: 3 }],
          durability: 40,
          maxDurability: 100,
        },
      },
    },
    timeLimit: 120,
    budget: 200,
    dungeonId: 'sample-dungeon',
  }),
}
