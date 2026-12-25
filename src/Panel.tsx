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
  canSave: boolean
  saving: boolean
  copied: boolean
  onSave: () => void
  onCopy: () => void
  /** 끌어서 다른 앱에 넣을 완성 이미지의 주소 */
  preview: string | null | undefined
  /** 완성 이미지가 지금 화면과 같은지 */
  previewFresh: boolean
}

export const Panel = memo(function Panel({
  canSave,
  saving,
  copied,
  onSave,
  onCopy,
  preview,
  previewFresh,
  ...props
}: Props) {
  return (
    <div className="panel">
      <div className="tools">
        <ShapeTools {...props} />
        {preview && (
          <div className="drag-out">
            <img src={preview} alt="완성 이미지" draggable className={previewFresh ? undefined : 'stale'} />
            <p>길게 누른 채 끌어서 다른 앱에 넣기</p>
          </div>
        )}
      </div>
      <div className="actions">
        <button className="copy" disabled={!canSave || saving} onClick={onCopy}>
          {copied ? '복사됨' : '복사'}
        </button>
        <button className="save" disabled={!canSave || saving} onClick={onSave}>
          {saving ? '이미지를 만드는 중' : '저장'}
        </button>
      </div>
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
