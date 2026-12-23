// 게임 진행의 유일한 입구. 화면은 startGame과 dispatch로만 상태를 바꾼다.

import type { GameContent } from './content'
import { choose, openDialogue } from './dialogue'
import { resolveExpedition, type Dungeon, type ExpeditionResult } from './expedition'
import type { GameRules } from './rules'
import { createGameState, type GameState } from './state'
import { findTrigger } from './story'
import { dayOf, minutesUntilClose, nextOpening } from './time'
import { startVisit, type Mercenary } from './visit'
import { finishItem, planWork, type Quote, type Work, type WorkRejection } from './work'

export interface GameContext {
  readonly rules: GameRules
  readonly content: GameContent
  /** 0 이상 1 미만의 난수 */
  readonly random: () => number
}

export type GameCommand =
  | { readonly type: 'receiveCustomer' }
  | { readonly type: 'work'; readonly work: Work }
  | { readonly type: 'completeVisit' }
  | { readonly type: 'declineVisit' }
  | { readonly type: 'chooseDialogue'; readonly choiceId: string }
  | { readonly type: 'endDay' }

/** 명령을 처리하며 일어난 일. 화면 연출과 알림에 사용한다. */
export type GameEvent =
  | { readonly type: 'customerArrived'; readonly mercenary: Mercenary }
  | { readonly type: 'workDone'; readonly work: Work; readonly quote: Quote }
  | { readonly type: 'visitCompleted'; readonly mercenary: Mercenary; readonly payment: number }
  | { readonly type: 'visitDeclined'; readonly mercenary: Mercenary }
  | {
      readonly type: 'expeditionReturned'
      readonly mercenary: Mercenary
      readonly dungeonId: string
      readonly result: ExpeditionResult
    }
  | { readonly type: 'dialogueOpened'; readonly dialogueId: string }
  | { readonly type: 'dayStarted'; readonly day: number }

export type Rejection =
  | WorkRejection
  | 'dialogue-active'
  | 'no-dialogue'
  | 'choice-unavailable'
  | 'visit-active'
  | 'no-visit'
  | 'work-already-started'
  | 'not-enough-customer-time'
  | 'not-enough-budget'
  | 'not-enough-gold'
  | 'not-enough-business-hours'

interface Progress {
  readonly state: GameState
  readonly events: readonly GameEvent[]
}

export type DispatchResult =
  | ({ readonly ok: true } & Progress)
  | { readonly ok: false; readonly reason: Rejection }

export function startGame({ rules, content }: GameContext): GameState {
  return openTriggeredDialogue(createGameState(rules, content), content).state
}

export function dispatch(
  state: GameState,
  command: GameCommand,
  context: GameContext,
): DispatchResult {
  const result = handle(state, command, context)
  if (!result.ok) return result
  const triggered = openTriggeredDialogue(result.state, context.content)
  return accept(triggered.state, [...result.events, ...triggered.events])
}

function handle(state: GameState, command: GameCommand, context: GameContext): DispatchResult {
  if (state.dialogue && command.type !== 'chooseDialogue') return reject('dialogue-active')

  switch (command.type) {
    case 'receiveCustomer':
      return receiveCustomer(state, context)
    case 'work':
      return doWork(state, command.work, context)
    case 'completeVisit':
      return completeVisit(state, context)
    case 'declineVisit':
      return declineVisit(state)
    case 'chooseDialogue':
      return chooseDialogue(state, command.choiceId, context)
    case 'endDay':
      return endDay(state, context)
  }
}

function receiveCustomer(state: GameState, context: GameContext): DispatchResult {
  const { rules, content, random } = context
  if (state.visit) return reject('visit-active')
  const remaining = minutesUntilClose(state.now, rules.hours)
  if (remaining === 0 || remaining < rules.receiveMinutes) {
    return reject('not-enough-business-hours')
  }

  const advanced = advanceTime(state, rules.receiveMinutes, context)
  const customer = content.nextCustomer(advanced.state, random)
  const events: GameEvent[] = [
    ...advanced.events,
    { type: 'customerArrived', mercenary: customer.mercenary },
  ]
  let next: GameState = { ...advanced.state, visit: startVisit(customer) }
  if (customer.dialogueId !== undefined) {
    next = { ...next, dialogue: openDialogue(content.dialogues, customer.dialogueId) }
    events.push({ type: 'dialogueOpened', dialogueId: customer.dialogueId })
  }
  return accept(next, events)
}

function doWork(state: GameState, work: Work, context: GameContext): DispatchResult {
  const { rules, random } = context
  const { visit } = state
  if (!visit) return reject('no-visit')
  const plan = planWork(visit, state.inventory, work, rules)
  if (!plan.ok) return plan

  const { item, quote } = plan
  if (quote.minutes > visit.timeLimit - visit.minutesSpent) {
    return reject('not-enough-customer-time')
  }
  if (quote.price > visit.budget - visit.billed) return reject('not-enough-budget')
  if (quote.cost > state.gold) return reject('not-enough-gold')
  if (quote.minutes > minutesUntilClose(state.now, rules.hours)) {
    return reject('not-enough-business-hours')
  }

  const { mercenary } = visit
  const loadout = { ...mercenary.loadout, [work.slot]: finishItem(work, item, rules, random) }
  const worked: GameState = {
    ...state,
    gold: state.gold - quote.cost,
    // 교체로 빠진 기존 장비는 손님이 가져간다.
    inventory:
      work.type === 'replace'
        ? state.inventory.filter(({ id }) => id !== work.itemId)
        : state.inventory,
    visit: {
      ...visit,
      mercenary: { ...mercenary, loadout },
      minutesSpent: visit.minutesSpent + quote.minutes,
      billed: visit.billed + quote.price,
      workCount: visit.workCount + 1,
    },
  }
  const advanced = advanceTime(worked, quote.minutes, context)
  return accept(advanced.state, [{ type: 'workDone', work, quote }, ...advanced.events])
}

function completeVisit(state: GameState, { content }: GameContext): DispatchResult {
  const { visit } = state
  if (!visit) return reject('no-visit')
  const { mercenary, dungeonId, billed } = visit
  const returnsAt = state.now + findDungeon(content, dungeonId).minutes
  return accept(
    {
      ...state,
      gold: state.gold + billed,
      visit: null,
      expeditions: [...state.expeditions, { mercenary, dungeonId, returnsAt }],
    },
    [{ type: 'visitCompleted', mercenary, payment: billed }],
  )
}

function declineVisit(state: GameState): DispatchResult {
  const { visit } = state
  if (!visit) return reject('no-visit')
  if (visit.workCount > 0) return reject('work-already-started')
  return accept({ ...state, visit: null }, [
    { type: 'visitDeclined', mercenary: visit.mercenary },
  ])
}

function chooseDialogue(
  state: GameState,
  choiceId: string,
  { content }: GameContext,
): DispatchResult {
  if (!state.dialogue) return reject('no-dialogue')
  const next = choose(state, content.dialogues, choiceId)
  return next ? accept(next) : reject('choice-unavailable')
}

function endDay(state: GameState, context: GameContext): DispatchResult {
  if (state.visit) return reject('visit-active')
  const minutes = nextOpening(state.now, context.rules.hours) - state.now
  const advanced = advanceTime(state, minutes, context)
  return accept(advanced.state, [
    ...advanced.events,
    { type: 'dayStarted', day: dayOf(advanced.state.now) },
  ])
}

/** 시간을 흘려 보내고, 그 사이 돌아온 용병을 귀환 순서대로 정산한다. 시간은 여기서만 바꾼다. */
function advanceTime(state: GameState, minutes: number, context: GameContext): Progress {
  const { rules, content, random } = context
  const now = state.now + minutes
  const returned = state.expeditions
    .filter(({ returnsAt }) => returnsAt <= now)
    .sort((a, b) => a.returnsAt - b.returnsAt)

  let { gold, reputation } = state
  const events = returned.map((expedition): GameEvent => {
    const { mercenary, dungeonId } = expedition
    const dungeon = findDungeon(content, dungeonId)
    const result = resolveExpedition(expedition, dungeon, rules, random)
    gold += result.gold
    reputation += result.reputation
    return { type: 'expeditionReturned', mercenary, dungeonId, result }
  })
  const expeditions = state.expeditions.filter(({ returnsAt }) => returnsAt > now)
  return { state: { ...state, now, gold, reputation, expeditions }, events }
}

/** 진행 중인 대화가 없고 조건을 만족한 트리거가 있으면 대화를 시작한다. */
function openTriggeredDialogue(state: GameState, content: GameContent): Progress {
  const trigger = state.dialogue ? undefined : findTrigger(state, content.triggers)
  if (!trigger) return { state, events: [] }
  const { id, dialogueId } = trigger
  return {
    state: {
      ...state,
      dialogue: openDialogue(content.dialogues, dialogueId),
      story: { ...state.story, firedTriggers: [...state.story.firedTriggers, id] },
    },
    events: [{ type: 'dialogueOpened', dialogueId }],
  }
}

function findDungeon(content: GameContent, dungeonId: string): Dungeon {
  const dungeon = content.dungeons.find(({ id }) => id === dungeonId)
  if (!dungeon) throw new Error(`던전을 찾을 수 없음: ${dungeonId}`)
  return dungeon
}

function accept(state: GameState, events: readonly GameEvent[] = []): DispatchResult {
  return { ok: true, state, events }
}

function reject(reason: Rejection): DispatchResult {
  return { ok: false, reason }
}
