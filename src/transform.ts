/**
 * 사진 위치. 모양 상자(정사각형)의 한 변을 1로 하고 상자 중심을 원점으로 쓴다.
 * 화면과 저장 이미지의 크기가 달라도 같은 값으로 그릴 수 있다.
 */
export type Transform = {
  x: number
  y: number
  /** 1이면 사진이 상자를 빈틈없이 채운다. */
  scale: number
  /** 라디안 */
  rotation: number
}

export type Point = { x: number; y: number }

export const IDENTITY: Transform = { x: 0, y: 0, scale: 1, rotation: 0 }

const MIN_SCALE = 0.2
const MAX_SCALE = 12
/** 사진이 상자 밖으로 완전히 사라지지 않게 남겨 두는 길이 */
const KEEP_VISIBLE = 0.15

/** scale이 1일 때 사진의 가로세로 */
export function coverSize(width: number, height: number) {
  const short = Math.min(width, height)
  return { w: width / short, h: height / short }
}

/** 손가락이 from에서 to로 움직인 만큼 옮긴다. 한 개면 이동, 두 개면 확대와 회전까지. */
export function applyGesture(t: Transform, from: Point[], to: Point[], aspect: { w: number; h: number }): Transform {
  if (from.length === 0 || from.length !== to.length) return t
  if (from.length === 1) {
    return keepVisible({ ...t, x: t.x + to[0].x - from[0].x, y: t.y + to[0].y - from[0].y }, aspect)
  }

  const [a0, b0] = from
  const [a1, b1] = to
  const v0 = { x: b0.x - a0.x, y: b0.y - a0.y }
  const v1 = { x: b1.x - a1.x, y: b1.y - a1.y }
  const d0 = Math.hypot(v0.x, v0.y)
  const d1 = Math.hypot(v1.x, v1.y)
  if (d0 < 1e-6 || d1 < 1e-6) return t

  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, (t.scale * d1) / d0))
  const k = scale / t.scale
  const turn = Math.atan2(v1.y, v1.x) - Math.atan2(v0.y, v0.x)
  const cos = Math.cos(turn)
  const sin = Math.sin(turn)
  const dx = t.x - (a0.x + b0.x) / 2
  const dy = t.y - (a0.y + b0.y) / 2
  return keepVisible(
    {
      x: (a1.x + b1.x) / 2 + k * (cos * dx - sin * dy),
      y: (a1.y + b1.y) / 2 + k * (sin * dx + cos * dy),
      scale,
      rotation: t.rotation + turn,
    },
    aspect,
  )
}

function keepVisible(t: Transform, { w, h }: { w: number; h: number }): Transform {
  const cos = Math.abs(Math.cos(t.rotation))
  const sin = Math.abs(Math.sin(t.rotation))
  const maxX = 0.5 + (t.scale * (w * cos + h * sin)) / 2 - KEEP_VISIBLE
  const maxY = 0.5 + (t.scale * (w * sin + h * cos)) / 2 - KEEP_VISIBLE
  return { ...t, x: Math.max(-maxX, Math.min(maxX, t.x)), y: Math.max(-maxY, Math.min(maxY, t.y)) }
}
