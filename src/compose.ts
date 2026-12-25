import type { Mask } from './mask'
import type { Box } from './render'
import type { Point } from './transform'

/** 가장자리가 잘리지 않게 두는 틈(px) */
const PADDING = 2
const SAMPLES = 800

const outlines = new Map<string, Point[]>()

/** 모양의 바깥선을 따라 찍은 점 (0~100 좌표) */
function outline(d: string): Point[] {
  let points = outlines.get(d)
  if (!points) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', d)
    const length = path.getTotalLength()
    points = Array.from({ length: SAMPLES }, (_, i) => {
      const { x, y } = path.getPointAtLength((length * i) / SAMPLES)
      return { x, y }
    })
    if (outlines.size > 60) outlines.clear() // 직접 그린 모양이 계속 쌓이지 않게
    outlines.set(d, points)
  }
  return points
}

/** 크기와 회전까지 적용한 모양이 차지하는 범위. 상자 중심이 원점이고 한 변이 1인 좌표 */
function maskBounds(mask: Mask) {
  const cos = Math.cos(mask.rotation) * mask.scale
  const sin = Math.sin(mask.rotation) * mask.scale
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const p of outline(mask.d)) {
    const dx = p.x - mask.pivot.x
    const dy = p.y - mask.pivot.y
    const x = (mask.pivot.x + cos * dx - sin * dy) / 100 - 0.5
    const y = (mask.pivot.y + sin * dx + cos * dy) / 100 - 0.5
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  return { left, right, top, bottom }
}

/** 잘라낸 모양에 꼭 맞는 저장 이미지의 크기와, 그 안에서 모양 상자가 놓이는 자리 */
export function fitToMask(mask: Mask, longSide: number): { width: number; height: number; box: Box } {
  const b = maskBounds(mask)
  const w = b.right - b.left
  const h = b.bottom - b.top
  const side = (longSide - PADDING * 2) / Math.max(w, h)
  const width = Math.ceil(w * side) + PADDING * 2
  const height = Math.ceil(h * side) + PADDING * 2
  return {
    width,
    height,
    box: { cx: width / 2 - ((b.left + b.right) / 2) * side, cy: height / 2 - ((b.top + b.bottom) / 2) * side, side },
  }
}
