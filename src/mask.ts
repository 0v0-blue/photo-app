import { DEFAULT_SIZE, type Doc, type MaskShape } from './history'
import { getShape, PHOTO_FRAME } from './shapes'
import { coverSize, type Point } from './transform'

/** 그리기 코드에 넘기는 모양. 좌표는 0~100 */
export type Mask = {
  d: string
  fillRule: CanvasFillRule
  pivot: Point
  scale: number
  /** 라디안 */
  rotation: number
  /** 사진을 놓을 때 더하는 배율과 회전(라디안) */
  photo: { scale: number; rotation: number }
}

const MIN_SCALE = 0.2
/** 기준 화면에서 위 도구 줄과 아래 끝에 닿지 않는 최대 크기 */
const MAX_SCALE = 1.22

function sizeToScale(size: number) {
  return size <= DEFAULT_SIZE
    ? MIN_SCALE + (1 - MIN_SCALE) * (size / DEFAULT_SIZE)
    : 1 + (MAX_SCALE - 1) * ((size - DEFAULT_SIZE) / (100 - DEFAULT_SIZE))
}

/** 시안에서 모양 상자의 한 변(px) */
const BASE_PX = 600

/** 슬라이더 옆에 보여 줄 크기(px). 화면을 나눠도 같은 값이 나오게 시안 화면을 기준으로 한다. */
export const sizeToPx = (size: number) => Math.round(sizeToScale(size) * BASE_PX)

/** 직접 넣은 크기(px)를 슬라이더 값으로. 범위를 벗어나면 가장 가까운 값 */
export function pxToSize(px: number) {
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, px / BASE_PX))
  return scale <= 1
    ? ((scale - MIN_SCALE) / (1 - MIN_SCALE)) * DEFAULT_SIZE
    : DEFAULT_SIZE + ((scale - 1) / (MAX_SCALE - 1)) * (100 - DEFAULT_SIZE)
}

/** 직접 넣은 각도를 슬라이더 값으로. 270도는 -90도처럼 같은 방향으로 바꾼다. */
export function degreesToRotation(degrees: number) {
  const turn = Math.abs(degrees) <= 180 ? degrees : ((((degrees + 180) % 360) + 360) % 360) - 180
  return (turn / 180) * 50 + 50
}

/** 회전 슬라이더 값을 각도로. 가운데가 0도 */
const toDegrees = (rotation: number) => ((rotation - 50) / 50) * 180
/** 슬라이더 옆에 보여 줄 각도. -0이 되지 않게 0을 더한다. */
export const rotationToDegrees = (rotation: number) => Math.round(toDegrees(rotation)) + 0

/** 둥근 사진의 모서리 반지름. 긴 변이 100일 때 */
const FRAME_RADIUS = 2.2
/** 사진 끝의 반투명한 선이 보이지 않게 사진을 아주 조금 키운다. */
const FRAME_BLEED = 1.004

/** 사진과 같은 비율의 모서리가 둥근 네모 */
function framePath({ w, h }: { w: number; h: number }) {
  const long = Math.max(w, h)
  const r = FRAME_RADIUS
  const [x, y] = [50 - (50 * w) / long, 50 - (50 * h) / long]
  const [iw, ih] = [100 - 2 * (x + r), 100 - 2 * (y + r)]
  const arc = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`
  return `M${x + r} ${y}h${iw}${arc(r, r)}v${ih}${arc(-r, r)}h${-iw}${arc(-r, -r)}v${-ih}${arc(r, -r)}z`
}

const AS_IS = { scale: 1, rotation: 0 }

export function toMask({ shape, size, rotation }: Doc, photo: { width: number; height: number }): Mask {
  const scale = sizeToScale(size)
  const angle = (toDegrees(rotation) * Math.PI) / 180
  if (shape.kind === 'preset' && shape.name === PHOTO_FRAME) {
    const cover = coverSize(photo.width, photo.height)
    // 사진 전체가 모양에 꼭 맞고, 키우거나 돌리면 사진도 함께 커지고 돌아간다.
    const fit = (FRAME_BLEED * Math.max(1, scale)) / Math.max(cover.w, cover.h)
    return { d: framePath(cover), fillRule: 'nonzero', pivot: { x: 50, y: 50 }, scale, rotation: angle, photo: { scale: fit, rotation: angle } }
  }
  return shape.kind === 'preset'
    ? { d: getShape(shape.name).d, fillRule: 'evenodd', pivot: { x: 50, y: 50 }, scale, rotation: angle, photo: AS_IS }
    : // 손으로 그린 선은 처음과 끝이 겹치기 쉬워서, 겹친 곳이 구멍이 되지 않는 nonzero로 채운다.
      { d: shape.d, fillRule: 'nonzero', pivot: shape.pivot, scale, rotation: angle, photo: AS_IS }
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
