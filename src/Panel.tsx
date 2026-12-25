import { memo, type Dispatch } from 'react'
import type { Action, Doc } from './history'
import { degreesToRotation, pxToSize, rotationToDegrees, sizeToPx } from './mask'
import { ShapeButton } from './ShapeButton'
import { SHAPES } from './shapes'
import { Slider } from './Slider'

type ShapeProps = {
  shape: Doc['shape']
  size: number
  rotation: number
  dispatch: Dispatch<Action>
  onSelectShape: (name: string) => void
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
  const { shape, size, rotation, dispatch, onSelectShape, canDraw, drawing, onToggleDrawing } = props
  const selected = shape.kind === 'preset' && !drawing ? shape.name : null
  const commit = () => dispatch({ type: 'commit' })
  return (
    <>
      <h1>모양</h1>
      <div className="shapes">
        {SHAPES.map((s) => (
          <ShapeButton key={s.name} shape={s} selected={s.name === selected} size={38} onSelect={onSelectShape} />
        ))}
      </div>
      <div className="sliders">
        <Slider
          label="크기"
          value={size}
          shown={sizeToPx(size)}
          unit="px"
          onEnter={(px) => dispatch({ type: 'set', update: (d) => ({ ...d, size: pxToSize(px) }) })}
          onLive={(value) => dispatch({ type: 'live', update: (d) => ({ ...d, size: value }) })}
          onCommit={commit}
        />
        <Slider
          label="회전"
          value={rotation}
          shown={rotationToDegrees(rotation)}
          unit="°"
          onEnter={(deg) => dispatch({ type: 'set', update: (d) => ({ ...d, rotation: degreesToRotation(deg) }) })}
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
