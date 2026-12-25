import { Icon } from './Icon'

type Props = {
  /** 저장이나 복사 안내가 떠 있는 동안 */
  inert: boolean
  /** 끌어서 다른 앱에 넣을 완성 이미지의 주소 */
  preview: string | null | undefined
  /** 완성 이미지가 지금 편집한 것과 같은지 */
  fresh: boolean
  saving: boolean
  copied: boolean
  onSave: () => void
  onCopy: () => void
  onBack: () => void
  /** 사진과 편집을 비우고 첫 화면으로 */
  onReset: () => void
}

/** 완료를 누르면 나오는 화면. 완성 이미지를 끌거나 복사하거나 저장한다. */
export function Finish({ inert, preview, fresh, saving, copied, onSave, onCopy, onBack, onReset }: Props) {
  return (
    <div className="finish" inert={inert}>
      <div className="topbar">
        <button className="back" onClick={onBack}>
          <Icon d="m15 5-7 7 7 7" />
          편집
        </button>
        <button className="reset" disabled={saving} onClick={onReset}>
          처음으로
        </button>
      </div>
      <div className="drag-out">
        {preview ? (
          <img src={preview} alt="완성 이미지" draggable className={fresh ? undefined : 'stale'} />
        ) : (
          <span role="status">이미지를 만드는 중</span>
        )}
      </div>
      <p>길게 누른 채 끌어서 다른 앱에 넣기</p>
      <div className="actions">
        <button className="copy" disabled={saving} onClick={onCopy}>
          {copied ? '복사됨' : '복사'}
        </button>
        <button className="save" disabled={saving} onClick={onSave}>
          {saving ? '이미지를 만드는 중' : '저장'}
        </button>
      </div>
    </div>
  )
}
