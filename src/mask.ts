import { DEFAULT_SIZE, type Doc, type MaskShape } from './history'
import { getShape } from './shapes'
import type { Point } from './transform'

/** 그리기 코드에 넘기는 모양. 좌표는 0~100 */
export type Mask = {
  d: string
  fillRule: CanvasFillRule
  pivot: Point
  scale: number
  /** 라디안 */
  rotation: number
}

const MIN_SCALE = 0.2
/** 기준 화면에서 위 도구 줄과 아래 끝에 닿지 않는 최대 크기 */
const MAX_SCALE = 1.22

function sizeToScale(size: number) {
  return size <= DEFAULT_SIZE
    ? MIN_SCALE + (1 - MIN_SCALE) * (size / DEFAULT_SIZE)
    : 1 + (MAX_SCALE - 1) * ((size - DEFAULT_SIZE) / (100 - DEFAULT_SIZE))
}

export function toMask({ shape, size, rotation }: Doc): Mask {
  const scale = sizeToScale(size)
  const angle = ((rotation - 50) / 50) * Math.PI
  return shape.kind === 'preset'
    ? { d: getShape(shape.name).d, fillRule: 'evenodd', pivot: { x: 50, y: 50 }, scale, rotation: angle }
    : // 손으로 그린 선은 처음과 끝이 겹치기 쉬워서, 겹친 곳이 구멍이 되지 않는 nonzero로 채운다.
      { d: shape.d, fillRule: 'nonzero', pivot: shape.pivot, scale, rotation: angle }
}

/** 점 사이의 최소 거리와 모양으로 인정할 최소 크기 (0~100 좌표) */
const MIN_STEP = 0.7
const MIN_EXTENT = 5

/** 그린 선을 부드럽게 이어 닫힌 모양으로 만든다. 너무 작으면 null */
export function strokeToShape(stroke: Point[]): MaskShape | null {
  const points: Point[] = []
  for (const p of stroke) {
    const last = points.at(-1)
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= MIN_STEP) points.push(p)
  }
  if (points.length < 3) return null

  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  if (right - left < MIN_EXTENT || bottom - top < MIN_EXTENT) return null

  const n = (v: number) => Math.round(v * 100) / 100
  const mid = (a: Point, b: Point) => `${n((a.x + b.x) / 2)} ${n((a.y + b.y) / 2)}`
  let d = `M${mid(points.at(-1)!, points[0])}`
  points.forEach((p, i) => {
    d += `Q${n(p.x)} ${n(p.y)} ${mid(p, points[(i + 1) % points.length])}`
  })
  return { kind: 'drawn', d: d + 'z', pivot: { x: n((left + right) / 2), y: n((top + bottom) / 2) } }
}
