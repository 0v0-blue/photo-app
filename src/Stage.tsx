import { useCallback, useEffect, useLayoutEffect, useRef, useState, type Dispatch, type PointerEvent } from 'react'
import type { Action, Doc, MaskShape } from './history'
import { strokeToShape, toMask } from './mask'
import type { Photo } from './photo'
import { drawMaskedPhoto, drawStroke, drawUncutPhoto, type Box } from './render'
import { applyGesture, coverSize, type Point } from './transform'

/** 시안의 위 도구 줄 높이와 아래 여백 */
const TOP = 76
const BOTTOM = 60
const BOTTOM_BELOW = 16

/** below: 도구 패널이 아래에 있는 세로 화면 */
type Size = { w: number; h: number; below: boolean }

/** 시안은 800x820 작업 화면에 600px 상자. 같은 비율로 늘고 줄어든다. 세로 화면은 자리가 좁아 여백을 줄인다.
 * 크기를 최대로 해도 위 도구 줄과 아래 끝에 닿지 않는 만큼만 채운다. */
function workBox(size: Size): Box {
  if (size.below) {
    const areaH = Math.max(0, size.h - TOP - BOTTOM_BELOW)
    return { cx: size.w / 2, cy: TOP + areaH / 2, side: Math.min(size.w * 0.88, areaH * 0.9) }
  }
  const areaH = Math.max(0, size.h - TOP - BOTTOM)
  return { cx: size.w / 2, cy: TOP + areaH / 2, side: Math.min(size.w * (600 / 800), areaH * (600 / 684)) }
}

type Props = {
  photo: Photo
  doc: Doc
  dispatch: Dispatch<Action>
  drawing: boolean
  onDrawn: (shape: MaskShape) => void
}

type Stroke = { id: number; type: string; points: Point[] }

export function Stage({ photo, doc, dispatch, drawing, onDrawn }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const stroke = useRef<Stroke | null>(null)
  /** 펜슬을 한 번이라도 썼으면 이후 터치는 손바닥으로 보고 무시한다. */
  const penUsed = useRef(false)
  const frame = useRef(0)
  const [size, setSize] = useState<Size>({ w: 0, h: 0, below: false })

  useLayoutEffect(() => {
    const parent = canvasRef.current!.parentElement!
    const measure = () => 
      setSize({
        w: parent.clientWidth,
        h: parent.clientHeight,
        below: window.matchMedia('(orientation: portrait)').matches,
      })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(parent)
    return () => observer.disconnect()
  }, [])

  const paint = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    const w = Math.round(size.w * dpr)
    const h = Math.round(size.h * dpr)
    if (canvas.width !== w) canvas.width = w
    if (canvas.height !== h) canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx || !w || !h) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size.w, size.h)

    const box = workBox(size)
    ctx.save()
    if (drawing) {
      // 확대한 사진이 위 도구 줄을 덮지 않게 한다.
      ctx.beginPath()
      ctx.rect(0, TOP, size.w, size.h - TOP)
      ctx.clip()
      drawUncutPhoto(ctx, photo.work, doc.transform, box)
      if (stroke.current) drawStroke(ctx, stroke.current.points, box)
    } else {
      drawMaskedPhoto(ctx, photo.work, toMask(doc, photo.work), doc.transform, box)
    }
    ctx.restore()
  }, [photo, doc, drawing, size])

  const paintRef = useRef(paint)
  const schedule = useCallback(() => {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => paintRef.current())
  }, [])
  useEffect(() => {
    paintRef.current = paint
    schedule()
  }, [paint, schedule])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  // 화면이 바뀌면 진행 중이던 손동작을 버린다.
  useEffect(() => {
    pointers.current.clear()
    stroke.current = null
    penUsed.current = false
  }, [drawing])

  const toBox = (e: { clientX: number; clientY: number }, box: Box): Point => {
    const rect = canvasRef.current!.getBoundingClientRect()
    return { x: (e.clientX - rect.left - box.cx) / box.side, y: (e.clientY - rect.top - box.cy) / box.side }
  }

  /** 손가락 위치를 사진을 놓는 좌표로 바꾼다. */
  const toPhoto = (e: { clientX: number; clientY: number }, box: Box): Point => {
    const p = toBox(e, box)
    const { scale, rotation } = toMask(doc, photo.work).photo
    const [cos, sin] = [Math.cos(rotation) / scale, Math.sin(rotation) / scale]
    return { x: cos * p.x + sin * p.y, y: cos * p.y - sin * p.x }
  }

  const drawDown = (e: PointerEvent<HTMLCanvasElement>, box: Box) => {
    if (e.pointerType === 'pen') penUsed.current = true
    else if (penUsed.current) return
    // 손바닥이 먼저 닿았더라도 펜슬이 오면 펜슬 선으로 바꾼다.
    if (stroke.current && !(e.pointerType === 'pen' && stroke.current.type !== 'pen')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    stroke.current = { id: e.pointerId, type: e.pointerType, points: [toBox(e, box)] }
    schedule()
  }

  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return
    const box = workBox(size)
    if (drawing) return drawDown(e, box)
    if (pointers.current.size >= 2) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, toPhoto(e, box))
  }

  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = workBox(size)
    if (stroke.current?.id === e.pointerId) {
      const events = e.nativeEvent.getCoalescedEvents?.() ?? []
      for (const event of events.length ? events : [e]) stroke.current.points.push(toBox(event, box))
      schedule()
      return
    }
    if (!pointers.current.has(e.pointerId)) return
    const from = [...pointers.current.values()]
    pointers.current.set(e.pointerId, toPhoto(e, box))
    const to = [...pointers.current.values()]
    const aspect = coverSize(photo.work.width, photo.work.height)
    dispatch({ type: 'live', update: (d) => ({ ...d, transform: applyGesture(d.transform, from, to, aspect) }) })
  }

  const end = (e: PointerEvent<HTMLCanvasElement>) => {
    if (stroke.current?.id === e.pointerId) {
      const { points } = stroke.current
      stroke.current = null
      const shape =
        e.type === 'pointerup' ? strokeToShape(points.map((p) => ({ x: p.x * 100 + 50, y: p.y * 100 + 50 }))) : null
      if (shape) onDrawn(shape)
      else schedule() // 너무 짧은 선은 지우고 다시 그리게 둔다.
      return
    }
    if (pointers.current.delete(e.pointerId) && pointers.current.size === 0) dispatch({ type: 'commit' })
  }

  return (
    <canvas
      ref={canvasRef}
      className="stage"
      role="img"
      aria-label={drawing ? '모양을 그릴 사진' : '모양으로 자른 사진'}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    />
  )
}
