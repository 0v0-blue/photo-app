import { useRef, type PointerEvent } from 'react'
import { NumberField } from './NumberField'

/** 시안의 손잡이 지름 */
const THUMB = 22
/** 손가락이 이만큼 옆으로 움직여야 조절을 시작한다. */
const SLOP = 6

type Props = {
  label: string
  value: number
  /** 이름 옆 칸에 보여 줄 값과 단위 */
  shown: number
  unit: string
  /** 칸에 직접 넣은 값 */
  onEnter: (shown: number) => void
  /** 없으면 아직 연결하지 않은 슬라이더 */
  onLive?: (value: number) => void
  onCommit?: () => void
}

/**
 * 줄은 6px이지만 44px 높이 전체를 잡을 수 있다.
 * 사파리의 기본 슬라이더는 손잡이를 정확히 잡아야 움직여서 터치는 직접 처리한다.
 * 스크롤하다 스쳐서 값이 바뀌지 않게, 손가락과 펜슬은 옆으로 밀 때만 지금 값에서부터 움직인다.
 */
export function Slider({ label, value, shown, unit, onEnter, onLive, onCommit }: Props) {
  /** 손잡이를 잡은 위치와 손잡이 중심의 차이 */
  const grab = useRef<number | null>(null)
  /** 스크롤인지 조절인지 아직 모르는 터치의 시작점 */
  const pending = useRef<{ x: number; y: number } | null>(null)

  const offsetFromThumb = (e: PointerEvent<HTMLElement>, x: number) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return x - (rect.left + THUMB / 2 + ((rect.width - THUMB) * value) / 100)
  }

  const move = (e: PointerEvent<HTMLElement>) => {
    if (!e.isPrimary) return
    if (pending.current) {
      const dx = Math.abs(e.clientX - pending.current.x)
      const dy = Math.abs(e.clientY - pending.current.y)
      if (Math.max(dx, dy) < SLOP) return
      if (dx > dy) grab.current = offsetFromThumb(e, pending.current.x)
      pending.current = null
    }
    if (grab.current === null) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - grab.current - rect.left - THUMB / 2) / (rect.width - THUMB)
    onLive?.(Math.round(Math.min(1, Math.max(0, ratio)) * 1000) / 10)
  }

  const down = (e: PointerEvent<HTMLElement>) => {
    if (!onLive || !e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    if (e.pointerType !== 'mouse') {
      pending.current = { x: e.clientX, y: e.clientY }
      return
    }
    const offset = offsetFromThumb(e, e.clientX)
    grab.current = Math.abs(offset) <= THUMB ? offset : 0
    move(e)
  }

  const end = () => {
    pending.current = null
    if (grab.current === null) return
    grab.current = null
    onCommit?.()
  }

  return (
    <div className="slider">
      <span className="name">{label}</span>
      <NumberField label={label} value={shown} unit={unit} onEnter={onEnter} />
      <div
        className="track"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
      >
        <input
          type="range"
          aria-label={label}
          aria-valuetext={`${shown}${unit}`}
          min={0}
          max={100}
          step={0.1}
          value={value}
          disabled={!onLive}
          onChange={(e) => {
            onLive?.(Number(e.target.value))
            onCommit?.()
          }}
          style={{ background: `linear-gradient(to right, #5dbcc1 ${value}%, #dfeeee ${value}%)` }}
        />
      </div>
    </div>
  )
}
