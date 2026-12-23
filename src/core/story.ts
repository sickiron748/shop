import type { GameState } from './state'
import { dayOf } from './time'

export interface StoryState {
  readonly flags: readonly string[]
  /** 이미 실행한 트리거. 트리거는 한 번만 실행한다. */
  readonly firedTriggers: readonly string[]
}

/** 적힌 조건을 모두 만족해야 한다. */
export interface Condition {
  readonly minDay?: number
  readonly minReputation?: number
  readonly flags?: readonly string[]
  readonly withoutFlags?: readonly string[]
}

export type Effect =
  | { readonly type: 'setFlag'; readonly flag: string }
  | { readonly type: 'gold'; readonly amount: number }
  | { readonly type: 'reputation'; readonly amount: number }

/** 조건을 만족하면 대화를 시작한다. */
export interface StoryTrigger {
  readonly id: string
  readonly when: Condition
  readonly dialogueId: string
}

export function meetsCondition(state: GameState, condition: Condition): boolean {
  const { flags } = state.story
  return (
    dayOf(state.now) >= (condition.minDay ?? 1) &&
    state.reputation >= (condition.minReputation ?? -Infinity) &&
    (condition.flags ?? []).every((flag) => flags.includes(flag)) &&
    !(condition.withoutFlags ?? []).some((flag) => flags.includes(flag))
  )
}

export function applyEffect(state: GameState, effect: Effect): GameState {
  switch (effect.type) {
    case 'setFlag':
      return state.story.flags.includes(effect.flag)
        ? state
        : { ...state, story: { ...state.story, flags: [...state.story.flags, effect.flag] } }
    case 'gold':
      return { ...state, gold: state.gold + effect.amount }
    case 'reputation':
      return { ...state, reputation: state.reputation + effect.amount }
  }
}

export function findTrigger(
  state: GameState,
  triggers: readonly StoryTrigger[],
): StoryTrigger | undefined {
  return triggers.find(
    ({ id, when }) => !state.story.firedTriggers.includes(id) && meetsCondition(state, when),
  )
}
