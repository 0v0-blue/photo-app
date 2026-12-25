import type { Mask } from './mask'
import { coverSize, type Point, type Transform } from './transform'

/** 화면 미리보기와 저장이 함께 쓰는 그리기 코드 */

export type Box = { cx: number; cy: number; side: number }

/** 그릴 사진. width와 height는 원본의 가로세로라서 줄인 사진도 같은 자리에 그려진다. */
export type PhotoImage = { image: CanvasImageSource; width: number; height: number }

export function drawMaskedPhoto(
  ctx: CanvasRenderingContext2D,
  photo: PhotoImage,
  mask: Mask,
  t: Transform,
  box: Box,
) {
  // 0~100 좌표의 모양을 기준점에서 키우고 돌린 다음 상자에 맞게 옮긴다.
  const matrix = new DOMMatrix()
    .translate(-0.5, -0.5)
    .scale(0.01)
    .translate(mask.pivot.x, mask.pivot.y)
    .rotate((mask.rotation * 180) / Math.PI)
    .scale(mask.scale)
    .translate(-mask.pivot.x, -mask.pivot.y)
  const path = new Path2D()
  path.addPath(new Path2D(mask.d), matrix)

  ctx.save()
  ctx.translate(box.cx, box.cy)
  ctx.scale(box.side, box.side)
  ctx.clip(path, mask.fillRule)
  ctx.rotate(mask.photo.rotation)
  ctx.scale(mask.photo.scale, mask.photo.scale)
  drawPlacedPhoto(ctx, photo, t)
  ctx.restore()
}

/** 자르지 않은 사진을 놓인 위치 그대로 그린다. 직접 그리기 화면에서 쓴다. */
export function drawUncutPhoto(ctx: CanvasRenderingContext2D, photo: PhotoImage, t: Transform, box: Box) {
  ctx.save()
  ctx.translate(box.cx, box.cy)
  ctx.scale(box.side, box.side)
  drawPlacedPhoto(ctx, photo, t)
  ctx.restore()
}

function drawPlacedPhoto(ctx: CanvasRenderingContext2D, photo: PhotoImage, t: Transform) {
  const { w, h } = coverSize(photo.width, photo.height)
  ctx.translate(t.x, t.y)
  ctx.rotate(t.rotation)
  ctx.scale(t.scale, t.scale)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(photo.image, -w / 2, -h / 2, w, h)
}

/** 그리는 중인 선. 점은 상자 중심이 원점이고 한 변이 1인 좌표 */
export function drawStroke(ctx: CanvasRenderingContext2D, points: Point[], box: Box) {
  if (!points.length) return
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath()
  for (const p of points) ctx.lineTo(box.cx + p.x * box.side, box.cy + p.y * box.side)
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 7
  ctx.stroke()
  ctx.strokeStyle = '#0f7c86'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.restore()
}
