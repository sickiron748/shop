export interface DisplayLayout {
  /** CSS 픽셀 기준 확대 배율 */
  zoom: number
  /** CSS 픽셀 기준 캔버스 위치 */
  left: number
  top: number
}

/**
 * 게임 화면을 물리 픽셀 기준 정수 배로 확대하고 가운데에 놓는다.
 * Windows 배율이 125%, 150%여도 픽셀 크기가 균일하도록 devicePixelRatio를 반영한다.
 */
export function computeLayout(
  viewWidth: number,
  viewHeight: number,
  pixelRatio: number,
  gameWidth: number,
  gameHeight: number,
): DisplayLayout {
  const physicalWidth = Math.round(viewWidth * pixelRatio)
  const physicalHeight = Math.round(viewHeight * pixelRatio)
  const scale = Math.max(
    1,
    Math.floor(Math.min(physicalWidth / gameWidth, physicalHeight / gameHeight)),
  )
  const offset = (view: number, game: number) =>
    Math.max(0, Math.floor((view - game * scale) / 2)) / pixelRatio

  return {
    zoom: scale / pixelRatio,
    left: offset(physicalWidth, gameWidth),
    top: offset(physicalHeight, gameHeight),
  }
}
