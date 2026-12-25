import { useRef, type PointerEvent } from 'react'

/** 시안의 손잡이 지름 */
const THUMB = 22

type Props = {
  label: string
  value: number
  /** 없으면 아직 연결하지 않은 슬라이더 */
  onLive?: (value: number) => void
  onCommit?: () => void
}

/**
 * 줄은 6px이지만 44px 높이 전체를 잡을 수 있다.
 * 사파리의 기본 슬라이더는 손잡이를 정확히 잡아야 움직여서 터치는 직접 처리한다.
 */
export function Slider({ label, value, onLive, onCommit }: Props) {
  /** 손잡이를 잡은 위치와 손잡이 중심의 차이 */
  const grab = useRef<number | null>(null)

  const move = (e: PointerEvent<HTMLElement>) => {
    if (grab.current === null) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - grab.current - rect.left - THUMB / 2) / (rect.width - THUMB)
    onLive?.(Math.round(Math.min(1, Math.max(0, ratio)) * 1000) / 10)
  }

  const down = (e: PointerEvent<HTMLElement>) => {
    if (!onLive || !e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const rect = e.currentTarget.getBoundingClientRect()
    const offset = e.clientX - (rect.left + THUMB / 2 + ((rect.width - THUMB) * value) / 100)
    grab.current = Math.abs(offset) <= THUMB ? offset : 0
    move(e)
  }

  const end = () => {
    if (grab.current === null) return
    grab.current = null
    onCommit?.()
  }

  return (
    <label className="slider">
      <span>{label}</span>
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
    </label>
  )
}
