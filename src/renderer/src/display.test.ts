import { expect, test } from 'vitest'
import { computeLayout } from './display'

const layout = (width: number, height: number, ratio = 1) =>
  computeLayout(width, height, ratio, 640, 360)

test('1080p와 4K는 여백 없이 정수 배로 채운다', () => {
  expect(layout(1920, 1080)).toEqual({ zoom: 3, left: 0, top: 0 })
  expect(layout(3840, 2160)).toEqual({ zoom: 6, left: 0, top: 0 })
})

test('딱 맞지 않으면 배율을 내리고 가운데에 놓는다', () => {
  expect(layout(1500, 800)).toEqual({ zoom: 2, left: 110, top: 40 })
})

test('Windows 배율 150%에서도 물리 픽셀 기준 정수 배다', () => {
  const { zoom, left, top } = layout(1280, 720, 1.5)
  expect(zoom * 1.5).toBeCloseTo(3)
  expect([left, top]).toEqual([0, 0])
})

test('창이 기준보다 작아도 1배 아래로 줄이지 않는다', () => {
  expect(layout(320, 180)).toEqual({ zoom: 1, left: 0, top: 0 })
})
