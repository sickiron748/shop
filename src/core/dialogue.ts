import type { GameState } from './state'
import { applyEffect, meetsCondition, type Condition, type Effect } from './story'

export interface DialogueChoice {
  readonly id: string
  readonly text: string
  /** 만족하지 않으면 선택할 수 없다. */
  readonly when?: Condition
  readonly effects?: readonly Effect[]
  /** 다음 노드. null이면 대화를 끝낸다. */
  readonly next: string | null
}

export interface DialogueNode {
  readonly speaker: string
  readonly text: string
  /** 대화가 막히지 않도록 조건 없는 선택지를 하나 이상 둔다. */
  readonly choices: readonly DialogueChoice[]
}

export interface Dialogue {
  readonly start: string
  readonly nodes: Readonly<Record<string, DialogueNode>>
}

/** 대화 ID로 찾는 대화 목록 */
export type Dialogues = Readonly<Record<string, Dialogue>>

/** 진행 중인 대화의 위치 */
export interface DialoguePosition {
  readonly dialogueId: string
  readonly nodeId: string
}

export function openDialogue(dialogues: Dialogues, dialogueId: string): DialoguePosition {
  const dialogue = dialogues[dialogueId]
  if (!dialogue) throw new Error(`대화를 찾을 수 없음: ${dialogueId}`)
  return { dialogueId, nodeId: dialogue.start }
}

export function currentNode(dialogues: Dialogues, position: DialoguePosition): DialogueNode {
  const node = dialogues[position.dialogueId]?.nodes[position.nodeId]
  if (!node) throw new Error(`대화 노드를 찾을 수 없음: ${position.dialogueId}/${position.nodeId}`)
  return node
}

/** 지금 고를 수 있는 선택지 */
export function availableChoices(
  state: GameState,
  dialogues: Dialogues,
): readonly DialogueChoice[] {
  if (!state.dialogue) return []
  return currentNode(dialogues, state.dialogue).choices.filter(
    ({ when }) => !when || meetsCondition(state, when),
  )
}

/** 선택지의 효과를 적용하고 다음 노드로 이동한다. 고를 수 없는 선택지면 null이다. */
export function choose(
  state: GameState,
  dialogues: Dialogues,
  choiceId: string,
): GameState | null {
  const choice = availableChoices(state, dialogues).find(({ id }) => id === choiceId)
  if (!state.dialogue || !choice) return null
  const next = (choice.effects ?? []).reduce(applyEffect, state)
  return {
    ...next,
    dialogue: choice.next === null ? null : { ...state.dialogue, nodeId: choice.next },
  }
}
