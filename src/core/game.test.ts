import { expect, test } from 'vitest'
import type { GameContent } from './content'
import { availableChoices } from './dialogue'
import { EMPTY_LOADOUT, type Item, type ItemKind } from './equipment'
import { dispatch, startGame, type GameCommand, type GameContext } from './game'
import type { GameRules } from './rules'
import type { GameState } from './state'
import { MINUTES_PER_DAY } from './time'
import type { Customer } from './visit'

const item = (id: string, kind: ItemKind, durability = 100): Item => ({
  id,
  name: id,
  kind,
  options: [{ stat: 'power', value: 1 }],
  durability,
  maxDurability: 100,
})

const OPEN = 540
const CLOSE = 1080

interface Overrides {
  rules?: Partial<GameRules>
  content?: Partial<GameContent>
  customer?: Partial<Customer>
  roll?: number
}

function createContext({ rules, content, customer, roll = 0 }: Overrides = {}): GameContext {
  return {
    rules: {
      hours: { open: OPEN, close: CLOSE },
      startingGold: 100,
      receiveMinutes: 10,
      quoteWork: () => ({ minutes: 30, cost: 10, price: 25 }),
      changeOption: (_item, option) => ({ ...option, value: 9 }),
      successChance: () => 0.5,
      expeditionOutcome: (_dungeon, success) =>
        success ? { gold: 50, reputation: 2 } : { gold: 0, reputation: -3 },
      ...rules,
    },
    content: {
      startingInventory: [item('ring-a', 'ring'), item('ring-b', 'ring')],
      dungeons: [{ id: 'cave', name: '동굴', minutes: 60 }],
      dialogues: {},
      triggers: [],
      nextCustomer: () => ({
        mercenary: {
          id: 'merc',
          name: '용병',
          loadout: { ...EMPTY_LOADOUT, armor: item('old-armor', 'armor', 40) },
        },
        timeLimit: 120,
        budget: 100,
        dungeonId: 'cave',
        ...customer,
      }),
      ...content,
    },
    random: () => roll,
  }
}

function run(context: GameContext, commands: GameCommand[], state = startGame(context)): GameState {
  for (const command of commands) {
    const result = dispatch(state, command, context)
    if (!result.ok) throw new Error(`${command.type}: ${result.reason}`)
    state = result.state
  }
  return state
}

const receive: GameCommand = { type: 'receiveCustomer' }
const complete: GameCommand = { type: 'completeVisit' }
const decline: GameCommand = { type: 'declineVisit' }
const endDay: GameCommand = { type: 'endDay' }
const repair: GameCommand = { type: 'work', work: { type: 'repair', slot: 'armor' } }
const changeOption: GameCommand = {
  type: 'work',
  work: { type: 'changeOption', slot: 'armor', optionIndex: 0 },
}
const replace = (slot: 'ring1' | 'ring2' | 'helmet', itemId: string): GameCommand => ({
  type: 'work',
  work: { type: 'replace', slot, itemId },
})
const pick = (choiceId: string): GameCommand => ({ type: 'chooseDialogue', choiceId })

test('작업은 장비, 시간, 원가, 청구액에 반영된다', () => {
  const state = run(createContext(), [receive, repair, changeOption])
  expect(state.now).toBe(OPEN + 10 + 60)
  expect(state.gold).toBe(80)
  expect(state.visit).toMatchObject({ minutesSpent: 60, billed: 50, workCount: 2 })
  expect(state.visit?.mercenary.loadout.armor).toMatchObject({
    durability: 100,
    options: [{ stat: 'power', value: 9 }],
  })
})

test('작업을 완료하면 청구액을 받고 용병이 던전으로 떠난다', () => {
  const state = run(createContext(), [receive, repair, complete])
  expect(state.gold).toBe(100 - 10 + 25)
  expect(state.visit).toBeNull()
  expect(state.expeditions).toMatchObject([{ dungeonId: 'cave', returnsAt: state.now + 60 }])
})

test.each([
  { name: '성공', roll: 0, gold: 165, reputation: 2 },
  { name: '실패', roll: 0.9, gold: 115, reputation: -3 },
])('밤사이 귀환한 용병을 정산한다: $name', ({ roll, gold, reputation }) => {
  const state = run(createContext({ roll }), [receive, repair, complete, endDay])
  expect(state).toMatchObject({ now: MINUTES_PER_DAY + OPEN, gold, reputation, expeditions: [] })
})

test('다른 손님을 응대하는 중에도 귀환 시각이 되면 정산한다', () => {
  const context = createContext()
  const waiting = run(context, [receive, complete, receive, repair])
  expect(waiting.expeditions).toHaveLength(1)
  const result = dispatch(waiting, changeOption, context)
  expect(result).toMatchObject({
    ok: true,
    state: { expeditions: [], reputation: 2 },
    events: [{ type: 'workDone' }, { type: 'expeditionReturned', result: { success: true } }],
  })
})

test.each<{ reason: string; overrides: Overrides }>([
  { reason: 'not-enough-customer-time', overrides: { customer: { timeLimit: 29 } } },
  { reason: 'not-enough-budget', overrides: { customer: { budget: 24 } } },
  { reason: 'not-enough-gold', overrides: { rules: { startingGold: 9 } } },
  {
    reason: 'not-enough-business-hours',
    overrides: { rules: { hours: { open: OPEN, close: OPEN + 39 } } },
  },
])('제한을 넘는 작업은 거부한다: $reason', ({ reason, overrides }) => {
  const context = createContext(overrides)
  const state = run(context, [receive])
  const before = structuredClone(state)
  expect(dispatch(state, repair, context)).toEqual({ ok: false, reason })
  expect(state).toEqual(before)
})

test('제한에 딱 맞는 작업은 할 수 있고, 마감 시각에도 손님을 보내고 하루를 넘길 수 있다', () => {
  const context = createContext({
    rules: { startingGold: 10, hours: { open: OPEN, close: OPEN + 40 } },
    customer: { timeLimit: 30, budget: 25 },
  })
  const closed = run(context, [receive, repair, complete])
  expect(dispatch(closed, receive, context)).toEqual({
    ok: false,
    reason: 'not-enough-business-hours',
  })
  expect(run(context, [endDay], closed).now).toBe(MINUTES_PER_DAY + OPEN)
})

test('반지는 두 슬롯 모두에 착용하고, 사용한 재고는 사라진다', () => {
  const state = run(createContext(), [
    receive,
    replace('ring1', 'ring-a'),
    replace('ring2', 'ring-b'),
  ])
  expect(state.visit?.mercenary.loadout).toMatchObject({
    ring1: { id: 'ring-a' },
    ring2: { id: 'ring-b' },
  })
  expect(state.inventory).toEqual([])
})

test.each<{ reason: string; command: GameCommand }>([
  { reason: 'wrong-slot', command: replace('helmet', 'ring-a') },
  { reason: 'item-not-found', command: replace('ring1', 'none') },
  { reason: 'empty-slot', command: { type: 'work', work: { type: 'repair', slot: 'boots' } } },
  {
    reason: 'option-not-found',
    command: { type: 'work', work: { type: 'changeOption', slot: 'armor', optionIndex: 5 } },
  },
])('대상이 잘못된 작업은 거부한다: $reason', ({ reason, command }) => {
  const context = createContext()
  expect(dispatch(run(context, [receive]), command, context)).toEqual({ ok: false, reason })
})

test('손님은 한 명만 받고, 작업 전에만 거절할 수 있다', () => {
  const context = createContext()
  const visiting = run(context, [receive])
  expect(dispatch(visiting, receive, context)).toEqual({ ok: false, reason: 'visit-active' })
  expect(dispatch(visiting, endDay, context)).toEqual({ ok: false, reason: 'visit-active' })
  expect(run(context, [decline], visiting)).toMatchObject({ visit: null, expeditions: [] })

  const worked = run(context, [repair], visiting)
  expect(dispatch(worked, repair, context)).toEqual({ ok: false, reason: 'nothing-to-repair' })
  expect(dispatch(worked, decline, context)).toEqual({
    ok: false,
    reason: 'work-already-started',
  })
})

const talk: Partial<GameContent> = {
  dialogues: {
    intro: {
      start: 'hello',
      nodes: {
        hello: {
          speaker: '촌장',
          text: '안녕하신가',
          choices: [
            {
              id: 'accept',
              text: '돕겠습니다',
              effects: [
                { type: 'setFlag', flag: 'met-chief' },
                { type: 'gold', amount: 5 },
                { type: 'reputation', amount: 1 },
              ],
              next: 'bye',
            },
            { id: 'secret', text: '비밀', when: { flags: ['unknown'] }, next: null },
          ],
        },
        bye: { speaker: '촌장', text: '고맙네', choices: [{ id: 'end', text: '끝', next: null }] },
      },
    },
  },
}

test('트리거는 한 번만 대화를 열고, 대화 중에는 선택만 할 수 있다', () => {
  const context = createContext({
    content: { ...talk, triggers: [{ id: 'day2', when: { minDay: 2 }, dialogueId: 'intro' }] },
  })
  expect(startGame(context).dialogue).toBeNull()

  const talking = run(context, [endDay])
  expect(talking.dialogue).toEqual({ dialogueId: 'intro', nodeId: 'hello' })
  expect(availableChoices(talking, context.content.dialogues).map(({ id }) => id)).toEqual([
    'accept',
  ])
  expect(dispatch(talking, endDay, context)).toEqual({ ok: false, reason: 'dialogue-active' })
  expect(dispatch(talking, pick('secret'), context)).toEqual({
    ok: false,
    reason: 'choice-unavailable',
  })

  const done = run(context, [pick('accept'), pick('end'), endDay], talking)
  expect(done).toMatchObject({
    dialogue: null,
    gold: 105,
    reputation: 1,
    story: { flags: ['met-chief'], firedTriggers: ['day2'] },
  })
})

test('첫날 조건의 트리거는 게임 시작과 함께 실행된다', () => {
  const context = createContext({
    content: { ...talk, triggers: [{ id: 'opening', when: {}, dialogueId: 'intro' }] },
  })
  expect(startGame(context).dialogue?.dialogueId).toBe('intro')
})

test('손님을 맞이하면 손님의 대화가 시작된다', () => {
  const context = createContext({ content: talk, customer: { dialogueId: 'intro' } })
  const state = run(context, [receive])
  expect(state.visit).not.toBeNull()
  expect(state.dialogue?.dialogueId).toBe('intro')
})
