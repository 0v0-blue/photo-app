import { useEffect, useRef, useState } from 'react'

type Props = {
  label: string
  value: number
  unit: string
  /** 입력을 마치면 부른다. 범위를 벗어난 값은 받는 쪽에서 맞춘다. */
  onEnter: (value: number) => void
}

/** 숫자를 직접 고치는 칸. 완료를 누르거나 다른 곳을 누르면 적용된다. */
export function NumberField({ label, value, unit, onEnter }: Props) {
  /** 고치는 중인 글자. 고치는 중이 아니면 null */
  const [draft, setDraft] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const cancelled = useRef(false)
  const editing = draft !== null

  // 아이패드는 버튼이나 슬라이더를 눌러도 입력이 끝나지 않아서 직접 끝낸다.
  useEffect(() => {
    if (!editing) return
    const finish = (e: PointerEvent) => {
      if (e.target !== input.current) input.current?.blur()
    }
    document.addEventListener('pointerdown', finish, true)
    return () => document.removeEventListener('pointerdown', finish, true)
  }, [editing])

  const apply = () => {
    const text = (draft ?? '').trim().replace(/[−–]/g, '-')
    const next = Number(text)
    if (!cancelled.current && text !== '' && Number.isFinite(next) && next !== value) onEnter(next)
    cancelled.current = false
    setDraft(null)
    window.scrollTo(0, 0) // 화면 키보드가 밀어 올린 화면을 되돌린다.
  }

  return (
    <span className="number">
      <input
        ref={input}
        type="text"
        inputMode="numeric"
        enterKeyHint="done"
        autoComplete="off"
        aria-label={`${label} 직접 입력`}
        value={draft ?? value}
        onFocus={(e) => {
          setDraft(String(value))
          const el = e.currentTarget
          requestAnimationFrame(() => el.select())
        }}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Escape') cancelled.current = true
          if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur()
        }}
        onBlur={apply}
      />
      {unit}
    </span>
  )
}
