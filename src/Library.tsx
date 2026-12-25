import { useState } from 'react'
import { QUICK_MAX, QUICK_MIN } from './quickShapes'
import { ShapeButton } from './ShapeButton'
import { DEFAULT_QUICK, SHAPE_COUNT, SHAPE_GROUPS } from './shapes'

type Props = {
  selected: string | null
  onSelect: (name: string) => void
  quick: string[]
  onQuickChange: (names: string[]) => void
  onDone: () => void
}

const HINT = `${QUICK_MIN}개에서 ${QUICK_MAX}개까지 고를 수 있어요`

export function Library({ selected, onSelect, quick, onQuickChange, onDone }: Props) {
  const [editing, setEditing] = useState(false)
  const [hint, setHint] = useState(HINT)

  const toggle = (name: string) => {
    const has = quick.includes(name)
    if (has && quick.length <= QUICK_MIN) return setHint(`최소 ${QUICK_MIN}개는 있어야 해요`)
    if (!has && quick.length >= QUICK_MAX) return setHint(`최대 ${QUICK_MAX}개예요. 먼저 하나를 빼 주세요`)
    setHint(HINT)
    onQuickChange(has ? quick.filter((n) => n !== name) : [...quick, name])
  }

  const setMode = (on: boolean) => {
    setHint(HINT)
    setEditing(on)
  }

  return (
    <div className="library">
      <div className="library-head">
        {editing ? (
          <>
            <div className="library-title">
              <h1>바로 뜨는 모양 {quick.length}개</h1>
              <p role="status">{hint}</p>
            </div>
            <div className="library-actions">
              <button
                className="link"
                onClick={() => {
                  setHint(HINT)
                  onQuickChange(DEFAULT_QUICK)
                }}
              >
                처음으로
              </button>
              <button className="link" onClick={() => setMode(false)}>
                편집 완료
              </button>
            </div>
          </>
        ) : (
          <>
            <h1>모양 {SHAPE_COUNT}개</h1>
            <div className="library-actions">
              <button className="link" onClick={() => setMode(true)}>
                편집
              </button>
              <button className="link" onClick={onDone}>
                완료
              </button>
            </div>
          </>
        )}
      </div>
      {SHAPE_GROUPS.map((group) => (
        <div className="library-row" key={group.name}>
          <h2>{group.name}</h2>
          {group.shapes.map((shape) => (
            <ShapeButton
              key={shape.name}
              shape={shape}
              selected={editing ? quick.includes(shape.name) : shape.name === selected}
              size={58}
              onSelect={editing ? toggle : onSelect}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
