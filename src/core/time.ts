// 시간은 1일차 0시부터 누적된 분(now) 하나로 표현한다.

export const MINUTES_PER_DAY = 24 * 60

/** 하루 안의 영업시간. 0시부터의 분으로 표현한다. */
export interface BusinessHours {
  readonly open: number
  readonly close: number
}

/** 1부터 시작하는 날짜 */
export function dayOf(now: number): number {
  return Math.floor(now / MINUTES_PER_DAY) + 1
}

export function minuteOfDay(now: number): number {
  return now % MINUTES_PER_DAY
}

export function minutesUntilClose(now: number, hours: BusinessHours): number {
  return Math.max(0, hours.close - minuteOfDay(now))
}

/** 다음 날 개점 시각 */
export function nextOpening(now: number, hours: BusinessHours): number {
  return dayOf(now) * MINUTES_PER_DAY + hours.open
}
