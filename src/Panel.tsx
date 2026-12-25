import { memo, type Dispatch } from 'react'
import type { Action, Doc } from './history'
import { ShapeButton } from './ShapeButton'
import { getShape, SHAPE_COUNT } from './shapes'
import { Slider } from './Slider'

type ShapeProps = {
  /** 바로 뜨는 모양의 이름 */
  quick: string[]
  shape: Doc['shape']
  size: number
  rotation: number
  dispatch: Dispatch<Action>
  onSelectShape: (name: string) => void
  onOpenLibrary: () => void
  canDraw: boolean
  drawing: boolean
  onToggleDrawing: () => void
}

type Props = ShapeProps & {
  canFinish: boolean
  onFinish: () => void
}

export const Panel = memo(function Panel({ canFinish, onFinish, ...props }: Props) {
  return (
    <div className="panel">
      <div className="tools">
        <ShapeTools {...props} />
      </div>
      <button className="primary" disabled={!canFinish} onClick={onFinish}>
        완료
      </button>
    </div>
  )
})

function ShapeTools(props: ShapeProps) {
  const { quick, shape, size, rotation, dispatch, onSelectShape, onOpenLibrary, canDraw, drawing, onToggleDrawing } = props
  const selected = shape.kind === 'preset' && !drawing ? shape.name : null
  const commit = () => dispatch({ type: 'commit' })
  return (
    <>
      <div className="title-row">
        <h1>모양</h1>
        <button className="link" onClick={onOpenLibrary}>
          {SHAPE_COUNT}개 모두 보기
        </button>
      </div>
      <div className="quick">
        {quick.map(getShape).map((s) => (
          <ShapeButton key={s.name} shape={s} selected={s.name === selected} size={38} onSelect={onSelectShape} />
        ))}
      </div>
      <div className="sliders">
        <Slider
          label="크기"
          value={size}
          onLive={(value) => dispatch({ type: 'live', update: (d) => ({ ...d, size: value }) })}
          onCommit={commit}
        />
        <Slider
          label="회전"
          value={rotation}
          onLive={(value) => dispatch({ type: 'live', update: (d) => ({ ...d, rotation: value }) })}
          onCommit={commit}
        />
      </div>
      <div className="options">
        <button
          className="option"
          aria-pressed={drawing || shape.kind === 'drawn'}
          disabled={!canDraw}
          onClick={onToggleDrawing}
        >
          {drawing ? '그리기 취소' : '펜슬로 직접 그리기'}
        </button>
      </div>
    </>
  )
}
